# API 02 — Catálogo y CRUD de categorías/productos

**Estado:** [~] En progreso · **Responsable:** usuario, único responsable de la migración  
**Dependencia:** [api-01-base.md](./api-01-base.md)  
**Inicio:** 2026-12-27 · **Cierre:** —

## Alcance

Lectura pública de categorías y productos, filtros, ordenamiento y consulta por slug, desde rutas hasta Supabase. Los módulos de categorías y productos también contienen sus rutas y operaciones administrativas; se migrarán en conjunto para evitar duplicar la misma capa. El middleware JWT existente se conserva hasta el siguiente slice.

## Pasos

- [x] Definir tipos de base de datos, categoría, producto, filtros y respuestas.
- [x] Convertir repositorios específicos, servicios, validadores, controladores y rutas de categorías/productos.
- [x] Dejar `baseRepository.js` temporalmente para el módulo de pedidos; migrarlo junto con `orderRepository` en API 05 para conservar sus tipos específicos.
- [x] Tipar y validar explícitamente `req.query`, cuerpos y parámetros de ruta.
- [ ] Mantener URLs y formas de respuesta HTTP existentes; corregir solo errores que impidan la migración o validación.
- [x] Probar consultas públicas, filtros, slug inexistente, entradas inválidas y operaciones CRUD sin autorización.
- [x] Usar stubs/mocks en pruebas; no conectar ni modificar datos de producción.

## Criterio de salida

- [x] Endpoints de categorías y productos compilan con tipos explícitos.
- [x] Filtros, orden y respuestas mantienen su contrato; las rutas de escritura siguen protegidas por el middleware JWT.

## Ejecución

- **Fecha de inicio/cierre:** 2026-12-27 / 2026-12-27
- **Comandos y resultados:** `npm --prefix api run typecheck` pasó; `npm --prefix api test` pasó (10 pruebas, incluye build); `npm run build` pasó con la advertencia existente de chunk mayor a 500 kB; `git diff --check` pasó.
- **Bloqueos/defectos preexistentes:** los filtros `category` siguen comparándose con `category_id`, aunque el frontend envía un slug; se conserva el comportamiento previo, queda documentado para una corrección de contrato separada y no bloquea esta migración.
