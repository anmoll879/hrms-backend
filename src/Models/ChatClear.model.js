//src/Models/ChatClear.model.js
const mongoose = require("mongoose");

const chatClearSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    chatId: {
    // For private chats -> PrivateChat _id
    // For group chats -> Group _id
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
    chatType: {
      type: String,
      enum: ["private", "group"],
      required: true,
    },
    clearedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

// Prevent duplicates for same user + chat
chatClearSchema.index({ userId: 1, chatId: 1, chatType: 1 }, { unique: true });

module.exports = mongoose.model("ChatClear", chatClearSchema);
