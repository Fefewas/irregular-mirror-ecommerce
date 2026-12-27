const express = require("express");

const authRoutes = require("./auth");
const categoryRoutes = require("./categories");
const storageRoutes = require("./storage");
const productRoutes = require("./products");
const webhookRoutes = require("./webhooks");
const orderRoutes = require("./orders");

const router = express.Router();

router.use("/auth", authRoutes);
router.use("/categories", categoryRoutes);
router.use("/products", storageRoutes);
router.use("/products", productRoutes);
router.use("/wehooks", webhookRoutes);
router.use("/orders", orderRoutes);

module.exports = router;
