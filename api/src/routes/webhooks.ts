import express from "express";
import controller = require("../controllers/webhookController");
import validate = require("../middlewares/validate");
import wompiWebhookSchema = require("../validators/wompiWebhookValidator");

const router = express.Router();

router.post("/wompi", validate(wompiWebhookSchema), controller.wompi);

export = router;
