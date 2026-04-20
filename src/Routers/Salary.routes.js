const express = require("express");
const auth = require("../Middlewares/auth.middleware");
const {
  generateSalarySlip,
  getEmployeeSalarySlips,
  getMySalarySlips,
  getSalarySlipById,
  updateSalarySlipStatus,
  generateBulkSalarySlips,
  getSalaryStatistics,
  downloadSalarySlipPDF,
} = require("../Controllers/Salary.controller");

const router = express.Router();

/**
 * @swagger
 * /crm/v1/api/salary/generate:
 *   post:
 *     summary: Generate salary slip for an employee (Admin/HR only)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - employeeId
 *               - month
 *               - year
 *             properties:
 *               employeeId:
 *                 type: string
 *               month:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 12
 *               year:
 *                 type: integer
 *     responses:
 *       201:
 *         description: Salary slip generated successfully
 */
router.post("/generate", auth("Admin", "Manager"), generateSalarySlip);

/**
 * @swagger
 * /crm/v1/api/salary/bulk-generate:
 *   post:
 *     summary: Generate salary slips for multiple employees (Admin/HR only)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - month
 *               - year
 *             properties:
 *               month:
 *                 type: integer
 *               year:
 *                 type: integer
 *               departmentId:
 *                 type: string
 *     responses:
 *       201:
 *         description: Bulk salary generation completed
 */
router.post("/bulk-generate", auth("Admin", "Manager"), generateBulkSalarySlips);

/**
 * @swagger
 * /crm/v1/api/salary/employee/{employeeId}:
 *   get:
 *     summary: Get salary slips for an employee (Admin/HR only)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: employeeId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: year
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Salary slips retrieved
 */
router.get("/employee/:employeeId", auth("Admin", "Manager"), getEmployeeSalarySlips);

/**
 * @swagger
 * /crm/v1/api/salary/my-slips:
 *   get:
 *     summary: Get my salary slips (Employee/Manager/Admin self)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: string
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: My salary slips retrieved
 */
router.get("/my-slips", auth("Employee", "Admin", "Manager"), getMySalarySlips);

/**
 * @swagger
 * /crm/v1/api/salary/{id}:
 *   get:
 *     summary: Get salary slip by ID
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Salary slip details
 *       404:
 *         description: Salary slip not found
 */
router.get("/:id", auth("Employee", "Admin", "Manager"), getSalarySlipById);

/**
 * @swagger
 * /crm/v1/api/salary/{id}/update-status:
 *   patch:
 *     summary: Update salary slip payment status (Admin/HR only)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               paymentStatus:
 *                 type: string
 *                 enum: [Pending, Processed, Paid]
 *               paymentMethod:
 *                 type: string
 *                 enum: [Bank Transfer, Cash, Cheque]
 *               remarks:
 *                 type: string
 *     responses:
 *       200:
 *         description: Status updated
 */
router.patch("/:id/update-status", auth("Admin", "Manager"), updateSalarySlipStatus);

/**
 * @swagger
 * /crm/v1/api/salary/{id}/download:
 *   get:
 *     summary: Download salary slip PDF
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: PDF file download
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 */
router.get("/:id/download", auth("Employee", "Admin", "Manager"), downloadSalarySlipPDF);

/**
 * @swagger
 * /crm/v1/api/salary/statistics:
 *   get:
 *     summary: Get salary statistics for a month (Admin/HR only)
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *       - in: query
 *         name: year
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Salary statistics
 */
router.get("/statistics", auth("Admin", "Manager"), getSalaryStatistics);

module.exports = router;