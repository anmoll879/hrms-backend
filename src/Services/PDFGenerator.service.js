//src/Services/PDFGenerator.service.js
const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

class PDFGeneratorService {
  static async generateSalarySlip(salaryData, employeeData, companyData = {}) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 50,
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // Company Header
        doc
          .fontSize(20)
          .font("Helvetica-Bold")
          .text(companyData.name || "HRMS Company", { align: "center" });
        doc
          .fontSize(10)
          .font("Helvetica")
          .text(companyData.address || "123 Business Street, City", {
            align: "center",
          });
        doc.text(companyData.email || "hr@company.com", { align: "center" });
        doc.moveDown();

        // Title
        doc
          .fontSize(16)
          .font("Helvetica-Bold")
          .text("SALARY SLIP", { align: "center", underline: true });
        doc.moveDown();

        // Slip Info
        doc
          .fontSize(10)
          .font("Helvetica")
          .text(`Slip Number: ${salaryData.slipNumber}`, { align: "right" });
        doc.text(`Month: ${salaryData.month}`, { align: "right" });
        doc.text(`Generated Date: ${new Date().toLocaleDateString()}`, {
          align: "right",
        });
        doc.moveDown();

        // Employee Details Box
        doc
          .rect(50, doc.y, 495, 80)
          .stroke();
        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .text("Employee Details", 60, doc.y + 5);

        doc
          .fontSize(10)
          .font("Helvetica")
          .text(`Name: ${employeeData.name}`, 60, doc.y + 25);
        doc.text(`Employee ID: ${employeeData.employeeId || "N/A"}`, 300, doc.y + 25);
        doc.text(`Designation: ${employeeData.designation || "N/A"}`, 60, doc.y + 45);
        doc.text(`Department: ${employeeData.department || "N/A"}`, 300, doc.y + 45);
        doc.text(`Joining Date: ${employeeData.joiningDate || "N/A"}`, 60, doc.y + 65);
        doc.text(`Bank Account: ${employeeData.bankAccount || "N/A"}`, 300, doc.y + 65);

        doc.moveDown(4);

        // Earnings Table
        const earningsY = doc.y;
        doc
          .rect(50, earningsY, 495, 120)
          .stroke();
        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .text("EARNINGS", 60, earningsY + 5);

        // Draw table
        const earningsData = [
          ["Basic Salary", salaryData.earnings.basic],
          ["HRA", salaryData.earnings.hra],
          ["Allowances", salaryData.earnings.allowances],
          ["Dearness Allowance", salaryData.earnings.dearnessAllowance],
          ["Conveyance Allowance", salaryData.earnings.conveyanceAllowance],
          ["Medical Allowance", salaryData.earnings.medicalAllowance],
          ["Special Allowance", salaryData.earnings.specialAllowance],
          ["Overtime Pay", salaryData.earnings.overtimePay],
          ["Bonus", salaryData.earnings.bonus],
          ["Other Earnings", salaryData.earnings.otherEarnings],
        ];

        let rowY = earningsY + 25;
        earningsData.forEach(([label, value], index) => {
          if (value > 0) {
            doc
              .font("Helvetica")
              .fontSize(9)
              .text(label, 60, rowY);
            doc
              .font("Helvetica-Bold")
              .text(`₹ ${value.toLocaleString()}`, 400, rowY, { align: "right" });
            rowY += 15;
          }
        });

        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .text("Gross Earnings:", 300, earningsY + 90);
        doc
          .text(`₹ ${salaryData.grossEarnings.toLocaleString()}`, 400, earningsY + 90, {
            align: "right",
          });

        doc.moveDown(8);

        // Deductions Table
        const deductionsY = doc.y;
        doc
          .rect(50, deductionsY, 495, 100)
          .stroke();
        doc
          .fontSize(12)
          .font("Helvetica-Bold")
          .text("DEDUCTIONS", 60, deductionsY + 5);

        const deductionsData = [
          ["Provident Fund", salaryData.deductions.providentFund],
          ["Professional Tax", salaryData.deductions.professionalTax],
          ["Tax Deduction", salaryData.deductions.taxDeduction],
          ["Loan Deduction", salaryData.deductions.loanDeduction],
          ["Advance Deduction", salaryData.deductions.advanceDeduction],
          ["Late Deduction", salaryData.deductions.lateDeduction],
          ["Absent Deduction", salaryData.deductions.absentDeduction],
          ["Other Deductions", salaryData.deductions.otherDeductions],
        ];

        let deductRowY = deductionsY + 25;
        deductionsData.forEach(([label, value]) => {
          if (value > 0) {
            doc
              .font("Helvetica")
              .fontSize(9)
              .text(label, 60, deductRowY);
            doc
              .font("Helvetica-Bold")
              .text(`₹ ${value.toLocaleString()}`, 400, deductRowY, { align: "right" });
            deductRowY += 15;
          }
        });

        doc
          .font("Helvetica-Bold")
          .fontSize(10)
          .text("Total Deductions:", 300, deductionsY + 70);
        doc
          .text(`₹ ${salaryData.totalDeductions.toLocaleString()}`, 400, deductionsY + 70, {
            align: "right",
          });

        doc.moveDown(8);

        // Net Salary Box
        const netY = doc.y;
        doc
          .rect(50, netY, 495, 50)
          .fill("#f0f0f0")
          .stroke();

        doc
          .fontSize(14)
          .font("Helvetica-Bold")
          .fillColor("#000")
          .text("NET SALARY", 60, netY + 15);
        doc
          .fontSize(18)
          .font("Helvetica-Bold")
          .fillColor("#2e7d32")
          .text(`₹ ${salaryData.netSalary.toLocaleString()}`, 400, netY + 15, {
            align: "right",
          });
        doc
          .fontSize(9)
          .font("Helvetica")
          .fillColor("#666")
          .text(`(In words: ${PDFGeneratorService.numberToWords(salaryData.netSalary)})`, 60, netY + 35);

        doc.moveDown(3);

        // Attendance Summary
        if (salaryData.attendanceSummary) {
          doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .fillColor("#000")
            .text("Attendance Summary:", 50);
          
          const attY = doc.y;
          doc
            .fontSize(8)
            .font("Helvetica")
            .text(`Working Days: ${salaryData.attendanceSummary.totalWorkingDays}`, 50, attY + 12);
          doc.text(`Present: ${salaryData.attendanceSummary.presentDays}`, 200, attY + 12);
          doc.text(`Absent: ${salaryData.attendanceSummary.absentDays}`, 350, attY + 12);
          doc.text(`Late: ${salaryData.attendanceSummary.lateDays}`, 50, attY + 24);
          doc.text(`Half Days: ${salaryData.attendanceSummary.halfDays}`, 200, attY + 24);
          doc.text(`Overtime: ${salaryData.attendanceSummary.totalOvertimeHours} hrs`, 350, attY + 24);
        }

        doc.moveDown(4);

        // Footer
        const footerY = doc.y;
        doc
          .fontSize(8)
          .font("Helvetica")
          .fillColor("#999")
          .text("This is a system-generated salary slip.", 50, 750, { align: "center" });
        doc.text("For any discrepancies, please contact HR department.", 50, 765, {
          align: "center",
        });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  static numberToWords(num) {
    const ones = [
      "",
      "One",
      "Two",
      "Three",
      "Four",
      "Five",
      "Six",
      "Seven",
      "Eight",
      "Nine",
      "Ten",
      "Eleven",
      "Twelve",
      "Thirteen",
      "Fourteen",
      "Fifteen",
      "Sixteen",
      "Seventeen",
      "Eighteen",
      "Nineteen",
    ];
    const tens = [
      "",
      "",
      "Twenty",
      "Thirty",
      "Forty",
      "Fifty",
      "Sixty",
      "Seventy",
      "Eighty",
      "Ninety",
    ];

    if (num === 0) return "Zero Rupees Only";

    const numToWords = (n) => {
      if (n < 20) return ones[n];
      if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
      if (n < 1000)
        return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + numToWords(n % 100) : "");
      if (n < 100000)
        return numToWords(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + numToWords(n % 1000) : "");
      if (n < 10000000)
        return numToWords(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + numToWords(n % 100000) : "");
      return numToWords(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + numToWords(n % 10000000) : "");
    };

    return numToWords(Math.floor(num)) + " Rupees Only";
  }
}

module.exports = PDFGeneratorService;