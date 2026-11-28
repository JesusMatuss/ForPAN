"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Droplets,
  Minus,
  Package,
  Plus,
  Scale,
  Sun,
  SunDim,
  Wheat,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { WeighingChecklist } from "@/components/recipes/weighing-checklist";
import { calculateScaledRecipe, formatWeight } from "@/lib/baker-math";
import type { Recipe, ScalingMode, WeightUnit } from "@/types/recipe";

interface BakerCalculatorProps {
  recipe: Recipe;
}

const WASTE_PRESETS = [0, 2, 5];

export function BakerCalculator({ recipe }: BakerCalculatorProps) {
  const [mode, setMode] = useState<ScalingMode>("units");
  const [units, setUnits] = useState<number>(10);
  const [unitWeight, setUnitWeight] = useState<number>(
    recipe.default_unit_weight || 80
  );
  const [targetTotalWeight, setTargetTotalWeight] = useState<number>(
    Math.round((recipe.default_unit_weight || 80) * 10)
  );
  const [availableFlourWeight, setAvailableFlourWeight] =
    useState<number>(1000);
  const [wastePct, setWastePct] = useState<number>(
    recipe.default_waste_pct ?? 2
  );
  const [weightUnit, setWeightUnit] = useState<WeightUnit>("g");

  // Screen Wake Lock API
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const [wakeLockSupported, setWakeLockSupported] = useState(true);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("wakeLock" in navigator)) {
      setWakeLockSupported(false);
    }
    return () => {
      wakeLockRef.current?.release().catch(() => {});
    };
  }, []);

  async function toggleWakeLock() {
    if (!wakeLockSupported) return;
    try {
      if (wakeLockActive && wakeLockRef.current) {
        await wakeLockRef.current.release();
        wakeLockRef.current = null;
        setWakeLockActive(false);
      } else {
        const sentinel = await navigator.wakeLock.request("screen");
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener("release", () => {
          setWakeLockActive(false);
        });
      }
    } catch {
      setWakeLockActive(false);
    }
  }

  const result = useMemo(
    () =>
      calculateScaledRecipe(recipe.ingredients, recipe.preferment, {
        mode,
        units,
        unitWeight,
        targetTotalWeight,
        availableFlourWeight,
        wastePct,
      }),
    [
      recipe.ingredients,
      recipe.preferment,
      mode,
      units,
      unitWeight,
      targetTotalWeight,
      availableFlourWeight,
      wastePct,
    ]
  );

  return (
    <div className="space-y-6">
      {/* Panel superior de configuración */}
      <Card className="shadow-sm">
        <CardContent className="p-5 sm:p-6 space-y-5">
          <Tabs
            value={mode}
            onValueChange={(val) => setMode(val as ScalingMode)}
          >
            <TabsList className="grid grid-cols-3 h-auto p-1">
              <TabsTrigger value="units" className="py-2.5">
                <Package className="h-3.5 w-3.5 hidden sm:inline" />
                Piezas × Peso
              </TabsTrigger>
              <TabsTrigger value="total_weight" className="py-2.5">
                <Scale className="h-3.5 w-3.5 hidden sm:inline" />
                Peso Total
              </TabsTrigger>
              <TabsTrigger value="flour_weight" className="py-2.5">
                <Wheat className="h-3.5 w-3.5 hidden sm:inline" />
                Harina Disp.
              </TabsTrigger>
            </TabsList>

            {/* Modo 1: Piezas y Peso */}
            <TabsContent value="units" className="mt-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="calc-units" className="text-xs uppercase tracking-wider text-muted-foreground">
                    Cantidad de piezas
                  </Label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-12 w-12 shrink-0"
                      onClick={() => setUnits((u) => Math.max(1, u - 1))}
                      aria-label="Restar una pieza"
                    >
                      <Minus className="h-4 w-4" />
                    </Button>
                    <Input
                      id="calc-units"
                      type="number"
                      min={1}
                      value={units || ""}
                      onChange={(e) =>
                        setUnits(Math.max(0, Number(e.target.value)))
                      }
                      className="h-12 text-center font-mono text-xl font-bold tabular-nums"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-12 w-12 shrink-0"
                      onClick={() => setUnits((u) => u + 1)}
                      aria-label="Sumar una pieza"
                    >
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="calc-unit-weight" className="text-xs uppercase tracking-wider text-muted-foreground">
                    Peso por unidad (g)
                  </Label>
                  <div className="relative">
                    <Input
                      id="calc-unit-weight"
                      type="number"
                      min={1}
                      value={unitWeight || ""}
                      onChange={(e) =>
                        setUnitWeight(Math.max(1, Number(e.target.value)))
                      }
                      className="h-12 pr-10 font-mono text-xl font-bold tabular-nums"
                    />
                    <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                      g
                    </span>
                  </div>
                </div>
              </div>
            </TabsContent>

            {/* Modo 2: Peso Total */}
            <TabsContent value="total_weight" className="mt-4">
              <div className="space-y-2">
                <Label htmlFor="calc-total-weight" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Peso total objetivo de masa (gramos)
                </Label>
                <div className="relative">
                  <Input
                    id="calc-total-weight"
                    type="number"
                    min={1}
                    step={50}
                    value={targetTotalWeight || ""}
                    onChange={(e) =>
                      setTargetTotalWeight(Math.max(0, Number(e.target.value)))
                    }
                    className="h-12 pr-10 font-mono text-xl font-bold tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    g
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Rendimiento estimado:{" "}
                  <strong className="font-mono tabular-nums text-foreground">
                    {result.estimatedUnits} piezas
                  </strong>{" "}
                  de {unitWeight} g.
                </p>
              </div>
            </TabsContent>

            {/* Modo 3: Harina Disponible */}
            <TabsContent value="flour_weight" className="mt-4">
              <div className="space-y-2">
                <Label htmlFor="calc-flour-weight" className="text-xs uppercase tracking-wider text-muted-foreground">
                  Harina total disponible (gramos)
                </Label>
                <div className="relative">
                  <Input
                    id="calc-flour-weight"
                    type="number"
                    min={1}
                    step={50}
                    value={availableFlourWeight || ""}
                    onChange={(e) =>
                      setAvailableFlourWeight(
                        Math.max(0, Number(e.target.value))
                      )
                    }
                    className="h-12 pr-10 font-mono text-xl font-bold tabular-nums"
                  />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    g
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">
                  Todos los ingredientes se calculan directamente sobre esta
                  harina. Rendimiento estimado:{" "}
                  <strong className="font-mono tabular-nums text-foreground">
                    {result.estimatedUnits} piezas
                  </strong>{" "}
                  de {unitWeight} g.
                </p>
              </div>
            </TabsContent>
          </Tabs>

          {/* Control de Merma (%) */}
          {mode !== "flour_weight" && (
            <div className="space-y-3 border-t border-border pt-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <Label className="text-sm font-medium">
                    Ajuste por merma
                  </Label>
                  <p className="text-xs text-muted-foreground">
                    Compensa la masa retenida en la amasadora o el mesón.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {WASTE_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWastePct(preset)}
                      className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors cursor-pointer ${
                        wastePct === preset
                          ? "bg-primary text-primary-foreground"
                          : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                      }`}
                    >
                      {preset}%
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Slider
                  value={[wastePct]}
                  min={0}
                  max={10}
                  step={0.5}
                  onValueChange={([val]) => setWastePct(val)}
                  className="flex-1"
                />
                <span className="w-14 text-right font-mono text-sm font-semibold tabular-nums text-primary">
                  +{wastePct}%
                </span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Resumen instantáneo */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Masa Total
          </p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums text-foreground">
            {formatWeight(result.adjustedDoughGrams, weightUnit)}
          </p>
          {result.wastePct > 0 ? (
            <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
              Neto {formatWeight(result.targetDoughGrams, weightUnit)} (+
              {formatWeight(
                result.adjustedDoughGrams - result.targetDoughGrams,
                weightUnit
              )}{" "}
              merma)
            </p>
          ) : (
            <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
              Sin merma (0%)
            </p>
          )}
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="flex items-center gap-1 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            <Droplets className="h-3 w-3 text-primary" />
            Hidratación
          </p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums text-primary">
            {result.globalHydration}%
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            P% total: {result.totalBakerPercentage}%
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Unidades
          </p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums text-foreground">
            {result.estimatedUnits}
          </p>
          <p className="text-[11px] text-muted-foreground font-mono tabular-nums">
            × {unitWeight} g c/u
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-3.5">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Harina Base
          </p>
          <p className="mt-1 font-mono text-lg sm:text-xl font-bold tabular-nums text-foreground">
            {formatWeight(result.totalFlourGrams, weightUnit)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            {result.hasMultipleFlours ? "Mezcla 100%" : "Base 100%"}
          </p>
        </div>
      </div>

      {/* Controles de Modo Pesaje: g/kg + Screen Wake Lock */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg border border-border bg-card p-1">
          <button
            type="button"
            onClick={() => setWeightUnit("g")}
            className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
              weightUnit === "g"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Gramos (g)
          </button>
          <button
            type="button"
            onClick={() => setWeightUnit("kg")}
            className={`rounded-md px-3 py-1.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
              weightUnit === "kg"
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            Kilos (kg)
          </button>
        </div>

        {wakeLockSupported && (
          <Button
            type="button"
            variant={wakeLockActive ? "success" : "outline"}
            size="sm"
            onClick={toggleWakeLock}
            className="gap-2"
          >
            {wakeLockActive ? (
              <Sun className="h-4 w-4" />
            ) : (
              <SunDim className="h-4 w-4" />
            )}
            <span>
              {wakeLockActive
                ? "Pantalla encendida activa"
                : "Mantener pantalla encendida"}
            </span>
          </Button>
        )}
      </div>

      {/* Checklist interactivo de pesaje */}
      <WeighingChecklist
        result={result}
        unit={weightUnit}
        recipeNotes={recipe.notes}
      />
    </div>
  );
}

