"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  CheckCircle2,
  FlaskConical,
  Loader2,
  Plus,
  Save,
  Trash2,
  Wheat,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  recipeFormSchema,
  type RecipeFormValues,
} from "@/lib/validations/recipe";
import {
  gramsToPercentages,
  percentagesToGrams,
  roundTo,
} from "@/lib/baker-math";
import {
  INGREDIENT_CATEGORY_LABELS,
  PREFERMENT_TYPE_LABELS,
  RECIPE_CATEGORIES,
  type IngredientCategory,
  type PrefermentType,
  type Recipe,
} from "@/types/recipe";
import type { SaveRecipePayload } from "@/lib/recipes-service";

interface RecipeFormProps {
  initialRecipe?: Recipe;
  onSubmitRecipe: (payload: SaveRecipePayload) => Promise<Recipe>;
  submitLabel?: string;
}

const OTHER_CATEGORIES: Exclude<IngredientCategory, "flour">[] = [
  "liquid",
  "salt",
  "yeast",
  "sugar",
  "fat",
  "other",
];

function buildDefaultValues(recipe?: Recipe): RecipeFormValues {
  if (!recipe) {
    return {
      name: "",
      description: "",
      category: "Artesanal",
      default_unit_weight: 250,
      default_waste_pct: 2,
      notes: "",
      inputMode: "percentage",
      flours: [{ name: "Harina panadera", value: 100 }],
      otherIngredients: [
        { name: "Agua", category: "liquid", value: 65 },
        { name: "Sal", category: "salt", value: 2 },
        { name: "Levadura seca instantánea", category: "yeast", value: 1 },
      ],
      usePreferment: false,
      preferment: null,
    };
  }

  const flours = recipe.ingredients
    .filter((i) => i.category === "flour")
    .map((i) => ({ id: i.id, name: i.name, value: i.percentage }));

  const otherIngredients = recipe.ingredients
    .filter((i) => i.category !== "flour")
    .map((i) => ({
      id: i.id,
      name: i.name,
      category: i.category as Exclude<IngredientCategory, "flour">,
      value: i.percentage,
    }));

  return {
    name: recipe.name,
    description: recipe.description ?? "",
    category: recipe.category || "General",
    default_unit_weight: recipe.default_unit_weight,
    default_waste_pct: recipe.default_waste_pct,
    notes: recipe.notes ?? "",
    inputMode: "percentage",
    flours:
      flours.length > 0 ? flours : [{ name: "Harina panadera", value: 100 }],
    otherIngredients,
    usePreferment: Boolean(recipe.preferment),
    preferment: recipe.preferment
      ? {
          name: recipe.preferment.name,
          type: recipe.preferment.type,
          flour_percentage: recipe.preferment.flour_percentage,
          hydration_percentage: recipe.preferment.hydration_percentage,
          yeast_percentage: recipe.preferment.yeast_percentage,
          target_flour_name: recipe.preferment.target_flour_name ?? "",
          fermentation_notes: recipe.preferment.fermentation_notes ?? "",
        }
      : null,
  };
}

export function RecipeForm({
  initialRecipe,
  onSubmitRecipe,
  submitLabel = "Guardar receta",
}: RecipeFormProps) {
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<RecipeFormValues>({
    resolver: zodResolver(recipeFormSchema),
    defaultValues: buildDefaultValues(initialRecipe),
  });

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = form;

  const {
    fields: flourFields,
    append: appendFlour,
    remove: removeFlour,
  } = useFieldArray({ control, name: "flours" });

  const {
    fields: otherFields,
    append: appendOther,
    remove: removeOther,
  } = useFieldArray({ control, name: "otherIngredients" });

  const inputMode = watch("inputMode");
  const watchedFlours = watch("flours");
  const watchedOthers = watch("otherIngredients");
  const usePreferment = watch("usePreferment");

  const flourSum = useMemo(
    () =>
      roundTo(
        watchedFlours.reduce((acc, f) => acc + (Number(f.value) || 0), 0),
        2
      ),
    [watchedFlours]
  );

  const flourSumValid = Math.abs(flourSum - 100) <= 0.05;

  // Vista previa de porcentajes cuando está en modo gramos
  const liveGramsBaseFlour = useMemo(() => {
    if (inputMode !== "grams") return 0;
    return watchedFlours.reduce((acc, f) => acc + Math.max(0, Number(f.value) || 0), 0);
  }, [inputMode, watchedFlours]);

  function handleModeSwitch(newMode: "percentage" | "grams") {
    if (newMode === inputMode) return;
    const currentFlours = getValues("flours");
    const currentOthers = getValues("otherIngredients");

    if (newMode === "grams") {
      // Convertir % -> g asumiendo 1000 g de harina base
      const floursInGrams = percentagesToGrams(
        currentFlours.map((f) => ({ ...f, percentage: Number(f.value) || 0 })),
        1000
      );
      const othersInGrams = percentagesToGrams(
        currentOthers.map((o) => ({ ...o, percentage: Number(o.value) || 0 })),
        1000
      );
      setValue(
        "flours",
        floursInGrams.map((f) => ({ id: f.id, name: f.name, value: f.grams }))
      );
      setValue(
        "otherIngredients",
        othersInGrams.map((o) => ({
          id: o.id,
          name: o.name,
          category: o.category,
          value: o.grams,
        }))
      );
    } else {
      // Convertir g -> %
      const combined = [
        ...currentFlours.map((f) => ({
          id: f.id,
          name: f.name,
          category: "flour" as IngredientCategory,
          grams: Number(f.value) || 0,
        })),
        ...currentOthers.map((o) => ({
          id: o.id,
          name: o.name,
          category: o.category as IngredientCategory,
          grams: Number(o.value) || 0,
        })),
      ];
      const converted = gramsToPercentages(combined);
      const nextFlours = converted
        .filter((c) => c.category === "flour")
        .map((c) => ({ id: c.id, name: c.name, value: c.percentage }));
      const nextOthers = converted
        .filter((c) => c.category !== "flour")
        .map((c) => ({
          id: c.id,
          name: c.name,
          category: c.category as Exclude<IngredientCategory, "flour">,
          value: c.percentage,
        }));
      setValue("flours", nextFlours);
      setValue("otherIngredients", nextOthers);
    }

    setValue("inputMode", newMode);
  }

  function handleTogglePreferment(checked: boolean) {
    setValue("usePreferment", checked);
    if (checked && !getValues("preferment")) {
      setValue("preferment", {
        name: "Poolish 12h",
        type: "poolish",
        flour_percentage: 20,
        hydration_percentage: 100,
        yeast_percentage: 0.2,
        target_flour_name: getValues("flours")[0]?.name ?? "",
        fermentation_notes: "",
      });
    } else if (!checked) {
      setValue("preferment", null);
    }
  }

  async function onSubmit(values: RecipeFormValues) {
    setSubmitError(null);

    try {
      let normalizedIngredients: {
        name: string;
        category: IngredientCategory;
        percentage: number;
        sort_order: number;
      }[];

      if (values.inputMode === "grams") {
        const rawCombined = [
          ...values.flours.map((f) => ({
            name: f.name.trim(),
            category: "flour" as IngredientCategory,
            grams: Number(f.value),
          })),
          ...values.otherIngredients.map((o) => ({
            name: o.name.trim(),
            category: o.category as IngredientCategory,
            grams: Number(o.value),
          })),
        ];
        const converted = gramsToPercentages(rawCombined);
        normalizedIngredients = converted.map((item, idx) => ({
          name: item.name,
          category: item.category,
          percentage: roundTo(item.percentage, 2),
          sort_order: idx,
        }));
      } else {
        normalizedIngredients = [
          ...values.flours.map((f, idx) => ({
            name: f.name.trim(),
            category: "flour" as IngredientCategory,
            percentage: roundTo(Number(f.value), 2),
            sort_order: idx,
          })),
          ...values.otherIngredients.map((o, idx) => ({
            name: o.name.trim(),
            category: o.category as IngredientCategory,
            percentage: roundTo(Number(o.value), 2),
            sort_order: values.flours.length + idx,
          })),
        ];
      }

      const payload: SaveRecipePayload = {
        name: values.name.trim(),
        description: values.description?.trim() || null,
        category: values.category,
        default_unit_weight: Number(values.default_unit_weight),
        default_waste_pct: Number(values.default_waste_pct),
        notes: values.notes?.trim() || null,
        ingredients: normalizedIngredients,
        preferment:
          values.usePreferment && values.preferment
            ? {
                name: values.preferment.name.trim(),
                type: values.preferment.type,
                flour_percentage: Number(values.preferment.flour_percentage),
                hydration_percentage: Number(
                  values.preferment.hydration_percentage
                ),
                yeast_percentage: Number(values.preferment.yeast_percentage),
                target_flour_name:
                  values.preferment.target_flour_name?.trim() || null,
                fermentation_notes:
                  values.preferment.fermentation_notes?.trim() || null,
              }
            : null,
      };

      const saved = await onSubmitRecipe(payload);
      router.push(`/recipes/${saved.id}`);
      router.refresh();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "No se pudo guardar la receta."
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-6 pb-12">
      {submitError && (
        <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{submitError}</span>
        </div>
      )}

      {/* 1. Datos generales */}
      <Card>
        <CardHeader>
          <CardTitle>Información de la fórmula</CardTitle>
          <CardDescription>
            Define el nombre, la categoría y el peso sugerido por pieza.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="name">Nombre de la receta *</Label>
              <Input
                id="name"
                placeholder="Ej. Pan Campesino 72% Hidratación"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs text-destructive">{errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="description">Descripción breve</Label>
              <Input
                id="description"
                placeholder="Ej. Miga abierta, corteza crujiente y fermentación lenta"
                {...register("description")}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Categoría</Label>
              <Controller
                control={control}
                name="category"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona categoría" />
                    </SelectTrigger>
                    <SelectContent>
                      {RECIPE_CATEGORIES.map((cat) => (
                        <SelectItem key={cat} value={cat}>
                          {cat}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="default_unit_weight">Peso pieza (g) *</Label>
                <Input
                  id="default_unit_weight"
                  type="number"
                  step="any"
                  className="font-mono tabular-nums"
                  {...register("default_unit_weight")}
                />
                {errors.default_unit_weight && (
                  <p className="text-xs text-destructive">
                    {errors.default_unit_weight.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="default_waste_pct">Merma base (%)</Label>
                <Input
                  id="default_waste_pct"
                  type="number"
                  step="0.5"
                  className="font-mono tabular-nums"
                  {...register("default_waste_pct")}
                />
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* 2. Selector de modo de entrada */}
      <Card>
        <CardHeader className="pb-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Modo de entrada de ingredientes</CardTitle>
              <CardDescription>
                {inputMode === "percentage"
                  ? "Ingresa los porcentajes panaderos directamente (harinas = 100%)."
                  : "Ingresa tu receta en gramos: ForPan la convertirá a porcentaje panadero exacto al guardar."}
              </CardDescription>
            </div>

            <div className="inline-flex rounded-xl bg-secondary p-1 self-start sm:self-auto">
              <button
                type="button"
                onClick={() => handleModeSwitch("percentage")}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  inputMode === "percentage"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Porcentajes (%)
              </button>
              <button
                type="button"
                onClick={() => handleModeSwitch("grams")}
                className={`rounded-lg px-3.5 py-2 text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                  inputMode === "grams"
                    ? "bg-card text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                Gramos (g)
              </button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Bloque de Harinas Base */}
          <div className="space-y-3 rounded-xl border border-border bg-background/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Wheat className="h-4 w-4 text-primary" />
                <h3 className="font-semibold text-sm">Harinas Base (100%)</h3>
              </div>

              {inputMode === "percentage" ? (
                <Badge variant={flourSumValid ? "success" : "destructive"}>
                  {flourSumValid ? (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  ) : (
                    <AlertCircle className="h-3.5 w-3.5" />
                  )}
                  <span className="font-mono tabular-nums">
                    Suma: {flourSum}%
                  </span>
                </Badge>
              ) : (
                <Badge variant="secondary" className="font-mono tabular-nums">
                  Total harina: {liveGramsBaseFlour} g = 100%
                </Badge>
              )}
            </div>

            <div className="space-y-2.5">
              {flourFields.map((field, index) => {
                const rawVal = Number(watchedFlours[index]?.value) || 0;
                const previewPct =
                  inputMode === "grams" && liveGramsBaseFlour > 0
                    ? roundTo((rawVal / liveGramsBaseFlour) * 100, 1)
                    : null;

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-12 items-start gap-2"
                  >
                    <div className="col-span-7 sm:col-span-7">
                      <Input
                        placeholder="Ej. Harina panadera"
                        {...register(`flours.${index}.name`)}
                      />
                    </div>
                    <div className="col-span-4 sm:col-span-4">
                      <div className="relative">
                        <Input
                          type="number"
                          step="any"
                          className="pr-8 font-mono tabular-nums"
                          {...register(`flours.${index}.value`)}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                          {inputMode === "percentage" ? "%" : "g"}
                        </span>
                      </div>
                      {previewPct !== null && (
                        <p className="mt-1 text-[11px] font-mono text-muted-foreground tabular-nums">
                          = {previewPct}%
                        </p>
                      )}
                    </div>
                    <div className="col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeFlour(index)}
                        disabled={flourFields.length === 1}
                        aria-label="Eliminar harina"
                        className="h-10 w-10 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {errors.flours?.message && (
              <p className="text-xs text-destructive">{errors.flours.message}</p>
            )}
            {errors.flours?.root?.message && (
              <p className="text-xs text-destructive">
                {errors.flours.root.message}
              </p>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendFlour({
                  name: "Harina integral",
                  value: inputMode === "percentage" ? 0 : 100,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar otra harina
            </Button>
          </div>

          {/* Bloque de Otros Ingredientes */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Otros Ingredientes</h3>
              <span className="text-xs text-muted-foreground">
                Respecto al total de harinas
              </span>
            </div>

            <div className="space-y-2.5">
              {otherFields.map((field, index) => {
                const rawVal = Number(watchedOthers[index]?.value) || 0;
                const previewPct =
                  inputMode === "grams" && liveGramsBaseFlour > 0
                    ? roundTo((rawVal / liveGramsBaseFlour) * 100, 2)
                    : null;

                return (
                  <div
                    key={field.id}
                    className="grid grid-cols-12 items-start gap-2 rounded-lg border border-border/70 bg-card p-2.5 sm:border-0 sm:bg-transparent sm:p-0"
                  >
                    <div className="col-span-12 sm:col-span-5">
                      <Input
                        placeholder="Ej. Agua, Sal, Mantequilla..."
                        {...register(`otherIngredients.${index}.name`)}
                      />
                    </div>

                    <div className="col-span-6 sm:col-span-3">
                      <Controller
                        control={control}
                        name={`otherIngredients.${index}.category`}
                        render={({ field: catField }) => (
                          <Select
                            value={catField.value}
                            onValueChange={catField.onChange}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {OTHER_CATEGORIES.map((cat) => (
                                <SelectItem key={cat} value={cat}>
                                  {INGREDIENT_CATEGORY_LABELS[cat]}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>

                    <div className="col-span-5 sm:col-span-3">
                      <div className="relative">
                        <Input
                          type="number"
                          step="any"
                          className="pr-8 font-mono tabular-nums"
                          {...register(`otherIngredients.${index}.value`)}
                        />
                        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-muted-foreground">
                          {inputMode === "percentage" ? "%" : "g"}
                        </span>
                      </div>
                      {previewPct !== null && (
                        <p className="mt-1 text-[11px] font-mono text-muted-foreground tabular-nums">
                          = {previewPct}%
                        </p>
                      )}
                    </div>

                    <div className="col-span-1 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeOther(index)}
                        aria-label="Eliminar ingrediente"
                        className="h-10 w-10 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                appendOther({
                  name: "",
                  category: "other",
                  value: inputMode === "percentage" ? 5 : 50,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar ingrediente
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* 3. Prefermento opcional */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                <FlaskConical className="h-5 w-5" />
              </div>
              <div>
                <CardTitle>Prefermento (Opcional)</CardTitle>
                <CardDescription>
                  Activa Poolish, Esponja o Masa Madre para desglosar
                  automáticamente Fase 1 y Fase 2.
                </CardDescription>
              </div>
            </div>

            <Switch
              checked={usePreferment}
              onCheckedChange={handleTogglePreferment}
              aria-label="Activar prefermento"
            />
          </div>
        </CardHeader>

        {usePreferment && (
          <CardContent className="space-y-4 border-t border-border pt-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="pref-name">Nombre del prefermento *</Label>
                <Input
                  id="pref-name"
                  placeholder="Ej. Poolish 12h, Esponja, Levain"
                  {...register("preferment.name")}
                />
                {errors.preferment?.name && (
                  <p className="text-xs text-destructive">
                    {errors.preferment.name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Tipo de prefermento</Label>
                <Controller
                  control={control}
                  name="preferment.type"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? "poolish"}
                      onValueChange={(val) =>
                        field.onChange(val as PrefermentType)
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {(
                          Object.keys(PREFERMENT_TYPE_LABELS) as PrefermentType[]
                        ).map((t) => (
                          <SelectItem key={t} value={t}>
                            {PREFERMENT_TYPE_LABELS[t]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="pref-flour">% Harina prefermentada *</Label>
                <div className="relative">
                  <Input
                    id="pref-flour"
                    type="number"
                    step="any"
                    className="pr-8 font-mono tabular-nums"
                    {...register("preferment.flour_percentage")}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Ej. 20% del total de harinas
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pref-hydration">Hidratación prefermento *</Label>
                <div className="relative">
                  <Input
                    id="pref-hydration"
                    type="number"
                    step="any"
                    className="pr-8 font-mono tabular-nums"
                    {...register("preferment.hydration_percentage")}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  100% poolish · 60% esponja
                </p>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pref-yeast">% Levadura / Inóculo *</Label>
                <div className="relative">
                  <Input
                    id="pref-yeast"
                    type="number"
                    step="any"
                    className="pr-8 font-mono tabular-nums"
                    {...register("preferment.yeast_percentage")}
                  />
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                    %
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Sobre harina del prefermento
                </p>
              </div>
            </div>

            {watchedFlours.length > 1 && (
              <div className="space-y-1.5">
                <Label>Harina que alimenta el prefermento</Label>
                <Controller
                  control={control}
                  name="preferment.target_flour_name"
                  render={({ field }) => (
                    <Select
                      value={field.value || watchedFlours[0]?.name || ""}
                      onValueChange={field.onChange}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Selecciona la harina" />
                      </SelectTrigger>
                      <SelectContent>
                        {watchedFlours
                          .filter((f) => f.name.trim().length > 0)
                          .map((f, idx) => (
                            <SelectItem key={idx} value={f.name}>
                              {f.name}
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="pref-notes">Notas de fermentación</Label>
              <Textarea
                id="pref-notes"
                placeholder="Ej. Fermentar 12 horas a 4°C o 3 horas a temperatura ambiente..."
                {...register("preferment.fermentation_notes")}
              />
            </div>
          </CardContent>
        )}
      </Card>

      {/* 4. Notas del proceso */}
      <Card>
        <CardHeader>
          <CardTitle>Notas de amasado y horneado</CardTitle>
          <CardDescription>
            Tiempos de fermentación, temperatura de horno, vapor o consejos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Textarea
            placeholder="Ej. Autólisis 30 min, 3 pliegues cada 30 min, hornear a 230°C con vapor..."
            {...register("notes")}
          />
        </CardContent>
      </Card>

      {/* Acciones */}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          size="lg"
          onClick={() => router.back()}
          disabled={isSubmitting}
        >
          Cancelar
        </Button>
        <Button type="submit" size="lg" disabled={isSubmitting}>
          {isSubmitting ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}

