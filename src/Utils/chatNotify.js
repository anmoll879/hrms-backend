//src/Utils/chatNotify.js
// const { getIO } = require("./socket");
const {User} = require("../Models/User.model");
// const admin = require("./firebase");


const notifyChatUser = async (
  receiverId,
  senderId,
  messagePreview,
  groupName = null,
  messageType = "text",
  chatId
) => {
  try {
    const io = global._io;

    // 🧑 Get sender details
    const sender = await User.findById(senderId)
      .select("name email");

    // 🎯 Get receiver details (for socket + FCM)
    // const receiver = await User.findById(receiverId).select("fcmTokens");

    // ✅ Format message preview based on type
    let displayMessage = messagePreview;
    if (messageType === "sticker") {
      displayMessage = "📸 sent a sticker";
    } else if (messageType === "file") {
      if (messagePreview.endsWith('.mp4') || messagePreview.endsWith('.mov')) {
        displayMessage = "📹 sent a video";
      } else if (messagePreview.endsWith('.mp3') || messagePreview.endsWith('.wav')) {
        displayMessage = "🎧 sent an audio message";
      } else if (messagePreview.endsWith('.pdf')) {
        displayMessage = "📄 sent a document";
      } else if (messagePreview.match(/\.(jpg|jpeg|png|gif)$/i)) {
        displayMessage = "📸 sent a photo";
      } else {
        displayMessage = "📎 sent a file";
      }
    } else if (messageType === "emoji") {
      displayMessage = messagePreview || "😊 sent an emoji";
    }
    
    // 🔹 Send real-time via Socket.io (for online users)
    const sockets = await io.in(receiverId.toString()).fetchSockets();
    console.log("Chat notification sockets:", sockets.map((s) => s.id));

    if (sockets.length > 0) {
      io.to(receiverId.toString()).emit("chatNotification", {
        sender: {
          id: senderId,
          name: sender.name,
          email: sender.email,
        },
        messageType,
        preview: displayMessage,
        timestamp: new Date(),
        groupName: groupName || null,
        chatId: chatId.toString(),
        isGroup: groupName ? true : false,
      });
    }

    // 🔹 Send push notification via FCM (for offline users)
    // const fcmTokens = receiver?.fcmTokens || [];

    // if (fcmTokens.length > 0) {
      // const fcmMessage = {
      //   notification: {
      //     title: groupName ? groupName : sender.fullName,
      //     body: displayMessage, // use your formatted display message
      //   },
      //   data: {
      //     title: groupName ? groupName : sender.fullName,
      //     message: displayMessage,
      //     body: messagePreview,
      //     senderId: senderId.toString(),
      //     senderName: sender.fullName,
      //     groupName: groupName || "",
      //     messageType,
      //     chatId: chatId.toString(),
      //     avatar: sender?.avatar?.imageUrl || "",
      //     isGroup: groupName ? "true" : "false",
      //     type: "chat",
      //     click_action: "FLUTTER_NOTIFICATION_CLICK",
      //   },
      //   android: {
      //     priority: "high",
      //     notification: { sound: "default" },
      //   },
      //   apns: {
      //     payload: {
      //       aps: {
      //         sound: "default",
      //         alert: {
      //           title: groupName ? groupName : sender.fullName,
      //           body: displayMessage,
      //         },
      //       },
      //     },
      //   },
      // };

      // Send notification to all active device tokens
      // for (const token of fcmTokens) {
      //   try {
      //     await admin.messaging().send({ ...fcmMessage, token });
      //     console.log(`✅ FCM sent to ${token}`);
      //   } catch (fcmErr) {
      //     console.error(`❌ FCM error for ${token}:`, fcmErr.message);
      //   }
      // }
    // } else {
    //   console.log("⚠️ No FCM tokens found for receiver");
    // }

  } catch (err) {
    console.error("Chat notification error:", err.message);
  }
};

module.exports = notifyChatUser;
