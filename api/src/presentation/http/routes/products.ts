import express from "express";
import controller = require("../controllers/productController");
import auth = require("../middlewares/auth");
import validate = require("../middlewares/validate");
import productSchema = require("../validators/productValidator");

const router = express.Router();

router.get("/", controller.getAll);
router.get("/:slug", controller.getBySlug);
router.post("/", auth, validate(productSchema), controller.create);
router.put("/:id", auth, validate(productSchema), controller.update);
router.patch("/:id", auth, controller.delete);

export = router;
