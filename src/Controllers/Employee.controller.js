//src/Controllers/Employee.controller.js
const Attendance = require("../Models/Attendance.model");
const getLocationFromIP = require("../Utils/getLocation");
const { User } = require("../Models/User.model");
const Announcement = require("../Models/Announcement.model");
const { Project, ProjectModule, Bug } = require("../Models/Project.model");
const mongoose = require("mongoose");


const checkIn = async (req, res) => {
  try {
    const employeeId = req.user.id;

    let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;

    // If it contains multiple IPs, take the first one
    if (ip && ip.includes(",")) {
      ip = ip.split(",")[0].trim();
    }
    const loc = await getLocationFromIP(ip);
    const { city, country, zip, lat, lon, region } = loc;
    const today = new Date().toISOString().split("T")[0];
    console.log("location : ", loc);
    const user = await User.findById(employeeId);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Check if already checked in
    let record = await Attendance.findOne({ employeeId, date: today });

    // console.log("record : ", record);

    if (record && record.checkIn.time) {
      return res.status(400).json({ message: "Already checked in today" });
    }

    if (!record) {
      record = new Attendance({
        employeeId,
        date: today,
      });
    }

    const checkInTime = new Date();

    // Late calculation
    const lateTime = new Date();
    lateTime.setHours(10, 15, 0); // 10:15 AM cutoff

    const isLate = checkInTime > lateTime;

    // console.log("loc : ", city, country, zip, lat, lon, region );

    record.checkIn = {
      time: checkInTime,
      ip,
      location: {
        city,
        region,
        country,
        lat,
        lon,
        zip
      },
    };

    // Set status
    record.status = isLate ? "Late" : "Present";
    record.isLate = isLate;

    await record.save();

    res.json({ message: "Check-in successful", data: record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};



const checkOut = async (req, res) => {
  try {
    const employeeId = req.user.id;

    let ip = req.headers["x-forwarded-for"] || req.socket.remoteAddress;

    // If it contains multiple IPs, take the first one
    if (ip && ip.includes(",")) {
      ip = ip.split(",")[0].trim();
    }
    const loc = await getLocationFromIP(ip);
    const { city, country, zip, lat, lon, region } = loc;

    const today = new Date().toISOString().split("T")[0];

    const record = await Attendance.findOne({ employeeId, date: today });

    if (!record || !record.checkIn.time) {
      return res.status(400).json({ message: "Cannot checkout without check-in" });
    }

    if (record.checkOut.time) {
      return res.status(400).json({ message: "Already checked out" });
    }

    const checkOutTime = new Date();
    const checkInTime = new Date(record.checkIn.time);

    // Calculate total working hours
    const diffMs = checkOutTime - checkInTime;
    const hours = diffMs / 1000 / 60 / 60; // ms → hrs
    const totalHours = parseFloat(hours.toFixed(2));

    // console.log("loc : ", city, country, zip, lat, lon, region );

    record.checkOut = {
      time: checkOutTime,
      ip,
      location: {
        city,
        region,
        country,
        lat,
        lon,
        zip
      },
    };

    record.totalHours = totalHours;

    // Determine final status
    if (totalHours < 4.5) {
      record.status = "Half-Day";
    } else {
      if (!record.isLate) {
        record.status = "Present";
      }
      // if already Late during check-in -> keep Late
    }

    await record.save();

    res.json({ message: "Check-out successful", data: record });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getMyAttendance = async (req, res) => {
  try {
    const employeeId = req.user.id;

    // Pagination values
    const page = parseInt(req.query.page) || 1;     // default page = 1
    const limit = parseInt(req.query.limit) || 10;  // default limit = 10
    const skip = (page - 1) * limit;

    // Get current month range
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);

    // Convert to YYYY-MM-DD string (since schema stores date as String)
    const startDate = startOfMonth.toISOString().split("T")[0];
    const endDate = endOfMonth.toISOString().split("T")[0];

    // Count total records for pagination meta
    const totalRecords = await Attendance.countDocuments({
      employeeId,
      date: { $gte: startDate, $lte: endDate },
    });

    // Fetch paginated data
    const records = await Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate },
    })
      .sort({ date: -1 })
      .skip(skip)
      .limit(limit);

    res.json({
      message: "Current month attendance fetched",
      currentPage: page,
      totalPages: Math.ceil(totalRecords / limit),
      totalRecords,
      limit,
      data: records,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getWorkingHoursSummary = async (req, res) => {
  try {
    const { month, employeeId: empFromBody } = req.body;

    if (!month) {
      return res.status(400).json({ message: "Month is required (1-12)" });
    }

    const employeeId =
      req.user.role === "Employee" || req.user.role === "Admin"
        ? req.user.id
        : empFromBody;

    if (!employeeId) {
      return res.status(400).json({ message: "Employee ID is required" });
    }

    // convert month -> "12"
    const monthStr = month.toString().padStart(2, "0");

    // Regex filter for string date: "2025-12-xx"
    const records = await Attendance.find({
      employeeId,
      date: { $regex: `^\\d{4}-${monthStr}-` }
    });

    let totalHours = 0;
    let workingDays = 0;

    records.forEach((r) => {
      if (r.totalHours && r.totalHours > 0) {
        totalHours += r.totalHours;
        workingDays++;
      }
    });

    const requiredHours = workingDays * 8;
    const averageHours = workingDays > 0 ? totalHours / workingDays : 0;
    const overtime = totalHours - requiredHours;

    res.json({
      month,
      summary: {
        workingDays,
        totalHoursWorked: totalHours,
        averageHoursPerDay: Number(averageHours.toFixed(2)),
        requiredHours,
        overtime: Number(overtime.toFixed(2)),
      }
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getAnnouncements = async (req, res) => {
  try {
    const announcements = await Announcement.find()
      .populate("createdBy", "name")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      message: "Announcements fetched successfully",
      data: announcements,
    });
  } catch (error) {
    console.error("Error fetching announcements:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};


const getMyProfile = async (req, res) => {
  try {
    const employeeId = req.user.id;

    const today = new Date().toISOString().split("T")[0];

    const user = await User.findById(employeeId).select("personalDetails department jobDetails")
      .populate("personalDetails")
      .populate("department", "name")
      .populate("jobDetails");


    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    const todayAttendance = await Attendance.findOne({
      employeeId,
      date: today,
    });

    // CASE 1: Not checked in yet
    if (!todayAttendance) {
      return res.status(200).json({
        success: true,
        user,
        attendance: null,
        checkedIn: false,
        message: "You have not checked in today",
      });
    }

    // CASE 2: Checked in
    res.status(200).json({
      success: true,
      user,
      attendance: todayAttendance,
      checkedIn: true,
      message: "Checked in successfully for today",
    });

  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};


const getProjectMinimalFields = (project) => ({
  _id: project._id,
  title: project.title,
  status: project.status,
  client: project.client ? { _id: project.client._id, name: project.client.name, companyName: project.client.companyName } : null,
  dueDate: project.dueDate,
  priority: project.priority,
});


// Fetch projects for a user (manager or employee)
const getAssignedProjects = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id); // logged-in user

    // 1️⃣ Projects where user is manager
    const managerProjects = await Project.find({ assignedManager: userId })
      .select('title status client dueDate priority modules')
      .populate('client', 'name companyName');

    // 2️⃣ Projects where user is employee (assigned in any module)
    const modules = await ProjectModule.find({ assignedUsers: userId }).select('projectId');
    const moduleProjectIds = modules.map((m) => m.projectId);

    // Remove duplicates of manager projects
    const employeeProjects = await Project.find({
      _id: { $in: moduleProjectIds, $nin: managerProjects.map((p) => p._id) },
    })
      .select('title status client dueDate priority modules')
      .populate('client', 'name companyName');

    // Combine and format
    const allProjects = [
      ...managerProjects.map(getProjectMinimalFields),
      ...employeeProjects.map(getProjectMinimalFields),
    ];

    res.json({ success: true, projects: allProjects });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// Fetch modules assigned to employee
const getAssignedModules = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);
    
    const modules = await ProjectModule.find({ assignedUsers: userId })
      .select('title status projectId dueDate')
      .populate('projectId', 'title status'); // minimal project info

    res.json({ success: true, modules });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};

// Fetch bugs assigned to employee
const getAssignedBugs = async (req, res) => {
  try {
    const userId = new mongoose.Types.ObjectId(req.user.id);

    const bugs = await Bug.find({
      $or: [{ assignedTo: userId }, { reportedBy: userId }],
    })
      .select('title status severity projectId moduleId dueDate')
      .populate('projectId', 'title')
      .populate('moduleId', 'title');

    res.json({ success: true, bugs });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server Error' });
  }
};



module.exports = {
  checkIn,
  checkOut,
  getMyAttendance,
  getWorkingHoursSummary,

  getAnnouncements,
  getMyProfile,

  getAssignedProjects,
  getAssignedModules,
  getAssignedBugs,
};
