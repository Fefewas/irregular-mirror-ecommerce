const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const morgan = require("morgan");

const routes = require("./routes");
const errorHandler = require("./middlewares/errorHandler");

const app = express();

//global middlewares
app.use(helmet());
app.use(cors());
app.use(compression());
app.use(morgan("dev"));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

//main route
app.get("/", (req, res) => {
  res.status(200).json({ success: true, message: "Irregular Mirror API" });
});

//API
app.use("/api", routes);

// 404
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Ruta no encontrada" });
});

// global handler error
app.use(errorHandler);

module.exports = app;
