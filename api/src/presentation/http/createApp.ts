import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { notFound } from "../../domain/errors";
import { sendError } from "./errorResponse";
import errorHandler = require("./middlewares/errorHandler");
import { createRouter, type HttpDependencies } from "./routes";

export function createApp(
  deps: HttpDependencies,
  allowedOrigins: string[],
  trustProxy = 0,
) {
  const app = express();
  app.set("trust proxy", trustProxy);

  app.use(helmet());
  app.use(cors({ origin: allowedOrigins }));
  app.use(compression());
  app.use(morgan("dev"));

  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  app.get("/", (_req, res) => {
    res.status(200).json({ success: true, message: "Irregular Mirror API" });
  });

  app.use("/api", createRouter(deps));

  app.use((_req, res) => {
    sendError(res, notFound("ROUTE_NOT_FOUND", "Ruta no encontrada"));
  });

  app.use(errorHandler);

  return app;
}
