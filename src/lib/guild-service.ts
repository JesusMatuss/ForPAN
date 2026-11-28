"use client";

import { createClient } from "@/lib/supabase/client";
import type {
  BakerProfile,
  GuildRecipe,
  SignatureMode,
  UpdateProfilePayload,
  VoteType,
} from "@/types/guild";
import type { Recipe, RecipeIngredient, RecipePreferment } from "@/types/recipe";

/**
 * Resuelve la firma pública que usará el panadero al publicar una receta.
 */
export function resolveAuthorSignature(
  profile: Pick<BakerProfile, "display_name" | "bakery_name" | "signature_mode" | "email">
): string {
  const bakery = profile.bakery_name?.trim();
  const display = profile.display_name?.trim();

  if (profile.signature_mode === "bakery_name" && bakery) {
    return bakery;
  }
  if (display) return display;
  if (bakery) return bakery;
  if (profile.email) return profile.email.split("@")[0];
  return "Panadero ForPan";
}

/**
 * Obtiene el perfil del usuario actual (creando un perfil por defecto en memoria si aún no existe fila).
 */
export async function fetchCurrentProfile(): Promise<BakerProfile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para ver tu perfil.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    throw new Error(`No se pudo cargar tu perfil: ${error.message}`);
  }

  const defaultName =
    user.user_metadata?.full_name ||
    user.email?.split("@")[0] ||
    "Panadero ForPan";

  if (!data) {
    return {
      id: user.id,
      email: user.email,
      display_name: defaultName,
      bakery_name: null,
      signature_mode: "display_name",
      specialty: null,
      city: null,
    };
  }

  return {
    id: data.id,
    email: user.email,
    display_name: data.display_name || defaultName,
    bakery_name: data.bakery_name ?? null,
    signature_mode: (data.signature_mode as SignatureMode) || "display_name",
    specialty: data.specialty ?? null,
    city: data.city ?? null,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

/**
 * Crea o actualiza el perfil del panadero autenticado.
 */
export async function upsertCurrentProfile(
  payload: UpdateProfilePayload
): Promise<BakerProfile> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para guardar tu perfil.");
  }

  const { data, error } = await supabase
    .from("profiles")
    .upsert(
      {
        id: user.id,
        display_name: payload.display_name.trim(),
        bakery_name: payload.bakery_name?.trim() || null,
        signature_mode: payload.signature_mode,
        specialty: payload.specialty?.trim() || null,
        city: payload.city?.trim() || null,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (error || !data) {
    throw new Error(
      `No se pudo guardar el perfil: ${error?.message ?? "Error desconocido"}`
    );
  }

  return {
    id: data.id,
    email: user.email,
    display_name: data.display_name,
    bakery_name: data.bakery_name ?? null,
    signature_mode: (data.signature_mode as SignatureMode) || "display_name",
    specialty: data.specialty ?? null,
    city: data.city ?? null,
    created_at: data.created_at,
    updated_at: data.updated_at,
  };
}

/**
 * Lista todas las recetas publicadas en el Gremio Panadero junto con el voto del usuario actual.
 */
export async function fetchGuildRecipes(): Promise<{
  recipes: GuildRecipe[];
  currentUserId: string;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para acceder al Gremio Panadero.");
  }

  const [recipesRes, votesRes] = await Promise.all([
    supabase
      .from("guild_recipes")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("guild_recipe_votes")
      .select("guild_recipe_id, vote_type")
      .eq("user_id", user.id),
  ]);

  if (recipesRes.error) {
    throw new Error(
      `No se pudieron cargar las recetas del Gremio: ${recipesRes.error.message}`
    );
  }

  const voteMap = new Map<string, VoteType>();
  if (!votesRes.error && votesRes.data) {
    for (const v of votesRes.data) {
      voteMap.set(v.guild_recipe_id, v.vote_type as VoteType);
    }
  }

  const recipes = (recipesRes.data ?? []).map((row) =>
    normalizeGuildRecipe(row, voteMap.get(row.id) ?? null)
  );

  return { recipes, currentUserId: user.id };
}

/**
 * Obtiene una receta comunitaria por su ID junto con el voto del usuario actual.
 */
export async function fetchGuildRecipeById(
  id: string
): Promise<{ recipe: GuildRecipe | null; currentUserId: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para ver esta fórmula.");
  }

  const [recipeRes, voteRes] = await Promise.all([
    supabase.from("guild_recipes").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("guild_recipe_votes")
      .select("vote_type")
      .eq("guild_recipe_id", id)
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  if (recipeRes.error) {
    throw new Error(
      `No se pudo cargar la receta comunitaria: ${recipeRes.error.message}`
    );
  }

  const userVote = (voteRes.data?.vote_type as VoteType | undefined) ?? null;

  return {
    recipe: recipeRes.data ? normalizeGuildRecipe(recipeRes.data, userVote) : null,
    currentUserId: user.id,
  };
}

/**
 * Publica un snapshot técnico de una receta del usuario en el Gremio Panadero.
 */
export async function publishRecipeToGuild(
  recipe: Recipe,
  options: {
    authorName: string;
    authorNote?: string;
  }
): Promise<GuildRecipe> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para compartir una receta.");
  }

  const ingredientsSnapshot: RecipeIngredient[] = recipe.ingredients.map(
    (ing, idx) => ({
      name: ing.name,
      category: ing.category,
      percentage: Number(ing.percentage),
      sort_order: ing.sort_order ?? idx,
    })
  );

  const prefermentSnapshot: RecipePreferment | null = recipe.preferment
    ? {
        name: recipe.preferment.name,
        type: recipe.preferment.type,
        flour_percentage: Number(recipe.preferment.flour_percentage),
        hydration_percentage: Number(recipe.preferment.hydration_percentage),
        yeast_percentage: Number(recipe.preferment.yeast_percentage),
        target_flour_name: recipe.preferment.target_flour_name ?? null,
        fermentation_notes: recipe.preferment.fermentation_notes ?? null,
      }
    : null;

  const { data, error } = await supabase
    .from("guild_recipes")
    .insert({
      author_id: user.id,
      source_recipe_id: recipe.id,
      author_name: options.authorName.trim() || "Panadero ForPan",
      author_note: options.authorNote?.trim() || null,
      name: recipe.name,
      description: recipe.description ?? null,
      category: recipe.category || "General",
      default_unit_weight: Number(recipe.default_unit_weight),
      default_waste_pct: Number(recipe.default_waste_pct),
      notes: recipe.notes ?? null,
      ingredients: ingredientsSnapshot,
      preferment: prefermentSnapshot,
    })
    .select()
    .single();

  if (error || !data) {
    throw new Error(
      `No se pudo publicar en el Gremio: ${error?.message ?? "Error desconocido"}`
    );
  }

  return normalizeGuildRecipe(data, null);
}

/**
 * Elimina una receta publicada por el propio autor en el Gremio.
 */
export async function deleteGuildRecipe(guildRecipeId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("guild_recipes")
    .delete()
    .eq("id", guildRecipeId);

  if (error) {
    throw new Error(`No se pudo retirar la receta del Gremio: ${error.message}`);
  }
}

/**
 * Registra, cambia o quita el voto del usuario actual sobre una receta comunitaria.
 * Evita duplicados gracias a la restricción UNIQUE (guild_recipe_id, user_id) y trigger de conteo.
 */
export async function toggleGuildRecipeVote(
  guildRecipeId: string,
  desiredVote: VoteType,
  currentVote: VoteType | null
): Promise<{
  userVote: VoteType | null;
  likes_count: number;
  dislikes_count: number;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para votar.");
  }

  let nextVote: VoteType | null = desiredVote;

  if (currentVote === desiredVote) {
    // Quitar voto existente
    const { error } = await supabase
      .from("guild_recipe_votes")
      .delete()
      .eq("guild_recipe_id", guildRecipeId)
      .eq("user_id", user.id);

    if (error) {
      throw new Error(`No se pudo quitar tu voto: ${error.message}`);
    }
    nextVote = null;
  } else {
    // Insertar o actualizar voto (upsert por clave única guild_recipe_id + user_id)
    const { error } = await supabase.from("guild_recipe_votes").upsert(
      {
        guild_recipe_id: guildRecipeId,
        user_id: user.id,
        vote_type: desiredVote,
      },
      { onConflict: "guild_recipe_id,user_id" }
    );

    if (error) {
      throw new Error(`No se pudo registrar tu voto: ${error.message}`);
    }
  }

  // Leer contadores actualizados por el trigger de PostgreSQL
  const { data: updated, error: fetchErr } = await supabase
    .from("guild_recipes")
    .select("likes_count, dislikes_count")
    .eq("id", guildRecipeId)
    .single();

  if (fetchErr || !updated) {
    throw new Error("Voto registrado, pero no se pudieron actualizar los contadores.");
  }

  return {
    userVote: nextVote,
    likes_count: Number(updated.likes_count ?? 0),
    dislikes_count: Number(updated.dislikes_count ?? 0),
  };
}

/**
 * Clona una receta del Gremio al recetario personal del usuario (copia independiente editable).
 */
export async function cloneGuildRecipeToMyBook(
  guildRecipe: GuildRecipe
): Promise<{ newRecipeId: string }> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para clonar recetas.");
  }

  const { data: recipeRow, error: recipeError } = await supabase
    .from("recipes")
    .insert({
      user_id: user.id,
      name: guildRecipe.name,
      description: guildRecipe.description ?? null,
      category: guildRecipe.category || "General",
      default_unit_weight: guildRecipe.default_unit_weight,
      default_waste_pct: guildRecipe.default_waste_pct,
      notes: guildRecipe.notes ?? null,
      is_starter_template: false,
      cloned_from_guild_id: guildRecipe.id,
    })
    .select("id")
    .single();

  if (recipeError || !recipeRow) {
    throw new Error(
      `No se pudo clonar la receta: ${recipeError?.message ?? "Error desconocido"}`
    );
  }

  const ingredientRows = guildRecipe.ingredients.map((ing, idx) => ({
    recipe_id: recipeRow.id,
    name: ing.name,
    category: ing.category,
    percentage: Number(ing.percentage),
    sort_order: ing.sort_order ?? idx,
  }));

  const { error: ingError } = await supabase
    .from("recipe_ingredients")
    .insert(ingredientRows);

  if (ingError) {
    await supabase.from("recipes").delete().eq("id", recipeRow.id);
    throw new Error(`Error al clonar ingredientes: ${ingError.message}`);
  }

  if (guildRecipe.preferment) {
    const { error: prefError } = await supabase
      .from("recipe_preferments")
      .insert({
        recipe_id: recipeRow.id,
        name: guildRecipe.preferment.name,
        type: guildRecipe.preferment.type,
        flour_percentage: guildRecipe.preferment.flour_percentage,
        hydration_percentage: guildRecipe.preferment.hydration_percentage,
        yeast_percentage: guildRecipe.preferment.yeast_percentage,
        target_flour_name: guildRecipe.preferment.target_flour_name ?? null,
        fermentation_notes: guildRecipe.preferment.fermentation_notes ?? null,
      });

    if (prefError) {
      throw new Error(`Error al clonar prefermento: ${prefError.message}`);
    }
  }

  // Incrementar contador de clonados en el Gremio (no crítico si falla)
  await supabase.rpc("increment_guild_recipe_clones", {
    target_guild_recipe_id: guildRecipe.id,
  });

  return { newRecipeId: recipeRow.id };
}

/**
 * Obtiene estadísticas y listas del perfil: recetas compartidas, total de Me gusta y recetas clonadas.
 */
export async function fetchBakerActivity(): Promise<{
  sharedRecipes: GuildRecipe[];
  clonedRecipes: Recipe[];
  totalLikesReceived: number;
}> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("Debes iniciar sesión para ver tu actividad.");
  }

  const [sharedRes, clonedRes] = await Promise.all([
    supabase
      .from("guild_recipes")
      .select("*")
      .eq("author_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("recipes")
      .select("*, recipe_ingredients (*), recipe_preferments (*)")
      .eq("user_id", user.id)
      .not("cloned_from_guild_id", "is", null)
      .order("created_at", { ascending: false }),
  ]);

  if (sharedRes.error) {
    throw new Error(
      `No se pudieron cargar tus recetas compartidas: ${sharedRes.error.message}`
    );
  }

  const sharedRecipes = (sharedRes.data ?? []).map((row) =>
    normalizeGuildRecipe(row, null)
  );

  const totalLikesReceived = sharedRecipes.reduce(
    (sum, r) => sum + r.likes_count,
    0
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const clonedRecipes: Recipe[] = (clonedRes.data ?? []).map((row: any) => ({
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
    ingredients: (Array.isArray(row.recipe_ingredients)
      ? row.recipe_ingredients
      : []
    )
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
    preferment: Array.isArray(row.recipe_preferments)
      ? row.recipe_preferments[0] ?? null
      : row.recipe_preferments ?? null,
  }));

  return {
    sharedRecipes,
    clonedRecipes,
    totalLikesReceived,
  };
}

/**
 * Convierte una GuildRecipe en formato Recipe para reutilizar BakerCalculator sin duplicar lógica.
 */
export function guildRecipeToCalculatorRecipe(guild: GuildRecipe): Recipe {
  return {
    id: guild.id,
    name: guild.name,
    description: guild.description,
    category: guild.category,
    default_unit_weight: guild.default_unit_weight,
    default_waste_pct: guild.default_waste_pct,
    notes: guild.notes,
    ingredients: guild.ingredients,
    preferment: guild.preferment ?? null,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeGuildRecipe(row: any, userVote: VoteType | null): GuildRecipe {
  const rawIngredients = Array.isArray(row.ingredients) ? row.ingredients : [];
  const rawPref = row.preferment ?? null;

  return {
    id: row.id,
    author_id: row.author_id,
    source_recipe_id: row.source_recipe_id ?? null,
    author_name: row.author_name || "Panadero ForPan",
    author_note: row.author_note ?? null,
    name: row.name,
    description: row.description ?? null,
    category: row.category ?? "General",
    default_unit_weight: Number(row.default_unit_weight ?? 80),
    default_waste_pct: Number(row.default_waste_pct ?? 2),
    notes: row.notes ?? null,
    ingredients: rawIngredients
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      .map((ing: any, idx: number) => ({
        name: ing.name,
        category: ing.category,
        percentage: Number(ing.percentage),
        sort_order: Number(ing.sort_order ?? idx),
      }))
      .sort(
        (a: RecipeIngredient, b: RecipeIngredient) => a.sort_order - b.sort_order
      ),
    preferment: rawPref
      ? {
          name: rawPref.name,
          type: rawPref.type,
          flour_percentage: Number(rawPref.flour_percentage),
          hydration_percentage: Number(rawPref.hydration_percentage),
          yeast_percentage: Number(rawPref.yeast_percentage),
          target_flour_name: rawPref.target_flour_name ?? null,
          fermentation_notes: rawPref.fermentation_notes ?? null,
        }
      : null,
    likes_count: Number(row.likes_count ?? 0),
    dislikes_count: Number(row.dislikes_count ?? 0),
    clones_count: Number(row.clones_count ?? 0),
    created_at: row.created_at,
    userVote,
  };
}

