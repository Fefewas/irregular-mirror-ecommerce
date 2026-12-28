import express from "express";
import auth = require("../middlewares/auth");
import validate = require("../middlewares/validate");
import controller = require("../controllers/orderController");
import orderSchema = require("../validators/orderValidator");
import orderStatusSchema = require("../validators/orderStatusValidator");

const router = express.Router();

router.post("/", validate(orderSchema), controller.create);
router.get("/", auth, controller.getAll);
router.get("/:id", auth, controller.getById);
router.patch(
  "/:id/status",
  auth,
  validate(orderStatusSchema),
  controller.updateStatus,
);

export = router;
