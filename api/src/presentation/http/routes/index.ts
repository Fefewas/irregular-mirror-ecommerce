import express from "express";
import authRoutes = require("./auth");
import categoryRoutes = require("./categories");
import orderRoutes = require("./orders");
import productRoutes = require("./products");
import storageRoutes = require("./storage");
import webhookRoutes = require("./webhooks");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/products", storageRoutes);
router.use("/products", productRoutes);
router.use("/wehooks", webhookRoutes);
router.use("/orders", orderRoutes);

export = router;
