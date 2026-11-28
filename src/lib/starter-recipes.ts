import type { Recipe } from "@/types/recipe";

export const STARTER_RECIPES: Omit<Recipe, "id" | "user_id" | "created_at" | "updated_at">[] = [
  {
    name: "Pan Dulce Suave",
    description:
      "Masa enriquecida tierna y aromática, ideal para bollitos, piñitas o pan dulce tradicional.",
    category: "Dulce",
    default_unit_weight: 50,
    default_waste_pct: 2,
    notes: "Hornear a 175°C por 15–18 min. Pintar con huevo batido antes de hornear.",
    is_starter_template: true,
    ingredients: [
      { name: "Harina panadera", category: "flour", percentage: 100, sort_order: 0 },
      { name: "Agua / Leche", category: "liquid", percentage: 45, sort_order: 1 },
      { name: "Azúcar", category: "sugar", percentage: 20, sort_order: 2 },
      { name: "Mantequilla / Margarina", category: "fat", percentage: 12, sort_order: 3 },
      { name: "Huevo", category: "other", percentage: 10, sort_order: 4 },
      { name: "Levadura seca instantánea", category: "yeast", percentage: 1.5, sort_order: 5 },
      { name: "Sal", category: "salt", percentage: 1.5, sort_order: 6 },
    ],
    preferment: null,
  },
  {
    name: "Pan de Hamburguesa (con Esponja)",
    description:
      "Bollo esponjoso con miga suave y buena estructura gracias al prefermento de esponja.",
    category: "Salado",
    default_unit_weight: 90,
    default_waste_pct: 2,
    notes:
      "Fermentar en bloque 45 min, bolear a 90g, fermentar 60 min y hornear a 190°C por 14–16 min.",
    is_starter_template: true,
    ingredients: [
      { name: "Harina panadera", category: "flour", percentage: 100, sort_order: 0 },
      { name: "Agua", category: "liquid", percentage: 52, sort_order: 1 },
      { name: "Azúcar", category: "sugar", percentage: 10, sort_order: 2 },
      { name: "Mantequilla", category: "fat", percentage: 8, sort_order: 3 },
      { name: "Huevo", category: "other", percentage: 8, sort_order: 4 },
      { name: "Leche en polvo", category: "other", percentage: 4, sort_order: 5 },
      { name: "Levadura seca instantánea", category: "yeast", percentage: 1.5, sort_order: 6 },
      { name: "Sal", category: "salt", percentage: 1.8, sort_order: 7 },
    ],
    preferment: {
      name: "Esponja",
      type: "sponge",
      flour_percentage: 25,
      hydration_percentage: 60,
      yeast_percentage: 0.5,
      target_flour_name: "Harina panadera",
      fermentation_notes:
        "Fermentar 1–2 horas a temperatura ambiente hasta duplicar volumen antes del amasado final.",
    },
  },
  {
    name: "Pan Francés / Canilla (con Poolish)",
    description:
      "Corteza crujiente y miga abierta con sabor complejo desarrollado por el poolish.",
    category: "Artesanal",
    default_unit_weight: 250,
    default_waste_pct: 2,
    notes:
      "Hornear a 230°C con vapor inicial los primeros 10 min; completar 22–25 min hasta dorar.",
    is_starter_template: true,
    ingredients: [
      { name: "Harina panadera", category: "flour", percentage: 100, sort_order: 0 },
      { name: "Agua", category: "liquid", percentage: 62, sort_order: 1 },
      { name: "Sal", category: "salt", percentage: 2, sort_order: 2 },
      { name: "Levadura seca instantánea", category: "yeast", percentage: 0.8, sort_order: 3 },
      { name: "Azúcar (opcional para color)", category: "sugar", percentage: 1, sort_order: 4 },
    ],
    preferment: {
      name: "Poolish 12h",
      type: "poolish",
      flour_percentage: 20,
      hydration_percentage: 100,
      yeast_percentage: 0.2,
      target_flour_name: "Harina panadera",
      fermentation_notes:
        "Fermentar 8–12 horas en frío o 3 horas a temperatura ambiente hasta burbujear en la superficie.",
    },
  },
  {
    name: "Pan de Molde Integral (Múltiples Harinas)",
    description:
      "Pan de caja equilibrado con 30% de harina integral, ideal para sándwiches y tostadas.",
    category: "Molde",
    default_unit_weight: 600,
    default_waste_pct: 2,
    notes:
      "Dejar reposar autólisis 20 min. Hornear en molde engrasado a 190°C por 35–40 min.",
    is_starter_template: true,
    ingredients: [
      { name: "Harina panadera blanca", category: "flour", percentage: 70, sort_order: 0 },
      { name: "Harina integral de trigo", category: "flour", percentage: 30, sort_order: 1 },
      { name: "Agua", category: "liquid", percentage: 68, sort_order: 2 },
      { name: "Miel o azúcar morena", category: "sugar", percentage: 6, sort_order: 3 },
      { name: "Aceite vegetal o mantequilla", category: "fat", percentage: 5, sort_order: 4 },
      { name: "Sal", category: "salt", percentage: 2, sort_order: 5 },
      { name: "Levadura seca instantánea", category: "yeast", percentage: 1.2, sort_order: 6 },
    ],
    preferment: null,
  },
];


