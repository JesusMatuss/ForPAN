import Link from "next/link";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  FlaskConical,
  Scale,
  Sparkles,
  Wheat,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      {/* Top Bar */}
      <header className="border-b border-border/80 bg-background/90 backdrop-blur-md sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
              <Wheat className="h-5 w-5" />
            </div>
            <span className="font-serif text-xl font-bold tracking-tight">
              ForPan
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login">Iniciar sesión</Link>
            </Button>
            <Button size="sm" asChild>
              <Link href="/register">Crear cuenta</Link>
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main>
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <Badge variant="amber" className="px-3 py-1 text-xs">
                <Sparkles className="h-3.5 w-3.5" />
                Cuaderno digital para panaderos artesanales
              </Badge>

              <h1 className="font-serif text-4xl font-bold leading-[1.12] tracking-tight text-foreground sm:text-5xl lg:text-6xl">
                Escala cualquier masa al{" "}
                <span className="text-primary">gramo exacto</span> en segundos.
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Registra tus fórmulas una sola vez en gramos o porcentaje
                panadero. Al momento de producir, indica cuántas piezas, cuántos
                kilos de masa o cuánta harina tienes: <strong>ForPan</strong>{" "}
                recalcula todo en tiempo real con merma, múltiples harinas y
                prefermentos.
              </p>

              <div className="flex flex-col gap-3 pt-2 sm:flex-row sm:items-center">
                <Button size="lg" asChild className="w-full sm:w-auto">
                  <Link href="/register">
                    Crear cuenta gratis
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>

                <Button
                  size="lg"
                  variant="outline"
                  asChild
                  className="w-full sm:w-auto"
                >
                  <Link href="/login">Ya tengo cuenta</Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />4 recetas
                  base listas al registrarte
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Poolish, Esponja y Masa Madre
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-success" />
                  Diseñado para tu teléfono en el mesón
                </span>
              </div>
            </div>

            {/* Preview Card */}
            <div className="lg:col-span-5">
              <Card className="overflow-hidden border-border shadow-lg">
                <div className="border-b border-border bg-secondary/50 px-5 py-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wider text-primary">
                        Vista de Pesaje
                      </p>
                      <h2 className="font-serif text-lg font-semibold">
                        Pan Francés / Canilla
                      </h2>
                    </div>
                    <Badge variant="amber">Poolish 20%</Badge>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-card p-2.5 text-center border border-border/70">
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Masa Total
                      </p>
                      <p className="font-mono text-sm font-semibold tabular-nums">
                        2,550 g
                      </p>
                    </div>
                    <div className="border-x border-border">
                      <p className="text-[11px] text-muted-foreground">
                        Hidratación
                      </p>
                      <p className="font-mono text-sm font-semibold tabular-nums text-primary">
                        62%
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] text-muted-foreground">
                        Piezas
                      </p>
                      <p className="font-mono text-sm font-semibold tabular-nums">
                        10 × 250g
                      </p>
                    </div>
                  </div>
                </div>

                <CardContent className="p-5 space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Fase 1 · Poolish (12h)
                    </p>
                    <ul className="space-y-2 text-sm">
                      <li className="flex items-center justify-between rounded-lg bg-success/8 px-3 py-2 text-success line-through decoration-success/60">
                        <span className="flex items-center gap-2 font-medium">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          Harina panadera
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          308 g
                        </span>
                      </li>
                      <li className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2">
                        <span>Agua</span>
                        <span className="font-mono font-semibold tabular-nums">
                          308 g
                        </span>
                      </li>
                      <li className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2">
                        <span>Levadura seca</span>
                        <span className="font-mono font-semibold tabular-nums">
                          0,6 g
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Fase 2 · Masa Final (descuento automático)
                    </p>
                    <ul className="space-y-1.5 text-sm">
                      <li className="flex items-center justify-between px-3 py-1.5">
                        <span className="font-medium text-primary">
                          Poolish maduro completo
                        </span>
                        <span className="font-mono font-semibold tabular-nums">
                          616 g
                        </span>
                      </li>
                      <li className="flex items-center justify-between px-3 py-1.5">
                        <span>Harina restante</span>
                        <span className="font-mono font-semibold tabular-nums">
                          1,230 g
                        </span>
                      </li>
                      <li className="flex items-center justify-between px-3 py-1.5">
                        <span>Agua restante</span>
                        <span className="font-mono font-semibold tabular-nums">
                          646 g
                        </span>
                      </li>
                      <li className="flex items-center justify-between px-3 py-1.5">
                        <span>Sal (2%)</span>
                        <span className="font-mono font-semibold tabular-nums">
                          31 g
                        </span>
                      </li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="border-t border-border bg-card/60 py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mb-10 max-w-2xl">
              <h2 className="font-serif text-2xl font-bold sm:text-3xl">
                Pensado para el ritmo real del obrador
              </h2>
              <p className="mt-2 text-muted-foreground">
                Sin hojas de cálculo rotas ni reglas de tres con las manos
                llenas de harina.
              </p>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <Card>
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Calculator className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold">
                    3 modos de escalamiento
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Calcula por número de piezas y peso unitario, por peso total
                    de masa o por la harina disponible que tienes en el mesón,
                    con ajuste de merma incluido.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <FlaskConical className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold">
                    Prefermentos sin errores
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Configura poolish, esponja o masa madre y ForPan descuenta
                    automáticamente la harina, el agua y la levadura en la fase
                    de masa final.
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6 space-y-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <Scale className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif text-lg font-semibold">
                    Modo pesaje interactivo
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Tacha cada ingrediente pesado en la balanza, alterna entre
                    gramos y kilos y mantén la pantalla encendida mientras
                    trabajas.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-center text-xs text-muted-foreground">
        <div className="mx-auto max-w-6xl px-4">
          ForPan · Porcentaje panadero al gramo exacto.
        </div>
      </footer>
    </div>
  );
}
