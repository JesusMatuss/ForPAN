"use client";

import { useState } from "react";
import Link from "next/link";
import {
  BookPlus,
  Calculator,
  Check,
  Clock,
  Droplets,
  FlaskConical,
  Loader2,
  Package,
  Scale,
  Sparkles,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  User,
  Wheat,
} from "lucide-react";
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
import { PREFERMENT_TYPE_LABELS } from "@/types/recipe";
import type { GuildRecipe, VoteType } from "@/types/guild";
import { cn } from "@/lib/utils";

interface GuildRecipeCardProps {
  recipe: GuildRecipe;
  isOwnRecipe?: boolean;
  onVote: (recipeId: string, voteType: VoteType) => Promise<void>;
  onClone: (recipe: GuildRecipe) => Promise<void>;
  onFilterAuthor?: (authorName: string) => void;
  onDelete?: (recipeId: string) => Promise<void>;
}

function getDirectMethodLabel(recipe: GuildRecipe): {
  label: string;
  enriched: boolean;
} {
  const enrichmentPct = recipe.ingredients
    .filter((i) => i.category === "fat" || i.category === "sugar")
    .reduce((acc, i) => acc + Number(i.percentage || 0), 0);

  if (
    enrichmentPct >= 15 ||
    recipe.category === "Dulce" ||
    recipe.category === "Bollería"
  ) {
    return { label: "Masa enriquecida", enriched: true };
  }
  return { label: "Masa directa", enriched: false };
}

export function GuildRecipeCard({
  recipe,
  isOwnRecipe = false,
  onVote,
  onClone,
  onFilterAuthor,
  onDelete,
}: GuildRecipeCardProps) {
  const [voting, setVoting] = useState<VoteType | null>(null);
  const [cloning, setCloning] = useState(false);
  const [cloned, setCloned] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const hydration = getGlobalHydration(recipe.ingredients);
  const totalBakerPct = getTotalBakerPercentage(recipe.ingredients);
  const multiFlour = hasMultipleFlours(recipe.ingredients);
  const hasPreferment = Boolean(recipe.preferment);
  const directMethod = getDirectMethodLabel(recipe);

  const doughPerKgFlourGrams = Math.round((1000 * totalBakerPct) / 100);
  const unitsPerKgFlour =
    recipe.default_unit_weight > 0
      ? Math.floor(doughPerKgFlourGrams / recipe.default_unit_weight)
      : 0;

  async function handleVote(voteType: VoteType) {
    if (voting) return;
    setVoting(voteType);
    try {
      await onVote(recipe.id, voteType);
    } finally {
      setVoting(null);
    }
  }

  async function handleClone() {
    if (cloning) return;
    setCloning(true);
    try {
      await onClone(recipe);
      setCloned(true);
      setTimeout(() => setCloned(false), 3000);
    } finally {
      setCloning(false);
    }
  }

  async function handleConfirmDelete() {
    if (!onDelete) return;
    setDeleting(true);
    try {
      await onDelete(recipe.id);
      setConfirmDeleteOpen(false);
    } finally {
      setDeleting(false);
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
            <Link href={`/gremio/${recipe.id}`}>{recipe.name}</Link>
          </CardTitle>

          {/* Autoría con filtro rápido */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {onFilterAuthor ? (
              <button
                type="button"
                onClick={() => onFilterAuthor(recipe.author_name)}
                title={`Filtrar recetas publicadas por ${recipe.author_name}`}
                aria-label={`Filtrar por autor ${recipe.author_name}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline cursor-pointer truncate"
              >
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{recipe.author_name}</span>
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground truncate">
                <User className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">{recipe.author_name}</span>
              </span>
            )}

            {isOwnRecipe && onDelete && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                title={`Retirar "${recipe.name}" del Gremio`}
                aria-label={`Retirar ${recipe.name} del Gremio`}
                className="rounded-md p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>

          {(recipe.author_note || recipe.description) && (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground pt-1">
              {recipe.author_note || recipe.description}
            </p>
          )}
        </CardHeader>

        <CardContent className="space-y-3 pb-4">
          {/* Métricas técnicas idénticas a ForPan */}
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

          {/* Etiquetas de método / prefermento */}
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

          {/* Barra de votación comunitaria */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-1.5" role="group" aria-label={`Votar por ${recipe.name}`}>
              <button
                type="button"
                onClick={() => handleVote("like")}
                disabled={voting !== null}
                aria-pressed={recipe.userVote === "like"}
                aria-label={`Me gusta para ${recipe.name} (${recipe.likes_count})`}
                title={
                  recipe.userVote === "like"
                    ? "Quitar Me gusta"
                    : "Dar Me gusta a esta fórmula"
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
                  recipe.userVote === "like"
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                )}
              >
                <ThumbsUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono tabular-nums">{recipe.likes_count}</span>
              </button>

              <button
                type="button"
                onClick={() => handleVote("dislike")}
                disabled={voting !== null}
                aria-pressed={recipe.userVote === "dislike"}
                aria-label={`No me gusta para ${recipe.name} (${recipe.dislikes_count})`}
                title={
                  recipe.userVote === "dislike"
                    ? "Quitar No me gusta"
                    : "Marcar No me gusta"
                }
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-60",
                  recipe.userVote === "dislike"
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                )}
              >
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {recipe.dislikes_count}
                </span>
              </button>
            </div>

            {recipe.clones_count > 0 && (
              <span
                className="text-[11px] font-mono text-muted-foreground tabular-nums"
                title={`Clonada ${recipe.clones_count} veces por panaderos del Gremio`}
              >
                {recipe.clones_count} clon{recipe.clones_count === 1 ? "" : "es"}
              </span>
            )}
          </div>
        </CardContent>

        <CardFooter className="flex items-center gap-2 border-t border-border/70 pt-3">
          <Button size="sm" asChild className="flex-1">
            <Link
              href={`/gremio/${recipe.id}`}
              aria-label={`Calcular y escalar ${recipe.name}`}
            >
              <Calculator className="h-4 w-4" aria-hidden="true" />
              Calcular
            </Link>
          </Button>

          <Button
            size="sm"
            variant={cloned ? "success" : "outline"}
            onClick={handleClone}
            disabled={cloning}
            title={`Clonar "${recipe.name}" a mi Recetario personal`}
            aria-label={`Clonar ${recipe.name} a mi Recetario`}
            className="flex-1"
          >
            {cloning ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : cloned ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <BookPlus className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{cloned ? "Clonada" : "Clonar"}</span>
          </Button>
        </CardFooter>
      </Card>

      <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Retirar receta del Gremio?</DialogTitle>
            <DialogDescription>
              Vas a retirar <strong>{recipe.name}</strong> de la comunidad. Tu
              copia privada en el Recetario no se verá afectada.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmDeleteOpen(false)}
              disabled={deleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={deleting}
            >
              {deleting ? "Retirando..." : "Sí, retirar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

