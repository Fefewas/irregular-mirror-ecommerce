const express = require("express");
const validate = require("../middlewares/validate");
const controller = require("../controllers/authController");
const authValidator = require("../validators/authValidator");

const router = express.Router();

router.post("/login", validate(authValidator), controller.login);

module.exports = router;
