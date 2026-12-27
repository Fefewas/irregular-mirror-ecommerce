const express = require("express");
const controller = require("../controllers/categoryController");
const validate = require("../middlewares/validate");
const categorySchema = require("../validators/categoryValidator");
const auth = require("../middlewares/auth");

const router = express.Router();

//public routes
router.get("/", controller.getAll);

//Admin routes
router.post("/", auth, validate(categorySchema), controller.create);
router.put("/:id", auth, validate(categorySchema), controller.update);
router.patch("/:id", auth, controller.delete);

module.exports = router;
