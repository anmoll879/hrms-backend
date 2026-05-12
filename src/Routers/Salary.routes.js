const express = require("express");
const auth = require("../Middlewares/auth.middleware");
const {
  generateSalarySlip,
  getMySalarySlips,
  getSalarySlipById,
  generateBulkSalarySlips,
  downloadSalarySlipPDF,
  downloadMultipleSalarySlips,
} = require("../Controllers/Salary.controller");

const router = express.Router();

// ==================== SALARY API PERMISSIONS GUIDE ====================
// 
// | # | API Endpoint | Method | Admin | Manager | Employee |
// |---|--------------|--------|-------|---------|----------|
// | 1 | /generate | POST | ✅ | ✅ | ❌ |
// | 2 | /bulk-generate | POST | ✅ | ✅ | ❌ |
// | 3 | /my-slips | GET | ✅ | ✅ | ✅ |
// | 4 | /download-multiple | GET | ✅ | ✅ | ✅* |
// | 5 | /:id | GET | ✅ | ✅ | ✅* |
// | 6 | /:id/download | GET | ✅ | ✅ | ✅* |
// 
// *Employee sirf apni salary slip dekh/download kar sakta hai

// ==================== APIs for ADMIN & MANAGER (HR) ONLY ====================

/**
 * @swagger
 * /crm/v1/api/salary/generate:
 *   post:
 *     summary: Generate salary slip for an employee
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`
 *       
 *       **Request Format:**
 *       - employeeId: Employee ID (required)
 *       - month: Month name or number (e.g., "January", "Jan", "1", 1)
 *       - year: Year (optional, defaults to current year)
 *       
 *       **Example Request:**
 *       ```json
 *       {
 *         "employeeId": "67f8a1b2c3d4e5f6a7b8c9d0",
 *         "month": "January",
 *         "year": 2026
 *       }
 *       ```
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
 *             properties:
 *               employeeId:
 *                 type: string
 *                 description: Employee ID (required)
 *               month:
 *                 type: string
 *                 description: Month name or number (e.g., "January", "Jan", "1", 1)
 *                 example: "January"
 *               year:
 *                 type: integer
 *                 description: Year (optional, defaults to current year)
 *                 example: 2026
 *     responses:
 *       201:
 *         description: Salary slip generated successfully
 *       400:
 *         description: Invalid input
 *       401:
 *         description: Unauthorized - No token provided
 *       403:
 *         description: Forbidden - Employee cannot access this API
 *       404:
 *         description: Employee not found
 */
router.post("/generate", auth("Admin", "Manager"), generateSalarySlip);

/**
 * @swagger
 * /crm/v1/api/salary/bulk-generate:
 *   post:
 *     summary: Generate salary slips for multiple employees
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`
 *       
 *       **Request Format:**
 *       - month: Month name or number (e.g., "January", "1")
 *       - year: Year (optional, defaults to current year)
 *       - departmentId: Optional - Generate only for specific department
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
 *             properties:
 *               month:
 *                 type: string
 *                 description: Month name or number (e.g., "January", "1")
 *                 example: "January"
 *               year:
 *                 type: integer
 *                 description: Year (optional, defaults to current year)
 *               departmentId:
 *                 type: string
 *                 description: Optional - Generate only for specific department
 *     responses:
 *       201:
 *         description: Bulk salary generation completed
 */
router.post("/bulk-generate", auth("Admin", "Manager"), generateBulkSalarySlips);

// ==================== APIs for ALL ROLES ====================

/**
 * @swagger
 * /crm/v1/api/salary/my-slips:
 *   get:
 *     summary: Get my salary slips (View own salary slips)
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`, `Employee`
 *       Each user can only see their OWN salary slips
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: year
 *         schema:
 *           type: string
 *         description: Filter by year (e.g., 2024)
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 12
 *     responses:
 *       200:
 *         description: My salary slips retrieved
 */
router.get("/my-slips", auth("Employee", "Admin", "Manager"), getMySalarySlips);

// ✅ IMPORTANT: download-multiple route MUST come before /:id routes
/**
 * @swagger
 * /crm/v1/api/salary/download-multiple:
 *   get:
 *     summary: Download multiple salary slips (3 months, 6 months, or 1 year)
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`, `Employee`
 *       
 *       **Parameters:**
 *       - employeeId: Employee ID (required)
 *       - duration: 3months, 6months, or 1year (required)
 *       
 *       **Example Request:**
 *       ```
 *       GET /crm/v1/api/salary/download-multiple?employeeId=69e7500e096e53c9135e28c0&duration=3months
 *       ```
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: employeeId
 *         required: true
 *         schema:
 *           type: string
 *         description: Employee ID
 *       - in: query
 *         name: duration
 *         required: true
 *         schema:
 *           type: string
 *           enum: [3months, 6months, 1year]
 *         description: Duration filter (3 months, 6 months, or 1 year)
 *     responses:
 *       200:
 *         description: PDF file download containing all salary slips
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Missing required parameters
 *       403:
 *         description: Forbidden
 *       404:
 *         description: No salary slips found
 */
router.get("/download-multiple", auth("Employee", "Admin", "Manager"), downloadMultipleSalarySlips);

/**
 * @swagger
 * /crm/v1/api/salary/{id}:
 *   get:
 *     summary: Get salary slip by ID
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`, `Employee`
 *       - Admin/Manager: Can view ANY employee's salary slip
 *       - Employee: Can view ONLY their OWN salary slip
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
 *       403:
 *         description: Forbidden - Cannot access other's salary slip
 *       404:
 *         description: Salary slip not found
 */
router.get("/:id", auth("Employee", "Admin", "Manager"), getSalarySlipById);

/**
 * @swagger
 * /crm/v1/api/salary/{id}/download:
 *   get:
 *     summary: Download salary slip PDF
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`, `Employee`
 *       - Admin/Manager: Can download ANY employee's salary slip PDF
 *       - Employee: Can download ONLY their OWN salary slip PDF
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
 *       403:
 *         description: Forbidden - Cannot download other's salary slip
 *       404:
 *         description: Salary slip not found
 */
router.get("/:id/download", auth("Employee", "Admin", "Manager"), downloadSalarySlipPDF);

module.exports = router;