//src/Controllers/Chat.controller.js
const Message = require("../Models/Message.model");
const PrivateChat = require("../Models/PrivateChat.model");
const Group = require("../Models/Group.model");
const { User } = require("../Models/User.model");




const createSeperateGroup = async (req, res) => {
    try {
        const { name, description } = req.body;
        const userId = req.user.id;

        if (!name?.trim() || !description?.trim()) {
            return res.status(400).json({ message: "All fields are required" });
        }

        // 👤 Fetch user with subscription info
        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // 📷 Handle thumbnail upload
        // let groupAvatar = "";
        // if (req.file) {
        //     const s3PdfUrl = await uploadToS3(
        //         req.file.path,
        //         "GroupImage"
        //     );
        //     groupAvatar = s3PdfUrl;
        // } else {
        //     return res.status(400).json({
        //         message: "Group avatar is required and could not be uploaded.",
        //     });
        // }

        // ✅ Create new group
        const newGroup = new Group({
            name,
            description,
            createdBy: userId,
            admins: [userId],
            members: [{ userId, joinedAt: new Date() }],
            // groupAvatar,
        });

        await newGroup.save();

        // 💬 Fetch user's chats to allow adding members
        const chats = await PrivateChat.find({ participants: userId })
            .populate({
                path: "participants",
                select: "name email",
            })
            .populate({
                path: "lastMessage",
                populate: {
                    path: "sender",
                    select: "name email",
                },
            })
            .sort({ updatedAt: -1 });

        const filteredChats = chats.map((chat) => {
            const otherParticipants = chat.participants.filter(
                (p) => p._id.toString() !== userId
            );
            return {
                ...chat.toObject(),
                participants: otherParticipants,
            };
        });

        res.status(201).json({
            message: "Group created successfully",
            group: newGroup,
            chooseMembers: filteredChats,
        });
    } catch (error) {
        console.error("Error creating group:", error);
        res.status(500).json({ message: "Server error while creating group" });
    }
};


const addGroupMembers = async (req, res) => {
    try {
        const { groupId } = req.params;
        const { members } = req.body;

        if (!groupId || !members || members.length === 0) {
            return res
                .status(400)
                .json({ message: "Group ID and members are required" });
        }

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Add new members to the group
        for (const member of members) {
            if (!group.members.some((m) => m.userId.toString() === member)) {
                group.members.push({
                    userId: member,
                    joinedAt: new Date(),
                });
            }
        }

        await group.save();

        res.status(200).json({ message: "Members added successfully", group });
    } catch (error) {
        console.error("Error adding members to group:", error);
        res.status(500).json({ message: "Server error while adding members" });
    }
};


const updateGroup = async (req, res) => {
    try {
        const { groupId } = req.params;
        const updatedData = req.body;
        const userId = req.user.id;

        const group = await Group.findById(groupId);
        if (!group) {
            return res.status(404).json({ message: "Group not found" });
        }

        // Check if the user is an admin
        const isAdmin = group.admins.some(
            (adminId) => adminId.toString() === userId
        );
        if (!isAdmin) {
            return res.status(403).json({
                message: "Only admins can update the group",
            });
        }

        // Update name and description
        if (updatedData.name) group.name = updatedData.name;
        if (updatedData.description) group.description = updatedData.description;

        // If avatar is uploaded
        // if (req.file) {
        //     const s3PdfUrl = await uploadToS3(
        //         req.file.path,
        //         "GroupImage"
        //     );

        //     if (s3PdfUrl) {
        //         group.groupAvatar = s3PdfUrl;
        //     } else {
        //         return res.status(400).json({
        //             message: "Failed to upload group avatar to Cloudinary",
        //         });
        //     }
        // }

        await group.save();

        return res.status(200).json({
            message: "Group updated successfully",
            group,
        });
    } catch (error) {
        console.error("Error updating group:", error);
        res.status(500).json({ message: "Server error while updating group" });
    }
};

const getMyGroups = async (req, res) => {
    try {
        const userId = req.user.id;
        const groups = await Group.find({
            $or: [{ createdBy: userId }, { "members.userId": userId }],
        })
            .populate({
                path: "createdBy",
                select:
                    "name email",
            })
            .populate({
                path: "members.userId",
                select: "name email",
            })
            .populate({
                path: "pinnedMessages",
                select: "content createdAt",
            })
            .populate({
                path: "lastMessage",
                select: "content sender createdAt",
                populate: {
                    path: "sender",
                    select: "name email",
                },
            })
            .sort({ createdAt: -1 });

        if (!groups || groups.length === 0) {
            return res.status(404).json({ message: "No groups found" });
        }

        // 🟡 Add unreadCount for each group
        const enrichedGroups = groups.map((group) => {
            const unreadCount = group.unreadCounts?.get(userId.toString()) || 0;
            const lastMessage = group.lastMessage
                ? {
                    text: group.lastMessage.content,
                    sentAt: group.lastMessage.createdAt,
                    sender: {
                        _id: group.lastMessage.sender?._id,
                        name: group.lastMessage.sender?.name,
                        email: group.lastMessage.sender?.email,
                    },
                }
                : null;

            return {
                ...group.toObject(),
                unreadCount,
                lastMessage,
            };
        });

        res.status(200).json(enrichedGroups);
    } catch (error) {
        console.error("Error fetching groups:", error);
        res.status(500).json({ message: "Error fetching groups", error });
    }
};

const getPrivateChats = async (req, res) => {
    try {
        const userId = req.user.id;

        const chats = await PrivateChat.find({ participants: userId })
            .populate({
                path: "participants",
                select: "name email",
            })
            .populate({
                path: "lastMessage",
                populate: {
                    path: "sender",
                    select: "name email",
                },
            })
            .populate({
                path: "pinnedMessages",
                select: "content createdAt",
            });


        const formattedChats = chats.map((chat) => {
            const otherParticipants = chat.participants.filter(
                (p) => p._id.toString() !== userId
            );

            const unreadMap = chat.unreadCounts || new Map();
            const unreadCount = unreadMap.get(userId.toString()) || 0;

            let formattedLastMessage = null;
            if (chat.lastMessage && chat.lastMessage.sender) {
                formattedLastMessage = {
                    text: chat.lastMessage.text || chat.lastMessage.content,
                    sentAt: chat.lastMessage.createdAt,
                    sender: {
                        _id: chat.lastMessage.sender._id,
                        name: chat.lastMessage.sender.name,
                    },
                    // ✅ ADD THESE FILE FIELDS
                    fileUrl: chat.lastMessage.fileUrl,
                    fileName: chat.lastMessage.fileName,
                    fileSize: chat.lastMessage.fileSize,
                    fileType: chat.lastMessage.fileType,
                    messageType: chat.lastMessage.messageType,
                };
            }

            return {
                _id: chat._id,
                participants: otherParticipants,
                unreadCount,
                pinnedMessages: chat.pinnedMessages,
                createdAt: chat.createdAt,
                updatedAt: chat.updatedAt,
                lastMessage: formattedLastMessage,
            };
        });

        // Sort chats by lastMessage sentAt (or fallback to updatedAt)
        formattedChats.sort((a, b) => {
            const timeA = new Date(a.lastMessage?.sentAt || a.updatedAt);
            const timeB = new Date(b.lastMessage?.sentAt || b.updatedAt);
            return timeB - timeA;
        });

        res.status(200).json(formattedChats);
    } catch (error) {
        console.error("Error fetching private chats:", error);
        res.status(500).json({ message: "Failed to fetch private chats", error });
    }
};


const clearChat = async (req, res) => {
    try {
        const userId = req.user.id;
        const { chatType, chatId } = req.body;

        if (!chatType || !chatId) {
            return res.status(400).json({ message: "chatType and chatId are required" });
        }

        // 🔎 Validate chat existence
        if (chatType === "private") {
            const chat = await PrivateChat.findById(chatId);
            if (!chat || !chat.participants.includes(userId)) {
                return res.status(404).json({ message: "Private chat not found or access denied" });
            }
        } else if (chatType === "group") {
            const group = await Group.findById(chatId);
            if (!group || !group.members.some((m) => m.userId.toString() === userId)) {
                return res.status(404).json({ message: "Group not found or access denied" });
            }
        } else {
            return res.status(400).json({ message: "Invalid chatType" });
        }

        // 🧾 Create or update clear record
        await ChatClear.findOneAndUpdate(
            { userId, chatId, chatType },
            { clearedAt: new Date() },
            { upsert: true, new: true }
        );

        // ⚡ Emit Socket Event (optional)
        global._io.to(userId.toString()).emit("chatCleared", { chatId, chatType });

        return res.status(200).json({ message: "Chat cleared successfully" });
    } catch (err) {
        console.error("❌ Clear Chat Error:", err);
        return res.status(500).json({ message: "Internal server error" });
    }
};


const getAllEmployees = async (req, res) => {
    try {
        const employees = await User.find({ role: { $in: ["Employee", "Manager", "Admin"] } })
            .select("name email designation employeeId role department")
            .populate("department", "name");

        res.status(200).json(employees);
    } catch (error) {
        console.error("Error fetching employees:", error);
        res.status(500).json({ message: "Server error while fetching employees" });
    }
};





module.exports = {
    createSeperateGroup,
    addGroupMembers,
    updateGroup,
    getMyGroups,
    getPrivateChats,
    clearChat,
    getAllEmployees,
};