//src/Controllers/Admin.controller.js
const Attendance = require("../Models/Attendance.model");
const Department = require("../Models/Department.model");
const { User } = require("../Models/User.model");
const { Project, Client, ProjectModule, Bug } = require("../Models/Project.model");
const Announcement = require("../Models/Announcement.model");
const mongoose = require("mongoose");


const getTodayAttendanceAnalytics = async (req, res) => {
  try {
    const today = new Date().toISOString().split("T")[0];

    // 1. total employees
    const totalEmployees = await User.countDocuments({ role: "Employee" });

    // 2. today's attendance
    const records = await Attendance.find({ date: today });

    let present = 0;
    let late = 0;
    let totalHours = 0;

    records.forEach((r) => {
      if (r.checkIn?.time) present++;
      if (r.isLate) late++;
      if (r.totalHours) totalHours += r.totalHours;
    });

    const absent = totalEmployees - present;

    res.json({
      date: today,
      totalEmployees,
      presentToday: present,
      absentToday: absent < 0 ? 0 : absent,
      lateToday: late,
      totalHoursWorked: Number(totalHours.toFixed(2)),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getAllAttendance = async (req, res) => {
  try {
    const records = await Attendance.find()
      .populate("employeeId", "name email role employeeId")
      .sort({ date: -1 });

    res.json({
      message: "All attendance records",
      data: records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const filterAttendance = async (req, res) => {
  try {
    const { employeeId, department, startDate, endDate, status } = req.body;

    let query = {};

    // Filter by employee
    if (employeeId) {
      query.employeeId = employeeId;
    }

    // Filter by date range
    if (startDate && endDate) {
      query.date = { $gte: startDate, $lte: endDate };
    }

    // Filter by status
    if (status) {
      query.status = status;
    }

    // Filter by department (via UserModel)
    if (department) {
      const users = await User.find({ "jobDetails.department": department }).select("_id");

      query.employeeId = { $in: users.map((u) => u._id) };
    }

    const records = await Attendance.find(query)
      .populate("employeeId", "name email role employeeId")
      .sort({ date: -1 });

    res.json({
      message: "Attendance filtered",
      count: records.length,
      data: records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getMonthlyAttendance = async (req, res) => {
  try {
    const { month, employeeId: empFromBody } = req.body;

    if (!month) {
      return res.status(400).json({ message: "Month is required (YYYY-MM)" });
    }

    const employeeId = req.user.role === "Employee" ? req.user.id : empFromBody;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    // Month range
    const startDate = `${month}-01`;
    const endDate = `${month}-31`;

    const records = await Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate }
    }).sort({ date: 1 });

    // Summary counters
    let summary = {
      present: 0,
      late: 0,
      halfDay: 0,
      absent: 0,
      totalHours: 0,
    };

    records.forEach((rec) => {
      if (rec.status === "Present") summary.present++;
      if (rec.status === "Late") summary.late++;
      if (rec.status === "Half-Day") summary.halfDay++;
      if (rec.status === "Absent") summary.absent++;

      summary.totalHours += rec.totalHours || 0;
    });

    res.json({
      month,
      summary,
      records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// Create Department
const createDepartment = async (req, res) => {
  try {
    const { name, description, code } = req.body;
    const adminId = req.user?.id;

    const admin = await User.findById(adminId);
    if (!admin || admin.role !== "Admin") {
      return res.status(403).json({ message: "Only Admins can create departments" });
    }

    const exists = await Department.findOne({ name });
    if (exists) {
      return res.status(400).json({ message: "Department already exists" });
    }

    const department = await Department.create({
      name,
      description,
      code,
      createdBy: req.user?._id || null,
    });

    return res.status(201).json({
      message: "Department created successfully",
      data: department,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Get All Departments
const getDepartments = async (req, res) => {
  try {
    const departments = await Department.find()
      .sort({ createdAt: -1 })
      .populate("createdBy", "name email");

    return res.json({
      message: "Departments fetched successfully",
      data: departments,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Get Single Department
const getDepartmentById = async (req, res) => {
  try {
    const { id } = req.params;

    const department = await Department.findById(id);

    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    return res.json({
      message: "Department fetched successfully",
      data: department,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Update Department
const updateDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;

    const admin = await User.findById(adminId);

    if (!admin || admin.role !== "Admin") {
      return res.status(403).json({ message: "Only Admins can create/update departments" });
    }

    const updated = await Department.findByIdAndUpdate(id, req.body, {
      new: true,
    });

    if (!updated) {
      return res.status(404).json({ message: "Department not found" });
    }

    return res.json({
      message: "Department updated successfully",
      data: updated,
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};

// Delete Department
const deleteDepartment = async (req, res) => {
  try {
    const { id } = req.params;
    const adminId = req.user?.id;

    const admin = await User.findById(adminId);
    if (!admin || admin.role !== "Admin") {
      return res.status(403).json({ message: "Only Admins can create departments" });
    }
    let departmentId = new mongoose.Types.ObjectId(id);
    await Department.findByIdAndDelete(departmentId);

    return res.json({
      message: "Department deleted successfully",
    });
  } catch (err) {
    return res.status(500).json({ message: err.message });
  }
};


const getEmployeesByDepartment = async (req, res) => {
  try {
    const { departmentId } = req.params;

    // Validate: Department exists?
    const department = await Department.findById(departmentId);
    if (!department) {
      return res.status(404).json({ message: "Department not found" });
    }

    // Optional: pagination
    let { page = 1, limit = 50 } = req.query;
    page = parseInt(page);
    limit = parseInt(limit);

    const skip = (page - 1) * limit;

    // Fetch employees inside this department
    const employees = await User.find({ department: departmentId })
      .populate("personalDetails")
      .populate("jobDetails")
      .populate("department", "name") // only name
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    // Count employees in this department
    const totalEmployees = await User.countDocuments({ department: departmentId });

    return res.status(200).json({
      message: "Employees fetched successfully",
      department: {
        id: department._id,
        name: department.name,
        description: department.description,
        status: department.status,
      },
      totalEmployees,
      page,
      limit,
      data: employees,
    });

  } catch (error) {
    console.error("Error fetching employees by department:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};

const getDepartmentsWithEmployeeCount = async (req, res) => {
  try {
    const result = await Department.aggregate([
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "department",
          as: "employees"
        }
      },
      {
        $addFields: {
          employeeCount: { $size: "$employees" }
        }
      },
      {
        $project: {
          employees: 0 // remove employees array
        }
      },
      {
        $sort: { employeeCount: -1 } // highest first
      }
    ]);

    return res.status(200).json({
      message: "Departments fetched successfully",
      data: result,
    });

  } catch (error) {
    console.error("Error fetching departments:", error);
    return res.status(500).json({
      message: "Server error",
      error: error.message
    });
  }
};


// ✅ UPDATED: Admin and Manager both can access
const getAllEmployees = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId);
    
    // ✅ Admin OR Manager both can access
    if (!user || (user.role !== "Admin" && user.role !== "Manager")) {
      return res.status(403).json({ message: "Only Admins and Managers can access all employees" });
    }
    
    let { page = 1, limit = 10 } = req.query;

    page = parseInt(page);
    limit = parseInt(limit);

    const skip = (page - 1) * limit;

    const employees = await User.find({ $or: [ { role: "Employee" }, { role: "Manager" } ] })
      .populate("personalDetails")
      .populate("jobDetails")
      .populate("department", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);
      

    return res.status(200).json({
      message: "Employees fetched successfully",
      count: employees.length,
      data: employees,
      page,
      limit,
    });
  } catch (error) {
    console.error("Error fetching employees:", error);
    return res.status(500).json({ message: "Server error", error: error.message });
  }
};


// ✅ UPDATED: Admin and Manager both can access
const getAllEmployeesAttendance = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId);
    
    // ✅ Admin OR Manager both can access
    if (!user || (user.role !== "Admin" && user.role !== "Manager")) {
      return res.status(403).json({ message: "Only Admins and Managers can access attendance records" });
    }
    
    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Get date from query OR default to today's date
    let { date } = req.query;
    if (!date) {
      const today = new Date();
      date = today.toISOString().split("T")[0]; // YYYY-MM-DD
    }

    // Count total records
    const totalRecords = await Attendance.countDocuments({ date });

    // Fetch paginated attendance with employee details
    const records = await Attendance.find({ date })
      .populate({
        path: "employeeId",
        select: "name email role",
      })  
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    return res.json({
      message: "Attendance fetched successfully",
      date,
      currentPage: page,
      totalPages: Math.ceil(totalRecords / limit),
      totalRecords,
      limit,
      data: records,
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};


// ✅ UPDATED: Admin and Manager both can access
const getEmployeeMonthlyAttendance = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId);
    
    // ✅ Admin OR Manager both can access
    if (!user || (user.role !== "Admin" && user.role !== "Manager")) {
      return res.status(403).json({ message: "Only Admins and Managers can access attendance records" });
    }
    
    const employeeId = req.params.employeeId;  // Employee ID from URL

    // Pagination
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    // Month & Year from query OR default to current month
    let { month, year } = req.query;

    const now = new Date();
    month = parseInt(month) || now.getMonth() + 1; // JS months are 0-based
    year = parseInt(year) || now.getFullYear();

    // Generate start & end dates (YYYY-MM-DD)
    const startDate = new Date(year, month - 1, 1).toISOString().split("T")[0];
    const endDate = new Date(year, month, 0).toISOString().split("T")[0];

    // Count total records
    const totalRecords = await Attendance.countDocuments({
      employeeId,
      date: { $gte: startDate, $lte: endDate },
    });

    // Fetch paginated attendance
    const records = await Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate },
    })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    return res.json({
      message: "Employee monthly attendance fetched",
      employeeId,
      month,
      year,
      currentPage: page,
      totalPages: Math.ceil(totalRecords / limit),
      totalRecords,
      limit,
      data: records,
    });

  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};


const createAnnouncement = async (req, res) => {
  try {
    const { title, message, attachments, expiresAt } = req.body;

    const adminId = req.user?.id;
    const admin = await User.findById(adminId);

    if (!admin || (admin.role !== "Admin" && admin.role !== "Manager")) {
      return res.status(403).json({ message: "Only Admins and Managers can create announcements" });
    }

    // Basic validation
    if (!title || !message) {
      return res.status(400).json({ message: "Title and message are required" });
    }

    const announcementData = {
      title,
      message,
      createdBy: req.user.id,
      attachments: attachments || [],
      expiresAt: expiresAt || null,
    };

    const announcement = await Announcement.create(announcementData);

    // Emit to all connected clients
    if (global._io) {
      global._io.emit("new-announcement", announcement);
    }

    return res.status(201).json({
      success: true,
      message: "Announcement created successfully",
      data: announcement,
    });

  } catch (error) {
    console.error("Error creating announcement:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

// ✅ UPDATED: Admin and Manager both can access
const getEmployeeStats = async (req, res) => {
  try {
    const userId = req.user?.id;
    const user = await User.findById(userId);
    
    // ✅ Admin OR Manager both can access
    if (!user || (user.role !== "Admin" && user.role !== "Manager")) {
      return res.status(403).json({ message: "Only Admins and Managers can access employee statistics" });
    }
    
    // Get today's date in "YYYY-MM-DD"
    const today = new Date().toISOString().split("T")[0];

    // 1️⃣ Total Active Employees
    const totalActiveEmployees = await User.countDocuments({
      role: "Employee",
      status: "Active",
    });

    // 2️⃣ Department-wise Employee Count
    const departmentStats = await User.aggregate([
      { $match: { role: "Employee" } },
      {
        $group: {
          _id: "$department",
          totalEmployees: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "departments",
          localField: "_id",
          foreignField: "_id",
          as: "departmentData",
        },
      },
      {
        $unwind: {
          path: "$departmentData",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          departmentId: "$_id",
          departmentName: "$departmentData.name",
          totalEmployees: 1,
        },
      },
    ]);

    // 3️⃣ Total Employees Present Today
    const totalPresentEmployeesToday = await Attendance.countDocuments({
      date: today,
      status: "Present",
    });

    const totalDepartments = await Department.countDocuments();


    res.status(200).json({
      success: true,
      totalActiveEmployees,
      totalPresentEmployeesToday,
      totalDepartments,
      departmentStats,
    });

  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};



// CREATE CLIENT
// ==========================
const createClient = async (req, res) => {
  try {
    const { name, email, phone, companyName, address } = req.body;

    const client = await Client.create({
      name,
      email,
      phone,
      companyName,
      address,
      createdBy: req.user.id, // from auth middleware
    });

    res.status(201).json({
      success: true,
      message: "Client created successfully",
      data: client,
    });
  } catch (error) {
    console.error("Create Client Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================
// GET ALL CLIENTS
// ==========================
const getAllClients = async (req, res) => {
  try {
    const clients = await Client.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: clients.length,
      data: clients,
    });
  } catch (error) {
    console.error("Get All Clients Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================
// GET SINGLE CLIENT
// ==========================
const getClientById = async (req, res) => {
  try {
    const clientId = req.params.id;

    const client = await Client.findById(clientId);

    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    res.status(200).json({
      success: true,
      data: client,
    });
  } catch (error) {
    console.error("Get Client Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================
// UPDATE CLIENT
// ==========================
const updateClient = async (req, res) => {
  try {
    const clientId = req.params.id;
    const updates = req.body;

    const client = await Client.findByIdAndUpdate(clientId, updates, {
      new: true,
      runValidators: true,
    });

    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    res.status(200).json({
      success: true,
      message: "Client updated successfully",
      data: client,
    });
  } catch (error) {
    console.error("Update Client Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// ==========================
// DELETE CLIENT
// ==========================
const deleteClient = async (req, res) => {
  try {
    const clientId = req.params.id;

    const client = await Client.findByIdAndDelete(clientId);

    if (!client) {
      return res.status(404).json({ success: false, message: "Client not found" });
    }

    res.status(200).json({
      success: true,
      message: "Client deleted successfully",
    });
  } catch (error) {
    console.error("Delete Client Error:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};


// CREATE PROJECT
// ----------------------
const createProject = async (req, res) => {
  try {
    const {
      title,
      description,
      billingType = "Fixed",
      projectPrice,
      hourlyRate,
      actualHours,
      estimatedHours,
      actualCost = 0,
      milestones,
      assignedManager,
      status,
      client,
      priority,
      startDate,
      dueDate,
      comments,
    } = req.body;

    if (!title) {
      return res.status(400).json({ success: false, message: "Title is required" });
    }
    if (!assignedManager) {
      return res.status(400).json({ success: false, message: "assignedManager is required" });
    }
    if (!dueDate) {
      return res.status(400).json({ success: false, message: "dueDate is required" });
    }

    if (client) {
      const existingClient = await Client.findById(client);
      if (!existingClient) {
        return res.status(400).json({ success: false, message: "Client not found" });
      }
    }

    // ========================
    // PRICE CALCULATION LOGIC
    // ========================
    let finalProjectPrice = 0;

    switch (billingType) {
      case "Fixed":
      case "Retainer":
        if (!projectPrice) {
          return res.status(400).json({
            success: false,
            message: "projectPrice is required for Fixed / Retainer billing",
          });
        }
        finalProjectPrice = projectPrice;
        break;

      case "Hourly":
        if (!hourlyRate || actualHours == null) {
          return res.status(400).json({
            success: false,
            message: "hourlyRate and actualHours are required for Hourly billing",
          });
        }
        finalProjectPrice = hourlyRate * actualHours;
        break;

      case "Milestone":
        if (!Array.isArray(milestones) || milestones.length === 0) {
          return res.status(400).json({
            success: false,
            message: "Milestones are required for Milestone billing",
          });
        }
        finalProjectPrice = milestones.reduce(
          (sum, m) => sum + (m.amount || 0),
          0
        );
        break;

      default:
        return res.status(400).json({
          success: false,
          message: "Invalid billing type",
        });
    }

    // ========================
    // PROFIT CALCULATION
    // ========================
    const profit = finalProjectPrice - actualCost;

    // ========================
    // CREATE PROJECT
    // ========================
    const project = await Project.create({
      title,
      description: description || "",
      createdBy: req.user.id,
      billingType,
      projectPrice: finalProjectPrice,
      hourlyRate: hourlyRate ?? 0,
      actualHours: actualHours ?? 0,
      estimatedHours: estimatedHours ?? 0,
      actualCost,
      profit,
      paymentStatus: "Pending",
      milestones: Array.isArray(milestones) ? milestones : [],
      assignedManager,
      status: status || "Not Started",
      client: client || undefined,
      priority: priority || "Medium",
      startDate: startDate ? new Date(startDate) : Date.now(),
      dueDate: new Date(dueDate),
      comments: Array.isArray(comments) ? comments : [],
    });

    const populated = await Project.findById(project._id)
      .populate("client")
      .populate("assignedManager");

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: populated,
    });
  } catch (err) {
    console.error("Create Project Error:", err);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: err.message,
    });
  }
};


const getAllProjects = async (req, res) => {
  try {
    const { status, priority, manager, client } = req.query;
    
    // Build filter object dynamically
    const filter = {};
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (manager) filter.assignedManager = manager;
    if (client) filter.client = client;

    const projects = await Project.find(filter)
      .sort({ createdAt: -1 }) // latest first
      .populate("client")
      .populate({
        path: "assignedManager",
        select: "name email role",
      })
      .populate({
        path: "comments.commentedBy",
        select: "name email role",
      });

    return res.status(200).json({
      success: true,
      count: projects.length,
      data: projects,
    });
  } catch (err) {
    console.error("Get All Projects Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const getProjectById = async (req, res) => {
  try {
    const projectId = req.params.id;

    const project = await Project.findById(projectId)
      .populate("client")
      .populate({
        path: "assignedManager",
        select: "name email role",
      })
      .populate({
        path: "comments.commentedBy",
        select: "name email role",
      })
      .populate({
        path: "modules",
        select: "title description status dueDate assignedUsers",
      });

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      data: project,
    });
  } catch (err) {
    console.error("Get Project Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};


const updateProject = async (req, res) => {
  try {
    const projectId = req.params.id;
    const updates = req.body;

    // If client is being updated, check if exists
    if (updates.client) {
      const existingClient = await Client.findById(updates.client);
      if (!existingClient) {
        return res.status(400).json({ success: false, message: "Client not found" });
      }
    }

    const project = await Project.findByIdAndUpdate(projectId, updates, {
      new: true,
      runValidators: true,
    })
      .populate("client")
      .populate("assignedManager");

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: project,
    });
  } catch (err) {
    console.error("Update Project Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};


const addCommentToProject = async (req, res) => {
  try {
    const projectId = req.params.id;
    const { text } = req.body;

    if (!text || text.trim() === "") {
      return res.status(400).json({ success: false, message: "Comment text is required" });
    }

    const comment = {
      text: text.trim(),
      commentedBy: req.user?.id, // assumes auth middleware
      createdAt: new Date(),
    };

    const project = await Project.findByIdAndUpdate(
      projectId,
      { $push: { comments: comment } },
      { new: true, runValidators: true }
    )
      .populate("client")
      .populate({
        path: "assignedManager",
        select: "name email role",
      });

    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Comment added successfully",
      data: project,
    });
  } catch (err) {
    console.error("Add Comment Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const deleteProject = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    const projectId = req.params.id;

    session.startTransaction();

    // Find project
    const project = await Project.findById(projectId).session(session);
    if (!project) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    // Find modules of this project
    const modules = await ProjectModule.find({ projectId }).session(session);
    const moduleIds = modules.map((m) => m._id);

    // Delete bugs related to modules
    await Bug.deleteMany({ moduleId: { $in: moduleIds } }).session(session);

    // Delete modules
    await ProjectModule.deleteMany({ projectId }).session(session);

    // Delete project
    await Project.findByIdAndDelete(projectId).session(session);

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json({
      success: true,
      message: "Project, its modules, and related bugs deleted successfully",
    });
  } catch (err) {
    await session.abortTransaction().catch(() => { });
    session.endSession();
    console.error("Delete Project Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

// CREATE MODULE
// ----------------------
const createModule = async (req, res) => {
  try {
    const { title, description, assignedUsers, status, dueDate } = req.body;
    const projectId = req.params.id;

    if (!projectId || !title) {
      return res.status(400).json({ success: false, message: "projectId and title are required" });
    }

    // Check if project exists
    const project = await Project.findById(projectId);
    if (!project) {
      return res.status(404).json({ success: false, message: "Project not found" });
    }

    const module = await ProjectModule.create({
      projectId,
      title,
      description: description || "",
      assignedUsers: Array.isArray(assignedUsers) ? assignedUsers : [],
      status: status || "Not Started",
      dueDate: dueDate ? new Date(dueDate) : undefined,
    });

    // Add module to project's modules array
    project.modules.push(module._id);
    await project.save();

    return res.status(201).json({
      success: true,
      message: "Module created successfully",
      data: module,
    });
  } catch (err) {
    console.error("Create Module Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const getModulesByProject = async (req, res) => {
  try {
    const projectId = req.params.projectId;

    const modules = await ProjectModule.find({ projectId })
      .populate("assignedUsers", "name email") // optional: show developer info
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: modules.length,
      data: modules,
    });
  } catch (err) {
    console.error("Get Modules Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const updateModule = async (req, res) => {
  try {
    const moduleId = req.params.id;
    const updates = req.body;

    const module = await ProjectModule.findByIdAndUpdate(moduleId, updates, {
      new: true,
      runValidators: true,
    }).populate("assignedUsers", "name email");

    if (!module) {
      return res.status(404).json({ success: false, message: "Module not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Module updated successfully",
      data: module,
    });
  } catch (err) {
    console.error("Update Module Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};


const deleteModule = async (req, res) => {
  try {
    const moduleId = req.params.id;

    const module = await ProjectModule.findById(moduleId);
    if (!module) {
      return res.status(404).json({ success: false, message: "Module not found" });
    }

    // Delete bugs of this module
    await Bug.deleteMany({ moduleId });

    // Remove module reference from project
    const project = await Project.findById(module.projectId);
    if (project) {
      project.modules = project.modules.filter((id) => id.toString() !== moduleId);
      await project.save();
    }

    // Delete the module
    await ProjectModule.findByIdAndDelete(moduleId);

    return res.status(200).json({
      success: true,
      message: "Module and its related bugs deleted successfully",
    });
  } catch (err) {
    console.error("Delete Module Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};


// CREATE BUG
// ----------------------
const createBug = async (req, res) => {
  try {
    const { title, description, severity, status, assignedTo, attachments } = req.body;
    const { projectId, moduleId } = req.params;

    if (!projectId || !moduleId || !title) {
      return res.status(400).json({ success: false, message: "projectId, moduleId and title are required" });
    }
    
    // Check if module exists
    const module = await ProjectModule.findById(moduleId);
    if (!module) {
      return res.status(404).json({ success: false, message: "Module not found" });
    }

    // Optional: Check if projectId matches module's projectId
    if (module.projectId.toString() !== projectId) {
      return res.status(400).json({ success: false, message: "Module does not belong to this project" });
    }

    const bug = await Bug.create({
      projectId,
      moduleId,
      title,
      description: description || "",
      severity: severity || "Medium",
      status: status || "Open",
      reportedBy: req.user?.id,
      assignedTo: assignedTo || null,
      attachments: Array.isArray(attachments) ? attachments : [],
    });

    // Add bug reference to module
    module.bugs.push(bug._id);
    await module.save();

    return res.status(201).json({
      success: true,
      message: "Bug created successfully",
      data: bug,
    });
  } catch (err) {
    console.error("Create Bug Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const getBugsByModule = async (req, res) => {
  try {
    const moduleId = req.params.moduleId;

    const bugs = await Bug.find({ moduleId })
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bugs.length,
      data: bugs,
    });
  } catch (err) {
    console.error("Get Bugs By Module Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const getBugById = async (req, res) => {
  try {
    const bugId = req.params.id;

    const bug = await Bug.findById(bugId)
      .populate("reportedBy", "name email")
      .populate("assignedTo", "name email")
      .populate("comments.commentedBy", "name email")

    // console.log("Fetched Bug:", bug);
    if (!bug) {
      return res.status(404).json({ success: false, message: "Bug not found" });
    }

    return res.status(200).json({
      success: true,
      data: bug,
    });
  } catch (err) {
    console.error("Get Bug Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const updateBug = async (req, res) => {
  try {
    const bugId = req.params.id;
    const updates = req.body;

    const bug = await Bug.findByIdAndUpdate(bugId, updates, {
      new: true,
      runValidators: true,
    });

    if (!bug) {
      return res.status(404).json({ success: false, message: "Bug not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Bug updated successfully",
      data: bug,
    });
  } catch (err) {
    console.error("Update Bug Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const addCommentToBug = async (req, res) => {
  try {
    const bugId = req.params.id;
    const { text } = req.body;

    if (!text || text.trim() === "") {
      return res.status(400).json({ success: false, message: "Comment text is required" });
    }

    const comment = {
      text: text.trim(),
      commentedBy: req.user?.id,
      createdAt: new Date(),
    };

    const bug = await Bug.findByIdAndUpdate(
      bugId,
      { $push: { comments: comment } },
      { new: true, runValidators: true }
    );

    if (!bug) {
      return res.status(404).json({ success: false, message: "Bug not found" });
    }

    return res.status(200).json({
      success: true,
      message: "Comment added successfully",
      data: bug,
    });
  } catch (err) {
    console.error("Add Comment to Bug Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};

const deleteBug = async (req, res) => {
  try {
    const bugId = req.params.id;

    const bug = await Bug.findById(bugId);
    if (!bug) {
      return res.status(404).json({ success: false, message: "Bug not found" });
    }

    // Remove bug from module
    const module = await ProjectModule.findById(bug.moduleId);
    if (module) {
      module.bugs = module.bugs.filter((id) => id.toString() !== bugId);
      await module.save();
    }

    await Bug.findByIdAndDelete(bugId);

    return res.status(200).json({
      success: true,
      message: "Bug deleted successfully",
    });
  } catch (err) {
    console.error("Delete Bug Error:", err);
    return res.status(500).json({ success: false, message: "Server Error", error: err.message });
  }
};


// ✅ Get Complete Employee Details by ID
const getEmployeeById = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;
    const user = await User.findById(userId);
    
    // ✅ Admin OR Manager both can access
    if (!user || (user.role !== "Admin" && user.role !== "Manager")) {
      return res.status(403).json({ 
        success: false, 
        message: "Only Admins and Managers can access employee details" 
      });
    }

    // ✅ Fetch complete employee details
    const employee = await User.findById(id)
      .populate("personalDetails")
      .populate("jobDetails")
      .populate("department", "name code description");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // ✅ Get current month attendance summary (optional)
    const today = new Date();
    const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    const startDate = `${currentMonth}-01`;
    const endDate = `${currentMonth}-${new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate()}`;

    const attendanceRecords = await Attendance.find({
      employeeId: id,
      date: { $gte: startDate, $lte: endDate },
    });

    const currentMonthAttendance = {
      present: attendanceRecords.filter(r => r.status === "Present").length,
      absent: attendanceRecords.filter(r => r.status === "Absent").length,
      late: attendanceRecords.filter(r => r.isLate === true).length,
      halfDay: attendanceRecords.filter(r => r.status === "Half-Day").length,
      totalHours: attendanceRecords.reduce((sum, r) => sum + (r.totalHours || 0), 0),
    };

    // ✅ Prepare response data
    const employeeData = {
      _id: employee._id,
      name: employee.name,
      email: employee.email,
      phone: employee.phone,
      role: employee.role,
      employeeId: employee.employeeId,
      status: employee.status,
      createdAt: employee.createdAt,
      updatedAt: employee.updatedAt,
      
      // Department Details
      department: employee.department,
      
      // Personal Details
      personalDetails: employee.personalDetails,
      
      // Job Details with Salary
      jobDetails: {
        _id: employee.jobDetails?._id,
        designation: employee.jobDetails?.designation,
        joiningDate: employee.jobDetails?.joiningDate,
        employmentType: employee.jobDetails?.employmentType,
        shiftTiming: employee.jobDetails?.shiftTiming,
        weeklyOff: employee.jobDetails?.weeklyOff,
        probationPeriodMonths: employee.jobDetails?.probationPeriodMonths,
        manager: employee.jobDetails?.manager,
        salary: {
          basic: employee.jobDetails?.salary?.basic || 0,
          hra: employee.jobDetails?.salary?.hra || 0,
          allowances: employee.jobDetails?.salary?.allowances || 0,
          totalCTC: employee.jobDetails?.salary?.totalCTC || 0,
        }
      },
      
      // Current Month Attendance Summary
      currentMonthAttendance,
      
      // Calculate Daily Rate (for salary generation reference)
      dailyRate: employee.jobDetails?.salary?.totalCTC ? 
        Math.round(employee.jobDetails.salary.totalCTC / 30) : 0,
      
      // Hourly Rate (for overtime calculation)
      hourlyRate: employee.jobDetails?.salary?.totalCTC ? 
        Math.round((employee.jobDetails.salary.totalCTC / 30) / 8) : 0,
    };

    return res.status(200).json({
      success: true,
      message: "Employee details fetched successfully",
      data: employeeData,
    });

  } catch (error) {
    console.error("Error fetching employee by ID:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


module.exports = {
  getTodayAttendanceAnalytics,
  getAllAttendance,
  filterAttendance,
  getMonthlyAttendance,

  createDepartment,
  getDepartments,
  getDepartmentById,
  updateDepartment,
  deleteDepartment,
  getEmployeesByDepartment,
  getDepartmentsWithEmployeeCount,

  getAllEmployees,
  getAllEmployeesAttendance,
  getEmployeeMonthlyAttendance,

  createAnnouncement,
  getEmployeeStats,

  createClient,
  getAllClients,
  getClientById,
  updateClient,
  deleteClient,

  createProject,
  getAllProjects,
  getProjectById,
  updateProject,
  addCommentToProject,
  deleteProject,

  createModule,
  getModulesByProject,
  updateModule,
  deleteModule,

  createBug,
  getBugById,
  getBugsByModule,
  updateBug,
  addCommentToBug,
  deleteBug,
  getEmployeeById

};