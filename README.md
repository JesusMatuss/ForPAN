# ForPan — Recetario y Calculadora de Porcentaje Panadero

**ForPan** es una aplicación web diseñada para panaderos artesanales, emprendedores y pequeñas panaderías. Permite gestionar un recetario personal de masas en la nube y escalar cualquier fórmula al gramo exacto en segundos utilizando el **porcentaje panadero**.

## Características principales

- **Motor Matemático Panadero (`src/lib/baker-math.ts`):**
  - Soporte para **múltiples harinas base** (validación automática al 100%).
  - **3 modos de escalamiento:** Por Unidades y Peso, Por Peso Total de Masa y Por Harina Disponible.
  - **Ajuste por merma (%)** configurable.
  - **Prefermentos (Poolish, Esponja, Masa Madre):** desglose automático en Fase 1 (Prefermento) y Fase 2 (Masa Final) con descuento automático de harina, agua y levadura.
  - **Conversión automática Gramos ↔ Porcentajes** al crear o editar recetas.
- **Modo Pesaje Interactivo:**
  - Checklist táctil con tachado en verde salvia (`#15803D`) y barra de progreso.
  - Formateo inteligente (`g` / `kg`) con cifras alineadas (`tabular-nums`).
  - Soporte para **Screen Wake Lock API** (*Mantener pantalla encendida*).
- **Supabase + PostgreSQL + RLS:**
  - Esquema PostgreSQL completo con **Row Level Security (RLS)** y seed automático de **4 recetas base** en `supabase/migrations/001_initial_schema.sql`.

## Inicio rápido

1. **Instalar dependencias:**
   ```bash
   npm install
   ```

2. **Configurar Supabase:**
   - Ejecuta el archivo `supabase/migrations/001_initial_schema.sql` en el SQL Editor de tu proyecto en [Supabase](https://supabase.com/dashboard).
   - Copia `.env.example` a `.env.local` y completa tus credenciales:
     ```env
     NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
     NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=tu-publishable-key-aqui
     ```

3. **Ejecutar en desarrollo:**
   ```bash
   npm run dev
   ```
   Abre `http://localhost:3000`.

4. **Tests y verificación:**
   ```bash
   npm test
   npm run typecheck
   npm run build
   ```
