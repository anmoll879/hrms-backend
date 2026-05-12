require("dotenv").config();
const connectToDB = require("./Connections/Connect");
const Message = require("./Models/Message.model");

const cleanup = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await connectToDB();
    console.log("Connected successfully!");
    
    // Delete messages with null sender
    const result = await Message.deleteMany({ sender: null });
    console.log(`✅ Deleted ${result.deletedCount} messages with null sender`);
    
    // Optional: Delete messages with null chat or group
    const result2 = await Message.deleteMany({ 
      $or: [
        { chat: { $exists: true }, chat: null },
        { group: { $exists: true }, group: null }
      ]
    });
    console.log(`✅ Deleted ${result2.deletedCount} orphaned messages`);
    
    process.exit(0);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }
};

cleanup();