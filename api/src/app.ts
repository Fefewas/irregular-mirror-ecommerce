import compression from "compression";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import routes = require("./routes");
import errorHandler = require("./middlewares/errorHandler");

const app = express();

app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan("dev"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
  res.status(200).json({ success: true, message: "Irregular Mirror API" });
});

app.use("/api", routes);

app.use((_req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});

app.use(errorHandler);

export = app;
