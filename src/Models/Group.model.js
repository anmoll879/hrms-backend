//src/Models/Group.model.js
const mongoose = require("mongoose");

const GroupSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    members: [
      {
        userId: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
    description: { type: String, default: "" },
    admins: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    groupAvatar: { type: String },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    pinnedMessages: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Message",
        },
      ],
      default: [],
    },
    unreadCounts: {
      type: Map,
      of: Number, // key: userId as string, value: count
      default: {},
    },
    // 📎 Invite link support (no expiry)
    lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: "Message" },

    inviteToken: { type: String, default: null },
    isInviteLinkActive: { type: Boolean, default: false },
  },

  { timestamps: true }
);

module.exports = mongoose.model("Group", GroupSchema);
