"use client";

import { createClient } from "@/lib/supabase/client";
import { STARTER_RECIPES } from "@/lib/starter-recipes";
import type { Recipe, RecipeIngredient, RecipePreferment } from "@/types/recipe";

export type SaveRecipePayload = {
  name: string;
  description?: string | null;
  category: string;
  default_unit_weight: number;
  default_waste_pct: number;
  notes?: string | null;
  ingredients: Omit<RecipeIngredient, "id" | "recipe_id">[];
  preferment?: Omit<RecipePreferment, "id" | "recipe_id"> | null;
};

/**
 * Obtiene todas las recetas del usuario autenticado en Supabase.
 * Si el usuario tiene 0 recetas, siembra automáticamente las 4 recetas base (onboarding idempotente).
 */
export async function fetchRecipes(): Promise<Recipe[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para ver tus recetas.");
  }

  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
      *,
      recipe_ingredients (*),
      recipe_preferments (*)
    `
    )
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`No se pudieron cargar las recetas: ${error.message}`);
  }

  // Onboarding idempotente: si el usuario no tiene recetas aún, insertar las 4 recetas base
  if (!data || data.length === 0) {
    await seedStarterRecipesInSupabase(user.id);
    const { data: seededData, error: seededError } = await supabase
      .from("recipes")
      .select(
        `
        *,
        recipe_ingredients (*),
        recipe_preferments (*)
      `
      )
      .order("created_at", { ascending: false });

    if (seededError) {
      throw new Error(`Error al cargar recetas base: ${seededError.message}`);
    }
    return (seededData ?? []).map(normalizeSupabaseRecipe);
  }

  return data.map(normalizeSupabaseRecipe);
}

export async function fetchRecipeById(id: string): Promise<Recipe | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("recipes")
    .select(
      `
      *,
      recipe_ingredients (*),
      recipe_preferments (*)
    `
    )
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cargar la receta: ${error.message}`);
  }

  return data ? normalizeSupabaseRecipe(data) : null;
}

export async function createRecipe(payload: SaveRecipePayload): Promise<Recipe> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para crear una receta.");
  }

  const { data: recipeRow, error: recipeError } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      name: payload.name,
      description: payload.description ?? null,
      category: payload.category,
      default_unit_weight: payload.default_unit_weight,
      default_waste_pct: payload.default_waste_pct,
      notes: payload.notes ?? null,
      is_starter_template: false,
    })
    .select()
    .single();

  if (recipeError || !recipeRow) {
    throw new Error(
      `No se pudo guardar la receta: ${recipeError?.message ?? "Error desconocido"}`
    );
  }

  const ingredientRows = payload.ingredients.map((ing, idx) => ({
    recipe_id: recipeRow.id,
    name: ing.name,
    category: ing.category,
    percentage: ing.percentage,
    sort_order: idx,
  }));

  const { error: ingError } = await supabase
    .from("recipe_ingredients")
    .insert(ingredientRows);

  if (ingError) {
    await supabase.from("recipes").delete().eq("id", recipeRow.id);
    throw new Error(`Error al guardar los ingredientes: ${ingError.message}`);
  }

  if (payload.preferment) {
    const { error: prefError } = await supabase
      .from("recipe_preferments")
      .insert({
        recipe_id: recipeRow.id,
        name: payload.preferment.name,
        type: payload.preferment.type,
        flour_percentage: payload.preferment.flour_percentage,
        hydration_percentage: payload.preferment.hydration_percentage,
        yeast_percentage: payload.preferment.yeast_percentage,
        target_flour_name: payload.preferment.target_flour_name ?? null,
        fermentation_notes: payload.preferment.fermentation_notes ?? null,
      });

    if (prefError) {
      throw new Error(`Error al guardar el prefermento: ${prefError.message}`);
    }
  }

  const created = await fetchRecipeById(recipeRow.id);
  if (!created) throw new Error("Receta creada pero no se pudo recuperar.");
  return created;
}

export async function updateRecipe(
  id: string,
  payload: SaveRecipePayload
): Promise<Recipe> {
  const supabase = createClient();

  const { error: recipeError } = await supabase
    .from("recipes")
    .update({
      name: payload.name,
      description: payload.description ?? null,
      category: payload.category,
      default_unit_weight: payload.default_unit_weight,
      default_waste_pct: payload.default_waste_pct,
      notes: payload.notes ?? null,
    })
    .eq("id", id);

  if (recipeError) {
    throw new Error(`No se pudo actualizar la receta: ${recipeError.message}`);
  }

  // Reemplazar ingredientes
  const { error: delIngError } = await supabase
    .from("recipe_ingredients")
    .delete()
    .eq("recipe_id", id);

  if (delIngError) {
    throw new Error(`Error al actualizar ingredientes: ${delIngError.message}`);
  }

  const { error: insIngError } = await supabase
    .from("recipe_ingredients")
    .insert(
      payload.ingredients.map((ing, idx) => ({
        recipe_id: id,
        name: ing.name,
        category: ing.category,
        percentage: ing.percentage,
        sort_order: idx,
      }))
    );

  if (insIngError) {
    throw new Error(`Error al guardar ingredientes: ${insIngError.message}`);
  }

  // Reemplazar prefermento
  await supabase.from("recipe_preferments").delete().eq("recipe_id", id);

  if (payload.preferment) {
    const { error: prefError } = await supabase
      .from("recipe_preferments")
      .insert({
        recipe_id: id,
        name: payload.preferment.name,
        type: payload.preferment.type,
        flour_percentage: payload.preferment.flour_percentage,
        hydration_percentage: payload.preferment.hydration_percentage,
        yeast_percentage: payload.preferment.yeast_percentage,
        target_flour_name: payload.preferment.target_flour_name ?? null,
        fermentation_notes: payload.preferment.fermentation_notes ?? null,
      });

    if (prefError) {
      throw new Error(`Error al guardar prefermento: ${prefError.message}`);
    }
  }

  const updated = await fetchRecipeById(id);
  if (!updated) throw new Error("Receta actualizada pero no se pudo recuperar.");
  return updated;
}

export async function duplicateRecipe(recipe: Recipe): Promise<Recipe> {
  return createRecipe({
    name: `${recipe.name} (Copia)`,
    description: recipe.description,
    category: recipe.category,
    default_unit_weight: recipe.default_unit_weight,
    default_waste_pct: recipe.default_waste_pct,
    notes: recipe.notes,
    ingredients: recipe.ingredients.map((ing, idx) => ({
      name: ing.name,
      category: ing.category,
      percentage: ing.percentage,
      sort_order: idx,
    })),
    preferment: recipe.preferment
      ? {
          name: recipe.preferment.name,
          type: recipe.preferment.type,
          flour_percentage: recipe.preferment.flour_percentage,
          hydration_percentage: recipe.preferment.hydration_percentage,
          yeast_percentage: recipe.preferment.yeast_percentage,
          target_flour_name: recipe.preferment.target_flour_name,
          fermentation_notes: recipe.preferment.fermentation_notes,
        }
      : null,
  });
}

export async function deleteRecipe(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase.from("recipes").delete().eq("id", id);
  if (error) {
    throw new Error(`No se pudo eliminar la receta: ${error.message}`);
  }
}

async function seedStarterRecipesInSupabase(userId: string): Promise<void> {
  const supabase = createClient();
  for (const starter of STARTER_RECIPES) {
    const { data: row, error } = await supabase
      .from("recipes")
      .insert({
        user_id: userId,
        name: starter.name,
        description: starter.description,
        category: starter.category,
        default_unit_weight: starter.default_unit_weight,
        default_waste_pct: starter.default_waste_pct,
        notes: starter.notes,
        is_starter_template: true,
      })
      .select()
      .single();

    if (error || !row) continue;

    await supabase.from("recipe_ingredients").insert(
      starter.ingredients.map((ing, idx) => ({
        recipe_id: row.id,
        name: ing.name,
        category: ing.category,
        percentage: ing.percentage,
        sort_order: idx,
      }))
    );

    if (starter.preferment) {
      await supabase.from("recipe_preferments").insert({
        recipe_id: row.id,
        name: starter.preferment.name,
        type: starter.preferment.type,
        flour_percentage: starter.preferment.flour_percentage,
        hydration_percentage: starter.preferment.hydration_percentage,
        yeast_percentage: starter.preferment.yeast_percentage,
        target_flour_name: starter.preferment.target_flour_name ?? null,
        fermentation_notes: starter.preferment.fermentation_notes ?? null,
      });
    }
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeSupabaseRecipe(row: any): Recipe {
  const rawIngredients = Array.isArray(row.recipe_ingredients)
    ? row.recipe_ingredients
    : [];
  const rawPref = Array.isArray(row.recipe_preferments)
    ? row.recipe_preferments[0] ?? null
    : row.recipe_preferments ?? null;

  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    description: row.description,
    category: row.category ?? "General",
    default_unit_weight: Number(row.default_unit_weight ?? 80),
    default_waste_pct: Number(row.default_waste_pct ?? 2),
    notes: row.notes,
    is_starter_template: Boolean(row.is_starter_template),
    cloned_from_guild_id: row.cloned_from_guild_id ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    ingredients: rawIngredients
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((ing: any) => ({
        id: ing.id,
        recipe_id: ing.recipe_id,
        name: ing.name,
        category: ing.category,
        percentage: Number(ing.percentage),
        sort_order: Number(ing.sort_order ?? 0),
      }))
      .sort(
        (a: RecipeIngredient, b: RecipeIngredient) => a.sort_order - b.sort_order
      ),
    preferment: rawPref
      ? {
          id: rawPref.id,
          recipe_id: rawPref.recipe_id,
          name: rawPref.name,
          type: rawPref.type,
          flour_percentage: Number(rawPref.flour_percentage),
          hydration_percentage: Number(rawPref.hydration_percentage),
          yeast_percentage: Number(rawPref.yeast_percentage),
          target_flour_name: rawPref.target_flour_name,
          fermentation_notes: rawPref.fermentation_notes,
        }
      : null,
  };
}
