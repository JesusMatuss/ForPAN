"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Calculator,
  Clock,
  Copy,
  Droplets,
  Edit3,
  FlaskConical,
  Package,
  Scale,
  Share2,
  Sparkles,
  Trash2,
  Wheat,
} from "lucide-react";
import { PublishRecipeDialog } from "@/components/guild/publish-recipe-dialog";
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatWeight,
  getGlobalHydration,
  getTotalBakerPercentage,
  hasMultipleFlours,
} from "@/lib/baker-math";
import { PREFERMENT_TYPE_LABELS, type Recipe } from "@/types/recipe";

interface RecipeCardProps {
  recipe: Recipe;
  onDuplicate: (recipe: Recipe) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

function getDirectMethodLabel(recipe: Recipe): {
  label: string;
  enriched: boolean;
} {
  const enrichmentPct = recipe.ingredients
    .filter((i) => i.category === "fat" || i.category === "sugar")
    .reduce((acc, i) => acc + Number(i.percentage || 0), 0);

  if (enrichmentPct >= 15 || recipe.category === "Dulce" || recipe.category === "Bollería") {
    return { label: "Masa enriquecida", enriched: true };
  }
  return { label: "Masa directa", enriched: false };
}

export function RecipeCard({
  recipe,
  onDuplicate,
  onDelete,
}: RecipeCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const hydration = getGlobalHydration(recipe.ingredients);
  const totalBakerPct = getTotalBakerPercentage(recipe.ingredients);
  const multiFlour = hasMultipleFlours(recipe.ingredients);
  const hasPreferment = Boolean(recipe.preferment);
  const directMethod = getDirectMethodLabel(recipe);

  // Rendimiento por 1 kg (1,000 g) de harina base
  const doughPerKgFlourGrams = Math.round((1000 * totalBakerPct) / 100);
  const unitsPerKgFlour =
    recipe.default_unit_weight > 0
      ? Math.floor(doughPerKgFlourGrams / recipe.default_unit_weight)
      : 0;

  async function handleDuplicate() {
    setBusy(true);
    try {
      await onDuplicate(recipe);
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirmDelete() {
    setBusy(true);
    try {
      await onDelete(recipe.id);
      setConfirmOpen(false);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Card className="group flex flex-col justify-between transition-all hover:border-primary/40 hover:shadow-md">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-2">
            <Badge variant="secondary" className="text-[11px]">
              {recipe.category || "General"}
            </Badge>
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {recipe.ingredients.length} ingr. · P% {totalBakerPct.toFixed(0)}%
            </span>
          </div>

          <CardTitle className="mt-2 line-clamp-2 text-lg group-hover:text-primary transition-colors">
            <Link href={`/recipes/${recipe.id}`}>{recipe.name}</Link>
          </CardTitle>

          {recipe.description && (
            <p className="line-clamp-2 text-sm text-muted-foreground">
              {recipe.description}
            </p>
          )}
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          {/* Métricas clave de producción */}
          <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-border/80 bg-background/70 p-2.5">
            <div className="flex flex-col">
              <span className="flex items-center gap-1 text-[10px] leading-none text-muted-foreground">
                <Droplets className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                Hidrat.
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {hydration}%
              </span>
            </div>

            <div className="flex flex-col border-l border-border pl-2">
              <span className="flex items-center gap-1 text-[10px] leading-none text-muted-foreground">
                <Scale className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                Pieza
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {recipe.default_unit_weight} g
              </span>
            </div>

            <div
              className="flex flex-col border-l border-border pl-2"
              title={`Rendimiento por 1 kg de harina: ${formatWeight(doughPerKgFlourGrams, "kg")} de masa (~${unitsPerKgFlour} piezas de ${recipe.default_unit_weight} g)`}
            >
              <span className="flex items-center gap-1 text-[10px] leading-none text-muted-foreground">
                <Package className="h-3 w-3 text-primary shrink-0" aria-hidden="true" />
                / 1 kg har.
              </span>
              <span className="mt-1 font-mono text-sm font-semibold tabular-nums">
                {unitsPerKgFlour} uds
              </span>
              <span className="font-mono text-[10px] leading-tight text-muted-foreground tabular-nums">
                {formatWeight(doughPerKgFlourGrams, "kg")}
              </span>
            </div>
          </div>

          {/* Etiquetas de método / prefermento (siempre presentes para simetría visual) */}
          <div className="flex flex-wrap gap-1.5 min-h-[24px]">
            {hasPreferment && recipe.preferment ? (
              <Badge variant="amber" className="text-[11px]">
                <FlaskConical className="h-3 w-3" aria-hidden="true" />
                {PREFERMENT_TYPE_LABELS[recipe.preferment.type]}
              </Badge>
            ) : (
              <Badge variant="secondary" className="text-[11px]">
                {directMethod.enriched ? (
                  <Sparkles className="h-3 w-3 text-primary" aria-hidden="true" />
                ) : (
                  <Clock className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                )}
                {directMethod.label}
              </Badge>
            )}

            {multiFlour && (
              <Badge variant="outline" className="text-[11px] bg-card">
                <Wheat className="h-3 w-3 text-primary" aria-hidden="true" />
                Múltiples Harinas
              </Badge>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex items-center justify-between gap-2 border-t border-border/70 pt-3">
          <Button size="sm" asChild className="flex-1">
            <Link
              href={`/recipes/${recipe.id}`}
              aria-label={`Abrir calculadora para ${recipe.name}`}
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calcular
            </Link>
          </Button>

          <div className="flex items-center gap-0.5" role="group" aria-label={`Acciones para ${recipe.name}`}>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setPublishOpen(true)}
              disabled={busy}
              title={`Compartir "${recipe.name}" en el Gremio Panadero`}
              aria-label={`Compartir ${recipe.name} en el Gremio Panadero`}
              className="h-9 w-9 text-muted-foreground hover:bg-primary/10 hover:text-primary"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Compartir {recipe.name} en el Gremio</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              asChild
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              <Link
                href={`/recipes/${recipe.id}/edit`}
                title={`Editar fórmula: ${recipe.name}`}
                aria-label={`Editar fórmula ${recipe.name}`}
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only">Editar {recipe.name}</span>
              </Link>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleDuplicate}
              disabled={busy}
              title={`Duplicar fórmula: ${recipe.name}`}
              aria-label={`Duplicar fórmula ${recipe.name}`}
              className="h-9 w-9 text-muted-foreground hover:text-foreground"
            >
              <Copy className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Duplicar {recipe.name}</span>
            </Button>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setConfirmOpen(true)}
              disabled={busy}
              title={`Eliminar fórmula: ${recipe.name} (requiere confirmación)`}
              aria-label={`Eliminar fórmula ${recipe.name}`}
              className="h-9 w-9 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span className="sr-only">Eliminar {recipe.name}</span>
            </Button>
          </div>
        </CardFooter>
      </Card>

      <PublishRecipeDialog
        recipe={recipe}
        open={publishOpen}
        onOpenChange={setPublishOpen}
      />

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar esta receta?</DialogTitle>
            <DialogDescription>
              Vas a eliminar <strong>{recipe.name}</strong> y todos sus
              ingredientes. Esta acción no se puede deshacer.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={busy}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={busy}
            >
              {busy ? "Eliminando..." : "Sí, eliminar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
