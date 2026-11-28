"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, LogOut, Plus, User, Users, Wheat } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/client";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-2 px-4 sm:px-6">
        <Link
          href="/dashboard"
          className="flex items-center gap-2.5 text-foreground hover:opacity-90 transition-opacity shrink-0"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            <Wheat className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex flex-col">
            <span className="font-serif text-lg font-bold leading-none tracking-tight">
              ForPan
            </span>
            <span className="text-[11px] text-muted-foreground leading-tight hidden md:inline">
              Fórmulas Panaderas
            </span>
          </div>
        </Link>

        <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Navegación principal">
          <Button
            variant={pathname === "/dashboard" ? "secondary" : "ghost"}
            size="sm"
            asChild
          >
            <Link href="/dashboard" title="Mi Libro de Recetas">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Recetario</span>
            </Link>
          </Button>

          <Button
            variant={pathname.startsWith("/gremio") ? "secondary" : "ghost"}
            size="sm"
            asChild
          >
            <Link href="/gremio" title="Gremio Panadero">
              <Users className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Gremio Panadero</span>
            </Link>
          </Button>

          <Button size="sm" asChild>
            <Link href="/recipes/new" title="Crear nueva fórmula">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xs:inline">Nueva receta</span>
            </Link>
          </Button>

          <Button
            variant={pathname === "/perfil" ? "secondary" : "ghost"}
            size="icon"
            asChild
            className="h-9 w-9"
          >
            <Link
              href="/perfil"
              title="Perfil de Panadero"
              aria-label="Perfil de Panadero"
            >
              <User className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
            </Link>
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={handleSignOut}
            title="Cerrar sesión"
            aria-label="Cerrar sesión"
            className="h-9 w-9"
          >
            <LogOut className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          </Button>
        </nav>
      </div>
    </header>
  );
}
