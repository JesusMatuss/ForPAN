import type { RecipeIngredient, RecipePreferment } from "@/types/recipe";

export type SignatureMode = "display_name" | "bakery_name";

export type VoteType = "like" | "dislike";

export type GuildSortOption = "most_voted" | "recent";

export interface BakerProfile {
  id: string;
  email?: string;
  display_name: string;
  bakery_name: string | null;
  signature_mode: SignatureMode;
  specialty: string | null;
  city: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface GuildRecipe {
  id: string;
  author_id: string;
  source_recipe_id?: string | null;
  author_name: string;
  author_note?: string | null;
  name: string;
  description?: string | null;
  category: string;
  default_unit_weight: number;
  default_waste_pct: number;
  notes?: string | null;
  ingredients: RecipeIngredient[];
  preferment?: RecipePreferment | null;
  likes_count: number;
  dislikes_count: number;
  clones_count: number;
  created_at: string;
  userVote: VoteType | null;
}

export interface UpdateProfilePayload {
  display_name: string;
  bakery_name?: string | null;
  signature_mode: SignatureMode;
  specialty?: string | null;
  city?: string | null;
}

