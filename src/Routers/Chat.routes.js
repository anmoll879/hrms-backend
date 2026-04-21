//src/Routers/Chat.routes.js
const {
    createSeperateGroup,
    addGroupMembers,
    updateGroup,
    getMyGroups,
    getPrivateChats,
    clearChat,
    getAllEmployees,
} = require("../Controllers/Chat.controller");
const auth = require("../Middlewares/auth.middleware");

const express = require("express");
const router = express.Router();

/**
 * @swagger
 * /crm/v1/api/chat/group/create:
 *   post:
 *     summary: Create a new group
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateGroupRequest'
 *     responses:
 *       201:
 *         description: Group created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 group:
 *                   type: object
 *                 chooseMembers:
 *                   type: array
 *       400:
 *         description: Missing required fields
 */
router.post("/group/create", auth("Employee", "Admin", "Manager"), createSeperateGroup);

/**
 * @swagger
 * /crm/v1/api/chat/group/add-members/{groupId}:
 *   post:
 *     summary: Add members to a group
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AddGroupMembersRequest'
 *     responses:
 *       200:
 *         description: Members added successfully
 *       404:
 *         description: Group not found
 */
router.post("/group/add-members/:groupId", auth("Employee", "Admin", "Manager"), addGroupMembers);

/**
 * @swagger
 * /crm/v1/api/chat/group/update/{groupId}:
 *   patch:
 *     summary: Update group details
 *     description: Update group name, description (Admin only)
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: groupId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Group updated
 *       403:
 *         description: Only admins can update
 *       404:
 *         description: Group not found
 */
router.patch("/group/update/:groupId", auth("Employee", "Admin", "Manager"), updateGroup);

/**
 * @swagger
 * /crm/v1/api/chat/group/my-groups:
 *   get:
 *     summary: Get my groups
 *     description: Get all groups where user is a member or creator
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Groups retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                   name:
 *                     type: string
 *                   unreadCount:
 *                     type: integer
 *                   lastMessage:
 *                     type: object
 *       404:
 *         description: No groups found
 */
router.get("/group/my-groups", auth("Employee", "Admin", "Manager"), getMyGroups);

/**
 * @swagger
 * /crm/v1/api/chat/private-chats:
 *   get:
 *     summary: Get private chats
 *     description: Get all private chat conversations for the logged-in user
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Private chats retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   _id:
 *                     type: string
 *                   participants:
 *                     type: array
 *                   unreadCount:
 *                     type: integer
 *                   lastMessage:
 *                     type: object
 */
router.get("/private-chats", auth("Employee", "Admin", "Manager"), getPrivateChats);

/**
 * @swagger
 * /crm/v1/api/chat/clear-chat:
 *   post:
 *     summary: Clear chat history
 *     description: Clear all messages in a private or group chat for the user
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/ClearChatRequest'
 *     responses:
 *       200:
 *         description: Chat cleared successfully
 *       400:
 *         description: Invalid request
 *       404:
 *         description: Chat not found
 */
router.post("/clear-chat", auth("Employee", "Admin", "Manager"), clearChat);

/**
 * @swagger
 * /crm/v1/api/chat/employees:
 *   get:
 *     summary: Get all employees
 *     description: Get list of all employees, managers, admins for chat
 *     tags: [Chat]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employees retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/User'
 */
router.get("/employees", auth("Employee", "Admin", "Manager"), getAllEmployees);

module.exports = router;