const express = require("express");
const router = express.Router();
const { upload } = require("../Config/cloudinary");
const auth = require("../Middlewares/auth.middleware");

router.post("/upload", auth("Employee", "Admin", "Manager"), upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    let messageType = "file";
    if (req.file.mimetype.startsWith("image/")) {
      messageType = "image";
    } else if (req.file.mimetype.startsWith("video/")) {
      messageType = "video";
    } else if (req.file.mimetype === "application/pdf") {
      messageType = "document";
    }

    res.json({
      success: true,
      file: {
        url: req.file.path,
        thumbnail: req.file.path,
        name: req.file.originalname,
        size: req.file.size,
        type: req.file.mimetype,
        messageType: messageType,
        publicId: req.file.filename,
      },
    });
  } catch (error) {
    console.error("Upload error:", error);
    res.status(500).json({ error: "File upload failed: " + error.message });
  }
});

module.exports = router;