import express from "express";
import controller = require("../controllers/categoryController");
import auth = require("../middlewares/auth");
import validate = require("../middlewares/validate");
import categorySchema = require("../validators/categoryValidator");

const router = express.Router();

router.get("/", controller.getAll);
router.post("/", auth, validate(categorySchema), controller.create);
router.put("/:id", auth, validate(categorySchema), controller.update);
router.patch("/:id", auth, controller.delete);

export = router;
