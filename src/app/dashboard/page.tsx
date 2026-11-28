"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertCircle, BookOpen, Plus, Search, X } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { RecipeCard } from "@/components/recipes/recipe-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  deleteRecipe,
  duplicateRecipe,
  fetchRecipes,
} from "@/lib/recipes-service";
import type { Recipe } from "@/types/recipe";

export default function DashboardPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("Todas");

  async function loadRecipes() {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchRecipes();
      setRecipes(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo cargar tu libro de recetas."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRecipes();
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>();
    recipes.forEach((r) => set.add(r.category || "General"));
    return ["Todas", ...Array.from(set).sort()];
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return recipes.filter((r) => {
      const matchesCategory =
        selectedCategory === "Todas" ||
        (r.category || "General") === selectedCategory;
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.description ?? "").toLowerCase().includes(q);
      return matchesCategory && matchesQuery;
    });
  }, [recipes, search, selectedCategory]);

  async function handleDuplicate(recipe: Recipe) {
    try {
      const created = await duplicateRecipe(recipe);
      setRecipes((prev) => [created, ...prev]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo duplicar la receta."
      );
    }
  }

  async function handleDelete(id: string) {
    try {
      await deleteRecipe(id);
      setRecipes((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo eliminar la receta."
      );
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        {/* Encabezado */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              Libro de Recetas
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Elige una fórmula para escalarla en la calculadora o crea una
              nueva.
            </p>
          </div>

          <Button asChild size="default" className="w-full sm:w-auto">
            <Link href="/recipes/new">
              <Plus className="h-4 w-4" />
              Nueva fórmula
            </Link>
          </Button>
        </div>

        {/* Barra de búsqueda y filtros */}
        <div className="mt-6 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por nombre o descripción..."
              className="pl-9 pr-9 h-11 bg-card"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {categories.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => {
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground shadow-2xs"
                        : "border border-border bg-card text-muted-foreground hover:bg-secondary/70 hover:text-foreground"
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Error */}
        {error && (
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Contenido */}
        {loading ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="h-60 animate-pulse rounded-xl border border-border bg-card/70"
              />
            ))}
          </div>
        ) : filteredRecipes.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <BookOpen className="h-6 w-6" />
            </div>
            <h2 className="mt-4 font-serif text-lg font-semibold">
              {recipes.length === 0
                ? "Tu recetario está vacío"
                : "No hay recetas que coincidan"}
            </h2>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">
              {recipes.length === 0
                ? "Crea tu primera fórmula panadera en gramos o en porcentajes."
                : "Prueba con otro término de búsqueda o cambia el filtro de categoría."}
            </p>
            <div className="mt-5 flex gap-2">
              {recipes.length > 0 ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearch("");
                    setSelectedCategory("Todas");
                  }}
                >
                  Limpiar filtros
                </Button>
              ) : (
                <Button asChild>
                  <Link href="/recipes/new">
                    <Plus className="h-4 w-4" />
                    Crear primera receta
                  </Link>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRecipes.map((recipe) => (
              <RecipeCard
                key={recipe.id}
                recipe={recipe}
                onDuplicate={handleDuplicate}
                onDelete={handleDelete}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

