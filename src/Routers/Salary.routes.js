const express = require("express");
const auth = require("../Middlewares/auth.middleware");
const {
  generateSalarySlip,
  getMySalarySlips,
  getSalarySlipById,
  generateBulkSalarySlips,
  downloadSalarySlipPDF,
} = require("../Controllers/Salary.controller");

const router = express.Router();

// ==================== SALARY API PERMISSIONS GUIDE ====================
// 
// | # | API Endpoint | Method | Admin | Manager | Employee |
// |---|--------------|--------|-------|---------|----------|
// | 1 | /generate | POST | ✅ | ✅ | ❌ |
// | 2 | /bulk-generate | POST | ✅ | ✅ | ❌ |
// | 3 | /my-slips | GET | ✅ | ✅ | ✅ |
// | 4 | /:id | GET | ✅ | ✅ | ✅* |
// | 5 | /:id/download | GET | ✅ | ✅ | ✅* |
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
 *       **Access Control:**
 *       - ✅ Admin: Can generate for any employee
 *       - ✅ Manager: Can generate for any employee
 *       - ❌ Employee: NOT allowed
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
 *                 description: Employee ID
 *               month:
 *                 type: integer
 *                 minimum: 1
 *                 maximum: 12
 *                 description: Month (1-12)
 *               year:
 *                 type: integer
 *                 description: Year (e.g., 2024)
 *     responses:
 *       201:
 *         description: Salary slip generated successfully
 *       401:
 *         description: Unauthorized - No token provided
 *       403:
 *         description: Forbidden - Employee cannot access this API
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
 *       **Access Control:**
 *       - ✅ Admin: Can generate for all employees
 *       - ✅ Manager: Can generate for all employees
 *       - ❌ Employee: NOT allowed
 *       
 *       **Features:**
 *       - Generate for all employees at once
 *       - Optional: Filter by department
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
 *                 description: Month (1-12)
 *               year:
 *                 type: integer
 *                 description: Year (e.g., 2024)
 *               departmentId:
 *                 type: string
 *                 description: Optional - Generate only for specific department
 *     responses:
 *       201:
 *         description: Bulk salary generation completed
 *       401:
 *         description: Unauthorized - No token provided
 *       403:
 *         description: Forbidden - Employee cannot access this API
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
 *       
 *       **Access Control:**
 *       - ✅ Admin: Can view own salary slips
 *       - ✅ Manager: Can view own salary slips
 *       - ✅ Employee: Can view own salary slips
 *       
 *       **Note:** Each user can only see their OWN salary slips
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
 *       401:
 *         description: Unauthorized - No token provided
 */
router.get("/my-slips", auth("Employee", "Admin", "Manager"), getMySalarySlips);

/**
 * @swagger
 * /crm/v1/api/salary/{id}:
 *   get:
 *     summary: Get salary slip by ID
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`, `Employee`
 *       
 *       **Access Control:**
 *       - ✅ Admin: Can view ANY employee's salary slip
 *       - ✅ Manager: Can view ANY employee's salary slip
 *       - ✅ Employee: Can view ONLY their OWN salary slip
 *       
 *       **Security:** Employee will receive 403 error if trying to access another employee's slip
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Salary slip ID
 *     responses:
 *       200:
 *         description: Salary slip details
 *       401:
 *         description: Unauthorized - No token provided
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
 *       
 *       **Access Control:**
 *       - ✅ Admin: Can download ANY employee's salary slip PDF
 *       - ✅ Manager: Can download ANY employee's salary slip PDF
 *       - ✅ Employee: Can download ONLY their OWN salary slip PDF
 *       
 *       **Security:** Employee will receive 403 error if trying to download another employee's slip
 *     tags: [Salary]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Salary slip ID
 *     responses:
 *       200:
 *         description: PDF file download
 *         content:
 *           application/pdf:
 *             schema:
 *               type: string
 *               format: binary
 *       401:
 *         description: Unauthorized - No token provided
 *       403:
 *         description: Forbidden - Cannot download other's salary slip
 *       404:
 *         description: Salary slip not found
 */
router.get("/:id/download", auth("Employee", "Admin", "Manager"), downloadSalarySlipPDF);

module.exports = router;