"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  Scale,
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatWeight } from "@/lib/baker-math";
import {
  INGREDIENT_CATEGORY_LABELS,
  PREFERMENT_TYPE_LABELS,
  type ScaledIngredientItem,
  type ScaledRecipeResult,
  type WeightUnit,
} from "@/types/recipe";
import { cn } from "@/lib/utils";

interface WeighingChecklistProps {
  result: ScaledRecipeResult;
  unit: WeightUnit;
  recipeNotes?: string | null;
}

export function WeighingChecklist({
  result,
  unit,
  recipeNotes,
}: WeighingChecklistProps) {
  const [checkedKeys, setCheckedKeys] = useState<Record<string, boolean>>({});

  const allCheckableKeys = useMemo(() => {
    if (result.prefermentBreakdown) {
      return [
        ...result.prefermentBreakdown.phase1Items.map((i) => i.key),
        ...result.prefermentBreakdown.phase2Items.map((i) => i.key),
      ];
    }
    return result.allIngredients.map((i) => i.key);
  }, [result]);

  const checkedCount = useMemo(
    () => allCheckableKeys.filter((k) => checkedKeys[k]).length,
    [allCheckableKeys, checkedKeys]
  );

  const totalCount = allCheckableKeys.length;
  const allDone = totalCount > 0 && checkedCount === totalCount;

  function toggleItem(key: string) {
    setCheckedKeys((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  }

  function resetAll() {
    setCheckedKeys({});
  }

  function renderItemRow(item: ScaledIngredientItem) {
    const isChecked = Boolean(checkedKeys[item.key]);
    const isPrefermentItem = item.category === "preferment";

    return (
      <label
        key={item.key}
        htmlFor={`check-${item.key}`}
        className={cn(
          "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-3.5 transition-all cursor-pointer select-none",
          isChecked
            ? "border-success/30 bg-success/8 text-success"
            : isPrefermentItem
              ? "border-amber-200 bg-amber-50/70 hover:bg-amber-50"
              : "border-border/80 bg-card hover:border-primary/30 hover:bg-secondary/30"
        )}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <Checkbox
            id={`check-${item.key}`}
            checked={isChecked}
            onCheckedChange={() => toggleItem(item.key)}
          />
          <div className="min-w-0">
            <p
              className={cn(
                "text-sm sm:text-base font-medium leading-tight truncate",
                isChecked && "line-through decoration-success/70",
                isPrefermentItem && !isChecked && "text-amber-900 font-semibold"
              )}
            >
              {item.name}
            </p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {item.category !== "preferment" && (
                <span>{INGREDIENT_CATEGORY_LABELS[item.category]}</span>
              )}
              {typeof item.percentage === "number" && (
                <span className="font-mono tabular-nums">
                  {item.percentage}%
                </span>
              )}
              {item.note && <span className="truncate">· {item.note}</span>}
            </div>
          </div>
        </div>

        <span
          className={cn(
            "shrink-0 font-mono text-base sm:text-lg font-bold tabular-nums",
            isChecked
              ? "text-success"
              : isPrefermentItem
                ? "text-amber-900"
                : "text-foreground"
          )}
        >
          {formatWeight(item.weightGrams, unit)}
        </span>
      </label>
    );
  }

  return (
    <div className="space-y-5">
      {/* Advertencias matemáticas (ej. agua insuficiente en prefermento) */}
      {result.warnings.length > 0 && (
        <div className="space-y-2 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950">
          {result.warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {/* Barra de progreso de pesaje */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex items-center gap-2.5">
          {allDone ? (
            <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
          ) : (
            <Scale className="h-5 w-5 text-primary shrink-0" />
          )}
          <div>
            <p className="text-sm font-medium">
              {allDone
                ? "¡Todos los ingredientes pesados!"
                : "Lista interactiva de pesaje"}
            </p>
            <p className="text-xs text-muted-foreground font-mono tabular-nums">
              {checkedCount} de {totalCount} pesados
            </p>
          </div>
        </div>

        {checkedCount > 0 && (
          <Button variant="ghost" size="sm" onClick={resetAll}>
            <RotateCcw className="h-3.5 w-3.5" />
            Reiniciar
          </Button>
        )}
      </div>

      {/* Bloques de pesaje */}
      {result.prefermentBreakdown ? (
        <div className="space-y-5">
          {/* Fase 1: Prefermento */}
          <Card className="border-amber-200/90">
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-800">
                    <FlaskConical className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                      Fase 1 · Prefermento
                    </p>
                    <CardTitle className="text-lg">
                      {result.prefermentBreakdown.name}
                    </CardTitle>
                  </div>
                </div>
                <Badge variant="amber" className="font-mono tabular-nums">
                  {PREFERMENT_TYPE_LABELS[result.prefermentBreakdown.type]} ·{" "}
                  {formatWeight(result.prefermentBreakdown.totalGrams, unit)}
                </Badge>
              </div>
              {result.prefermentBreakdown.fermentationNotes && (
                <p className="mt-2 rounded-lg bg-amber-50/70 px-3 py-2 text-xs text-amber-950 border border-amber-200/60">
                  {result.prefermentBreakdown.fermentationNotes}
                </p>
              )}
            </CardHeader>
            <CardContent className="space-y-2">
              {result.prefermentBreakdown.phase1Items.map(renderItemRow)}
            </CardContent>
          </Card>

          {/* Fase 2: Masa Final */}
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    Fase 2 · Masa Final
                  </p>
                  <CardTitle className="text-lg">
                    Amasado final (con descuento automático)
                  </CardTitle>
                </div>
                <Badge variant="secondary" className="font-mono tabular-nums">
                  Total: {formatWeight(result.adjustedDoughGrams, unit)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2">
              {result.prefermentBreakdown.phase2Items.map(renderItemRow)}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card>
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between gap-2">
              <CardTitle className="text-lg">Ingredientes a pesar</CardTitle>
              <Badge variant="secondary" className="font-mono tabular-nums">
                Total: {formatWeight(result.adjustedDoughGrams, unit)}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-2">
            {result.allIngredients.map(renderItemRow)}
          </CardContent>
        </Card>
      )}

      {/* Notas de proceso */}
      {recipeNotes && (
        <Card className="bg-secondary/30">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">
              Notas de fermentación y horneado
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {recipeNotes}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

