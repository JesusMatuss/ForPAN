"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Share2,
  Store,
  User,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  fetchCurrentProfile,
  publishRecipeToGuild,
  resolveAuthorSignature,
} from "@/lib/guild-service";
import type { BakerProfile, SignatureMode } from "@/types/guild";
import type { Recipe } from "@/types/recipe";

interface PublishRecipeDialogProps {
  recipe: Recipe;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PublishRecipeDialog({
  recipe,
  open,
  onOpenChange,
}: PublishRecipeDialogProps) {
  const [profile, setProfile] = useState<BakerProfile | null>(null);
  const [signatureMode, setSignatureMode] =
    useState<SignatureMode>("display_name");
  const [authorNote, setAuthorNote] = useState("");
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setPublished(false);
    setError(null);
    setAuthorNote(recipe.description ?? "");

    let active = true;
    async function loadProfile() {
      setLoadingProfile(true);
      try {
        const p = await fetchCurrentProfile();
        if (active) {
          setProfile(p);
          setSignatureMode(p.signature_mode);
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
        if (active) setLoadingProfile(false);
      }
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [open, recipe.description]);

  const effectiveSignature = profile
    ? resolveAuthorSignature({
        ...profile,
        signature_mode: signatureMode,
      })
    : "Panadero ForPan";

  async function handlePublish() {
    setPublishing(true);
    setError(null);
    try {
      await publishRecipeToGuild(recipe, {
        authorName: effectiveSignature,
        authorNote,
      });
      setPublished(true);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo compartir la receta en el Gremio."
      );
    } finally {
      setPublishing(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Share2 className="h-5 w-5 text-primary" aria-hidden="true" />
            Compartir en el Gremio Panadero
          </DialogTitle>
          <DialogDescription>
            Se publicará una copia técnica (snapshot) de{" "}
            <strong>{recipe.name}</strong> para que otros panaderos puedan
            calcularla, votarla y clonarla sin alterar tu receta privada.
          </DialogDescription>
        </DialogHeader>

        {published ? (
          <div className="space-y-4 py-2 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-success/10 text-success">
              <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="font-serif text-lg font-semibold">
                ¡Fórmula publicada en el Gremio!
              </h3>
              <p className="text-sm text-muted-foreground">
                Firmada como <strong>{effectiveSignature}</strong>. Ya está
                disponible para toda la comunidad.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-center">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cerrar
              </Button>
              <Button asChild>
                <Link href="/gremio" onClick={() => onOpenChange(false)}>
                  Ir al Gremio Panadero
                </Link>
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/8 p-3 text-sm text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {loadingProfile ? (
              <div className="h-20 animate-pulse rounded-lg bg-secondary/60" />
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>Firmar publicación como</Label>
                  <Link
                    href="/perfil"
                    className="text-xs text-primary hover:underline"
                    onClick={() => onOpenChange(false)}
                  >
                    Editar perfil
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSignatureMode("display_name")}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors cursor-pointer ${
                      signatureMode === "display_name"
                        ? "border-primary bg-primary/8 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <User className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold">Nombre visible</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {profile?.display_name || "Sin configurar"}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setSignatureMode("bakery_name")}
                    disabled={!profile?.bakery_name}
                    className={`flex items-center gap-2 rounded-lg border p-2.5 text-left text-xs transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      signatureMode === "bakery_name" && profile?.bakery_name
                        ? "border-primary bg-primary/8 text-foreground"
                        : "border-border bg-card text-muted-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <Store className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="font-semibold">Obrador</p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {profile?.bakery_name || "Configura en Perfil"}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="guild-author-note">
                Nota corta para el Gremio (opcional)
              </Label>
              <Textarea
                id="guild-author-note"
                maxLength={180}
                rows={3}
                placeholder="Ej. Ideal con harina de fuerza W300, fermentación en frío de 16 h..."
                value={authorNote}
                onChange={(e) => setAuthorNote(e.target.value)}
              />
              <p className="text-right text-[11px] font-mono text-muted-foreground tabular-nums">
                {authorNote.length}/180
              </p>
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={publishing}
              >
                Cancelar
              </Button>
              <Button
                type="button"
                onClick={handlePublish}
                disabled={publishing || loadingProfile}
              >
                {publishing ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Share2 className="h-4 w-4" aria-hidden="true" />
                )}
                {publishing ? "Publicando..." : "Publicar en el Gremio"}
              </Button>
            </DialogFooter>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

