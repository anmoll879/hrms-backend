const express = require("express");
const auth = require("../Middlewares/auth.middleware");
const {
    // Attendance Controllers
    getTodayAttendanceAnalytics,
    getAllAttendance,
    filterAttendance,
    getMonthlyAttendance,

    // Department Controllers
    createDepartment,
    getDepartments,
    getDepartmentById,
    updateDepartment,
    deleteDepartment,
    getEmployeesByDepartment,
    getDepartmentsWithEmployeeCount,

    // Employee Controllers
    getAllEmployees,
    getAllEmployeesAttendance,
    getEmployeeMonthlyAttendance,
    getEmployeeById,  // ✅ ADDED

    // Announcement Controllers
    createAnnouncement,
    getEmployeeStats,

    // Client Controllers
    createClient,
    getAllClients,
    getClientById,
    updateClient,
    deleteClient,

    // Project Controllers
    createProject,
    getAllProjects,
    getProjectById,
    updateProject,
    addCommentToProject,
    deleteProject,

    // Module Controllers
    createModule,
    getModulesByProject,
    updateModule,
    deleteModule,

    // Bug Controllers
    createBug,
    getBugById,
    getBugsByModule,
    updateBug,
    addCommentToBug,
    deleteBug,
} = require("../Controllers/Admin.controller");

const router = express.Router();

// ==================== ATTENDANCE ROUTES ====================
// ✅ Admin and Manager both can access

/**
 * @swagger
 * /crm/v1/api/admin/attendance/today-analytics:
 *   get:
 *     summary: Get today's attendance analytics
 *     description: Get total employees, present, absent, late counts for today
 *     tags: [Attendance, Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Attendance analytics retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 date:
 *                   type: string
 *                   example: 2024-01-15
 *                 totalEmployees:
 *                   type: integer
 *                 presentToday:
 *                   type: integer
 *                 absentToday:
 *                   type: integer
 *                 lateToday:
 *                   type: integer
 *                 totalHoursWorked:
 *                   type: number
 *       403:
 *         description: Admin access required
 */
router.get("/attendance/today-analytics", auth("Admin", "Manager"), getTodayAttendanceAnalytics);

/**
 * @swagger
 * /crm/v1/api/admin/attendance/all:
 *   get:
 *     summary: Get all attendance records
 *     description: Retrieve all attendance records with pagination support
 *     tags: [Attendance, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *         description: Page number
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 10
 *         description: Items per page
 *     responses:
 *       200:
 *         description: Attendance records retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Attendance'
 */
router.get("/attendance/all", auth("Admin", "Manager"), getAllAttendance);

/**
 * @swagger
 * /crm/v1/api/admin/attendance/filter:
 *   post:
 *     summary: Filter attendance records
 *     description: Get attendance records with filters (employee, department, date range, status)
 *     tags: [Attendance, Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/AttendanceFilter'
 *     responses:
 *       200:
 *         description: Filtered attendance records
 */
router.post("/attendance/filter", auth("Admin", "Manager"), filterAttendance);

/**
 * @swagger
 * /crm/v1/api/admin/attendance/monthly:
 *   post:
 *     summary: Get monthly attendance for an employee
 *     description: Get attendance summary and records for a specific month
 *     tags: [Attendance, Admin]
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
 *               - employeeId
 *             properties:
 *               month:
 *                 type: string
 *                 example: 2024-01
 *               employeeId:
 *                 type: string
 *     responses:
 *       200:
 *         description: Monthly attendance retrieved
 */
router.post("/attendance/monthly", auth("Admin", "Manager"), getMonthlyAttendance);

// ==================== DEPARTMENT ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/departments/create:
 *   post:
 *     summary: Create a new department
 *     tags: [Departments, Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateDepartmentRequest'
 *     responses:
 *       201:
 *         description: Department created successfully
 *       400:
 *         description: Department already exists
 *       403:
 *         description: Admin only
 */
router.post("/departments/create", auth("Admin"), createDepartment);

/**
 * @swagger
 * /crm/v1/api/admin/departments/get:
 *   get:
 *     summary: Get all departments
 *     tags: [Departments, Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Departments fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Department'
 */
router.get("/departments/get", auth("Admin", "Manager"), getDepartments);

/**
 * @swagger
 * /crm/v1/api/admin/departments/get-by-id/{id}:
 *   get:
 *     summary: Get department by ID
 *     tags: [Departments, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Department ID
 *     responses:
 *       200:
 *         description: Department fetched
 *       404:
 *         description: Department not found
 */
router.get("/departments/get-by-id/:id", auth("Admin", "Manager"), getDepartmentById);

/**
 * @swagger
 * /crm/v1/api/admin/departments/update/{id}:
 *   patch:
 *     summary: Update department
 *     tags: [Departments, Admin]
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
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               status:
 *                 type: string
 *                 enum: [Active, Inactive]
 *     responses:
 *       200:
 *         description: Department updated
 */
router.patch("/departments/update/:id", auth("Admin"), updateDepartment);

/**
 * @swagger
 * /crm/v1/api/admin/departments/delete/{id}:
 *   delete:
 *     summary: Delete department
 *     tags: [Departments, Admin]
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
 *         description: Department deleted
 */
router.delete("/departments/delete/:id", auth("Admin"), deleteDepartment);

/**
 * @swagger
 * /crm/v1/api/admin/departments/{departmentId}/employees:
 *   get:
 *     summary: Get employees by department
 *     tags: [Departments, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: departmentId
 *         required: true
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
 *         description: Employees fetched
 */
router.get("/departments/:departmentId/employees", auth("Admin", "Manager"), getEmployeesByDepartment);

/**
 * @swagger
 * /crm/v1/api/admin/departments/with-employee-count:
 *   get:
 *     summary: Get departments with employee count
 *     tags: [Departments, Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Departments with counts
 */
router.get("/departments/with-employee-count", auth("Admin", "Manager"), getDepartmentsWithEmployeeCount);

// ==================== EMPLOYEE ROUTES ====================
// ✅ Admin and Manager both can access

/**
 * @swagger
 * /crm/v1/api/admin/employees/get-all:
 *   get:
 *     summary: Get all employees
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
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
 *         description: Employees fetched
 */
router.get("/employees/get-all", auth("Admin", "Manager"), getAllEmployees);

/**
 * @swagger
 * /crm/v1/api/admin/employees/get-by-id/{id}:
 *   get:
 *     summary: Get complete employee details by ID
 *     description: |
 *       **Allowed Roles:** `Admin`, `Manager`
 *       
 *       Returns complete employee details including:
 *       - Personal Details
 *       - Job Details with Salary
 *       - Department Information
 *       - Current Month Attendance Summary
 *       - Daily Rate & Hourly Rate for salary calculation
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Employee ID
 *     responses:
 *       200:
 *         description: Employee details fetched successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 data:
 *                   type: object
 *                   properties:
 *                     _id:
 *                       type: string
 *                     name:
 *                       type: string
 *                     email:
 *                       type: string
 *                     phone:
 *                       type: string
 *                     role:
 *                       type: string
 *                     employeeId:
 *                       type: string
 *                     status:
 *                       type: string
 *                     department:
 *                       type: object
 *                     personalDetails:
 *                       type: object
 *                     jobDetails:
 *                       type: object
 *                     currentMonthAttendance:
 *                       type: object
 *                     dailyRate:
 *                       type: number
 *                     hourlyRate:
 *                       type: number
 *       403:
 *         description: Forbidden - Only Admins and Managers can access
 *       404:
 *         description: Employee not found
 */
router.get("/employees/get-by-id/:id", auth("Admin", "Manager"), getEmployeeById);

/**
 * @swagger
 * /crm/v1/api/admin/employees/attendance:
 *   get:
 *     summary: Get all employees attendance for a date
 *     tags: [Attendance, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date
 *         schema:
 *           type: string
 *           format: date
 *         description: Date (YYYY-MM-DD), defaults to today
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
 *         description: Attendance records
 */
router.get("/employees/attendance", auth("Admin", "Manager"), getAllEmployeesAttendance);

/**
 * @swagger
 * /crm/v1/api/admin/employees/monthly-attendance/{employeeId}:
 *   get:
 *     summary: Get monthly attendance for specific employee
 *     tags: [Attendance, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: employeeId
 *         required: true
 *         schema:
 *           type: string
 *       - in: query
 *         name: month
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 12
 *       - in: query
 *         name: year
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Monthly attendance
 */
router.get("/employees/monthly-attendance/:employeeId", auth("Admin", "Manager"), getEmployeeMonthlyAttendance);

/**
 * @swagger
 * /crm/v1/api/admin/employees/stats:
 *   get:
 *     summary: Get employee statistics
 *     description: Get total employees, department-wise count, present today, etc.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Employee statistics
 */
router.get("/employees/stats", auth("Admin", "Manager"), getEmployeeStats);

// ==================== ANNOUNCEMENT ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/announcements/create:
 *   post:
 *     summary: Create announcement
 *     description: Create a new company announcement (Admin/Manager only)
 *     tags: [Announcements, Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateAnnouncementRequest'
 *     responses:
 *       201:
 *         description: Announcement created
 *       403:
 *         description: Admin/Manager only
 */
router.post("/announcements/create", auth("Admin", "Manager"), createAnnouncement);

// ==================== CLIENT ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/clients/create:
 *   post:
 *     summary: Create a new client
 *     tags: [Clients, Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateClientRequest'
 *     responses:
 *       201:
 *         description: Client created
 */
router.post("/clients/create", auth("Admin"), createClient);

/**
 * @swagger
 * /crm/v1/api/admin/clients/get-all:
 *   get:
 *     summary: Get all clients
 *     tags: [Clients, Admin]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Clients retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 count:
 *                   type: integer
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Client'
 */
router.get("/clients/get-all", auth("Admin", "Manager"), getAllClients);

/**
 * @swagger
 * /crm/v1/api/admin/clients/get-by-id/{id}:
 *   get:
 *     summary: Get client by ID
 *     tags: [Clients, Admin]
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
 *         description: Client found
 *       404:
 *         description: Client not found
 */
router.get("/clients/get-by-id/:id", auth("Admin", "Manager"), getClientById);

/**
 * @swagger
 * /crm/v1/api/admin/clients/update/{id}:
 *   patch:
 *     summary: Update client
 *     tags: [Clients, Admin]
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
 *     responses:
 *       200:
 *         description: Client updated
 */
router.patch("/clients/update/:id", auth("Admin"), updateClient);

/**
 * @swagger
 * /crm/v1/api/admin/clients/delete/{id}:
 *   delete:
 *     summary: Delete client
 *     tags: [Clients, Admin]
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
 *         description: Client deleted
 */
router.delete("/clients/delete/:id", auth("Admin"), deleteClient);

// ==================== PROJECT ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/projects/create:
 *   post:
 *     summary: Create a new project
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateProjectRequest'
 *     responses:
 *       201:
 *         description: Project created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   $ref: '#/components/schemas/Project'
 */
router.post("/projects/create", auth("Admin"), createProject);

/**
 * @swagger
 * /crm/v1/api/admin/projects/get-all:
 *   get:
 *     summary: Get all projects
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: status
 *         schema:
 *           type: string
 *           enum: [Not Started, In Progress, On Hold, Completed, Cancelled]
 *       - in: query
 *         name: priority
 *         schema:
 *           type: string
 *           enum: [Low, Medium, High, Critical]
 *       - in: query
 *         name: manager
 *         schema:
 *           type: string
 *       - in: query
 *         name: client
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Projects retrieved
 */
router.get("/projects/get-all", auth("Admin", "Manager"), getAllProjects);

/**
 * @swagger
 * /crm/v1/api/admin/projects/get-by-id/{id}:
 *   get:
 *     summary: Get project by ID
 *     tags: [Projects, Admin]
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
 *         description: Project details
 *       404:
 *         description: Project not found
 */
router.get("/projects/get-by-id/:id", auth("Admin", "Manager"), getProjectById);

/**
 * @swagger
 * /crm/v1/api/admin/projects/update/{id}:
 *   patch:
 *     summary: Update project
 *     tags: [Projects, Admin]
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
 *     responses:
 *       200:
 *         description: Project updated
 */
router.patch("/projects/update/:id", auth("Admin"), updateProject);

/**
 * @swagger
 * /crm/v1/api/admin/projects/add-comment/{id}:
 *   post:
 *     summary: Add comment to project
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *     responses:
 *       200:
 *         description: Comment added
 */
router.post("/projects/add-comment/:id", auth("Admin", "Manager"), addCommentToProject);

/**
 * @swagger
 * /crm/v1/api/admin/projects/delete/{id}:
 *   delete:
 *     summary: Delete project
 *     description: Deletes project, its modules, and related bugs
 *     tags: [Projects, Admin]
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
 *         description: Project deleted
 */
router.delete("/projects/delete/:id", auth("Admin"), deleteProject);

// ==================== MODULE ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/projects/{id}/modules/create:
 *   post:
 *     summary: Create module under project
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateModuleRequest'
 *     responses:
 *       201:
 *         description: Module created
 */
router.post("/projects/:id/modules/create", auth("Admin"), createModule);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/by-project/{projectId}:
 *   get:
 *     summary: Get all modules of a project
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Modules retrieved
 */
router.get("/projects/modules/by-project/:projectId", auth("Admin", "Manager"), getModulesByProject);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/update/{id}:
 *   patch:
 *     summary: Update module
 *     tags: [Projects, Admin]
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
 *     responses:
 *       200:
 *         description: Module updated
 */
router.patch("/projects/modules/update/:id", auth("Admin"), updateModule);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/delete/{id}:
 *   delete:
 *     summary: Delete module
 *     tags: [Projects, Admin]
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
 *         description: Module deleted
 */
router.delete("/projects/modules/delete/:id", auth("Admin"), deleteModule);

// ==================== BUG ROUTES ====================

/**
 * @swagger
 * /crm/v1/api/admin/projects/{projectId}/modules/{moduleId}/bugs/create:
 *   post:
 *     summary: Create bug under module
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema:
 *           type: string
 *       - in: path
 *         name: moduleId
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/CreateBugRequest'
 *     responses:
 *       201:
 *         description: Bug created
 */
router.post("/projects/:projectId/modules/:moduleId/bugs/create", auth("Admin"), createBug);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/bugs/get-by-id/{id}:
 *   get:
 *     summary: Get bug by ID
 *     tags: [Projects, Admin]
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
 *         description: Bug details
 */
router.get("/projects/modules/bugs/get-by-id/:id", auth("Admin", "Manager"), getBugById);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/bugs/by-module/{moduleId}:
 *   get:
 *     summary: Get all bugs of a module
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: moduleId
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Bugs retrieved
 */
router.get("/projects/modules/bugs/by-module/:moduleId", auth("Admin", "Manager"), getBugsByModule);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/bugs/update/{id}:
 *   patch:
 *     summary: Update bug
 *     tags: [Projects, Admin]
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
 *     responses:
 *       200:
 *         description: Bug updated
 */
router.patch("/projects/modules/bugs/update/:id", auth("Admin"), updateBug);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/bugs/add-comment/{id}:
 *   post:
 *     summary: Add comment to bug
 *     tags: [Projects, Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - text
 *             properties:
 *               text:
 *                 type: string
 *     responses:
 *       200:
 *         description: Comment added
 */
router.post("/projects/modules/bugs/add-comment/:id", auth("Admin", "Manager"), addCommentToBug);

/**
 * @swagger
 * /crm/v1/api/admin/projects/modules/bugs/delete/{id}:
 *   delete:
 *     summary: Delete bug
 *     tags: [Projects, Admin]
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
 *         description: Bug deleted
 */
router.delete("/projects/modules/bugs/delete/:id", auth("Admin"), deleteBug);

module.exports = router;