import { describe, expect, it } from "vitest";
import {
  calculateScaledRecipe,
  formatWeight,
  getFlourPercentageSum,
  getGlobalHydration,
  getTotalBakerPercentage,
  gramsToPercentages,
  percentagesToGrams,
  validateFloursSum,
} from "./baker-math";
import type { RecipeIngredient, RecipePreferment } from "@/types/recipe";

const panFrancesIngredients: RecipeIngredient[] = [
  { name: "Harina panadera", category: "flour", percentage: 100, sort_order: 0 },
  { name: "Agua", category: "liquid", percentage: 62, sort_order: 1 },
  { name: "Sal", category: "salt", percentage: 2, sort_order: 2 },
  { name: "Levadura seca", category: "yeast", percentage: 0.8, sort_order: 3 },
  { name: "Azúcar", category: "sugar", percentage: 1, sort_order: 4 },
];

const panMoldeIntegralIngredients: RecipeIngredient[] = [
  { name: "Harina blanca", category: "flour", percentage: 70, sort_order: 0 },
  { name: "Harina integral", category: "flour", percentage: 30, sort_order: 1 },
  { name: "Agua", category: "liquid", percentage: 68, sort_order: 2 },
  { name: "Miel", category: "sugar", percentage: 6, sort_order: 3 },
  { name: "Aceite", category: "fat", percentage: 5, sort_order: 4 },
  { name: "Sal", category: "salt", percentage: 2, sort_order: 5 },
  { name: "Levadura", category: "yeast", percentage: 1.2, sort_order: 6 },
];

const poolishPreferment: RecipePreferment = {
  name: "Poolish 12h",
  type: "poolish",
  flour_percentage: 20,
  hydration_percentage: 100,
  yeast_percentage: 0.2,
  target_flour_name: "Harina panadera",
};

describe("Motor Matemático Panadero (baker-math)", () => {
  describe("Validación de harinas y porcentajes base", () => {
    it("valida correctamente una sola harina al 100%", () => {
      const result = validateFloursSum(panFrancesIngredients);
      expect(result.valid).toBe(true);
      expect(result.sum).toBe(100);
    });

    it("valida correctamente múltiples harinas que suman 100%", () => {
      const result = validateFloursSum(panMoldeIntegralIngredients);
      expect(result.valid).toBe(true);
      expect(getFlourPercentageSum(panMoldeIntegralIngredients)).toBe(100);
    });

    it("rechaza harinas que no suman 100%", () => {
      const invalid: RecipeIngredient[] = [
        { name: "Harina A", category: "flour", percentage: 60, sort_order: 0 },
        { name: "Harina B", category: "flour", percentage: 30, sort_order: 1 },
      ];
      const result = validateFloursSum(invalid);
      expect(result.valid).toBe(false);
      expect(result.sum).toBe(90);
    });

    it("calcula el porcentaje panadero total y la hidratación global", () => {
      expect(getTotalBakerPercentage(panFrancesIngredients)).toBe(165.8);
      expect(getGlobalHydration(panFrancesIngredients)).toBe(62);
      expect(getTotalBakerPercentage(panMoldeIntegralIngredients)).toBe(182.2);
      expect(getGlobalHydration(panMoldeIntegralIngredients)).toBe(68);
    });
  });

  describe("Los 3 modos de escalamiento + merma", () => {
    it("Modo 1: Por Unidades y Peso sin merma", () => {
      // 10 piezas de 250g = 2500g total. P% = 165.8 -> H_total = 2500 / 1.658 = 1507.84g
      const res = calculateScaledRecipe(panFrancesIngredients, null, {
        mode: "units",
        units: 10,
        unitWeight: 250,
        wastePct: 0,
      });

      expect(res.targetDoughGrams).toBe(2500);
      expect(res.adjustedDoughGrams).toBe(2500);
      expect(res.totalFlourGrams).toBeCloseTo(1507.84, 1);
      expect(res.estimatedUnits).toBe(10);

      const sumAll = res.allIngredients.reduce((s, i) => s + i.weightGrams, 0);
      expect(sumAll).toBeCloseTo(2500, 0);
    });

    it("Modo 1: Por Unidades y Peso con 2% de merma", () => {
      // 10 * 250 = 2500g; con 2% merma = 2550g
      const res = calculateScaledRecipe(panFrancesIngredients, null, {
        mode: "units",
        units: 10,
        unitWeight: 250,
        wastePct: 2,
      });

      expect(res.targetDoughGrams).toBe(2500);
      expect(res.adjustedDoughGrams).toBe(2550);
      expect(res.totalFlourGrams).toBeCloseTo(2550 / 1.658, 1);
    });

    it("Modo 2: Por Peso Total de Masa", () => {
      const res = calculateScaledRecipe(panMoldeIntegralIngredients, null, {
        mode: "total_weight",
        targetTotalWeight: 1800,
        unitWeight: 600,
        wastePct: 0,
      });

      expect(res.targetDoughGrams).toBe(1800);
      expect(res.estimatedUnits).toBe(3);
      expect(res.hasMultipleFlours).toBe(true);

      const blanca = res.allIngredients.find((i) => i.name === "Harina blanca");
      const integral = res.allIngredients.find((i) => i.name === "Harina integral");
      expect((blanca?.weightGrams ?? 0) + (integral?.weightGrams ?? 0)).toBeCloseTo(
        res.totalFlourGrams,
        1
      );
    });

    it("Modo 3: Por Harina Disponible (multiplicación directa sin fórmula inversa)", () => {
      const res = calculateScaledRecipe(panFrancesIngredients, null, {
        mode: "flour_weight",
        availableFlourWeight: 1000,
        unitWeight: 250,
        wastePct: 5, // No aplica fórmula inversa en modo harina disponible
      });

      expect(res.totalFlourGrams).toBe(1000);
      expect(res.adjustedDoughGrams).toBe(1658);
      expect(res.estimatedUnits).toBe(Math.floor(1658 / 250)); // 6 unidades
      expect(res.allIngredients.find((i) => i.name === "Agua")?.weightGrams).toBe(620);
      expect(res.allIngredients.find((i) => i.name === "Sal")?.weightGrams).toBe(20);
      expect(res.allIngredients.find((i) => i.name === "Levadura seca")?.weightGrams).toBe(8);
    });
  });

  describe("Desglose de Prefermentos (Poolish, Esponja, Masa Madre)", () => {
    it("divide correctamente Fase 1 (Poolish) y Fase 2 (Masa Final)", () => {
      const res = calculateScaledRecipe(panFrancesIngredients, poolishPreferment, {
        mode: "flour_weight",
        availableFlourWeight: 1000,
        unitWeight: 250,
      });

      const pref = res.prefermentBreakdown!;
      expect(pref).not.toBeNull();
      // 20% de 1000g = 200g harina; 100% hidratación = 200g agua; 0.2% levadura = 0.4g
      expect(pref.flourGrams).toBe(200);
      expect(pref.waterGrams).toBe(200);
      expect(pref.yeastGrams).toBe(0.4);
      expect(pref.totalGrams).toBe(400.4);

      // En Masa Final debe restar 200g harina, 200g agua, 0.4g levadura
      const finalFlour = pref.phase2Items.find((i) => i.name === "Harina panadera");
      const finalWater = pref.phase2Items.find((i) => i.name === "Agua");
      const finalYeast = pref.phase2Items.find((i) => i.name === "Levadura seca");
      expect(finalFlour?.weightGrams).toBe(800);
      expect(finalWater?.weightGrams).toBe(420);
      expect(finalYeast?.weightGrams).toBeCloseTo(7.6, 2);

      // La suma total de Fase 2 debe igualar el peso total de masa (1658g)
      const phase2Sum = pref.phase2Items.reduce((s, i) => s + i.weightGrams, 0);
      expect(phase2Sum).toBeCloseTo(1658, 1);
      expect(res.warnings).toHaveLength(0);
    });

    it("emite advertencia si el prefermento pide más agua que la fórmula total", () => {
      const excessivePref: RecipePreferment = {
        name: "Poolish excesivo",
        type: "poolish",
        flour_percentage: 70,
        hydration_percentage: 100,
        yeast_percentage: 0.2,
      };
      const res = calculateScaledRecipe(panFrancesIngredients, excessivePref, {
        mode: "flour_weight",
        availableFlourWeight: 1000,
        unitWeight: 250,
      });

      // 700g agua en prefermento > 620g agua total
      expect(res.warnings.length).toBeGreaterThan(0);
      expect(res.warnings[0]).toContain("más agua");
    });
  });

  describe("Conversión automática gramos <-> porcentajes", () => {
    it("convierte gramos con múltiples harinas a porcentajes exactos sumando 100%", () => {
      const result = gramsToPercentages([
        { name: "Harina blanca", category: "flour", grams: 350 },
        { name: "Harina integral", category: "flour", grams: 150 },
        { name: "Agua", category: "liquid", grams: 340 },
        { name: "Sal", category: "salt", grams: 10 },
      ]);

      expect(result[0].percentage).toBe(70);
      expect(result[1].percentage).toBe(30);
      expect(result[2].percentage).toBe(68);
      expect(result[3].percentage).toBe(2);
    });

    it("convierte porcentajes a gramos con base configurable", () => {
      const grams = percentagesToGrams(
        [
          { name: "Harina", category: "flour" as const, percentage: 100 },
          { name: "Agua", category: "liquid" as const, percentage: 65 },
        ],
        500
      );
      expect(grams[0].grams).toBe(500);
      expect(grams[1].grams).toBe(325);
    });
  });

  describe("Formateo inteligente de pesos", () => {
    it("muestra 1 decimal para cantidades menores a 20g y enteros para mayores", () => {
      expect(formatWeight(4.53, "g")).toBe("4,5 g");
      expect(formatWeight(15, "g")).toBe("15 g");
      expect(formatWeight(245.7, "g")).toBe("246 g");
    });

    it("formatea correctamente en kilogramos", () => {
      expect(formatWeight(1250, "kg")).toBe("1.25 kg");
      expect(formatWeight(45, "kg")).toBe("0.045 kg");
    });
  });
});

