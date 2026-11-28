import type {
  IngredientCategory,
  PrefermentBreakdown,
  RecipeIngredient,
  RecipePreferment,
  ScaledIngredientItem,
  ScaledRecipeResult,
  ScalingInput,
  WeightUnit,
} from "@/types/recipe";

export function roundTo(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

/**
 * Suma de los porcentajes de todas las harinas base.
 */
export function getFlourPercentageSum(
  ingredients: Pick<RecipeIngredient, "category" | "percentage">[]
): number {
  const sum = ingredients
    .filter((i) => i.category === "flour")
    .reduce((acc, i) => acc + Number(i.percentage || 0), 0);
  return roundTo(sum, 3);
}

/**
 * Valida que exista al menos una harina y que sumen 100% (±0.01% de tolerancia).
 */
export function validateFloursSum(
  ingredients: Pick<RecipeIngredient, "category" | "percentage">[]
): { valid: boolean; sum: number; error?: string } {
  const flours = ingredients.filter((i) => i.category === "flour");
  if (flours.length === 0) {
    return {
      valid: false,
      sum: 0,
      error: "La receta debe tener al menos una harina base.",
    };
  }
  const sum = getFlourPercentageSum(ingredients);
  if (Math.abs(sum - 100) > 0.01) {
    return {
      valid: false,
      sum,
      error: `Las harinas base deben sumar exactamente 100% (actualmente suman ${roundTo(sum, 2)}%).`,
    };
  }
  return { valid: true, sum };
}

/**
 * Porcentaje panadero total (P% = 100 + suma del resto de ingredientes).
 */
export function getTotalBakerPercentage(
  ingredients: Pick<RecipeIngredient, "category" | "percentage">[]
): number {
  const nonFlourSum = ingredients
    .filter((i) => i.category !== "flour")
    .reduce((acc, i) => acc + Number(i.percentage || 0), 0);
  return roundTo(100 + nonFlourSum, 3);
}

/**
 * Hidratación global: suma de porcentajes de todos los líquidos respecto a la harina base.
 */
export function getGlobalHydration(
  ingredients: Pick<RecipeIngredient, "category" | "percentage">[]
): number {
  const sum = ingredients
    .filter((i) => i.category === "liquid")
    .reduce((acc, i) => acc + Number(i.percentage || 0), 0);
  return roundTo(sum, 2);
}

/**
 * Verifica si la receta usa mezcla de múltiples harinas.
 */
export function hasMultipleFlours(
  ingredients: Pick<RecipeIngredient, "category">[]
): boolean {
  return ingredients.filter((i) => i.category === "flour").length > 1;
}

/**
 * Calcula el escalamiento completo de una receta panadera:
 * - Soporta 3 modos: units, total_weight, flour_weight
 * - Soporta merma (%)
 * - Soporta múltiples harinas
 * - Soporta desglose automático en Fase 1 (Prefermento) y Fase 2 (Masa Final)
 */
export function calculateScaledRecipe(
  ingredients: RecipeIngredient[],
  preferment: RecipePreferment | null | undefined,
  input: ScalingInput
): ScaledRecipeResult {
  const warnings: string[] = [];
  const totalBakerPercentage = getTotalBakerPercentage(ingredients);
  const globalHydration = getGlobalHydration(ingredients);
  const multiFlour = hasMultipleFlours(ingredients);

  const safeWastePct = Math.max(0, Number(input.wastePct ?? 0));
  const safeUnitWeight = Math.max(1, Number(input.unitWeight ?? 80));

  let targetDoughGrams = 0;
  let adjustedDoughGrams = 0;
  let totalFlourGrams = 0;
  let estimatedUnits = 0;

  if (input.mode === "units") {
    const units = Math.max(0, Number(input.units ?? 0));
    targetDoughGrams = units * safeUnitWeight;
    adjustedDoughGrams = targetDoughGrams * (1 + safeWastePct / 100);
    totalFlourGrams =
      totalBakerPercentage > 0
        ? adjustedDoughGrams / (totalBakerPercentage / 100)
        : 0;
    estimatedUnits = units;
  } else if (input.mode === "total_weight") {
    targetDoughGrams = Math.max(0, Number(input.targetTotalWeight ?? 0));
    adjustedDoughGrams = targetDoughGrams * (1 + safeWastePct / 100);
    totalFlourGrams =
      totalBakerPercentage > 0
        ? adjustedDoughGrams / (totalBakerPercentage / 100)
        : 0;
    estimatedUnits =
      safeUnitWeight > 0 ? Math.floor(targetDoughGrams / safeUnitWeight) : 0;
  } else {
    // Modo 3: Por Harina Disponible (H_total directo, sin fórmula inversa)
    totalFlourGrams = Math.max(0, Number(input.availableFlourWeight ?? 0));
    adjustedDoughGrams = totalFlourGrams * (totalBakerPercentage / 100);
    targetDoughGrams = adjustedDoughGrams;
    estimatedUnits =
      safeUnitWeight > 0 ? Math.floor(adjustedDoughGrams / safeUnitWeight) : 0;
  }

  const sortedIngredients = [...ingredients].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  );

  const allIngredients: ScaledIngredientItem[] = sortedIngredients.map(
    (ing, index) => ({
      key: ing.id ?? `ing-${index}-${ing.name}`,
      name: ing.name,
      category: ing.category,
      percentage: ing.percentage,
      weightGrams: roundTo(totalFlourGrams * (ing.percentage / 100), 2),
    })
  );

  let prefermentBreakdown: PrefermentBreakdown | null = null;

  if (preferment && preferment.flour_percentage > 0) {
    const prefFlourGrams = roundTo(
      totalFlourGrams * (preferment.flour_percentage / 100),
      2
    );
    const prefWaterGrams = roundTo(
      prefFlourGrams * (preferment.hydration_percentage / 100),
      2
    );
    const prefYeastGrams = roundTo(
      prefFlourGrams * (preferment.yeast_percentage / 100),
      2
    );
    const prefTotalGrams = roundTo(
      prefFlourGrams + prefWaterGrams + prefYeastGrams,
      2
    );

    const flours = allIngredients.filter((i) => i.category === "flour");
    const targetFlour =
      (preferment.target_flour_name
        ? flours.find(
            (f) =>
              f.name.toLowerCase() ===
              preferment.target_flour_name!.toLowerCase()
          )
        : undefined) ??
      [...flours].sort((a, b) => b.weightGrams - a.weightGrams)[0];

    const flourLabel = targetFlour?.name ?? "Harina panadera";
    const yeastLabel =
      preferment.type === "sourdough"
        ? "Masa madre / Inóculo"
        : "Levadura (prefermento)";

    const phase1Items: ScaledIngredientItem[] = [
      {
        key: "pref-flour",
        name: flourLabel,
        category: "flour",
        weightGrams: prefFlourGrams,
        note: `${preferment.flour_percentage}% de la harina total`,
      },
      {
        key: "pref-water",
        name: "Agua",
        category: "liquid",
        weightGrams: prefWaterGrams,
        note: `${preferment.hydration_percentage}% de hidratación`,
      },
    ];

    if (prefYeastGrams > 0) {
      phase1Items.push({
        key: "pref-yeast",
        name: yeastLabel,
        category: "yeast",
        weightGrams: prefYeastGrams,
        note: `${preferment.yeast_percentage}% sobre harina del prefermento`,
      });
    }

    // Fase 2: Masa Final
    const phase2Items: ScaledIngredientItem[] = [
      {
        key: "pref-mature",
        name: `Prefermento maduro (${preferment.name})`,
        category: "preferment",
        weightGrams: prefTotalGrams,
        note: "Incorporar completo de la Fase 1",
      },
    ];

    // Descontar harina del prefermento
    let remainingFlourToDeduct = prefFlourGrams;
    const totalAvailableFlour = flours.reduce((acc, f) => acc + f.weightGrams, 0);
    if (prefFlourGrams > totalAvailableFlour + 0.01) {
      warnings.push(
        `El prefermento solicita más harina (${formatWeight(prefFlourGrams)}) que la harina total de la receta (${formatWeight(totalAvailableFlour)}).`
      );
    }

    // Descontar agua del prefermento
    const liquids = allIngredients.filter((i) => i.category === "liquid");
    const totalAvailableLiquid = liquids.reduce(
      (acc, l) => acc + l.weightGrams,
      0
    );
    let remainingWaterToDeduct = prefWaterGrams;

    if (prefWaterGrams > totalAvailableLiquid + 0.01) {
      warnings.push(
        `El prefermento requiere más agua (${formatWeight(prefWaterGrams)}) que el líquido total de la fórmula (${formatWeight(totalAvailableLiquid)}). Reduce la hidratación o el porcentaje del prefermento.`
      );
    }

    // Descontar levadura del prefermento (para poolish y esponja)
    let remainingYeastToDeduct =
      preferment.type === "sourdough" ? 0 : prefYeastGrams;

    // Primero descontamos de la harina objetivo
    const flourDeductions = new Map<string, number>();
    if (targetFlour) {
      const deduct = Math.min(targetFlour.weightGrams, remainingFlourToDeduct);
      flourDeductions.set(targetFlour.key, deduct);
      remainingFlourToDeduct = roundTo(remainingFlourToDeduct - deduct, 2);
    }
    if (remainingFlourToDeduct > 0.01) {
      for (const f of flours) {
        if (f.key === targetFlour?.key) continue;
        const deduct = Math.min(f.weightGrams, remainingFlourToDeduct);
        flourDeductions.set(f.key, deduct);
        remainingFlourToDeduct = roundTo(remainingFlourToDeduct - deduct, 2);
        if (remainingFlourToDeduct <= 0.01) break;
      }
    }

    for (const ing of allIngredients) {
      let finalWeight = ing.weightGrams;

      if (ing.category === "flour") {
        const deducted = flourDeductions.get(ing.key) ?? 0;
        finalWeight = Math.max(0, roundTo(ing.weightGrams - deducted, 2));
      } else if (ing.category === "liquid" && remainingWaterToDeduct > 0) {
        const deduct = Math.min(ing.weightGrams, remainingWaterToDeduct);
        finalWeight = Math.max(0, roundTo(ing.weightGrams - deduct, 2));
        remainingWaterToDeduct = roundTo(remainingWaterToDeduct - deduct, 2);
      } else if (ing.category === "yeast" && remainingYeastToDeduct > 0) {
        const deduct = Math.min(ing.weightGrams, remainingYeastToDeduct);
        finalWeight = Math.max(0, roundTo(ing.weightGrams - deduct, 2));
        remainingYeastToDeduct = roundTo(remainingYeastToDeduct - deduct, 2);
      }

      if (finalWeight > 0.01) {
        phase2Items.push({
          ...ing,
          key: `final-${ing.key}`,
          weightGrams: finalWeight,
        });
      }
    }

    prefermentBreakdown = {
      name: preferment.name,
      type: preferment.type,
      flourGrams: prefFlourGrams,
      waterGrams: prefWaterGrams,
      yeastGrams: prefYeastGrams,
      totalGrams: prefTotalGrams,
      fermentationNotes: preferment.fermentation_notes,
      phase1Items,
      phase2Items,
    };
  }

  return {
    totalBakerPercentage,
    globalHydration,
    totalFlourGrams: roundTo(totalFlourGrams, 2),
    targetDoughGrams: roundTo(targetDoughGrams, 2),
    adjustedDoughGrams: roundTo(adjustedDoughGrams, 2),
    wastePct: input.mode === "flour_weight" ? 0 : safeWastePct,
    estimatedUnits,
    unitWeight: safeUnitWeight,
    hasMultipleFlours: multiFlour,
    allIngredients,
    prefermentBreakdown,
    warnings,
  };
}

/**
 * Convierte ingredientes ingresados en gramos a porcentajes panaderos (con 2 decimales).
 * Suma automáticamente todas las harinas como base 100%.
 */
export function gramsToPercentages<
  T extends { name: string; category: IngredientCategory; grams: number },
>(items: T[]): (Omit<T, "grams"> & { percentage: number })[] {
  const baseFlourGrams = items
    .filter((i) => i.category === "flour")
    .reduce((acc, i) => acc + Math.max(0, Number(i.grams || 0)), 0);

  if (baseFlourGrams <= 0) {
    return items.map(({ grams: _grams, ...rest }) => ({
      ...rest,
      percentage: 0,
    }));
  }

  const converted = items.map(({ grams, ...rest }) => ({
    ...rest,
    percentage: roundTo((Math.max(0, Number(grams || 0)) / baseFlourGrams) * 100, 2),
  }));

  // Corregir posible desfase de 0.01% por redondeo en las harinas base
  const flourIndices = converted
    .map((item, idx) => (item.category === "flour" ? idx : -1))
    .filter((idx) => idx >= 0);

  if (flourIndices.length > 0) {
    const flourSum = roundTo(
      flourIndices.reduce((acc, idx) => acc + converted[idx].percentage, 0),
      2
    );
    const diff = roundTo(100 - flourSum, 2);
    if (diff !== 0 && Math.abs(diff) <= 0.05) {
      // Ajustar en la harina de mayor porcentaje
      let maxIdx = flourIndices[0];
      for (const idx of flourIndices) {
        if (converted[idx].percentage > converted[maxIdx].percentage) {
          maxIdx = idx;
        }
      }
      converted[maxIdx].percentage = roundTo(
        converted[maxIdx].percentage + diff,
        2
      );
    }
  }

  return converted;
}

/**
 * Convierte porcentajes panaderos a gramos usando una base de harina dada (por defecto 1000 g).
 */
export function percentagesToGrams<
  T extends { percentage: number },
>(items: T[], baseFlourGrams = 1000): (T & { grams: number })[] {
  return items.map((item) => ({
    ...item,
    grams: roundTo((Number(item.percentage || 0) / 100) * baseFlourGrams, 1),
  }));
}

/**
 * Formateo inteligente de pesos para la tabla de pesaje:
 * - En gramos: < 20 g muestra 1 decimal (ej. 4.5 g); >= 20 g redondea al entero (ej. 500 g).
 * - En kilogramos: muestra kg con 2 o 3 decimales según magnitud.
 */
export function formatWeight(grams: number, unit: WeightUnit = "g"): string {
  const safeGrams = Math.max(0, grams);

  if (unit === "kg") {
    const kg = safeGrams / 1000;
    if (safeGrams < 100) {
      return `${kg.toFixed(3)} kg`;
    }
    return `${kg.toFixed(2)} kg`;
  }

  if (safeGrams === 0) {
    return "0 g";
  }

  if (safeGrams < 20) {
    const rounded = roundTo(safeGrams, 1);
    return `${rounded.toLocaleString("es-ES", {
      minimumFractionDigits: rounded % 1 === 0 ? 0 : 1,
      maximumFractionDigits: 1,
    })} g`;
  }

  return `${Math.round(safeGrams).toLocaleString("es-ES")} g`;
}

