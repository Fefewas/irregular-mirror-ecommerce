const express = require("express");
const controller = require("../controllers/orderController");
const validate = require("../middlewares/validate");
const orderSchema = require("../validators/orderValidator");
const auth = require("../middlewares/auth");

const router = express.Router();

//public routes
router.post("/", validate(orderSchema), controller.create);

//admin routes
router.get("/", auth, controller.getAll);
router.get("/:id", auth, controller.getById);
router.patch(
  "/:id/status",
  auth,
  validate(orderSchema),
  controller.updateStatus,
);

module.exports = router;
