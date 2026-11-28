# ForPan — Especificación Técnica y Guía de Desarrollo para Agente de IA

## 1. Visión del Producto
**ForPan** es una aplicación web diseñada para panaderos artesanales, emprendedores y pequeñas panaderías. Permite gestionar un recetario personal de masas en la nube y escalar cualquier fórmula al gramo exacto en segundos utilizando el **porcentaje panadero**.

### Propuesta de Valor
El usuario registra sus fórmulas una sola vez (en gramos o en porcentajes) y, al momento de producir, indica cuánto desea hacer (por número de piezas, por peso total de masa o por harina disponible). ForPan recalcula todos los ingredientes en tiempo real, contempla merma, soporta mezclas de múltiples harinas y desglosa automáticamente los ingredientes de prefermentos (poolish, esponja o masa madre).

---

## 2. Stack Tecnológico Obligatorio
* **Framework:** Next.js (App Router, React 19 / TypeScript estricto).
* **Estilos y Componentes:** Tailwind CSS + `shadcn/ui` + `lucide-react` para iconografía.
* **Formularios y Validación:** `react-hook-form` + `zod`.
* **Backend y Base de Datos:** Supabase (`@supabase/ssr` para manejo seguro de sesiones en Server Components y Middleware, PostgreSQL con Row Level Security).
* **Diseño Mobile-First:** Optimizado para usarse en teléfonos o tablets sobre la mesa de trabajo.

---

## 3. Motor Matemático Panadero (Lógica Crítica)
Toda la lógica de cálculo debe vivir en un módulo puro y testeable en `src/lib/baker-math.ts`.

### 3.1. Principios Base
1. **Múltiples Harinas (Base $100\%$):** Una receta puede tener una o más harinas (`category = 'flour'`). La suma de los porcentajes de todas las harinas base SIEMPRE debe ser igual a $100\%$:
   $$\sum_{f \in \text{harinas}} \%_f = 100\%$$
2. **Resto de Ingredientes:** Agua, sal, levadura, azúcar, grasas, huevos u otros aditivos se expresan como un porcentaje respecto al peso total de las harinas ($H_{\text{total}}$).
3. **Porcentaje Panadero Total ($P_{\%}$):** Es la suma de todos los porcentajes de la fórmula (las harinas que suman $100\%$ más el resto de ingredientes):
   $$P_{\%} = 100 + \sum_{i \notin \text{harinas}} \%_i$$

### 3.2. Ajuste por Merma ($m\%$)
El usuario puede activar un ajuste opcional de merma (ej. $0\%$ a $10\%$, por defecto $0\%$ o $2\%$) para compensar la masa que se pierde en la amasadora o mesón:
$$P_{\text{ajustado}} = P_{\text{objetivo}} \times \left(1 + \frac{m}{100}\right)$$

### 3.3. Los 3 Modos de Escalamiento
Al abrir una receta, el usuario elige uno de estos modos:
1. **Por Unidades y Peso:** Ingresa cantidad de piezas ($N$) y peso por unidad ($u$ en gramos).
   $$P_{\text{objetivo}} = N \times u$$
2. **Por Peso Total de Masa:** Ingresa directamente $P_{\text{objetivo}}$ en gramos (o kilogramos).
3. **Por Harina Disponible:** Ingresa directamente $H_{\text{total}}$ (en gramos). En este modo, no se aplica la fórmula inversa; todos los ingredientes se multiplican directamente por $H_{\text{total}}$ y se calcula el rendimiento estimado en piezas:
   $$N_{\text{estimado}} = \left\lfloor \frac{P_{\text{total}}}{u_{\text{sugerido}}} \right\rfloor$$

Para los modos **1 y 2**, el cálculo de la harina total y cada ingrediente es:
$$H_{\text{total}} = \frac{P_{\text{ajustado}}}{\frac{P_{\%}}{100}}$$
$$\text{Peso}_i = H_{\text{total}} \times \frac{\%_i}{100}$$

### 3.4. Cálculo de Prefermentos (Poolish, Esponja, Masa Madre)
Si la receta incluye un prefermento activo, este se define mediante:
* **Tipo:** `poolish`, `sponge` (esponja) o `sourdough` (masa madre / levain).
* **Porcentaje de harina prefermentada ($\alpha\%$):** Qué porcentaje de $H_{\text{total}}$ va al prefermento (ej. $20\%$).
* **Hidratación del prefermento ($h_p\%$):** Cantidad de agua respecto a la harina del prefermento (ej. $100\%$ para poolish, $60\%$ para esponja/biga).
* **Levadura o inóculo del prefermento ($y_p\%$):** Porcentaje de levadura/madre respecto a la harina del prefermento.

**Fórmulas de desglose:**
* Harina del prefermento: $H_{\text{pref}} = H_{\text{total}} \times \frac{\alpha}{100}$
* Agua del prefermento: $A_{\text{pref}} = H_{\text{pref}} \times \frac{h_p}{100}$
* Levadura del prefermento: $L_{\text{pref}} = H_{\text{pref}} \times \frac{y_p}{100}$

**Regla de Masa Final:**
En la vista de pesaje, la app debe mostrar dos bloques separados:
1. **Fase 1: Prefermento** ($H_{\text{pref}}$, $A_{\text{pref}}$, $L_{\text{pref}}$).
2. **Fase 2: Masa Final**, donde se incluye el prefermento maduro completo y se **resta** la harina y el agua ya utilizadas en la Fase 1:
   * Harina restante en masa final: $H_{\text{final}} = H_{\text{total}} - H_{\text{pref}}$ (si hay múltiples harinas, permitir elegir qué harina alimenta el prefermento o descontar de la harina principal).
   * Agua restante en masa final: $A_{\text{final}} = A_{\text{total}} - A_{\text{pref}}$ (validar que $A_{\text{final}} \ge 0$; mostrar advertencia si el prefermento pide más agua que la fórmula total).
   * Resto de ingredientes (sal, azúcar, grasas, levadura restante si aplica).

### 3.5. Conversión Automática al Crear Recetas
El editor de recetas debe ofrecer dos modos de entrada:
* **Modo Porcentaje ($\%$):** El usuario escribe los porcentajes panaderos directamente (validando que las harinas sumen $100\%$).
* **Modo Gramos ($\text{g}$):** El usuario escribe su receta tradicional en gramos. La app suma automáticamente todos los ingredientes marcados como harina ($H_{\text{base}}$) y calcula el porcentaje de cada ingrediente como:
  $$\%_i = \left(\frac{\text{gramos}_i}{H_{\text{base}}}\right) \times 100$$
  Al guardar en base de datos, siempre se almacenan los porcentajes exactos con hasta 2 decimales.

---

## 4. Esquema de Base de Datos (Supabase / PostgreSQL)

Crear una migración SQL en `supabase/migrations/001_initial_schema.sql` con las siguientes tablas y políticas **Row Level Security (RLS)**.

### 4.1. Tablas

```sql
-- 1. Recetas
create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  description text,
  category text default 'General', -- ej: Dulce, Salado, Artesanal, Molde
  default_unit_weight numeric(8,2) not null default 80, -- peso sugerido por pieza en gramos
  default_waste_pct numeric(5,2) not null default 2.0, -- merma sugerida (%)
  notes text, -- tiempos de fermentación, temperatura de horno, etc.
  is_starter_template boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Ingredientes de cada receta
create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  name text not null,
  category text not null check (category in ('flour', 'liquid', 'yeast', 'salt', 'fat', 'sugar', 'other')),
  percentage numeric(7,3) not null check (percentage > 0),
  sort_order integer not null default 0
);

-- 3. Prefermento opcional (1 a 1 con receta)
create table public.recipe_preferments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null unique references public.recipes(id) on delete cascade,
  name text not null, -- ej: "Poolish 12h", "Esponja", "Masa Madre"
  type text not null check (type in ('poolish', 'sponge', 'sourdough')),
  flour_percentage numeric(5,2) not null check (flour_percentage > 0 and flour_percentage < 100),
  hydration_percentage numeric(5,2) not null check (hydration_percentage > 0),
  yeast_percentage numeric(5,3) not null default 0.2,
  target_flour_name text, -- opcional: nombre de la harina a descontar
  fermentation_notes text
);
```

### 4.2. Seguridad (RLS)
* Habilitar RLS en las 3 tablas.
* En `recipes`: los usuarios solo pueden hacer `SELECT`, `INSERT`, `UPDATE` y `DELETE` cuando `auth.uid() = user_id`.
* En `recipe_ingredients` y `recipe_preferments`: permitir operaciones solo si existe la receta padre perteneciente a `auth.uid()`.

### 4.3. Recetas Base Automáticas (Onboarding)
Crear una función y un trigger `on_auth_user_created` en Supabase (o una acción idempotente en el primer login si el usuario tiene 0 recetas) que inserte **4 recetas base reales**:

1. **Pan Dulce Suave** (Peso sugerido: `50 g` por unidad)
   * Harina panadera: $100\%$ (`flour`)
   * Agua / Leche: $45\%$ (`liquid`)
   * Azúcar: $20\%$ (`sugar`)
   * Mantequilla / Margarina: $12\%$ (`fat`)
   * Huevo: $10\%$ (`other`)
   * Levadura seca instantánea: $1.5\%$ (`yeast`)
   * Sal: $1.5\%$ (`salt`)
   * *Notas:* Hornear a $175^\circ\text{C}$ por 15–18 min.

2. **Pan de Hamburguesa (con Esponja)** (Peso sugerido: `90 g` por unidad)
   * Harina panadera: $100\%$ (`flour`)
   * Agua: $52\%$ (`liquid`)
   * Azúcar: $10\%$ (`sugar`)
   * Mantequilla: $8\%$ (`fat`)
   * Huevo: $8\%$ (`other`)
   * Leche en polvo: $4\%$ (`other`)
   * Levadura seca instantánea: $1.5\%$ (`yeast`)
   * Sal: $1.8\%$ (`salt`)
   * *Prefermento (Esponja):* $25\%$ de harina, $60\%$ de hidratación, $0.5\%$ de levadura. Fermentar 1–2 horas antes del amasado final.

3. **Pan Francés / Canilla (con Poolish)** (Peso sugerido: `250 g` por unidad)
   * Harina panadera: $100\%$ (`flour`)
   * Agua: $62\%$ (`liquid`)
   * Sal: $2\%$ (`salt`)
   * Levadura seca instantánea: $0.8\%$ (`yeast`)
   * Azúcar (opcional para color): $1\%$ (`sugar`)
   * *Prefermento (Poolish):* $20\%$ de harina, $100\%$ de hidratación, $0.2\%$ de levadura. Fermentar 8–12 horas en frío o 3 horas a temperatura ambiente.

4. **Pan de Molde Integral (Múltiples Harinas)** (Peso sugerido: `600 g` por molde)
   * Harina panadera blanca: $70\%$ (`flour`)
   * Harina integral de trigo: $30\%$ (`flour`)
   * Agua: $68\%$ (`liquid`)
   * Miel o azúcar morena: $6\%$ (`sugar`)
   * Aceite vegetal o mantequilla: $5\%$ (`fat`)
   * Sal: $2\%$ (`salt`)
   * Levadura seca instantánea: $1.2\%$ (`yeast`)

---

## 5. Diseño de Interfaz y Experiencia de Usuario (UI/UX)

### 5.1. Dirección Estética
* **Identidad Visual:** Estética cálida, artesanal y moderna, inspirada en un cuaderno de panadería limpio. Evitar gradientes morados/neón genéricos.
* **Paleta sugerida:**
  * Fondo principal: Blanco hueso / harina cálida (`#FAF8F5`) y tarjetas blancas (`#FFFFFF`) con bordes sutiles (`#E7E2DA`).
  * Texto principal: Carbón cálido (`#1C1917`), texto secundario piedra (`#57534E`).
  * Acento primario: Corteza de pan / Terracota ámbar (`#B45309` / `#C2410C`).
  * Acento de éxito (ingrediente pesado): Verde salvia (`#15803D`).
* **Tipografía:** Números en `tabular-nums` (fuente monoespaciada o con cifras tabulares) para que todos los pesos en gramos queden perfectamente alineados en las tablas de pesaje.

### 5.2. Pantallas y Flujos Clave
1. **Landing / Auth (`/`, `/login`, `/register`):**
   * Explicación breve y visual de ForPan con acceso directo a Iniciar Sesión o Crear Cuenta.
2. **Libro de Recetas (`/dashboard`):**
   * Barra de búsqueda por nombre y filtro por categoría.
   * Tarjetas limpias mostrando: nombre, hidratación total (%), peso sugerido por pieza, etiquetas visuales si usa *Múltiples Harinas* o *Prefermento*.
   * Acciones rápidas: Abrir Calculadora, Editar, Duplicar y Eliminar (con confirmación).
3. **Calculadora y Modo Pesaje (`/recipes/[id]`):**
   * **Panel superior de configuración:** Selector de modo (*Piezas × Peso*, *Peso Total*, *Harina Disponible*), inputs grandes y fáciles de tocar en móvil, y control deslizable o input rápido para **Merma ($\%$)**.
   * **Resumen instantáneo:** Muestra Peso Total de Masa, Hidratación Global ($\%$) y Unidades Totales.
   * **Lista de Pesaje Interactiva:**
     * Si hay prefermento, divide claramente en **Fase 1: Prefermento** y **Fase 2: Masa Final**.
     * Cada fila tiene un checkbox grande para ir tachando ingredientes ya pesados en la balanza.
     * Formateo inteligente: mostrar decimales solo en cantidades pequeñas (ej. levadura o sal $< 20\text{ g}$ con 1 decimal; cantidades mayores redondeadas al entero o 1 decimal, con botón toggle para ver en `g` o `kg`).
     * Botón opcional **"Mantener pantalla encendida"** usando la *Screen Wake Lock API* del navegador para que el teléfono no se bloquee mientras el panadero pesa.
4. **Creador / Editor de Recetas (`/recipes/new` y `/recipes/[id]/edit`):**
   * Switch claro entre **Ingresar en Porcentajes ($\%$)** e **Ingresar en Gramos ($\text{g}$)**.
   * Bloque dedicado a **Harinas Base** con indicador en tiempo real de que la suma es $100\%$ (en modo porcentaje).
   * Bloque de **Otros Ingredientes** con selector de categoría.
   * Bloque desplegable opcional para configurar un **Prefermento**.

---

## 6. Estructura de Carpetas Sugerida
```text
src/
├── app/
│   ├── (auth)/
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── dashboard/page.tsx
│   ├── recipes/
│   │   ├── new/page.tsx
│   │   └── [id]/
│   │       ├── page.tsx          # Calculadora y Modo Pesaje
│   │       └── edit/page.tsx     # Editor de receta
│   ├── layout.tsx
│   └── page.tsx                  # Landing
├── components/
│   ├── ui/                       # Componentes de shadcn/ui
│   ├── recipes/
│   │   ├── recipe-card.tsx
│   │   ├── recipe-form.tsx
│   │   ├── baker-calculator.tsx
│   │   └── weighing-checklist.tsx
│   └── layout/
│       └── navbar.tsx
├── lib/
│   ├── baker-math.ts             # Motor matemático puro
│   ├── baker-math.test.ts        # Tests unitarios del cálculo
│   ├── validations/recipe.ts     # Esquemas Zod
│   └── supabase/
│       ├── client.ts
│       ├── server.ts
│       └── middleware.ts
└── types/
    └── recipe.ts
```

---

## 7. Plan de Implementación por Fases (Instrucciones de Ejecución)
Ejecuta el proyecto en este orden y verifica cada fase antes de pasar a la siguiente:

1. **Fase 1 — Base y Configuración:** Inicializar Next.js + Tailwind + `shadcn/ui`, configurar clientes de Supabase (`client.ts`, `server.ts`, `middleware.ts`) y crear la migración SQL con tablas, políticas RLS y el seed de las 4 recetas base.
2. **Fase 2 — Motor Matemático y Tests:** Implementar `src/lib/baker-math.ts` cubriendo los 3 modos de cálculo, merma, múltiples harinas, prefermentos y conversión gramos $\leftrightarrow$ porcentajes. Escribir tests unitarios para validar precisión matemática.
3. **Fase 3 — Autenticación y Dashboard:** Construir login/registro, protección de rutas, onboarding con las 4 recetas base y vista del Libro de Recetas con búsqueda y filtros.
4. **Fase 4 — Creador y Editor de Recetas:** Implementar el formulario completo con validación Zod, soporte para múltiples harinas, switch gramos/porcentajes y configuración de prefermentos.
5. **Fase 5 — Calculadora y Modo Pesaje:** Construir la pantalla principal de producción con actualización instantánea, checklist interactivo por fases, formateo `g/kg` y Wake Lock API.
6. **Fase 6 — Pulido UI/UX:** Revisar estados vacíos, mensajes de error claros en español, contraste, `tabular-nums` y responsividad en móviles (`360px` a `1280px`).