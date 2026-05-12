const SalarySlip = require("../Models/SalarySlip.model");
const { User, JobDetails } = require("../Models/User.model");
const Attendance = require("../Models/Attendance.model");
const PDFGeneratorService = require("../Services/PDFGenerator.service");
const {
  calculatePF,
  calculateProfessionalTax,
  calculateOvertimePay,
  calculateAbsentDeduction,
  calculateLateDeduction,
  calculateDailyRate,
  calculateBonus,
  getWorkingDaysInMonth,
  getMonthNumber,
  getCurrentYear,
} = require("../Utils/salaryCalculator");

// Generate Salary Slip for an Employee
const generateSalarySlip = async (req, res) => {
  try {
    const { employeeId, month, year } = req.body;
    const adminId = req.user.id;

    // ✅ Validate employeeId
    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: "employeeId is required",
      });
    }

    // ✅ Validate month
    if (!month) {
      return res.status(400).json({
        success: false,
        message: "month is required",
      });
    }

    // ✅ Convert month name to number (e.g., "January" -> 1)
    let monthNumber = month;
    if (typeof month === "string" && isNaN(month)) {
      monthNumber = getMonthNumber(month);
      if (!monthNumber) {
        return res.status(400).json({
          success: false,
          message: "Invalid month name. Use valid month names like January, February, etc.",
        });
      }
    }

    // ✅ Use current year if not provided
    const currentYear = year || getCurrentYear();

    const monthStr = `${currentYear}-${String(monthNumber).padStart(2, "0")}`;

    // ✅ Check if salary slip already exists
    const existingSlip = await SalarySlip.findOne({
      employeeId,
      month: monthStr,
    });

    if (existingSlip) {
      return res.status(400).json({
        success: false,
        message: "Salary slip already generated for this month",
        data: existingSlip,
      });
    }

    // ✅ Get complete employee details with populated fields
    const employee = await User.findById(employeeId)
      .populate("jobDetails")
      .populate("personalDetails")
      .populate("department", "name code description");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    const jobDetails = employee.jobDetails;
    if (!jobDetails || !jobDetails.salary || !jobDetails.salary.totalCTC) {
      return res.status(400).json({
        success: false,
        message: "Employee salary details not found. Please update employee's salary information first.",
        requiredFields: {
          totalCTC: jobDetails?.salary?.totalCTC || "Missing",
          basic: jobDetails?.salary?.basic || "Missing",
          hra: jobDetails?.salary?.hra || "Missing",
          allowances: jobDetails?.salary?.allowances || "Missing"
        }
      });
    }

    // ✅ Get attendance for the month
    const startDate = `${monthStr}-01`;
    const lastDay = new Date(currentYear, monthNumber, 0).getDate();
    const endDate = `${monthStr}-${lastDay}`;

    const attendanceRecords = await Attendance.find({
      employeeId,
      date: { $gte: startDate, $lte: endDate },
    });

    // ✅ Calculate attendance summary
    const totalWorkingDays = getWorkingDaysInMonth(currentYear, monthNumber - 1);
    const presentDays = attendanceRecords.filter(
      (r) => r.status === "Present"
    ).length;
    const absentDays = attendanceRecords.filter(
      (r) => r.status === "Absent"
    ).length;
    const lateDays = attendanceRecords.filter((r) => r.isLate === true).length;
    const halfDays = attendanceRecords.filter(
      (r) => r.status === "Half-Day"
    ).length;
    const totalOvertimeHours = attendanceRecords.reduce(
      (sum, r) => sum + (r.totalHours > 8 ? r.totalHours - 8 : 0),
      0
    );
    const totalWorkingHours = attendanceRecords.reduce(
      (sum, r) => sum + (r.totalHours || 0),
      0
    );

    // ✅ Calculate daily rate
    const monthlyCTC = jobDetails.salary.totalCTC;
    const dailyRate = calculateDailyRate(monthlyCTC, totalWorkingDays);

    // ✅ Calculate earnings
    const basic = jobDetails.salary.basic || monthlyCTC * 0.4;
    const hra = jobDetails.salary.hra || monthlyCTC * 0.2;
    const allowances = jobDetails.salary.allowances || monthlyCTC * 0.1;

    // ✅ Calculate overtime pay
    const hourlyRate = dailyRate / 8;
    const overtimePay = calculateOvertimePay(totalOvertimeHours, hourlyRate);

    // ✅ Calculate bonus (if applicable)
    const joiningDate = new Date(jobDetails.joiningDate);
    const monthsInCompany = Math.floor(
      (new Date() - joiningDate) / (1000 * 60 * 60 * 24 * 30)
    );
    const bonus = calculateBonus(monthlyCTC, monthsInCompany);

    // ✅ Calculate deductions
    const absentDeduction = calculateAbsentDeduction(absentDays, dailyRate);
    const lateDeduction = calculateLateDeduction(lateDays, dailyRate);
    const providentFund = calculatePF(basic);
    const professionalTax = calculateProfessionalTax(monthlyCTC);

    const grossEarnings = basic + hra + allowances + overtimePay + bonus;
    const totalDeductions =
      providentFund + professionalTax + absentDeduction + lateDeduction;
    const netSalary = grossEarnings - totalDeductions;

    // ✅ Generate slip number manually (to avoid pre-save hook issues)
    const existingCount = await SalarySlip.countDocuments({ month: monthStr });
    const slipNum = String(existingCount + 1).padStart(4, "0");
    const slipNumber = `SAL/${currentYear}/${String(monthNumber).padStart(2, "0")}/${slipNum}`;

    // ✅ Create salary slip with manual slipNumber
    const salarySlip = new SalarySlip({
      employeeId,
      month: monthStr,
      slipNumber,  // ✅ Manually set slipNumber
      earnings: {
        basic,
        hra,
        allowances,
        dearnessAllowance: 0,
        conveyanceAllowance: 0,
        medicalAllowance: 0,
        specialAllowance: 0,
        overtimePay,
        bonus,
        otherEarnings: 0,
      },
      deductions: {
        providentFund,
        professionalTax,
        taxDeduction: 0,
        loanDeduction: 0,
        advanceDeduction: 0,
        lateDeduction,
        absentDeduction,
        otherDeductions: 0,
      },
      attendanceSummary: {
        totalWorkingDays,
        presentDays,
        absentDays,
        lateDays,
        halfDays,
        totalOvertimeHours,
        totalWorkingHours,
      },
      grossEarnings,
      totalDeductions,
      netSalary,
      generatedBy: adminId,
    });

    await salarySlip.save();

    // ✅ Return complete response with employee details
    return res.status(201).json({
      success: true,
      message: "Salary slip generated successfully",
      data: {
        salarySlip,
        employee: {
          _id: employee._id,
          name: employee.name,
          email: employee.email,
          phone: employee.phone,
          employeeId: employee.employeeId,
          role: employee.role,
          designation: jobDetails.designation,
          joiningDate: jobDetails.joiningDate,
          department: employee.department,
          personalDetails: employee.personalDetails,
        },
      },
    });
  } catch (error) {
    console.error("Generate Salary Slip Error:", error);
    
    // ✅ Handle duplicate key error specifically
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "Salary slip already exists for this employee and month",
        error: "Duplicate entry",
      });
    }
    
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get Salary Slips for an Employee (Admin/Manager)
const getEmployeeSalarySlips = async (req, res) => {
  try {
    const { employeeId } = req.params;
    const { year, page = 1, limit = 12 } = req.query;

    const query = { employeeId };
    if (year) {
      query.month = { $regex: `^${year}` };
    }

    const slips = await SalarySlip.find(query)
      .sort({ month: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit))
      .populate("generatedBy", "name email");

    const total = await SalarySlip.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: slips,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRecords: total,
      },
    });
  } catch (error) {
    console.error("Get Salary Slips Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get My Salary Slips (Employee self)
const getMySalarySlips = async (req, res) => {
  try {
    const employeeId = req.user.id;
    const { year, page = 1, limit = 12 } = req.query;

    const query = { employeeId };
    if (year) {
      query.month = { $regex: `^${year}` };
    }

    const slips = await SalarySlip.find(query)
      .sort({ month: -1 })
      .skip((page - 1) * limit)
      .limit(parseInt(limit));

    const total = await SalarySlip.countDocuments(query);

    return res.status(200).json({
      success: true,
      data: slips,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalRecords: total,
      },
    });
  } catch (error) {
    console.error("Get My Salary Slips Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get Salary Slip by ID
const getSalarySlipById = async (req, res) => {
  try {
    const { id } = req.params;

    const slip = await SalarySlip.findById(id)
      .populate("employeeId", "name email employeeId jobDetails personalDetails department")
      .populate("generatedBy", "name email");

    if (!slip) {
      return res.status(404).json({
        success: false,
        message: "Salary slip not found",
      });
    }

    // ✅ FIXED: Convert both to string for comparison
    const isAdmin = req.user.role === "Admin";
    const isManager = req.user.role === "Manager";
    const isOwner = String(slip.employeeId._id) === String(req.user.id);

    if (!isAdmin && !isManager && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to view this salary slip. Only Admin, Manager, or the employee themselves can view.",
      });
    }

    return res.status(200).json({
      success: true,
      data: slip,
    });
  } catch (error) {
    console.error("Get Salary Slip Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};


// Update Salary Slip Status
const updateSalarySlipStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { paymentStatus, paymentDate, paymentMethod, remarks } = req.body;

    const slip = await SalarySlip.findById(id);
    if (!slip) {
      return res.status(404).json({
        success: false,
        message: "Salary slip not found",
      });
    }

    slip.paymentStatus = paymentStatus || slip.paymentStatus;
    slip.paymentDate = paymentDate || (paymentStatus === "Paid" ? new Date() : slip.paymentDate);
    slip.paymentMethod = paymentMethod || slip.paymentMethod;
    slip.remarks = remarks || slip.remarks;

    await slip.save();

    return res.status(200).json({
      success: true,
      message: "Salary slip status updated",
      data: slip,
    });
  } catch (error) {
    console.error("Update Salary Slip Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Generate Bulk Salary Slips
const generateBulkSalarySlips = async (req, res) => {
  try {
    const { month, year, departmentId } = req.body;
    const adminId = req.user.id;

    if (!month) {
      return res.status(400).json({
        success: false,
        message: "month is required",
      });
    }

    let monthNumber = month;
    if (typeof month === "string" && isNaN(month)) {
      monthNumber = getMonthNumber(month);
      if (!monthNumber) {
        return res.status(400).json({
          success: false,
          message: "Invalid month name. Use valid month names like January, February, etc.",
        });
      }
    }

    const currentYear = year || getCurrentYear();
    const monthStr = `${currentYear}-${String(monthNumber).padStart(2, "0")}`;

    const query = { role: { $in: ["Employee", "Manager"] } };
    if (departmentId) {
      query.department = departmentId;
    }

    const employees = await User.find(query).populate("jobDetails department");

    const results = { success: [], failed: [] };

    for (const employee of employees) {
      try {
        const existing = await SalarySlip.findOne({
          employeeId: employee._id,
          month: monthStr,
        });

        if (existing) {
          results.failed.push({
            employeeId: employee._id,
            name: employee.name,
            reason: "Salary slip already exists",
          });
          continue;
        }

        const jobDetails = employee.jobDetails;
        if (!jobDetails || !jobDetails.salary || !jobDetails.salary.totalCTC) {
          results.failed.push({
            employeeId: employee._id,
            name: employee.name,
            reason: "Salary details not found or incomplete",
          });
          continue;
        }

        const startDate = `${monthStr}-01`;
        const lastDay = new Date(currentYear, monthNumber, 0).getDate();
        const endDate = `${monthStr}-${lastDay}`;

        const attendanceRecords = await Attendance.find({
          employeeId: employee._id,
          date: { $gte: startDate, $lte: endDate },
        });

        const totalWorkingDays = getWorkingDaysInMonth(currentYear, monthNumber - 1);
        const presentDays = attendanceRecords.filter(r => r.status === "Present").length;
        const absentDays = attendanceRecords.filter(r => r.status === "Absent").length;
        const lateDays = attendanceRecords.filter(r => r.isLate === true).length;
        const totalOvertimeHours = attendanceRecords.reduce((sum, r) => sum + (r.totalHours > 8 ? r.totalHours - 8 : 0), 0);

        const monthlyCTC = jobDetails.salary.totalCTC;
        const dailyRate = calculateDailyRate(monthlyCTC, totalWorkingDays);
        const hourlyRate = dailyRate / 8;

        const basic = jobDetails.salary.basic || monthlyCTC * 0.4;
        const hra = jobDetails.salary.hra || monthlyCTC * 0.2;
        const allowances = jobDetails.salary.allowances || monthlyCTC * 0.1;
        const overtimePay = calculateOvertimePay(totalOvertimeHours, hourlyRate);
        const absentDeduction = calculateAbsentDeduction(absentDays, dailyRate);
        const lateDeduction = calculateLateDeduction(lateDays, dailyRate);
        const providentFund = calculatePF(basic);
        const professionalTax = calculateProfessionalTax(monthlyCTC);

        const grossEarnings = basic + hra + allowances + overtimePay;
        const totalDeductions = providentFund + professionalTax + absentDeduction + lateDeduction;
        const netSalary = grossEarnings - totalDeductions;

        // Generate slip number for bulk
        const existingCount = await SalarySlip.countDocuments({ month: monthStr });
        const slipNum = String(existingCount + results.success.length + 1).padStart(4, "0");
        const slipNumber = `SAL/${currentYear}/${String(monthNumber).padStart(2, "0")}/${slipNum}`;

        const salarySlip = new SalarySlip({
          employeeId: employee._id,
          month: monthStr,
          slipNumber,
          earnings: {
            basic, hra, allowances,
            dearnessAllowance: 0, conveyanceAllowance: 0, medicalAllowance: 0,
            specialAllowance: 0, overtimePay, bonus: 0, otherEarnings: 0,
          },
          deductions: {
            providentFund, professionalTax, taxDeduction: 0, loanDeduction: 0,
            advanceDeduction: 0, lateDeduction, absentDeduction, otherDeductions: 0,
          },
          attendanceSummary: {
            totalWorkingDays, presentDays, absentDays, lateDays, halfDays: 0,
            totalOvertimeHours, totalWorkingHours: 0,
          },
          grossEarnings, totalDeductions, netSalary,
          generatedBy: adminId,
        });

        await salarySlip.save();
        results.success.push({
          employeeId: employee._id,
          name: employee.name,
          slipNumber: salarySlip.slipNumber,
        });
      } catch (err) {
        console.error(`Error generating salary for ${employee.name}:`, err.message);
        results.failed.push({
          employeeId: employee._id,
          name: employee.name,
          reason: err.message,
        });
      }
    }

    return res.status(201).json({
      success: true,
      message: "Bulk salary generation completed",
      results,
    });
  } catch (error) {
    console.error("Bulk Salary Generation Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Get Salary Statistics (Admin Dashboard)
const getSalaryStatistics = async (req, res) => {
  try {
    const { month, year } = req.query;
    
    if (!month || !year) {
      return res.status(400).json({
        success: false,
        message: "month and year are required",
      });
    }
    
    const monthStr = `${year}-${String(month).padStart(2, "0")}`;

    const stats = await SalarySlip.aggregate([
      { $match: { month: monthStr } },
      {
        $group: {
          _id: null,
          totalGrossEarnings: { $sum: "$grossEarnings" },
          totalDeductions: { $sum: "$totalDeductions" },
          totalNetSalary: { $sum: "$netSalary" },
          totalEmployees: { $sum: 1 },
          paidCount: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Paid"] }, 1, 0] } },
          pendingCount: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Pending"] }, 1, 0] } },
          processedCount: { $sum: { $cond: [{ $eq: ["$paymentStatus", "Processed"] }, 1, 0] } },
        },
      },
    ]);

    return res.status(200).json({
      success: true,
      data: stats[0] || {
        totalGrossEarnings: 0,
        totalDeductions: 0,
        totalNetSalary: 0,
        totalEmployees: 0,
        paidCount: 0,
        pendingCount: 0,
        processedCount: 0,
      },
    });
  } catch (error) {
    console.error("Salary Statistics Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// Download Salary Slip PDF
const downloadSalarySlipPDF = async (req, res) => {
  try {
    const { id } = req.params;

    const slip = await SalarySlip.findById(id)
      .populate("employeeId", "name employeeId jobDetails department personalDetails");

    if (!slip) {
      return res.status(404).json({
        success: false,
        message: "Salary slip not found",
      });
    }

    // ✅ FIXED: Use string comparison (both are strings from middleware)
    const userId = req.user.id;
    const slipOwnerId = slip.employeeId._id.toString();
    const isAdmin = req.user.role === "Admin";
    const isManager = req.user.role === "Manager";
    const isOwner = userId === slipOwnerId;

    if (!isAdmin && !isManager && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to download this salary slip. Only Admin, Manager, or the employee themselves can download.",
      });
    }

    const employeeData = {
      name: slip.employeeId.name,
      employeeId: slip.employeeId.employeeId,
      designation: slip.employeeId.jobDetails?.designation || "N/A",
      department: slip.employeeId.department?.name || "N/A",
      joiningDate: slip.employeeId.jobDetails?.joiningDate
        ? new Date(slip.employeeId.jobDetails.joiningDate).toLocaleDateString()
        : "N/A",
    };

    const pdfBuffer = await PDFGeneratorService.generateSalarySlip(
      slip.toObject(),
      employeeData,
      {}
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=salary_slip_${slip.slipNumber}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Download PDF Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
const downloadMultipleSalarySlips = async (req, res) => {
  try {
    const { employeeId, duration } = req.query;

    console.log("=== DOWNLOAD MULTIPLE DEBUG ===");
    console.log("User ID from token:", req.user.id);
    console.log("User Role:", req.user.role);
    console.log("EmployeeId param:", employeeId);
    console.log("Duration:", duration);

    if (!employeeId) {
      return res.status(400).json({
        success: false,
        message: "employeeId is required",
      });
    }

    if (!duration || !["3months", "6months", "1year"].includes(duration)) {
      return res.status(400).json({
        success: false,
        message: "duration is required. Valid values: 3months, 6months, 1year",
      });
    }

    // ✅ FIXED: Proper ID comparison (both are strings now from middleware)
    const userId = req.user.id;  // Already string from auth middleware
    const requestedId = employeeId;
    
    const isAdmin = req.user.role === "Admin";
    const isManager = req.user.role === "Manager";
    const isOwner = userId === requestedId;

    console.log("UserID:", userId);
    console.log("RequestedID:", requestedId);
    console.log("IsOwner:", isOwner);
    console.log("IsAdmin:", isAdmin);
    console.log("IsManager:", isManager);

    if (!isAdmin && !isManager && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "Unauthorized to download salary slips. Only Admin, Manager, or the employee themselves can download.",
      });
    }

    // Get employee details
    const employee = await User.findById(employeeId)
      .populate("jobDetails")
      .populate("department", "name");

    if (!employee) {
      return res.status(404).json({
        success: false,
        message: "Employee not found",
      });
    }

    // Calculate date range based on duration
    const currentDate = new Date();
    let monthsToGoBack = 0;
    
    switch (duration) {
      case "3months":
        monthsToGoBack = 3;
        break;
      case "6months":
        monthsToGoBack = 6;
        break;
      case "1year":
        monthsToGoBack = 12;
        break;
      default:
        monthsToGoBack = 3;
    }

    // Generate list of months to fetch
    const monthsList = [];
    for (let i = 0; i < monthsToGoBack; i++) {
      const date = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, "0");
      monthsList.push(`${year}-${month}`);
    }

    console.log("Searching months:", monthsList);

    // Fetch salary slips for these months
    const salarySlips = await SalarySlip.find({
      employeeId,
      month: { $in: monthsList }
    }).sort({ month: 1 });

    console.log("Found salary slips:", salarySlips.length);

    if (!salarySlips.length) {
      return res.status(404).json({
        success: false,
        message: `No salary slips found for the last ${monthsToGoBack} months`,
      });
    }

    // Prepare employee data for PDF
    const employeeData = {
      name: employee.name,
      employeeId: employee.employeeId,
      designation: employee.jobDetails?.designation || "N/A",
      department: employee.department?.name || "N/A",
      joiningDate: employee.jobDetails?.joiningDate
        ? new Date(employee.jobDetails.joiningDate).toLocaleDateString()
        : "N/A",
    };

    // Generate combined PDF
    const pdfBuffer = await PDFGeneratorService.generateMultipleSalarySlips(
      salarySlips,
      employeeData,
      { monthsToGoBack, duration }
    );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename=salary_slips_${employee.name.replace(/\s/g, '_')}_${duration}.pdf`
    );
    res.send(pdfBuffer);
  } catch (error) {
    console.error("Download Multiple Salary Slips Error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// ==================== MODULE EXPORTS ====================
module.exports = {
  generateSalarySlip,
  getEmployeeSalarySlips,
  getMySalarySlips,
  getSalarySlipById,
  updateSalarySlipStatus,
  generateBulkSalarySlips,
  getSalaryStatistics,
  downloadSalarySlipPDF,
  downloadMultipleSalarySlips,  // ✅ ADDED
};