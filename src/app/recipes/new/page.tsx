"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { RecipeForm } from "@/components/recipes/recipe-form";
import { Button } from "@/components/ui/button";
import { createRecipe } from "@/lib/recipes-service";

export default function NewRecipePage() {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
          <Link href="/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Volver al recetario
          </Link>
        </Button>

        <div className="mb-6">
          <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
            Nueva Fórmula Panadera
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Registra tu receta en porcentajes panaderos o en gramos y ForPan la
            dejará lista para escalar.
          </p>
        </div>

        <RecipeForm
          onSubmitRecipe={createRecipe}
          submitLabel="Guardar fórmula"
        />
      </main>
    </div>
  );
}

