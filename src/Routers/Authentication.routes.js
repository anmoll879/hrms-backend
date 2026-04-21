//src/Routers/Authentication.routes.js
const {
    register,
    login,
    refreshAccessToken,
} = require("../Controllers/Authentication.controller");
const auth = require("../Middlewares/auth.middleware");

const express = require("express");
const router = express.Router();

/**
 * @swagger
 * /crm/v1/api/auth/register:
 *   post:
 *     summary: Register a new user (Admin only)
 *     description: Create a new employee/manager account. Requires Admin authentication.
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/RegisterRequest'
 *     responses:
 *       201:
 *         description: User registered successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: User registered successfully
 *                 userId:
 *                   type: string
 *                 department:
 *                   type: string
 *       400:
 *         description: User already exists or invalid input
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ErrorResponse'
 *       401:
 *         description: Unauthorized - Invalid token
 *       403:
 *         description: Forbidden - Admin only
 */
router.post("/register",auth("Admin"), register);

/**
 * @swagger
 * /crm/v1/api/auth/login:
 *   post:
 *     summary: Login user
 *     description: Authenticate user and get JWT tokens
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/LoginRequest'
 *     responses:
 *       200:
 *         description: Login successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/LoginResponse'
 *       400:
 *         description: Invalid credentials
 *       404:
 *         description: User not found
 */
router.post("/login", login);

/**
 * @swagger
 * /crm/v1/api/auth/refresh:
 *   post:
 *     summary: Refresh access token
 *     description: Get new access token using refresh token (sent via HTTP-only cookie)
 *     tags: [Authentication]
 *     responses:
 *       200:
 *         description: New access token generated
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 accessToken:
 *                   type: string
 *       401:
 *         description: No refresh token
 *       403:
 *         description: Invalid or expired refresh token
 */
router.post("/refresh", refreshAccessToken);

module.exports = router;