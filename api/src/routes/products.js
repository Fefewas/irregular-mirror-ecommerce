const express = require("express");
const controller = require("../controllers/productController");
const validate = require("../middlewares/validate");
const auth = require("../middlewares/auth");
const productSchema = require("../validators/productValidator");

const router = express.Router();

//public routes
router.get("/", controller.getAll);
router.get("/:slug", controller.getBySlug);

//admin routes
router.post("/", auth, validate(productSchema), controller.create);
router.put("/:id", auth, validate(productSchema), controller.update);
router.patch("/:id", auth, controller.delete);

module.exports = router;
