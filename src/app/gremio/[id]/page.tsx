"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  BookPlus,
  Check,
  CheckCircle2,
  FlaskConical,
  Loader2,
  ThumbsDown,
  ThumbsUp,
  User,
  Wheat,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { BakerCalculator } from "@/components/recipes/baker-calculator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  cloneGuildRecipeToMyBook,
  fetchGuildRecipeById,
  guildRecipeToCalculatorRecipe,
  toggleGuildRecipeVote,
} from "@/lib/guild-service";
import { hasMultipleFlours } from "@/lib/baker-math";
import { PREFERMENT_TYPE_LABELS } from "@/types/recipe";
import type { GuildRecipe, VoteType } from "@/types/guild";
import { cn } from "@/lib/utils";

export default function GuildRecipeCalculatorPage() {
  const params = useParams<{ id: string }>();
  const guildRecipeId = params.id;

  const [recipe, setRecipe] = useState<GuildRecipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [voting, setVoting] = useState<VoteType | null>(null);
  const [cloning, setCloning] = useState(false);
  const [clonedRecipeId, setClonedRecipeId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchGuildRecipeById(guildRecipeId);
        if (active) {
          if (!res.recipe) {
            setError("No encontramos esta fórmula en el Gremio Panadero.");
          } else {
            setRecipe(res.recipe);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Error al cargar la fórmula comunitaria."
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [guildRecipeId]);

  async function handleVote(voteType: VoteType) {
    if (!recipe || voting) return;
    setVoting(voteType);
    try {
      const updated = await toggleGuildRecipeVote(
        recipe.id,
        voteType,
        recipe.userVote
      );
      setRecipe((prev) =>
        prev
          ? {
              ...prev,
              userVote: updated.userVote,
              likes_count: updated.likes_count,
              dislikes_count: updated.dislikes_count,
            }
          : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo registrar tu voto."
      );
    } finally {
      setVoting(null);
    }
  }

  async function handleClone() {
    if (!recipe || cloning) return;
    setCloning(true);
    try {
      const { newRecipeId } = await cloneGuildRecipeToMyBook(recipe);
      setClonedRecipeId(newRecipeId);
      setRecipe((prev) =>
        prev ? { ...prev, clones_count: prev.clones_count + 1 } : null
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo clonar la receta."
      );
    } finally {
      setCloning(false);
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-6 pb-16 sm:px-6 sm:py-8">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href="/gremio">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Gremio Panadero
            </Link>
          </Button>

          {recipe && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleVote("like")}
                disabled={voting !== null}
                aria-pressed={recipe.userVote === "like"}
                aria-label={`Me gusta (${recipe.likes_count})`}
                title="Me gusta"
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer",
                  recipe.userVote === "like"
                    ? "border-success/40 bg-success/10 text-success"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/70"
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
                aria-label={`No me gusta (${recipe.dislikes_count})`}
                title="No me gusta"
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors cursor-pointer",
                  recipe.userVote === "dislike"
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border bg-card text-muted-foreground hover:bg-secondary/70"
                )}
              >
                <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-mono tabular-nums">
                  {recipe.dislikes_count}
                </span>
              </button>

              <Button
                size="sm"
                variant={clonedRecipeId ? "success" : "default"}
                onClick={handleClone}
                disabled={cloning}
                aria-label={`Clonar ${recipe.name} a mi Recetario`}
              >
                {cloning ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : clonedRecipeId ? (
                  <Check className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <BookPlus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{clonedRecipeId ? "Clonada" : "Clonar a mi Recetario"}</span>
              </Button>
            </div>
          )}
        </div>

        {clonedRecipeId && (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/8 px-4 py-3 text-sm text-success">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Copia guardada en tu Recetario personal.
            </span>
            <Button size="sm" variant="success" asChild>
              <Link href={`/recipes/${clonedRecipeId}`}>
                Abrir y editar mi copia
              </Link>
            </Button>
          </div>
        )}

        {loading ? (
          <div className="space-y-4">
            <div className="h-10 w-3/4 animate-pulse rounded-lg bg-secondary" />
            <div className="h-48 animate-pulse rounded-xl border border-border bg-card" />
            <div className="h-72 animate-pulse rounded-xl border border-border bg-card" />
          </div>
        ) : error || !recipe ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/8 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-destructive" />
            <p className="mt-3 font-medium text-destructive">
              {error ?? "Fórmula no encontrada"}
            </p>
            <Button variant="outline" asChild className="mt-4">
              <Link href="/gremio">Volver al Gremio Panadero</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-6 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{recipe.category || "General"}</Badge>
                {hasMultipleFlours(recipe.ingredients) && (
                  <Badge variant="outline" className="bg-card">
                    <Wheat className="h-3 w-3 text-primary" aria-hidden="true" />
                    Múltiples Harinas
                  </Badge>
                )}
                {recipe.preferment && (
                  <Badge variant="amber">
                    <FlaskConical className="h-3 w-3" aria-hidden="true" />
                    {PREFERMENT_TYPE_LABELS[recipe.preferment.type]}
                  </Badge>
                )}
                <Link
                  href={`/gremio?autor=${encodeURIComponent(recipe.author_name)}`}
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                >
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                  Por {recipe.author_name}
                </Link>
              </div>

              <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                {recipe.name}
              </h1>

              {(recipe.author_note || recipe.description) && (
                <p className="text-sm text-muted-foreground">
                  {recipe.author_note || recipe.description}
                </p>
              )}
            </div>

            <BakerCalculator recipe={guildRecipeToCalculatorRecipe(recipe)} />
          </>
        )}
      </main>
    </div>
  );
}

