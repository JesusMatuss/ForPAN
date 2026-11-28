"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  Calculator,
  CheckCircle2,
  Loader2,
  MapPin,
  Save,
  Share2,
  Store,
  ThumbsUp,
  User,
} from "lucide-react";
import { Navbar } from "@/components/layout/navbar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  fetchBakerActivity,
  fetchCurrentProfile,
  resolveAuthorSignature,
  upsertCurrentProfile,
} from "@/lib/guild-service";
import { getGlobalHydration } from "@/lib/baker-math";
import type { BakerProfile, GuildRecipe, SignatureMode } from "@/types/guild";
import type { Recipe } from "@/types/recipe";

export default function PerfilPage() {
  const [profile, setProfile] = useState<BakerProfile | null>(null);
  const [displayName, setDisplayName] = useState("");
  const [bakeryName, setBakeryName] = useState("");
  const [signatureMode, setSignatureMode] =
    useState<SignatureMode>("display_name");
  const [specialty, setSpecialty] = useState("");
  const [city, setCity] = useState("");

  const [sharedRecipes, setSharedRecipes] = useState<GuildRecipe[]>([]);
  const [clonedRecipes, setClonedRecipes] = useState<Recipe[]>([]);
  const [totalLikes, setTotalLikes] = useState(0);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const [p, activity] = await Promise.all([
          fetchCurrentProfile(),
          fetchBakerActivity(),
        ]);
        if (active) {
          setProfile(p);
          setDisplayName(p.display_name);
          setBakeryName(p.bakery_name ?? "");
          setSignatureMode(p.signature_mode);
          setSpecialty(p.specialty ?? "");
          setCity(p.city ?? "");
          setSharedRecipes(activity.sharedRecipes);
          setClonedRecipes(activity.clonedRecipes);
          setTotalLikes(activity.totalLikesReceived);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "No se pudo cargar tu perfil de panadero."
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

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!displayName.trim()) {
      setError("El nombre visible es obligatorio.");
      return;
    }

    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const updated = await upsertCurrentProfile({
        display_name: displayName,
        bakery_name: bakeryName || null,
        signature_mode:
          signatureMode === "bakery_name" && !bakeryName.trim()
            ? "display_name"
            : signatureMode,
        specialty: specialty || null,
        city: city || null,
      });
      setProfile(updated);
      setSignatureMode(updated.signature_mode);
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el perfil."
      );
    } finally {
      setSaving(false);
    }
  }

  const previewSignature = resolveAuthorSignature({
    display_name: displayName,
    bakery_name: bakeryName || null,
    signature_mode: signatureMode,
    email: profile?.email,
  });

  return (
    <div className="min-h-screen bg-background">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-6 pb-16 sm:px-6 sm:py-8 space-y-6">
        {/* Encabezado */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-2xl font-bold tracking-tight sm:text-3xl">
              Perfil de Panadero
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Configura tu firma para el Gremio Panadero y consulta tu actividad.
            </p>
          </div>
          {profile?.email && (
            <Badge variant="secondary" className="self-start sm:self-auto">
              {profile.email}
            </Badge>
          )}
        </div>

        {/* Contadores rápidos */}
        <div className="grid grid-cols-3 gap-3">
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Share2 className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Compartidas</p>
                <p className="font-mono text-xl font-bold tabular-nums">
                  {sharedRecipes.length}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success/10 text-success">
                <ThumbsUp className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Me gusta</p>
                <p className="font-mono text-xl font-bold tabular-nums">
                  {totalLikes}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Clonadas</p>
                <p className="font-mono text-xl font-bold tabular-nums">
                  {clonedRecipes.length}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/8 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Formulario de Perfil */}
        <Card>
          <CardHeader>
            <CardTitle>Identidad de Panadero / Obrador</CardTitle>
            <CardDescription>
              Elige cómo aparecerás firmado cuando publiques fórmulas en el
              Gremio Panadero.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="h-48 animate-pulse rounded-lg bg-secondary/50" />
            ) : (
              <form onSubmit={handleSave} className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="profile-display-name">
                      Nombre visible *
                    </Label>
                    <Input
                      id="profile-display-name"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder="Ej. Carlos Méndez"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-bakery-name">
                      Nombre de obrador / proyecto (opcional)
                    </Label>
                    <Input
                      id="profile-bakery-name"
                      value={bakeryName}
                      onChange={(e) => setBakeryName(e.target.value)}
                      placeholder="Ej. Obrador Trigo Vivo"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-specialty">
                      Especialidad o nota breve (opcional)
                    </Label>
                    <Input
                      id="profile-specialty"
                      value={specialty}
                      onChange={(e) => setSpecialty(e.target.value)}
                      placeholder="Ej. Masa madre y panes artesanales"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="profile-city">Ciudad (opcional)</Label>
                    <div className="relative">
                      <MapPin
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <Input
                        id="profile-city"
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="Ej. Caracas, Madrid, Bogotá..."
                        className="pl-9"
                      />
                    </div>
                  </div>
                </div>

                {/* Selección de firma */}
                <div className="space-y-2 border-t border-border pt-4">
                  <Label>Firma predeterminada al publicar</Label>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setSignatureMode("display_name")}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                        signatureMode === "display_name"
                          ? "border-primary bg-primary/8"
                          : "border-border bg-card hover:bg-secondary/50"
                      }`}
                    >
                      <User
                        className="h-5 w-5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">Nombre visible</p>
                        <p className="truncate text-xs text-muted-foreground">
                          {displayName.trim() || "Sin definir"}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSignatureMode("bakery_name")}
                      disabled={!bakeryName.trim()}
                      className={`flex items-center gap-3 rounded-xl border p-3 text-left transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        signatureMode === "bakery_name" && bakeryName.trim()
                          ? "border-primary bg-primary/8"
                          : "border-border bg-card hover:bg-secondary/50"
                      }`}
                    >
                      <Store
                        className="h-5 w-5 shrink-0 text-primary"
                        aria-hidden="true"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold">
                          Nombre de obrador
                        </p>
                        <p className="truncate text-xs text-muted-foreground">
                          {bakeryName.trim() || "Ingresa un obrador arriba"}
                        </p>
                      </div>
                    </button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Tus nuevas publicaciones se firmarán como:{" "}
                    <strong className="text-foreground">
                      {previewSignature}
                    </strong>
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {savedNotice ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-success">
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Perfil guardado correctamente
                    </span>
                  ) : (
                    <span />
                  )}

                  <Button type="submit" disabled={saving}>
                    {saving ? (
                      <Loader2
                        className="h-4 w-4 animate-spin"
                        aria-hidden="true"
                      />
                    ) : (
                      <Save className="h-4 w-4" aria-hidden="true" />
                    )}
                    {saving ? "Guardando..." : "Guardar perfil"}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>

        {/* Acceso rápido a recetas compartidas y clonadas */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle>Mis fórmulas en comunidad</CardTitle>
            <CardDescription>
              Consulta rápidamente las fórmulas que publicaste o clonaste del
              Gremio.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs defaultValue="shared">
              <TabsList className="grid grid-cols-2">
                <TabsTrigger value="shared">
                  Compartidas ({sharedRecipes.length})
                </TabsTrigger>
                <TabsTrigger value="cloned">
                  Clonadas ({clonedRecipes.length})
                </TabsTrigger>
              </TabsList>

              <TabsContent value="shared" className="mt-4 space-y-2.5">
                {sharedRecipes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    Aún no has compartido fórmulas en el Gremio. Abre tu{" "}
                    <Link
                      href="/dashboard"
                      className="font-medium text-primary hover:underline"
                    >
                      Recetario
                    </Link>{" "}
                    y pulsa el ícono de compartir en cualquier receta.
                  </div>
                ) : (
                  sharedRecipes.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/gremio/${r.id}`}
                          className="font-serif font-semibold hover:text-primary transition-colors"
                        >
                          {r.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="secondary" className="text-[10px]">
                            {r.category}
                          </Badge>
                          <span className="font-mono tabular-nums">
                            {getGlobalHydration(r.ingredients)}% hidrat.
                          </span>
                          <span className="font-mono tabular-nums text-success">
                            👍 {r.likes_count}
                          </span>
                          <span>· Firma: {r.author_name}</span>
                        </div>
                      </div>

                      <Button size="sm" variant="outline" asChild>
                        <Link href={`/gremio/${r.id}`}>
                          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                          Ver en Gremio
                        </Link>
                      </Button>
                    </div>
                  ))
                )}
              </TabsContent>

              <TabsContent value="cloned" className="mt-4 space-y-2.5">
                {clonedRecipes.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                    Todavía no has clonado ninguna fórmula comunitaria. Explora
                    el{" "}
                    <Link
                      href="/gremio"
                      className="font-medium text-primary hover:underline"
                    >
                      Gremio Panadero
                    </Link>{" "}
                    para descubrir nuevas recetas.
                  </div>
                ) : (
                  clonedRecipes.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-background/60 px-4 py-3"
                    >
                      <div className="min-w-0">
                        <Link
                          href={`/recipes/${r.id}`}
                          className="font-serif font-semibold hover:text-primary transition-colors"
                        >
                          {r.name}
                        </Link>
                        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="secondary" className="text-[10px]">
                            {r.category}
                          </Badge>
                          <span className="font-mono tabular-nums">
                            {getGlobalHydration(r.ingredients)}% hidrat.
                          </span>
                          <span className="font-mono tabular-nums">
                            {r.default_unit_weight} g/pieza
                          </span>
                        </div>
                      </div>

                      <Button size="sm" asChild>
                        <Link href={`/recipes/${r.id}`}>
                          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
                          Abrir en Recetario
                        </Link>
                      </Button>
                    </div>
                  ))
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

