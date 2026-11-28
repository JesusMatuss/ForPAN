"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  Edit3,
  FlaskConical,
  Wheat,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { BakerCalculator } from "@/components/recipes/baker-calculator";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { fetchRecipeById } from "@/lib/recipes-service";
import { hasMultipleFlours } from "@/lib/baker-math";
import { PREFERMENT_TYPE_LABELS, type Recipe } from "@/types/recipe";

export default function RecipeCalculatorPage() {
  const params = useParams<{ id: string }>();
  const recipeId = params.id;

  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchRecipeById(recipeId);
        if (active) {
          if (!data) {
            setError("No encontramos esta receta en tu recetario.");
          } else {
            setRecipe(data);
          }
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Error al cargar la receta."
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
  }, [recipeId]);

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-6 pb-16 sm:px-6 sm:py-8">
        <div className="mb-4 flex items-center justify-between gap-2">
          <Button variant="ghost" size="sm" asChild className="-ml-2">
            <Link href="/dashboard">
              <ArrowLeft className="h-4 w-4" />
              Recetario
            </Link>
          </Button>

          {recipe && (
            <Button variant="outline" size="sm" asChild>
              <Link href={`/recipes/${recipe.id}/edit`}>
                <Edit3 className="h-4 w-4" />
                Editar fórmula
              </Link>
            </Button>
          )}
        </div>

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
              {error ?? "Receta no encontrada"}
            </p>
            <Button variant="outline" asChild className="mt-4">
              <Link href="/dashboard">Volver al Libro de Recetas</Link>
            </Button>
          </div>
        ) : (
          <>
            <div className="mb-6 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">{recipe.category || "General"}</Badge>
                {hasMultipleFlours(recipe.ingredients) && (
                  <Badge variant="outline" className="bg-card">
                    <Wheat className="h-3 w-3 text-primary" />
                    Múltiples Harinas
                  </Badge>
                )}
                {recipe.preferment && (
                  <Badge variant="amber">
                    <FlaskConical className="h-3 w-3" />
                    {PREFERMENT_TYPE_LABELS[recipe.preferment.type]}
                  </Badge>
                )}
              </div>

              <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                {recipe.name}
              </h1>

              {recipe.description && (
                <p className="text-sm text-muted-foreground">
                  {recipe.description}
                </p>
              )}
            </div>

            <BakerCalculator recipe={recipe} />
          </>
        )}
      </main>
    </div>
  );
}

