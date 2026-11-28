"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Flame,
  Search,
  User,
  Users,
  X,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { GuildRecipeCard } from "@/components/guild/guild-recipe-card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  cloneGuildRecipeToMyBook,
  deleteGuildRecipe,
  fetchGuildRecipes,
  toggleGuildRecipeVote,
} from "@/lib/guild-service";
import type { GuildRecipe, GuildSortOption, VoteType } from "@/types/guild";

const BASE_CATEGORIES = ["Todas", "Artesanal", "Dulce", "Molde", "Salado"];

function GremioContent() {
  const searchParams = useSearchParams();
  const initialAuthor = searchParams.get("autor") ?? "";

  const [recipes, setRecipes] = useState<GuildRecipe[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [selectedAuthor, setSelectedAuthor] = useState(initialAuthor);
  const [sortBy, setSortBy] = useState<GuildSortOption>("most_voted");
  const [cloneBanner, setCloneBanner] = useState<{
    recipeName: string;
    newRecipeId: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchGuildRecipes();
        if (active) {
          setRecipes(res.recipes);
          setCurrentUserId(res.currentUserId);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudieron cargar las recetas del Gremio."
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
  }, []);

  const categories = useMemo(() => {
    const set = new Set<string>(BASE_CATEGORIES);
    recipes.forEach((r) => {
      if (r.category) set.add(r.category);
    });
    return Array.from(set);
  }, [recipes]);

  const filteredRecipes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = recipes.filter((r) => {
      const matchesCategory =
        selectedCategory === "Todas" ||
        (r.category || "General") === selectedCategory;
      const matchesAuthor =
        !selectedAuthor ||
        r.author_name.toLowerCase() === selectedAuthor.toLowerCase();
      const matchesQuery =
        !q ||
        r.name.toLowerCase().includes(q) ||
        (r.description ?? "").toLowerCase().includes(q) ||
        (r.author_note ?? "").toLowerCase().includes(q) ||
        r.author_name.toLowerCase().includes(q);
      return matchesCategory && matchesAuthor && matchesQuery;
    });

    return [...list].sort((a, b) => {
      if (sortBy === "most_voted") {
        const scoreA = a.likes_count - a.dislikes_count;
        const scoreB = b.likes_count - b.dislikes_count;
        if (scoreB !== scoreA) return scoreB - scoreA;
        if (b.likes_count !== a.likes_count) return b.likes_count - a.likes_count;
      }
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }, [recipes, search, selectedCategory, selectedAuthor, sortBy]);

  async function handleVote(recipeId: string, voteType: VoteType) {
    const target = recipes.find((r) => r.id === recipeId);
    if (!target) return;

    setError(null);
    try {
      const updated = await toggleGuildRecipeVote(
        recipeId,
        voteType,
        target.userVote
      );
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === recipeId
            ? {
                ...r,
                userVote: updated.userVote,
                likes_count: updated.likes_count,
                dislikes_count: updated.dislikes_count,
              }
            : r
        )
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo registrar tu voto."
      );
    }
  }

  async function handleClone(recipe: GuildRecipe) {
    setError(null);
    try {
      const { newRecipeId } = await cloneGuildRecipeToMyBook(recipe);
      setRecipes((prev) =>
        prev.map((r) =>
          r.id === recipe.id ? { ...r, clones_count: r.clones_count + 1 } : r
        )
      );
      setCloneBanner({ recipeName: recipe.name, newRecipeId });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo clonar la receta."
      );
    }
  }

  async function handleDelete(recipeId: string) {
    setError(null);
    try {
      await deleteGuildRecipe(recipeId);
      setRecipes((prev) => prev.filter((r) => r.id !== recipeId));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo retirar la receta del Gremio."
      );
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      {/* Encabezado */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-primary" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-wider text-primary">
              Comunidad ForPan
            </span>
          </div>
          <h1 className="mt-1 font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            Gremio Panadero
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Explora fórmulas reales compartidas por otros panaderos, escálalas
            al instante o clónalas a tu recetario.
          </p>
        </div>

        <Button variant="outline" asChild className="w-full sm:w-auto">
          <Link href="/dashboard">Compartir desde mi Recetario</Link>
        </Button>
      </div>

      {/* Notificación de clonado exitoso */}
      {cloneBanner && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/30 bg-success/8 px-4 py-3 text-sm text-success">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>{cloneBanner.recipeName}</strong> se clonó en tu
              Recetario.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="success" asChild>
              <Link href={`/recipes/${cloneBanner.newRecipeId}`}>
                Abrir copia
              </Link>
            </Button>
            <button
              type="button"
              onClick={() => setCloneBanner(null)}
              aria-label="Cerrar aviso"
              className="p-1 text-success/80 hover:text-success cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Buscador, orden y filtros */}
      <div className="mt-6 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Buscar por fórmula, descripción o panadero..."
              className="h-11 bg-card pl-9 pr-9"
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

          {/* Ordenar por */}
          <div
            className="inline-flex h-11 shrink-0 items-center rounded-lg border border-border bg-card p-1"
            role="group"
            aria-label="Ordenar recetas del Gremio"
          >
            <button
              type="button"
              onClick={() => setSortBy("most_voted")}
              aria-pressed={sortBy === "most_voted"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sortBy === "most_voted"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Más votadas
            </button>
            <button
              type="button"
              onClick={() => setSortBy("recent")}
              aria-pressed={sortBy === "recent"}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                sortBy === "recent"
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Recientes
            </button>
          </div>
        </div>

        {/* Categorías y filtro de autor activo */}
        <div className="flex flex-wrap items-center gap-2">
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

          {selectedAuthor && (
            <Badge variant="amber" className="gap-1.5 pl-2.5 pr-1.5 py-1">
              <User className="h-3 w-3" aria-hidden="true" />
              <span>Autor: {selectedAuthor}</span>
              <button
                type="button"
                onClick={() => setSelectedAuthor("")}
                aria-label="Quitar filtro de autor"
                title="Quitar filtro de autor"
                className="rounded-full p-0.5 hover:bg-amber-200/80 cursor-pointer"
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Listado */}
      {loading ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-72 animate-pulse rounded-xl border border-border bg-card/70"
            />
          ))}
        </div>
      ) : filteredRecipes.length === 0 ? (
        <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Users className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-serif text-lg font-semibold">
            {recipes.length === 0
              ? "Aún no hay fórmulas en el Gremio"
              : "No hay fórmulas que coincidan"}
          </h2>
          <p className="mt-1 max-w-md text-sm text-muted-foreground">
            {recipes.length === 0
              ? "Sé el primero en compartir una fórmula desde tu Recetario usando el botón de compartir."
              : "Prueba cambiando el buscador, la categoría o quitando el filtro de autor."}
          </p>
          <div className="mt-5 flex gap-2">
            {recipes.length > 0 ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearch("");
                  setSelectedCategory("Todas");
                  setSelectedAuthor("");
                }}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Button asChild>
                <Link href="/dashboard">Ir a mi Recetario</Link>
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRecipes.map((recipe) => (
            <GuildRecipeCard
              key={recipe.id}
              recipe={recipe}
              isOwnRecipe={recipe.author_id === currentUserId}
              onVote={handleVote}
              onClone={handleClone}
              onFilterAuthor={(author) => setSelectedAuthor(author)}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </main>
  );
}

export default function GremioPage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
            <div className="h-10 w-64 animate-pulse rounded-lg bg-secondary" />
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className="h-72 animate-pulse rounded-xl border border-border bg-card/70"
                />
              ))}
            </div>
          </div>
        }
      >
        <GremioContent />
      </Suspense>
    </div>
  );
}

