"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AlertCircle, ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { Button } from "@/components/ui/button";
import { fetchRecipeById, updateRecipe } from "@/lib/recipes-service";
import type { Recipe } from "@/types/recipe";

export default function EditRecipePage() {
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
            setError("No encontramos esta receta.");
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

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
          <Link href={recipe ? `/recipes/${recipe.id}` : "/dashboard"}>
            <ArrowLeft className="h-4 w-4" />
            Volver
          </Link>
        </Button>

        {loading ? (
          <div className="space-y-4">
            <div className="h-10 w-2/3 animate-pulse rounded-lg bg-secondary" />
            <div className="h-64 animate-pulse rounded-xl bg-card border border-border" />
          </div>
        ) : error || !recipe ? (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error ?? "Receta no encontrada."}</span>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
                Editar Fórmula
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Modifica ingredientes, porcentajes o prefermento de{" "}
                <strong>{recipe.name}</strong>.
              </p>
            </div>

            <RecipeForm
              initialRecipe={recipe}
              onSubmitRecipe={(payload) => updateRecipe(recipe.id, payload)}
              submitLabel="Guardar cambios"
            />
          </>
        )}
      </main>
    </div>
  );
}

