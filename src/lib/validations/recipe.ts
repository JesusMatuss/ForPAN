import { z } from "zod";

export const ingredientCategorySchema = z.enum([
  "flour",
  "liquid",
  "yeast",
  "salt",
  "fat",
  "sugar",
  "other",
]);

export const prefermentTypeSchema = z.enum(["poolish", "sponge", "sourdough"]);

export const recipeIngredientSchema = z.object({
  id: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(1, "El nombre del ingrediente es obligatorio")
    .max(80, "Máximo 80 caracteres"),
  category: ingredientCategorySchema,
  value: z.coerce
    .number({ invalid_type_error: "Ingresa un número válido" })
    .positive("Debe ser mayor que 0"),
});

export const recipePrefermentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre del prefermento es obligatorio")
    .max(80, "Máximo 80 caracteres"),
  type: prefermentTypeSchema,
  flour_percentage: z.coerce
    .number({ invalid_type_error: "Ingresa un número válido" })
    .gt(0, "Debe ser mayor a 0%")
    .lt(100, "Debe ser menor a 100%"),
  hydration_percentage: z.coerce
    .number({ invalid_type_error: "Ingresa un número válido" })
    .gt(0, "Debe ser mayor a 0%")
    .max(200, "Máximo 200%"),
  yeast_percentage: z.coerce
    .number({ invalid_type_error: "Ingresa un número válido" })
    .min(0, "No puede ser negativo")
    .max(50, "Máximo 50%"),
  target_flour_name: z.string().optional().nullable(),
  fermentation_notes: z.string().max(500).optional().nullable(),
});

export const recipeFormSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "El nombre de la receta debe tener al menos 2 caracteres")
      .max(100, "Máximo 100 caracteres"),
    description: z.string().max(300, "Máximo 300 caracteres").optional().nullable(),
    category: z.string().trim().min(1, "Selecciona una categoría"),
    default_unit_weight: z.coerce
      .number({ invalid_type_error: "Ingresa un peso válido" })
      .positive("Debe ser mayor a 0 g")
      .max(10000, "Máximo 10,000 g"),
    default_waste_pct: z.coerce
      .number({ invalid_type_error: "Ingresa un porcentaje válido" })
      .min(0, "Mínimo 0%")
      .max(25, "Máximo 25%"),
    notes: z.string().max(1000, "Máximo 1000 caracteres").optional().nullable(),
    inputMode: z.enum(["percentage", "grams"]),
    flours: z
      .array(
        z.object({
          id: z.string().optional(),
          name: z.string().trim().min(1, "Nombre de harina obligatorio"),
          value: z.coerce
            .number({ invalid_type_error: "Número inválido" })
            .positive("Debe ser mayor que 0"),
        })
      )
      .min(1, "Debes incluir al menos una harina base"),
    otherIngredients: z.array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1, "Nombre de ingrediente obligatorio"),
        category: z.enum(["liquid", "yeast", "salt", "fat", "sugar", "other"]),
        value: z.coerce
          .number({ invalid_type_error: "Número inválido" })
          .positive("Debe ser mayor que 0"),
      })
    ),
    usePreferment: z.boolean(),
    preferment: recipePrefermentSchema.optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.inputMode === "percentage") {
      const flourSum = data.flours.reduce((acc, f) => acc + Number(f.value || 0), 0);
      if (Math.abs(flourSum - 100) > 0.05) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: `Las harinas base deben sumar exactamente 100% (actualmente suman ${flourSum.toFixed(1)}%).`,
          path: ["flours"],
        });
      }
    }

    if (data.usePreferment && !data.preferment) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Completa los datos del prefermento.",
        path: ["preferment"],
      });
    }
  });

export type RecipeFormValues = z.infer<typeof recipeFormSchema>;

export const loginSchema = z.object({
  email: z.string().email("Ingresa un correo electrónico válido"),
  password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
});

export const registerSchema = z
  .object({
    email: z.string().email("Ingresa un correo electrónico válido"),
    password: z.string().min(6, "La contraseña debe tener al menos 6 caracteres"),
    confirmPassword: z.string().min(6, "Confirma tu contraseña"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  });

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;

