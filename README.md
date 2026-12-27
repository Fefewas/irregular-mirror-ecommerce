# Irregular Mirror

Aplicación de tienda con frontend React/Vite y API Express en `api/`.

## Desarrollo

Instala las dependencias de ambos proyectos:

```sh
npm install
npm --prefix api install
```

Configura las variables de entorno del backend en `api/.env` y `VITE_API_URL` en `.env.local` del frontend. Para desarrollo local, la URL del frontend debe apuntar a la API, normalmente `http://localhost:3000/api`.

Inicia el frontend y el backend en terminales separadas:

```sh
npm run dev
npm run api:dev
```

Para iniciar el backend sin modo de desarrollo:

```sh
npm run api:start
```
