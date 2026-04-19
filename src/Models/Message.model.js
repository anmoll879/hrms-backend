//src/Models/Message.model.js
const mongoose = require("mongoose");

const MessageSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    group: { type: mongoose.Schema.Types.ObjectId, ref: "Group" },
    chat: { 
      type: mongoose.Schema.Types.ObjectId,
      ref: "PrivateChat",
      default: null,       
    },
    content: { type: String, required: true },
    reactions: [
      { 
        user: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        emoji: { type: String },
      },
    ],
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    messageType: {
      type: String,
      enum: ["text", "image", "video", "file", "sticker"],
      default: "text",
    },
    isForwarded: {
      type: Boolean,
      default: false,
    },
    caption: { type: String, default: "" },

    originalMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },

    starredBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    
    status: {
      type: String,
      enum: ["sent", "delivered", "read"],
      default: "sent",
    },
    isEdited: { type: Boolean, default: false },
    seenBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Message", MessageSchema);
