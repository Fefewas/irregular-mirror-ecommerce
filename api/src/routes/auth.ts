import express from "express";
import controller = require("../controllers/authController");
import validate = require("../middlewares/validate");
import authValidator = require("../validators/authValidator");

const router = express.Router();

router.post("/login", validate(authValidator), controller.login);

export = router;
