//src/Models/Announcement.model.js
const mongoose = require("mongoose");

const AnnouncementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    message: {
      type: String,
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Optional file attachments
    attachments: [
      {
        url: String,        // cloudinary or s3 link
        fileName: String,
        fileType: String,   // pdf, image, docx, etc.
      }
    ],

    // Optional expiry (hide after date)
    expiresAt: {
      type: Date,
      default: null,
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },

  { timestamps: true }
);

module.exports = mongoose.model("Announcement", AnnouncementSchema);
