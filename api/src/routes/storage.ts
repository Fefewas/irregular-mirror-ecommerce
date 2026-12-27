import express from "express";
import auth = require("../middlewares/auth");
import upload = require("../middlewares/upload");
import controller = require("../controllers/storageController");

const router = express.Router();

router.post("/upload-image", auth, upload, controller.uploadProductImage);

export = router;
