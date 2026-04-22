const mongoose = require("mongoose");

const SalarySlipSchema = new mongoose.Schema(
  {
    employeeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    month: {
      type: String,
      required: true,
    },
    // ✅ ADD slipNumber BACK to schema
    slipNumber: {
      type: String,
    },
    
    earnings: {
      basic: { type: Number, required: true, default: 0 },
      hra: { type: Number, required: true, default: 0 },
      allowances: { type: Number, required: true, default: 0 },
      dearnessAllowance: { type: Number, default: 0 },
      conveyanceAllowance: { type: Number, default: 0 },
      medicalAllowance: { type: Number, default: 0 },
      specialAllowance: { type: Number, default: 0 },
      overtimePay: { type: Number, default: 0 },
      bonus: { type: Number, default: 0 },
      otherEarnings: { type: Number, default: 0 },
    },
    deductions: {
      providentFund: { type: Number, default: 0 },
      professionalTax: { type: Number, default: 0 },
      taxDeduction: { type: Number, default: 0 },
      loanDeduction: { type: Number, default: 0 },
      advanceDeduction: { type: Number, default: 0 },
      lateDeduction: { type: Number, default: 0 },
      absentDeduction: { type: Number, default: 0 },
      otherDeductions: { type: Number, default: 0 },
    },
    attendanceSummary: {
      totalWorkingDays: { type: Number, default: 0 },
      presentDays: { type: Number, default: 0 },
      absentDays: { type: Number, default: 0 },
      lateDays: { type: Number, default: 0 },
      halfDays: { type: Number, default: 0 },
      totalOvertimeHours: { type: Number, default: 0 },
      totalWorkingHours: { type: Number, default: 0 },
    },
    grossEarnings: { type: Number, default: 0 },
    totalDeductions: { type: Number, default: 0 },
    netSalary: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Processed", "Paid"],
      default: "Pending",
    },
    paymentDate: { type: Date, default: null },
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
    pdfUrl: { type: String, default: null },
    generatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    remarks: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// ✅ Keep only this unique index
SalarySlipSchema.index({ employeeId: 1, month: 1 }, { unique: true });

module.exports = mongoose.model("SalarySlip", SalarySlipSchema);