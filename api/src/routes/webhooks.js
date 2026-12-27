const express = require("express");

const controller = require("../controllers/webhookController");

const router = express.Router();

router.post("/wompi", controller.wompi);

module.exports = router;
