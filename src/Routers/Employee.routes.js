const {
    checkIn,
    checkOut,
    getMyAttendance,
    getWorkingHoursSummary,

    getAnnouncements,
    getMyProfile,

    getAssignedProjects,
    getAssignedModules,
    getAssignedBugs,
} = require("../Controllers/Employee.controller");
const {
    getMySalarySlips,
    downloadSalarySlipPDF,
} = require("../Controllers/Salary.controller");
const express = require("express");
const auth = require("../Middlewares/auth.middleware");

const router = express.Router();

/**
 * @swagger
 * /crm/v1/api/employee/profile/me:
 *   get:
 *     summary: Get my profile
 *     description: Get logged-in employee's profile with today's attendance status
 *     tags: [Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profile retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 user:
 *                   $ref: '#/components/schemas/User'
 *                 checkedIn:
 *                   type: boolean
 *                 attendance:
 *                   $ref: '#/components/schemas/Attendance'
 */
router.get("/profile/me", auth("Employee", "Admin", "Manager"), getMyProfile);

/**
 * @swagger
 * /crm/v1/api/employee/attendance/check-in:
 *   post:
 *     summary: Check-in for work
 *     description: Record check-in time with automatic IP-based location tracking
 *     tags: [Attendance, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Check-in successful
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CheckInResponse'
 *       400:
 *         description: Already checked in today
 *       404:
 *         description: User not found
 */
router.post("/attendance/check-in", auth("Employee", "Admin", "Manager"), checkIn);

/**
 * @swagger
 * /crm/v1/api/employee/attendance/check-out:
 *   post:
 *     summary: Check-out from work
 *     description: Record check-out time and calculate total working hours
 *     tags: [Attendance, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Check-out successful
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 data:
 *                   $ref: '#/components/schemas/Attendance'
 *       400:
 *         description: Cannot checkout without check-in or already checked out
 */
router.post("/attendance/check-out", auth("Employee", "Admin", "Manager"), checkOut);

/**
 * @swagger
 * /crm/v1/api/employee/attendance/get:
 *   get:
 *     summary: Get my attendance for current month
 *     description: Get paginated attendance records for the logged-in employee
 *     tags: [Attendance, Employee]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *     responses:
 *       200:
 *         description: Attendance records retrieved
 */
router.get("/attendance/get", auth("Employee", "Admin", "Manager"), getMyAttendance);

/**
 * @swagger
 * /crm/v1/api/employee/attendance/working-hours-summary:
 *   get:
 *     summary: Get working hours summary
 *     description: Get summary of total working hours, average, overtime for a month
 *     tags: [Attendance, Employee]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: month
 *         required: true
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *         description: Month number (1-12)
 *     responses:
 *       200:
 *         description: Working hours summary
 */
router.get("/attendance/working-hours-summary", auth("Employee", "Admin", "Manager"), getWorkingHoursSummary);

/**
 * @swagger
 * /crm/v1/api/employee/announcements/get-all:
 *   get:
 *     summary: Get all announcements
 *     description: Get company announcements (active ones)
 *     tags: [Announcements, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Announcements retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Announcement'
 */
router.get("/announcements/get-all", auth("Employee", "Admin", "Manager"), getAnnouncements);

/**
 * @swagger
 * /crm/v1/api/employee/projects:
 *   get:
 *     summary: Get assigned projects
 *     description: Get projects where employee is either manager or assigned to a module
 *     tags: [Projects, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Projects retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 projects:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Project'
 */
router.get('/projects', auth("Employee", "Admin", "Manager"), getAssignedProjects);

/**
 * @swagger
 * /crm/v1/api/employee/projects/modules:
 *   get:
 *     summary: Get assigned modules
 *     description: Get modules where employee is assigned
 *     tags: [Projects, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Modules retrieved
 */
router.get('/projects/modules', auth("Employee", "Admin", "Manager"), getAssignedModules);

/**
 * @swagger
 * /crm/v1/api/employee/projects/module/bugs:
 *   get:
 *     summary: Get assigned bugs
 *     description: Get bugs assigned to or reported by the employee
 *     tags: [Projects, Employee]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Bugs retrieved
 */
router.get('/projects/module/bugs', auth("Employee", "Admin", "Manager"), getAssignedBugs);

/**
 * @swagger
 * /crm/v1/api/employee/salary/my-slips:
 *   get:
 *     summary: Get my salary slips
 *     tags: [Employee, Salary]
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
 *         description: My salary slips
 */
router.get("/salary/my-slips", auth("Employee", "Admin", "Manager"), getMySalarySlips);

/**
 * @swagger
 * /crm/v1/api/employee/salary/{id}/download:
 *   get:
 *     summary: Download my salary slip PDF
 *     tags: [Employee, Salary]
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
 *         description: PDF file
 */
router.get("/salary/:id/download", auth("Employee", "Admin", "Manager"), downloadSalarySlipPDF);


module.exports = router;