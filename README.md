# Irregular Mirror

Aplicación de tienda con frontend React/Vite y API Express en `api/`.

## Arquitectura

Frontend (`src/`) y API (`api/src/`) siguen Clean Architecture. Las dependencias apuntan siempre hacia el dominio.

| Capa | Contiene | Puede importar |
|---|---|---|
| `domain/` | Entidades y reglas de negocio puras | `domain` |
| `application/` | Casos de uso y puertos (interfaces) | `application`, `domain` |
| `infrastructure/` | Implementaciones de los puertos: Supabase, Wompi, SMTP, JWT, `fetch`, `localStorage` | `infrastructure`, `application`, `domain` |
| `presentation/` | HTTP con Express en la API; componentes y páginas React en el frontend | `presentation`, `application`, `domain` |
| `main/` | Raíz de composición: conecta puertos con implementaciones | todas |

En la API, `app.ts` y `server.ts` son los puntos de entrada y la composición está en `api/src/main/container.ts`. En el frontend, el punto de entrada es `src/main/main.tsx` y la interfaz recibe los servicios con `useServices()`. Las pruebas `architecture.test.ts` de cada proyecto fallan si una capa importa algo que no le corresponde.

Para agregar una función: regla en `domain/`, caso de uso y puerto en `application/`, implementación en `infrastructure/`, interfaz en `presentation/` y conexión en `main/container.ts`.

## Desarrollo

Instala las dependencias de ambos proyectos:

```sh
npm install
npm --prefix api install
```

Crea los archivos de entorno a partir de los ejemplos, que explican cada variable, y completa los valores:

```sh
cp .env.example .env.local
cp api/.env.example api/.env.local
```

Los secretos van solo en `api/.env.local`: el backend lo lee primero y usa `api/.env` como respaldo. El frontend toma `VITE_API_URL` del `.env.local` de la raíz. Git ignora ambos `.env.local`. Para desarrollo local, la URL del frontend debe apuntar a la API, normalmente `http://localhost:3000/api`.

La API requiere `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_USERNAME` y `ADMIN_PASSWORD`. Configura `JWT_EXPIRES_IN` como una duración con unidad, por ejemplo `15m`, `1h` o `1d`. Mantén las credenciales solo en el entorno del backend.

### Integración continua

`.github/workflows/ci.yml` corre en cada pull request y en cada push a `main`: lint, typecheck, pruebas y build del frontend; typecheck y pruebas de la API; y las pruebas SQL de inventario y envíos. No necesita secretos.

### Seguridad

El login admite 5 intentos fallidos cada 15 minutos por IP, y la consulta de pagos 30 por minuto; al pasarse responden 429. El contador vive en memoria, así que con varias instancias cada una cuenta aparte.

Si la API queda detrás de un proxy o balanceador, define `TRUST_PROXY` con el número de saltos (normalmente `1`). Sin eso, todos los clientes parecen la misma IP.

CORS solo acepta los orígenes de `FRONTEND_URL`, separados por comas (por defecto `http://localhost:5173`). CORS solo limita a los navegadores: no reemplaza la autenticación.

### Despliegue

- **Frontend (Cloudflare Pages):** `npm run build` toma `VITE_API_URL` de `.env.production`, que se sube a git y solo admite valores públicos. Una variable definida en Cloudflare Pages tiene prioridad. Cambiarla exige volver a compilar.
- **API (Render):** define `FRONTEND_URL` con el dominio del frontend antes de desplegar; sin ella, el navegador bloquea las peticiones de la tienda. Las URLs de vista previa de Pages también se bloquean si no se agregan.

### Pagos Wompi y notificaciones

Para crear pedidos con firma de checkout configura `WOMPI_PUBLIC_KEY` y `WOMPI_INTEGRITY_KEY`. El webhook también requiere `WOMPI_BASE_URL`, `WOMPI_PRIVATE_KEY` y `WOMPI_EVENTS_KEY`. Configura las credenciales SMTP `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` y `EMAIL_FROM` para enviar notificaciones, y `ADMIN_NOTIFICATION_EMAIL` para recibir un aviso por cada venta pagada (vacío = sin avisos). Comprueba que el servidor permita salida SMTP.

El checkout redirige al [Web Checkout de Wompi](https://docs.wompi.co/docs/colombia/widget-checkout-web/) y Wompi devuelve al cliente a `/pago/resultado?id=…`, que consulta `GET /api/payments/transactions/:id`. Esa página solo informa: el pedido lo actualiza el webhook. El servidor que aloje el frontend debe servir `index.html` en esa ruta.

Para probar usa las llaves de sandbox (`pub_test_`, `prv_test_`, `test_events_`, `test_integrity_`) y `WOMPI_BASE_URL=https://sandbox.wompi.co/v1`; en producción, las `prod_` y `https://production.wompi.co/v1`. Todas deben ser del mismo ambiente. Tarjetas de prueba: `4242 4242 4242 4242` (aprobada) y `4111 1111 1111 1111` (rechazada). El webhook necesita una URL pública, así que en local solo llega a través de un túnel.

Antes de desplegar esta versión, ejecuta en el SQL Editor de Supabase, en este orden, `api/database/migrations/20261227_payment_email_outbox.sql`, `20261228_stock_on_payment.sql`, `20261229_stock_on_status.sql`, `20261230_shipping_and_consent.sql` y `20261231_shipping_formula.sql`.

`20261231_order_fulfillment.sql` (guía, notas y avisos) va al revés: ejecútala **después** de que la API nueva esté publicada, porque la anterior enviaría «pago aprobado» por cada aviso nuevo. Entre ambos pasos no marques pedidos como enviados ni guardes guías o notas.

El inventario se descuenta una sola vez cuando el pedido se confirma: pago aprobado, o cambio manual a «pagado», «enviado» o «entregado». Si no alcanza, el pedido se guarda igual, el stock queda en 0 y el panel lo marca «Sin stock suficiente». Cancelar repone lo descontado, salvo que el pedido ya estuviera enviado o entregado (en ese caso ajusta el stock a mano). Los pedidos confirmados antes de `20261229_stock_on_status.sql` no descuentan ni reponen. `api/database/tests/run.sh` prueba esta lógica en un Postgres desechable (requiere Docker).

 El webhook usa la ruta existente `POST /api/wehooks/wompi`; conserva esa URL al configurarla en Wompi. Las notificaciones se guardan en una outbox y se reintentan con espera incremental. La entrega es al menos una vez: si el proceso cae después de que SMTP acepte el mensaje y antes de marcarlo enviado, el correo podría duplicarse.

### Despacho de pedidos

En `/admin/pedidos` cada pedido muestra su siguiente paso. Al pasar a «enviado» el cliente recibe **un solo** correo con la transportadora y la guía; corregirlas después no lo repite. Si el estado se corrige antes de que salga, se descarta, también si estaba en un reintento. Los pedidos enviados antes de la migración no generan correo.

- `PATCH /api/orders/:id/status`: administrador, recibe `{ status }` y, solo con `"enviado"`, también `carrier` y `tracking_number` (`null` borra el anterior).
- `PATCH /api/orders/:id`: administrador, recibe al menos uno de `carrier`, `tracking_number` y `admin_notes`; `null` borra el dato y lo omitido no se toca.

### Envíos

El costo se calcula como lo cobra Servientrega: **cada unidad viaja en su propia caja** y paga el mayor entre su peso y el que resulta de sus medidas, según el trayecto. La fórmula vive solo en `quoteShipping` (`api/src/domain/shipping.ts`):

```
liviano = redondear arriba(máx(peso, m³ × 222))
hasta 6 kg:  kilo inicial + kilo adicional × (liviano − 1) + seguro (1 % del precio, mínimo $800)
más de 6 kg: máx(flete mínimo, redondear arriba(máx(peso, m³ × 400)) × tarifa por kilo) + seguro (1 %, mínimo $7.000)
envío = (suma de cajas + empaque) × (1 + margen), redondeado hacia arriba a $1.000
```

Todos los valores se editan en `/admin/envios`. Vienen del [tarifario oficial](https://www.servientrega.com/wps/portal/tarifas) de contado vigente desde el 1 de agosto de 2026, salvo dos: los factores 222 y 400 son de documentos anteriores de Servientrega, y **la tarifa por kilo de caja pesada es una estimación** (flete mínimo ÷ 30 kg), porque no está publicada. Cotízala antes de vender espejos grandes. Tampoco están confirmados el IVA, el recargo por tamaño ni las condiciones para vidrio.

Para poder vender hay que ejecutar `20261231_shipping_formula.sql`, asignar el trayecto de cada departamento según la ciudad de despacho (vacío = sin cobertura) y cargar en cada producto las medidas de la caja (`package_length_cm`, `package_width_cm`, `package_height_cm`, `package_weight_kg`). La columna `shipping_rates.cost` ya no se usa.

- `GET /api/shipping-rates`: público, lista `{ department, zone, updated_at }`.
- `PUT /api/shipping-rates/:department`: administrador, recibe `{ "zone": "nacional" }` o `{ "zone": null }`.
- `POST /api/shipping-quote`: público, máximo 60 por minuto e IP. Recibe `{ department, items: [{ product_id, quantity }] }` y devuelve `{ cost }`.
- `GET` y `PUT /api/shipping-settings`, `PUT /api/shipping-settings/zones/:zone`: administrador, ajustes y tarifas por trayecto.

`POST /api/orders` exige `shipping_department`, `expected_shipping_cost`, `expected_subtotal`, `accepts_data_policy: true` y `data_policy_version`. El valor cobrado lo calcula siempre la API; `expected_shipping_cost` y `expected_subtotal` (lo que vio el cliente) solo se comparan. Responde 409 `PRODUCT_PRICE_CHANGED` si cambió algún precio, 409 `STORE_OUTDATED` si falta `expected_subtotal` (tienda abierta desde antes de actualizarla), 409 `SHIPPING_COST_CHANGED` si el envío cambió, 409 `SHIPPING_UNAVAILABLE` si no hay cobertura, 409 `PACKAGE_DATA_MISSING` si un producto no tiene medidas de caja, 409 `PACKAGE_TOO_LARGE` si excede los límites del destino y 409 `DATA_POLICY_CHANGED` si el cliente vio otra versión de la política.

### Políticas y datos del negocio

Los datos del vendedor están en `src/presentation/content/store.ts` y los textos en `policies.ts`, en la misma carpeta. Una política con datos en `null` no se enlaza ni se abre en producción; en desarrollo se ve como borrador con la lista de lo que falta. Sin número de `whatsapp`, el botón no aparece.

Cada pedido guarda cuándo se autorizó el uso de datos y la versión de la política. Al cambiar ese texto, actualiza `dataPolicyDate` en `store.ts` y `DATA_POLICY_VERSION` en `api/src/domain/order.ts`; si no coinciden, la API rechaza los pedidos y falla una prueba.

**Antes de publicar:** completa `store.ts` y haz revisar los textos por un abogado. En producción, el checkout no deja pagar mientras la política de datos tenga pendientes. Después ejecuta la migración, publica API y frontend juntos, asigna los trayectos y carga las medidas de cada caja.

### Errores de la API

Todos los errores salen por `sendError` (`api/src/presentation/http/errorResponse.ts`) con el mismo formato:

```json
{ "success": false, "error": { "code": "PRODUCT_NOT_FOUND", "message": "Producto no encontrado.", "status": 404 } }
```

Los de validación (`VALIDATION_ERROR`) añaden `error.details`, una lista de `{ field, message }`. Para un error nuevo, lanza un `DomainError` (o `notFound`, `conflict`, `invalidRequest` de `domain/errors.ts`). Cualquier otra excepción responde 500 con un mensaje genérico y el detalle queda solo en el log.

### Edición de productos

`PUT /api/products/:id` deja intactos los campos que no se envían. Para cambiar `stock` hay que enviar también `expected_stock` (la cantidad que se estaba viendo); si el stock ya es otro, responde 409 `PRODUCT_STOCK_CHANGED` y no guarda nada.

### Borrado lógico

Eliminar un producto o una categoría lo marca con `is_deleted`. Los listados (`GET /api/products`, `GET /api/categories`) y la consulta por slug no lo devuelven. El slug sigue reservado.

Solo los productos activos son públicos: `GET /api/products` exige el JWT de administrador salvo con `active=true`, y `GET /api/products/:slug` responde 404 si el producto está inactivo.

### Carga de imágenes

El endpoint `POST /api/products/upload-image` requiere un JWT de administrador y recibe una imagen en el campo `image` de `multipart/form-data`. Acepta JPEG, PNG y WebP, hasta 5 MB; valida el contenido del archivo además del MIME declarado. La respuesta conserva la URL en `data.url`. El formulario de producto del panel usa este endpoint; una imagen subida y no guardada queda en el bucket.

Verifica los tipos y ejecuta las pruebas del frontend (Vitest) con:

```sh
npm run typecheck
npm test
```

El frontend usa TypeScript 6 porque `typescript-eslint` aún no admite la versión 7 que usa la API.

Inicia el frontend y el backend en terminales separadas:

```sh
npm run dev
npm run api:dev
```

Para iniciar el backend sin modo de desarrollo:

```sh
npm --prefix api run build
npm run api:start
```

Verifica los tipos y ejecuta las pruebas de la API con:

```sh
npm --prefix api run typecheck
npm --prefix api test
```

## Referencia: archivos retirados en la migración a TypeScript

El 2026-12-28 se retiraron 36 archivos de `src/` que ningún punto de entrada importaba, en ninguno de los commits revisados. Siguen en el historial de Git; el commit `c537d91` los contiene todos. Para consultar uno sin restaurarlo:

```sh
git show c537d91:src/components/ui/carousel.jsx
```

Las rutas de estas tablas son las anteriores a la reestructuración; lo que recuperes de `components/` va ahora en `src/presentation/components/`. Estaban en JavaScript y varios no compilaban con la configuración actual (alias `@/` sin configurar o paquetes sin instalar). Si vas a necesitar un componente de `ui/`, conviene traer la versión TypeScript actual de [shadcn/ui](https://ui.shadcn.com/docs/components) en lugar de restaurar el antiguo.

### Componentes que probablemente sirvan al crecer la plataforma

| Archivo (bajo `src/`) | Para qué funcionaba | Cuándo recuperarlo | Nota |
|---|---|---|---|
| `components/ui/chart.jsx` | Contenedor, tooltip y leyenda para gráficas de `recharts` | Estadísticas de ventas en el dashboard | La API aún no entrega estadísticas |
| `components/ui/carousel.jsx` | Carrusel deslizable con botones anterior/siguiente | Galería de producto o destacados | Requiere `embla-carousel-react` |
| `components/ui/calendar.jsx` | Calendario para elegir fechas (`react-day-picker`) | Filtro de pedidos por fecha | Usaba una API antigua de la librería |
| `components/ui/popover.jsx` | Panel flotante anclado a un botón | Selector de fecha, filtros | |
| `components/ui/slider.jsx` | Control deslizante de valores | Filtro por precio | |
| `components/ui/tabs.jsx` | Contenido en pestañas | Ficha de producto, secciones del panel | |
| `components/ui/accodion.jsx` | Secciones plegables | Preguntas frecuentes, cuidados del producto | |
| `components/ui/breadcrumb.jsx` | Ruta de navegación (migas de pan) | Catálogo con categorías y detalle | |
| `components/ui/alert.jsx` | Recuadro de aviso destacado | Avisos de stock, pago o errores | |
| `components/ui/dropdown-menu.jsx` | Menú desplegable de acciones | Acciones por fila en el panel | |

### Otros componentes de interfaz

| Archivo (bajo `src/components/ui/`) | Para qué funcionaba |
|---|---|
| `aspect-ratio.jsx` | Mantener la proporción de imágenes o video |
| `avatar.jsx` | Foto de usuario con iniciales de respaldo |
| `collapsible.jsx` | Mostrar y ocultar un bloque |
| `command.jsx` | Buscador tipo paleta de comandos (`cmdk`) |
| `context-menu.jsx` | Menú de clic derecho |
| `drawer.jsx` | Panel inferior deslizable para móvil (`vaul`) |
| `hover-card.jsx` | Vista previa al pasar el cursor |
| `input-otp.jsx` | Casillas para códigos de un solo uso (`input-otp`) |
| `menubar.jsx` | Barra de menús tipo aplicación de escritorio |
| `navigation-menu.jsx` | Menú principal con submenús desplegables |
| `progess.jsx` | Barra de progreso |
| `resizable.jsx` | Paneles redimensionables; incompatible con la versión instalada de `react-resizable-panels` |
| `scroll-area.jsx` | Zona con barra de desplazamiento personalizada |
| `separator.jsx` | Línea divisoria |
| `sidebar.jsx` | Barra lateral plegable completa; hoy cumple esa función `AdminLayout` |
| `toggle.jsx`, `toggle-group.jsx` | Botones de activar/desactivar, solos o agrupados |
| `toast.jsx`, `toaster.jsx`, `use-toast.jsx` | Sistema de notificaciones propio; la aplicación usa `sonner` |
| `sonner.jsx` | Envoltorio de `sonner` con tema claro/oscuro; requería `next-themes` |

### Autenticación y utilidades

| Archivo (bajo `src/`) | Para qué funcionaba |
|---|---|
| `components/ProtectedRoute.jsx` | Guard de rutas basado en `AuthContext`, un módulo que no existía; hoy lo cubre `AdminRoute` |
| `components/UserNotRegisteredError.jsx` | Pantalla de "acceso restringido" para usuarios no registrados |
| `components/GoogleIcon.jsx` | Logo de Google para un botón de inicio de sesión |
| `hooks/use-mobile.jsx` | Detectar pantallas de menos de 768 px; lo usaba `sidebar` |
| `lib/app-params.js` | Leer parámetros de la URL (`access_token`, `from_url`) y guardarlos en `localStorage` |
