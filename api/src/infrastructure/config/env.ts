import { config } from "dotenv";
import type { StringValue } from "ms";

// Los secretos van en .env.local; .env queda como respaldo. Gana el primero que
// defina la variable, y las del sistema tienen prioridad sobre ambos.
config({ path: process.env.DOTENV_CONFIG_PATH ?? [".env.local", ".env"] });

function requiredEnvironmentVariable(name: string): string {
  const value = process.env[name];
  if (!value?.trim()) {
    throw new Error(`La variable de entorno ${name} es obligatoria.`);
  }
  return value;
}

function isJwtExpiration(value: string): value is StringValue {
  return /^[1-9]\d*(?:s|m|h|d|w|y)$/i.test(value);
}

function requiredJwtExpiration(name: string): StringValue {
  const value = requiredEnvironmentVariable(name);
  if (!isJwtExpiration(value)) {
    throw new Error(
      `La variable de entorno ${name} debe usar una duración JWT como 15m, 1h o 1d.`,
    );
  }
  return value;
}

const configuredPort = process.env.PORT;
const port = configuredPort ? Number(configuredPort) : 3000;

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error("La variable de entorno PORT debe ser un puerto válido.");
}

// Número de proxies delante de la API. Sin esto, tras un proxy todos los clientes
// comparten IP y el límite de intentos los bloquearía a todos a la vez.
const trustProxy = Number(process.env.TRUST_PROXY ?? 0);

if (!Number.isInteger(trustProxy) || trustProxy < 0) {
  throw new Error("La variable de entorno TRUST_PROXY debe ser un entero.");
}

// Orígenes (separados por comas) desde los que el navegador puede usar la API.
// Se normalizan porque el navegador envía el origen sin ruta ni barra final.
function parseOrigins(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const url = URL.canParse(item) ? new URL(item) : null;
      if (!url || !/^https?:$/.test(url.protocol)) {
        throw new Error(
          "La variable de entorno FRONTEND_URL debe contener URLs completas, como https://mitienda.com.",
        );
      }
      return url.origin;
    });
}

const env = {
  port,
  trustProxy,
  allowedOrigins: parseOrigins(
    process.env.FRONTEND_URL?.trim() || "http://localhost:5173",
  ),
  supabase: {
    url: requiredEnvironmentVariable("SUPABASE_URL"),
    publishableKey: process.env.SUPABASE_PUBLISHABLE_KEY,
    secretKey: requiredEnvironmentVariable("SUPABASE_SECRET_KEY"),
    jwksUrl: process.env.SUPABASE_JWKS_URL,
  },
  jwt: {
    secret: requiredEnvironmentVariable("JWT_SECRET"),
    expireTime: requiredJwtExpiration("JWT_EXPIRES_IN"),
  },
  admin: {
    username: requiredEnvironmentVariable("ADMIN_USERNAME"),
    password: requiredEnvironmentVariable("ADMIN_PASSWORD"),
  },
  wompi: {
    baseUrl: process.env.WOMPI_BASE_URL,
    publicKey: process.env.WOMPI_PUBLIC_KEY,
    privateKey: process.env.WOMPI_PRIVATE_KEY,
    eventsKey: process.env.WOMPI_EVENTS_KEY,
    integrityKey: process.env.WOMPI_INTEGRITY_KEY,
  },
  email: {
    host: process.env.EMAIL_HOST,
    port: process.env.EMAIL_PORT,
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
    from: process.env.EMAIL_FROM,
    adminRecipient: process.env.ADMIN_NOTIFICATION_EMAIL,
  },
};

export = env;
