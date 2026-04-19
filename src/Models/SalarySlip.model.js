const mongoose = require("mongoose");

const SalarySlipSchema = new mongoose.Schema(
  {
    // Basic Information
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Salary Month (e.g., "2024-01" for January 2024)
    month: {
      type: String, // Format: YYYY-MM
      required: true,
    },

    // Salary Slip Number (Auto-generated)
    slipNumber: {
      type: String,
      unique: true,
      required: true,
    },

    // ========== EARNINGS ==========
    earnings: {
      basic: {
        type: Number,
        required: true,
        default: 0,
      },
      hra: {
        type: Number,
        required: true,
        default: 0,
      },
      allowances: {
        type: Number,
        required: true,
        default: 0,
      },
      dearnessAllowance: {
        type: Number,
        default: 0,
      },
      conveyanceAllowance: {
        type: Number,
        default: 0,
      },
      medicalAllowance: {
        type: Number,
        default: 0,
      },
      specialAllowance: {
        type: Number,
        default: 0,
      },
      overtimePay: {
        type: Number,
        default: 0,
      },
      bonus: {
        type: Number,
        default: 0,
      },
      otherEarnings: {
        type: Number,
        default: 0,
      },
    },

    // ========== DEDUCTIONS ==========
    deductions: {
      providentFund: {
        type: Number,
        default: 0,
      },
      professionalTax: {
        type: Number,
        default: 0,
      },
      taxDeduction: {
        type: Number,
        default: 0,
      },
      loanDeduction: {
        type: Number,
        default: 0,
      },
      advanceDeduction: {
        type: Number,
        default: 0,
      },
      lateDeduction: {
        type: Number,
        default: 0,
      },
      absentDeduction: {
        type: Number,
        default: 0,
      },
      otherDeductions: {
        type: Number,
        default: 0,
      },
    },

    // ========== ATTENDANCE SUMMARY ==========
    attendanceSummary: {
      totalWorkingDays: {
        type: Number,
        default: 0,
      },
      presentDays: {
        type: Number,
        default: 0,
      },
      absentDays: {
        type: Number,
        default: 0,
      },
      lateDays: {
        type: Number,
        default: 0,
      },
      halfDays: {
        type: Number,
        default: 0,
      },
      totalOvertimeHours: {
        type: Number,
        default: 0,
      },
      totalWorkingHours: {
        type: Number,
        default: 0,
      },
    },

    // ========== CALCULATED TOTALS ==========
    grossEarnings: {
      type: Number,
      default: 0,
    },
    totalDeductions: {
      type: Number,
      default: 0,
    },
    netSalary: {
      type: Number,
      default: 0,
    },

    // ========== PAYMENT DETAILS ==========
    paymentStatus: {
      type: String,
      enum: ["Pending", "Processed", "Paid"],
      default: "Pending",
    },
    paymentDate: {
      type: Date,
      default: null,
    },
    paymentMethod: {
      type: String,
      enum: ["Bank Transfer", "Cash", "Cheque"],
      default: "Bank Transfer",
    },
    bankAccountDetails: {
      accountNumber: { type: String, default: "" },
      bankName: { type: String, default: "" },
      ifscCode: { type: String, default: "" },
    },

    // ========== PDF GENERATION ==========
    pdfUrl: {
      type: String,
      default: null,
    },

    generatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    remarks: {
      type: String,
      default: "",
    },

    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Generate slip number before saving
SalarySlipSchema.pre("save", async function (next) {
  if (!this.slipNumber) {
    const year = this.month.split("-")[0];
    const month = this.month.split("-")[1];
    const count = await mongoose.model("SalarySlip").countDocuments({
      month: this.month,
    });
    this.slipNumber = `SAL/${year}/${month}/${String(count + 1).padStart(
      4,
      "0"
    )}`;
  }
  next();
});

// Index for faster queries
SalarySlipSchema.index({ employeeId: 1, month: 1 }, { unique: true });
SalarySlipSchema.index({ slipNumber: 1 });
SalarySlipSchema.index({ paymentStatus: 1 });

module.exports = mongoose.model("SalarySlip", SalarySlipSchema);