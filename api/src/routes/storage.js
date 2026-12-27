const express = require("express");

const upload = require("../middlewares/upload");
const controller = require("../controllers/storageController");
const auth = require("../middlewares/auth");

const router = express.Router();

router.post(
  "/upload-image",
  auth,
  upload.single("image"),
  controller.uploadProductImage,
);

module.exports = router;
