export type IngredientCategory =
  | "flour"
  | "liquid"
  | "yeast"
  | "salt"
  | "fat"
  | "sugar"
  | "other";

export type PrefermentType = "poolish" | "sponge" | "sourdough";

export type ScalingMode = "units" | "total_weight" | "flour_weight";

export type WeightUnit = "g" | "kg";

export interface RecipeIngredient {
  id?: string;
  recipe_id?: string;
  name: string;
  category: IngredientCategory;
  percentage: number;
  sort_order: number;
}

export interface RecipePreferment {
  id?: string;
  recipe_id?: string;
  name: string;
  type: PrefermentType;
  flour_percentage: number;
  hydration_percentage: number;
  yeast_percentage: number;
  target_flour_name?: string | null;
  fermentation_notes?: string | null;
}

export interface Recipe {
  id: string;
  user_id?: string;
  name: string;
  description?: string | null;
  category: string;
  default_unit_weight: number;
  default_waste_pct: number;
  notes?: string | null;
  is_starter_template?: boolean;
  cloned_from_guild_id?: string | null;
  created_at?: string;
  updated_at?: string;
  ingredients: RecipeIngredient[];
  preferment?: RecipePreferment | null;
}

export interface ScalingInput {
  mode: ScalingMode;
  units?: number;
  unitWeight?: number;
  targetTotalWeight?: number;
  availableFlourWeight?: number;
  wastePct?: number;
}

export interface ScaledIngredientItem {
  key: string;
  name: string;
  category: IngredientCategory | "preferment";
  weightGrams: number;
  percentage?: number;
  note?: string;
}

export interface PrefermentBreakdown {
  name: string;
  type: PrefermentType;
  flourGrams: number;
  waterGrams: number;
  yeastGrams: number;
  totalGrams: number;
  fermentationNotes?: string | null;
  phase1Items: ScaledIngredientItem[];
  phase2Items: ScaledIngredientItem[];
}

export interface ScaledRecipeResult {
  totalBakerPercentage: number;
  globalHydration: number;
  totalFlourGrams: number;
  targetDoughGrams: number;
  adjustedDoughGrams: number;
  wastePct: number;
  estimatedUnits: number;
  unitWeight: number;
  hasMultipleFlours: boolean;
  allIngredients: ScaledIngredientItem[];
  prefermentBreakdown: PrefermentBreakdown | null;
  warnings: string[];
}

export const INGREDIENT_CATEGORY_LABELS: Record<IngredientCategory, string> = {
  flour: "Harina",
  liquid: "Líquido",
  yeast: "Levadura",
  salt: "Sal",
  fat: "Grasa",
  sugar: "Azúcar / Endulzante",
  other: "Otro",
};

export const PREFERMENT_TYPE_LABELS: Record<PrefermentType, string> = {
  poolish: "Poolish",
  sponge: "Esponja / Biga",
  sourdough: "Masa Madre / Levain",
};

export const RECIPE_CATEGORIES = [
  "General",
  "Dulce",
  "Salado",
  "Artesanal",
  "Molde",
  "Bollería",
  "Masa Madre",
] as const;

