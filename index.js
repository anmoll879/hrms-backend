require("dotenv").config();
// require("./src/Utils/markAbsent.cron");
const connectToDB = require("./src/Connections/Connect");
const app = require("./src/app");

const PrivateChat = require("./src/Models/PrivateChat.model");
const Group = require("./src/Models/Group.model");
const { User } = require("./src/Models/User.model");
const Message = require("./src/Models/Message.model");
const ChatClear = require("./src/Models/ChatClear.model");
const { deleteGroup, leaveGroup, removeMemberFromGroup } = require("./src/Utils/chat");
const notifyChatUser = require("./src/Utils/chatNotify");

const PORT = process.env.PORT || 8000;
const { Server } = require("socket.io");
const http = require("http");

const server = http.createServer(app);

const allowedOrigins = [
  "http://localhost:5173",
  "https://crm-frontend-bnsv.onrender.com",
  "https://crm-frontend-95md.onrender.com",
  "https://hrms-2-h4ow.onrender.com"
];

const io = new Server(server, {
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true
  }
});

connectToDB();

global._io = io;

io.on("connection", (socket) => {
  console.log("User connected:", socket.id);

  const userId = socket.handshake.auth.userId;


  socket.on("join", (userId) => {
    socket.join(userId);
  });

  socket.on("joinPrivateRoom", async ({ user1Id, user2Id }) => {
    try {
      console.log("joining private room");

      // Find or create the private chat room
      let chat = await PrivateChat.findOne({
        participants: { $all: [user1Id, user2Id], $size: 2 },
      });

      if (!chat) {
        chat = new PrivateChat({ participants: [user1Id, user2Id] });
        await chat.save();
      }

      const roomId = chat._id.toString();
      socket.join(roomId);

      // 🧠 Find user's last cleared timestamp
      const clearInfo = await ChatClear.findOne({
        userId: user1Id,
        chatId: roomId,
        chatType: "private",
      });

      const clearedAt = clearInfo?.clearedAt || new Date(0);

      // Fetch messages for this chat room
      // Find this section in joinPrivateRoom handler
      const messages = await Message.find({
        chat: roomId,
        createdAt: { $gt: clearedAt },
      })
        .sort({ createdAt: -1 })
        .limit(50)
        .populate({
          path: "sender",
          select: "name email",
        })
        .populate("reactions.user", "name email")
        .populate({
          path: "replyTo",
          populate: { path: "sender", select: "name email" },
        });

      // ✅ ADD THIS FILTERING CODE
      const validMessages = messages.filter(msg => {
        // Remove messages where sender is null (deleted user)
        if (!msg.sender) {
          console.log(`Filtering out message ${msg._id} with null sender`);
          return false;
        }

        // Clean up replyTo if the replied message sender was deleted
        if (msg.replyTo && !msg.replyTo.sender) {
          msg.replyTo = null;
        }

        return true;
      });

      console.log(`Original messages: ${messages.length}, Valid messages: ${validMessages.length}`);

      // 👇 Send validMessages instead of messages
      socket.emit("messageHistory", {
        roomId,
        messages: validMessages.reverse(),  // ← Now only messages with valid senders
        status: 200,
      });
      // const messages = await Message.find({
      //   chat: roomId,
      //   createdAt: { $gt: clearedAt },
      // })
      //   .sort({ createdAt: -1 })
      //   .limit(50)
      //   .populate({
      //     path: "sender",
      //     select: "name email",
      //   })
      //   .populate("reactions.user", "name email")
      //   .populate({
      //     path: "replyTo",
      //     populate: { path: "sender", select: "name email" },
      //   });

      // // console.log("message history : ", messages);

      // console.log(`User ${user1Id} joined private room: ${roomId}`);

      // // Emit messages to user who joined
      // socket.emit("messageHistory", {
      //   roomId,
      //   messages: messages.reverse(),
      //   status: 200,
      // });
    } catch (error) {
      console.error("Error joining private room:", error);
      socket.emit("error", { message: "Failed to join private chat room." });
    }
  });


  socket.on(
    "loadOlderPrivateChatMessages",
    async ({ user1Id, user2Id, beforeMessageId, limit = 50 }, callback) => {
      try {
        const chat = await PrivateChat.findOne({
          participants: { $all: [user1Id, user2Id], $size: 2 },
        });

        if (!chat) {
          return callback({
            status: 404,
            message: "Chat not found",
            messages: [],
            hasMore: false,
          });
        }

        const roomId = chat._id.toString();

        // 🧠 Find user's last clear timestamp
        const clearInfo = await ChatClear.findOne({
          userId: user1Id,
          chatId: roomId,
          chatType: "private",
        });

        const clearedAt = clearInfo?.clearedAt || new Date(0);

        const query = {
          chat: roomId,
          createdAt: { $gt: clearedAt }, // 👈 filter older messages after clear time
        };

        if (beforeMessageId) {
          const beforeMessage = await Message.findById(beforeMessageId);
          if (beforeMessage) {
            query.createdAt.$lt = beforeMessage.createdAt;
          }
        }

        const messages = await Message.find(query)
          .sort({ createdAt: -1 })
          .limit(limit)
          .populate({
            path: "sender",
            select: "name email"
          })
          .populate("reactions.user", "name email")
          .populate({
            path: "replyTo",
            populate: { path: "sender", select: "name email" },
          });

        // Add filtering before callback
        const validMessages = messages.filter(msg => {
          if (!msg.sender) return false;
          if (msg.replyTo && !msg.replyTo.sender) msg.replyTo = null;
          return true;
        });

        callback({
          status: 200,
          message: "Older messages fetched successfully",
          roomId,
          participants: chat.participants,
          messages: validMessages.reverse(),
          hasMore: messages.length === limit,
        });
        // const messages = await Message.find(query)
        //   .sort({ createdAt: -1 })
        //   .limit(limit)
        //   .populate({
        //     path: "sender",
        //     select: "name email"
        //   })
        //   .populate("reactions.user", "name email")
        //   .populate({
        //     path: "replyTo",
        //     populate: { path: "sender", select: "name email" },
        //   });

        // callback({
        //   status: 200,
        //   message: "Older messages fetched successfully",
        //   roomId,
        //   participants: chat.participants,
        //   messages: messages.reverse(),
        //   hasMore: messages.length === limit,
        // });
      } catch (error) {
        console.error("Error loading older messages:", error);
        callback({
          status: 500,
          message: "Failed to load older messages",
          messages: [],
          hasMore: false,
        });
      }
    }
  );



  socket.on("joinGroupRoom", async ({ groupId, userId }) => {
    socket.join(groupId);
    console.log("joined group");
    try {
      const group = await Group.findById(groupId)
        .populate("members.userId", "name email")
        .populate("createdBy", "name email")
        .populate("admins", "name email");

      console.log("group : ", group);

      if (!group) {
        socket.emit("error", { message: "Group not found." });
        return;
      }

      const isMember = group.members.some(
        (m) => m.userId._id.toString() === userId.toString());

      if (!isMember) {
        socket.emit("error", {
          message: "You are not a member of this group.",
        });
        return;
      }

      // 🧠 1️⃣ Find user's clear timestamp for this group
      const clearInfo = await ChatClear.findOne({
        userId,
        chatId: groupId,
        chatType: "group",
      });

      const clearedAt = clearInfo?.clearedAt || new Date(0);

      const messages = await Message.find({
        group: groupId,
        createdAt: { $gt: clearedAt },
      })
        // .sort({ createdAt: -1 })
        // .limit(50)
        .populate({
          path: "sender",
          select: "name email",
        })
        .populate("reactions.user", "name email")
        .populate({
          path: "replyTo",
          populate: { path: "sender", select: "name" },
        })
        .sort({
          createdAt: 1,
        });

      // ✅ NEW CODE: Filter out messages with null sender
      const validMessages = messages.filter(msg => {
        if (!msg.sender) return false;
        if (msg.replyTo && !msg.replyTo.sender) {
          msg.replyTo = null;
        }
        return true;
      });

      // 🧠 3️⃣ Send group details and filtered messages to user (not the whole room)
      socket.emit("groupDetails", { group, messages: validMessages });
      // const messages = await Message.find({
      //   group: groupId,
      //   createdAt: { $gt: clearedAt },
      // })
      //   // .sort({ createdAt: -1 })
      //   // .limit(50)
      //   .populate({
      //     path: "sender",
      //     select: "name email",
      //   })
      //   .populate("reactions.user", "name email")
      //   .populate({
      //     path: "replyTo",
      //     populate: { path: "sender", select: "name" },
      //   })
      //   .sort({
      //     createdAt: 1,
      //   });

      // // 🧠 3️⃣ Send group details and filtered messages to user (not the whole room)
      // socket.emit("groupDetails", { group, messages });

      console.log(`User ${userId} joined group room: ${groupId}`);
    } catch (error) {
      console.error("Error fetching group info:", error);
      socket.emit("error", { message: "Failed to join group." });
    }
  });



  // Send message (to group or private)
  socket.on("sendMessage", async (messageData, callback) => {
    console.log("📦 Full messageData:", JSON.stringify(messageData, null, 2));
    const {
      senderId,
      receiverId,
      groupId,
      content,
      messageType,
      replyToMessageId,
      caption,
      fileUrl,
      fileName,
      fileSize,
      fileType,
      fileMetadata,
    } = messageData;
    console.log("caption : ", caption);
    console.log("✅ senderId is present:", senderId);
    console.log("📝 senderId type:", typeof senderId);

    console.log("sending message");

    try {
      let chatId = null;
      let unreadCount = 0;
      let fullMessage = null;

      // =============== PRIVATE CHAT ===============
      if (!groupId) {

        const chat = await PrivateChat.findOne({
          participants: { $all: [senderId, receiverId], $size: 2 },
        });

        if (!chat) {
          console.error("❌ Private chat not found");
          return callback?.({ error: "Private chat room not found." });
        }

          console.log("✅ Chat found:", chat._id);
        chatId = chat._id;

        const receiverKey = receiverId.toString();
        const currentUnread = chat.unreadCounts?.get(receiverKey) || 0;
        unreadCount = currentUnread + 1;

        // Use markModified for nested Map updates
        chat.unreadCounts.set(receiverKey, unreadCount);
        chat.markModified("unreadCounts");
        await chat.save();

        // =============== CREATE MESSAGE ===============
        const message = new Message({
          sender: senderId,
          receiver: receiverId,
          chat: chatId,
          content,
          messageType,
          caption,
          status: "sent",
          replyTo: replyToMessageId || null,
          fileUrl: fileUrl || null,
          fileName: fileName || null,
          fileSize: fileSize || null,
          fileType: fileType || null,
          fileMetadata: fileMetadata || null,
        });

        await message.save();

        await PrivateChat.findByIdAndUpdate(chatId, {
          lastMessage: message._id,
          updatedAt: new Date(), // optional, keeps chat sorting fresh
        });

        fullMessage = await Message.findById(message._id)
          .populate({
            path: "sender",
            select: "name email",
          })
          .populate("reactions.user", "name email")
          .populate({
            path: "replyTo",
            select: "sender content messageType",
            populate: { path: "sender", select: "name" },
          });

        const roomId = chatId.toString();

        socket.to(roomId).emit("receiveMessage", fullMessage);

        io.to(receiverId).emit("unreadMessageUpdate", {
          chatType: "private",
          chatId: roomId,
          unreadCount,
        });

        notifyChatUser(receiverId, senderId, content, null, messageType, roomId);
      } else {
        // =============== GROUP CHAT ===============
        const group = await Group.findById(groupId);

        if (!group) {
          return callback?.({ error: "Group not found." });
        }

        // =============== CREATE MESSAGE ===============
        const message = new Message({
          sender: senderId,
          group: groupId,
          content,
          messageType,
          status: "sent",
          caption,
          replyTo: replyToMessageId || null,
          // ✅ ADD THESE 5 LINES
          fileUrl: fileUrl || null,
          fileName: fileName || null,
          fileSize: fileSize || null,
          fileType: fileType || null,
          fileMetadata: fileMetadata || null,
        });

        await message.save();

        await Group.findByIdAndUpdate(groupId, {
          lastMessage: message._id,
          updatedAt: new Date(), // optional, keeps chat sorting fresh
        });

        fullMessage = await Message.findById(message._id)
          .populate({
            path: "sender",
            select: "name email",
          })
          .populate({
            path: "replyTo",
            select: "sender content messageType",
            populate: { path: "sender", select: "name" },
          });

        group.members.forEach((member) => {
          const memberId = member.userId.toString();
          if (memberId !== senderId.toString()) {
            const prev = group.unreadCounts?.get(memberId) || 0;
            const updatedCount = prev + 1;
            group.unreadCounts.set(memberId, updatedCount);

            io.to(memberId).emit("unreadMessageUpdate", {
              chatType: "group",
              groupId,
              unreadCount: updatedCount,
            });

            notifyChatUser(memberId, senderId, content, group.name, messageType, groupId);
          }
        });

        group.markModified("unreadCounts");
        await group.save();

        socket.to(groupId).emit("receiveMessage", fullMessage);
      }

      callback?.({ success: true, messageId: fullMessage._id });
    } catch (error) {
      console.error("Error sending message:", error);
      callback?.({ error: "Failed to send message." });
    }
  });


  socket.on("chatOpened", async ({ chatId, userId, isGroup }) => {
    try {
      // ========== Step 1: Reset Unread Message Count ==========
      const update = { $set: { [`unreadCounts.${userId}`]: 0 } };
      if (isGroup) {
        await Group.findByIdAndUpdate(chatId, update);
      } else {
        await PrivateChat.findByIdAndUpdate(chatId, update);
      }

      // ========== Step 2: Mark Messages as Read ==========
      let updatedMessages = [];

      if (isGroup) {
        // For group chat, update `seenBy` if user hasn't seen it yet
        const unseenMessages = await Message.find({
          group: chatId,
          seenBy: { $ne: userId },
        }).select("_id");

        if (unseenMessages.length > 0) {
          await Message.updateMany(
            { _id: { $in: unseenMessages.map((m) => m._id) } },
            { $addToSet: { seenBy: userId } }
          );

          updatedMessages = unseenMessages.map((msg) => ({
            id: msg._id,
            status: "read", // Custom status for UI
          }));

          io.to(chatId.toString()).emit("messagesRead", {
            chatId,
            userId,
            messages: updatedMessages,
            chatType: "group",
          });
        }
      } else {
        // For private chat, update status
        const unreadMessages = await Message.find({
          chat: chatId,
          receiver: userId,
          status: { $ne: "read" },
        }).select("_id");

        if (unreadMessages.length > 0) {
          await Message.updateMany(
            { _id: { $in: unreadMessages.map((m) => m._id) } },
            { $set: { status: "read" } }
          );

          updatedMessages = unreadMessages.map((msg) => ({
            id: msg._id,
            status: "read",
          }));

          io.to(chatId.toString()).emit("messagesRead", {
            chatId,
            messages: updatedMessages,
            chatType: "private",
          });
        }
      }

      // ========== Step 3: Notify UI to Update Count ==========
      io.to(userId).emit("unreadMessageUpdate", {
        chatId,
        unreadCount: 0,
        chatType: isGroup ? "group" : "private",
      });
    } catch (error) {
      console.error("Error in chatOpened:", error);
      socket.emit("error", { message: "Could not open chat properly" });
    }
  });


  socket.on("deleteMessage", async ({ messageId, userId }, callback) => {
    try {
      const message = await Message.findById(messageId);
      if (!message) {
        return callback?.({ success: false, message: "Message not found." });
      }

      if (message.sender.toString() !== userId) {
        return callback?.({ success: false, message: "Unauthorized action." });
      }

      await Message.findByIdAndDelete(messageId);

      // Remove from group or private chat if needed
      const targetRoom = message.group?.toString() || message.chat?.toString();
      if (targetRoom) {
        socket.to(targetRoom).emit("messageDeleted", { messageId });
      }

      return callback?.({
        success: true,
        message: "Message deleted successfully.",
      });
    } catch (error) {
      console.error("Error deleting message:", error);
      return callback?.({
        success: false,
        message: "Failed to delete message.",
      });
    }
  });


  socket.on(
    "adminDeleteGroupMessage",
    async ({ groupId, messageId, adminId }, callback) => {
      try {
        const group = await Group.findById(groupId);
        if (!group) {
          return callback?.({ success: false, message: "Group not found." });
        }

        const isAdmin = group.admins.some((id) => id.equals(adminId));
        if (!isAdmin) {
          return callback?.({
            success: false,
            message: "Unauthorized. Only admins can delete.",
          });
        }

        const message = await Message.findOne({
          _id: messageId,
          group: groupId,
        });
        if (!message) {
          return callback?.({
            success: false,
            message: "Message not found in this group.",
          });
        }

        await Message.findByIdAndDelete(messageId);

        // If it was pinned, remove from pinnedMessages
        const wasPinned = group.pinnedMessages.includes(messageId);
        if (wasPinned) {
          group.pinnedMessages = group.pinnedMessages.filter(
            (id) => id.toString() !== messageId.toString()
          );
          await group.save();
        }

        io.to(groupId.toString()).emit("messageDeleted", { messageId });

        return callback?.({
          success: true,
          message: "Message deleted by admin.",
        });
      } catch (err) {
        console.error("Admin delete group message error:", err);
        return callback?.({ success: false, message: "Server error." });
      }
    }
  );

  socket.on("deleteGroup", async ({ groupId, ownerId }, callback) => {
    try {
      await deleteGroup({ groupId, ownerId });

      io.to(groupId).emit("groupDeleted", { groupId });

      callback?.({
        success: true,
        message: "Group deleted successfully",
        groupId,
      });
    } catch (err) {
      console.error("Delete group error:", err);
      callback?.({ success: false, message: err.message });
    }
  });


  socket.on("reactToMessage", async ({ messageId, userId, emoji }) => {
    try {
      const message = await Message.findById(messageId);
      if (!message) {
        return socket.emit("error", { message: "Message not found." });
      }

      const existingIndex = message.reactions.findIndex(
        (r) => r.user.toString() === userId
      );

      if (existingIndex > -1) {
        message.reactions[existingIndex].emoji = emoji;
      } else {
        message.reactions.push({ user: userId, emoji });
      }

      await message.save();

      const populatedMessage = await Message.findById(messageId).populate(
        "reactions.user",
        "name email"
      );

      const targetRoom = message.group?.toString() || message.chat?.toString();
      if (targetRoom) {
        io.to(targetRoom).emit("messageReactionUpdated", populatedMessage);
      } else {
        console.warn("No room found for reaction update.");
      }
    } catch (err) {
      console.error("Reaction error:", err);
      socket.emit("error", { message: "Failed to react to message." });
    }
  });


  socket.on(
    "forwardMessage",
    async ({ originalMessageId, senderId, targets }) => {
      try {
        const original = await Message.findById(originalMessageId);
        if (!original) {
          return socket.emit("error", {
            message: "Original message not found",
          });
        }

        for (const target of targets) {
          const { type, id } = target;

          const newMessage = new Message({
            sender: senderId,
            content: original.content,
            messageType: original.messageType,
            isForwarded: true,
            originalMessage: original._id,
            createdAt: new Date(),
            ...(type === "group" ? { group: id } : { chat: id }),
          });

          await newMessage.save();

          const populated = await Message.findById(newMessage._id)
            .populate("sender", "name email")
            .populate("originalMessage", "sender content messageType");

          io.to(id.toString()).emit("newMessage", populated);
        }
      } catch (err) {
        console.error("Forwarding Error:", err);
        socket.emit("error", { message: "Failed to forward message" });
      }
    }
  );

  socket.on("messageRead", async ({ messageId, userId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { status: "read" });

      io.to(userId).emit("messageRead", { messageId });
    } catch (error) {
      console.error("Error marking message as read:", error);
      socket.emit("error", { message: "Could not mark message as read" });
    }
  });


  socket.on(
    "removeMemberFromGroup",
    async ({ groupId, memberId, ownerId }, callback) => {
      try {
        const result = await removeMemberFromGroup({
          groupId,
          memberId,
          ownerId,
        });

        if (!result.message) {
          return callback({ success: false, message: "Unexpected response" });
        }

        const member = await User.findById(memberId)
          .select("name email");

        io.to(groupId).emit("memberRemoved", { member });

        callback({ success: true, message: result.message });
      } catch (err) {
        console.error("Socket error during member removal:", err);
        callback({ success: false, message: err.message });
      }
    }
  );

  socket.on("leaveGroup", async ({ groupId, userId }, callback) => {
    try {
      await leaveGroup({ groupId, userId });

      const user = await User.findById(userId)
        .select("name email");

      io.to(groupId).emit("leftGroup", { user });

      callback?.({ success: true, message: "Left group successfully" });
    } catch (err) {
      console.error("Leave group error:", err);
      callback?.({ success: false, message: err.message });
    }
  });


  socket.on("disconnect", () => {
    console.log("User disconnected:", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
