# Irregular Mirror

Aplicación de tienda con frontend React/Vite y API Express en `api/`.

## Desarrollo

Instala las dependencias de ambos proyectos:

```sh
npm install
npm --prefix api install
```

Configura las variables de entorno del backend en `api/.env` y `VITE_API_URL` en `.env.local` del frontend. Para desarrollo local, la URL del frontend debe apuntar a la API, normalmente `http://localhost:3000/api`.

La API requiere `SUPABASE_URL`, `SUPABASE_SECRET_KEY`, `JWT_SECRET`, `JWT_EXPIRES_IN`, `ADMIN_USERNAME` y `ADMIN_PASSWORD`. Configura `JWT_EXPIRES_IN` como una duración con unidad, por ejemplo `15m`, `1h` o `1d`. Mantén las credenciales solo en el entorno del backend.

### Pagos Wompi y notificaciones

Para crear pedidos con firma de checkout configura `WOMPI_PUBLIC_KEY` y `WOMPI_INTEGRITY_KEY`. El webhook también requiere `WOMPI_BASE_URL`, `WOMPI_PRIVATE_KEY` y `WOMPI_EVENTS_KEY`. Configura las credenciales SMTP `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS` y `EMAIL_FROM` para enviar notificaciones.

Antes de desplegar esta versión, ejecuta `api/database/migrations/20261227_payment_email_outbox.sql` en el SQL Editor de Supabase. El webhook usa la ruta existente `POST /api/wehooks/wompi`; conserva esa URL al configurarla en Wompi. Las notificaciones se guardan en una outbox y se reintentan con espera incremental. La entrega es al menos una vez: si el proceso cae después de que SMTP acepte el mensaje y antes de marcarlo enviado, el correo podría duplicarse.

### Carga de imágenes

El endpoint `POST /api/products/upload-image` requiere un JWT de administrador y recibe una imagen en el campo `image` de `multipart/form-data`. Acepta JPEG, PNG y WebP, hasta 5 MB; valida el contenido del archivo además del MIME declarado. La respuesta conserva la URL en `data.url`.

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
