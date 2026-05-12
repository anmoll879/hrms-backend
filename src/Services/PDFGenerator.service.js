const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");

class PDFGeneratorService {
  static async generateSalarySlip(salaryData, employeeData, companyData = {}) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 40,
          layout: "portrait",
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        // Colors
        const primaryColor = "#2c3e50";
        const secondaryColor = "#3498db";
        const accentColor = "#e74c3c";
        const borderColor = "#e0e0e0";
        const headerBgColor = "#f8f9fa";

        // Company Header
        doc
          .fontSize(22)
          .font("Helvetica-Bold")
          .fillColor(primaryColor)
          .text(companyData.name || "HRMS COMPANY", { align: "center" });
        
        doc
          .fontSize(10)
          .font("Helvetica")
          .fillColor("#666666")
          .text(companyData.address || "123 Business Street, Corporate Park, Mumbai - 400001", { align: "center" });
        doc
          .fontSize(9)
          .text(companyData.email || "hr@hrmscompany.com | www.hrmscompany.com", { align: "center" });
        
        doc.moveDown(0.5);
        
        // Divider Line
        doc.strokeColor(secondaryColor).lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown(0.5);

        // Title
        doc
          .fontSize(18)
          .font("Helvetica-Bold")
          .fillColor(secondaryColor)
          .text("SALARY SLIP", { align: "center" });
        
        // Month and Year
        const [year, month] = salaryData.month.split("-");
        const monthNames = ["January", "February", "March", "April", "May", "June", 
                           "July", "August", "September", "October", "November", "December"];
        const monthName = monthNames[parseInt(month) - 1];
        
        doc
          .fontSize(12)
          .font("Helvetica")
          .fillColor("#555555")
          .text(`${monthName} ${year}`, { align: "center" });
        
        doc.moveDown(0.5);
        doc.strokeColor(borderColor).lineWidth(1).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
        doc.moveDown(1);

        // Slip Info
        doc
          .fontSize(8)
          .font("Helvetica")
          .fillColor("#888888")
          .text(`Slip Number: ${salaryData.slipNumber || "N/A"}`, 400, doc.y, { align: "right" });
        doc.text(`Generated: ${new Date().toLocaleDateString()}`, 400, doc.y + 12, { align: "right" });
        doc.moveDown(1.5);

        // ==================== EMPLOYEE DETAILS SECTION ====================
        const startY = doc.y;
        
        // Section Header
        doc
          .rect(50, startY, 495, 25)
          .fill(secondaryColor);
        doc
          .fontSize(11)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("EMPLOYEE DETAILS", 60, startY + 7);
        
        // Employee Details Box
        const detailY = startY + 25;
        doc
          .rect(50, detailY, 495, 80)
          .fill(headerBgColor)
          .stroke(borderColor);
        
        // Left Column
        doc
          .fontSize(9)
          .font("Helvetica-Bold")
          .fillColor(primaryColor)
          .text("Employee Name:", 60, detailY + 12);
        doc
          .font("Helvetica")
          .fillColor("#333333")
          .text(employeeData.name || "N/A", 170, detailY + 12);
        
        doc
          .font("Helvetica-Bold")
          .text("Employee ID:", 60, detailY + 28);
        doc
          .font("Helvetica")
          .text(employeeData.employeeId || "N/A", 170, detailY + 28);
        
        doc
          .font("Helvetica-Bold")
          .text("Designation:", 60, detailY + 44);
        doc
          .font("Helvetica")
          .text(employeeData.designation || "N/A", 170, detailY + 44);
        
        doc
          .font("Helvetica-Bold")
          .text("Department:", 60, detailY + 60);
        doc
          .font("Helvetica")
          .text(employeeData.department || "N/A", 170, detailY + 60);
        
        // Right Column
        doc
          .font("Helvetica-Bold")
          .text("Joining Date:", 300, detailY + 12);
        doc
          .font("Helvetica")
          .text(employeeData.joiningDate || "N/A", 410, detailY + 12);
        
        doc
          .font("Helvetica-Bold")
          .text("PAN:", 300, detailY + 28);
        doc
          .font("Helvetica")
          .text(employeeData.panNumber || "ABCDE1234F", 410, detailY + 28);
        
        doc
          .font("Helvetica-Bold")
          .text("Bank Account:", 300, detailY + 44);
        doc
          .font("Helvetica")
          .text(employeeData.bankAccount || "XXXX XXXX 4782", 410, detailY + 44);
        
        doc
          .font("Helvetica-Bold")
          .text("IFSC Code:", 300, detailY + 60);
        doc
          .font("Helvetica")
          .text(employeeData.ifscCode || "HDFC0001234", 410, detailY + 60);
        
        doc.moveDown(2);

        // ==================== ATTENDANCE SUMMARY SECTION ====================
        const attY = doc.y;
        doc
          .rect(50, attY, 495, 25)
          .fill(secondaryColor);
        doc
          .fontSize(11)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("ATTENDANCE SUMMARY", 60, attY + 7);
        
        const attDetailY = attY + 25;
        doc
          .rect(50, attDetailY, 495, 45)
          .fill(headerBgColor)
          .stroke(borderColor);
        
        const attData = [
          { label: "Working Days", value: salaryData.attendanceSummary?.totalWorkingDays || 0, x: 60 },
          { label: "Present Days", value: salaryData.attendanceSummary?.presentDays || 0, x: 180 },
          { label: "Absent Days", value: salaryData.attendanceSummary?.absentDays || 0, x: 300 },
          { label: "Late Days", value: salaryData.attendanceSummary?.lateDays || 0, x: 420 }
        ];
        
        attData.forEach(item => {
          doc
            .fontSize(9)
            .font("Helvetica-Bold")
            .fillColor(primaryColor)
            .text(item.label + ":", item.x, attDetailY + 12);
          doc
            .font("Helvetica")
            .fillColor("#333333")
            .text(String(item.value), item.x + 85, attDetailY + 12);
        });
        
        doc
          .font("Helvetica-Bold")
          .text("Working Hours:", 60, attDetailY + 28);
        doc
          .font("Helvetica")
          .text(`${salaryData.attendanceSummary?.totalWorkingHours || 0} hrs`, 170, attDetailY + 28);
        
        doc
          .font("Helvetica-Bold")
          .text("Overtime Hours:", 300, attDetailY + 28);
        doc
          .font("Helvetica")
          .text(`${salaryData.attendanceSummary?.totalOvertimeHours || 0} hrs`, 420, attDetailY + 28);
        
        doc.moveDown(1.5);

        // ==================== EARNINGS & DEDUCTIONS TABLE ====================
        const tableY = doc.y;
        
        // Table Headers
        doc
          .rect(50, tableY, 247, 25)
          .fill(secondaryColor);
        doc
          .rect(297, tableY, 248, 25)
          .fill(secondaryColor);
        
        doc
          .fontSize(11)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("EARNINGS", 60, tableY + 7);
        doc.text("DEDUCTIONS", 307, tableY + 7);
        
        // Table Rows
        const earningsData = [
          { label: "Basic Salary", value: salaryData.earnings.basic || 0 },
          { label: "HRA", value: salaryData.earnings.hra || 0 },
          { label: "Allowances", value: salaryData.earnings.allowances || 0 },
          { label: "Dearness Allowance", value: salaryData.earnings.dearnessAllowance || 0 },
          { label: "Conveyance Allowance", value: salaryData.earnings.conveyanceAllowance || 0 },
          { label: "Medical Allowance", value: salaryData.earnings.medicalAllowance || 0 },
          { label: "Special Allowance", value: salaryData.earnings.specialAllowance || 0 },
          { label: "Overtime Pay", value: salaryData.earnings.overtimePay || 0 },
          { label: "Bonus", value: salaryData.earnings.bonus || 0 },
          { label: "Other Earnings", value: salaryData.earnings.otherEarnings || 0 }
        ];
        
        const deductionsData = [
          { label: "Provident Fund", value: salaryData.deductions.providentFund || 0 },
          { label: "Tax Deduction (TDS)", value: salaryData.deductions.taxDeduction || 0 },
          { label: "Professional Tax", value: salaryData.deductions.professionalTax || 0 },
          { label: "Loan Deduction", value: salaryData.deductions.loanDeduction || 0 },
          { label: "Advance Deduction", value: salaryData.deductions.advanceDeduction || 0 },
          { label: "Late Deduction", value: salaryData.deductions.lateDeduction || 0 },
          { label: "Absent Deduction", value: salaryData.deductions.absentDeduction || 0 },
          { label: "Other Deductions", value: salaryData.deductions.otherDeductions || 0 }
        ];
        
        let rowY = tableY + 25;
        const maxRows = Math.max(earningsData.length, deductionsData.length);
        
        for (let i = 0; i < maxRows; i++) {
          const isEven = i % 2 === 0;
          const bgColor = isEven ? "#ffffff" : headerBgColor;
          
          // Earnings column
          if (i < earningsData.length) {
            doc
              .rect(50, rowY, 247, 22)
              .fill(bgColor)
              .stroke(borderColor);
            doc
              .fontSize(8)
              .font("Helvetica")
              .fillColor("#333333")
              .text(earningsData[i].label, 60, rowY + 6);
            doc
              .font("Helvetica-Bold")
              .text(`₹ ${earningsData[i].value.toLocaleString()}`, 260, rowY + 6, { align: "right" });
          } else {
            doc
              .rect(50, rowY, 247, 22)
              .fill(bgColor)
              .stroke(borderColor);
          }
          
          // Deductions column
          if (i < deductionsData.length) {
            doc
              .rect(297, rowY, 248, 22)
              .fill(bgColor)
              .stroke(borderColor);
            doc
              .fontSize(8)
              .font("Helvetica")
              .fillColor("#333333")
              .text(deductionsData[i].label, 307, rowY + 6);
            doc
              .font("Helvetica-Bold")
              .text(`₹ ${deductionsData[i].value.toLocaleString()}`, 520, rowY + 6, { align: "right" });
          } else {
            doc
              .rect(297, rowY, 248, 22)
              .fill(bgColor)
              .stroke(borderColor);
          }
          
          rowY += 22;
        }
        
        doc.moveDown(0.5);

        // ==================== TOTALS SECTION ====================
        const totalY = rowY;
        
        // Gross Earnings
        doc
          .rect(50, totalY, 247, 30)
          .fill(secondaryColor)
          .stroke();
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("GROSS EARNINGS", 60, totalY + 9);
        doc
          .fontSize(10)
          .text(`₹ ${salaryData.grossEarnings.toLocaleString()}`, 260, totalY + 9, { align: "right" });
        
        // Total Deductions
        doc
          .rect(297, totalY, 248, 30)
          .fill(secondaryColor)
          .stroke();
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("TOTAL DEDUCTIONS", 307, totalY + 9);
        doc
          .text(`₹ ${salaryData.totalDeductions.toLocaleString()}`, 520, totalY + 9, { align: "right" });
        
        doc.moveDown(1);

        // ==================== NET SALARY SECTION ====================
        const netY = doc.y;
        doc
          .rect(50, netY, 495, 45)
          .fill(accentColor)
          .stroke();
        
        doc
          .fontSize(14)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("NET SALARY", 60, netY + 12);
        doc
          .fontSize(20)
          .font("Helvetica-Bold")
          .text(`₹ ${salaryData.netSalary.toLocaleString()}`, 520, netY + 12, { align: "right" });
        
        doc
          .fontSize(8)
          .font("Helvetica")
          .fillColor("#ffffff")
          .text(`(In words: ${PDFGeneratorService.numberToWords(salaryData.netSalary)})`, 60, netY + 32);
        
        doc.moveDown(1.5);

        // ==================== PAYMENT DETAILS SECTION ====================
        const paymentY = doc.y;
        doc
          .rect(50, paymentY, 495, 25)
          .fill(primaryColor);
        doc
          .fontSize(10)
          .font("Helvetica-Bold")
          .fillColor("#ffffff")
          .text("PAYMENT DETAILS", 60, paymentY + 7);
        
        const paymentDetailY = paymentY + 25;
        doc
          .rect(50, paymentDetailY, 495, 35)
          .fill(headerBgColor)
          .stroke(borderColor);
        
        doc
          .fontSize(8)
          .font("Helvetica-Bold")
          .fillColor(primaryColor)
          .text("Bank Name:", 60, paymentDetailY + 10);
        doc
          .font("Helvetica")
          .fillColor("#333333")
          .text(salaryData.bankAccountDetails?.bankName || "HDFC Bank", 170, paymentDetailY + 10);
        
        doc
          .font("Helvetica-Bold")
          .text("Account No:", 60, paymentDetailY + 24);
        doc
          .font("Helvetica")
          .text(salaryData.bankAccountDetails?.accountNumber || "XXXX XXXX 4782", 170, paymentDetailY + 24);
        
        doc
          .font("Helvetica-Bold")
          .text("IFSC Code:", 300, paymentDetailY + 10);
        doc
          .font("Helvetica")
          .text(salaryData.bankAccountDetails?.ifscCode || "HDFC0001234", 410, paymentDetailY + 10);
        
        doc
          .font("Helvetica-Bold")
          .text("Status:", 300, paymentDetailY + 24);
        doc
          .font("Helvetica")
          .fillColor(salaryData.paymentStatus === "Paid" ? "#27ae60" : "#e67e22")
          .text(salaryData.paymentStatus || "Pending", 410, paymentDetailY + 24);
        
        doc.moveDown(1.5);

        // Footer
        const pageHeight = doc.page.height;
        doc
          .fontSize(7)
          .font("Helvetica")
          .fillColor("#999999")
          .text("This is a computer-generated salary slip. No signature required.", 50, pageHeight - 40, { align: "center" });
        doc.text("For any discrepancies, please contact HR department within 15 days.", 50, pageHeight - 30, { align: "center" });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  // ✅ COMPLETE: Generate Multiple Salary Slips in One PDF
  static async generateMultipleSalarySlips(salarySlips, employeeData, options = {}) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: "A4",
          margin: 40,
          layout: "portrait",
        });

        const chunks = [];
        doc.on("data", (chunk) => chunks.push(chunk));
        doc.on("end", () => resolve(Buffer.concat(chunks)));

        const primaryColor = "#2c3e50";
        const secondaryColor = "#3498db";
        const accentColor = "#e74c3c";
        const borderColor = "#e0e0e0";
        const headerBgColor = "#f8f9fa";
        const monthNames = ["January", "February", "March", "April", "May", "June", 
                           "July", "August", "September", "October", "November", "December"];

        for (let i = 0; i < salarySlips.length; i++) {
          const slip = salarySlips[i];
          
          // Add new page for each slip (except first)
          if (i > 0) {
            doc.addPage();
          }
          
          // Extract month and year
          const [year, month] = slip.month.split("-");
          const monthName = monthNames[parseInt(month) - 1];

          // Company Header
          doc
            .fontSize(22)
            .font("Helvetica-Bold")
            .fillColor(primaryColor)
            .text("HRMS COMPANY", { align: "center" });
          doc
            .fontSize(10)
            .font("Helvetica")
            .fillColor("#666666")
            .text("123 Business Street, Corporate Park, Mumbai - 400001", { align: "center" });
          doc
            .fontSize(9)
            .text("hr@hrmscompany.com | www.hrmscompany.com", { align: "center" });
          
          doc.moveDown(0.5);
          doc.strokeColor(secondaryColor).lineWidth(2).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
          doc.moveDown(0.5);

          // Title
          doc
            .fontSize(18)
            .font("Helvetica-Bold")
            .fillColor(secondaryColor)
            .text("SALARY SLIP", { align: "center" });
          doc
            .fontSize(12)
            .font("Helvetica")
            .fillColor("#555555")
            .text(`${monthName} ${year}`, { align: "center" });
          
          doc.moveDown(0.5);
          doc.strokeColor(borderColor).lineWidth(1).moveTo(50, doc.y).lineTo(545, doc.y).stroke();
          doc.moveDown(1);

          // Slip Info
          doc
            .fontSize(8)
            .font("Helvetica")
            .fillColor("#888888")
            .text(`Slip Number: ${slip.slipNumber || "N/A"}`, 400, doc.y, { align: "right" });
          doc.text(`Generated: ${new Date().toLocaleDateString()}`, 400, doc.y + 12, { align: "right" });
          doc.moveDown(1.5);

          // Employee Details Section
          const startY = doc.y;
          doc
            .rect(50, startY, 495, 25)
            .fill(secondaryColor);
          doc
            .fontSize(11)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("EMPLOYEE DETAILS", 60, startY + 7);
          
          const detailY = startY + 25;
          doc
            .rect(50, detailY, 495, 80)
            .fill(headerBgColor)
            .stroke(borderColor);
          
          // Left Column
          doc
            .fontSize(9)
            .font("Helvetica-Bold")
            .fillColor(primaryColor)
            .text("Employee Name:", 60, detailY + 12);
          doc
            .font("Helvetica")
            .fillColor("#333333")
            .text(employeeData.name || "N/A", 170, detailY + 12);
          
          doc
            .font("Helvetica-Bold")
            .text("Employee ID:", 60, detailY + 28);
          doc
            .font("Helvetica")
            .text(employeeData.employeeId || "N/A", 170, detailY + 28);
          
          doc
            .font("Helvetica-Bold")
            .text("Designation:", 60, detailY + 44);
          doc
            .font("Helvetica")
            .text(employeeData.designation || "N/A", 170, detailY + 44);
          
          doc
            .font("Helvetica-Bold")
            .text("Department:", 60, detailY + 60);
          doc
            .font("Helvetica")
            .text(employeeData.department || "N/A", 170, detailY + 60);
          
          // Right Column
          doc
            .font("Helvetica-Bold")
            .text("Joining Date:", 300, detailY + 12);
          doc
            .font("Helvetica")
            .text(employeeData.joiningDate || "N/A", 410, detailY + 12);
          
          doc
            .font("Helvetica-Bold")
            .text("PAN:", 300, detailY + 28);
          doc
            .font("Helvetica")
            .text(employeeData.panNumber || "ABCDE1234F", 410, detailY + 28);
          
          doc
            .font("Helvetica-Bold")
            .text("Bank Account:", 300, detailY + 44);
          doc
            .font("Helvetica")
            .text(employeeData.bankAccount || "XXXX XXXX 4782", 410, detailY + 44);
          
          doc
            .font("Helvetica-Bold")
            .text("IFSC Code:", 300, detailY + 60);
          doc
            .font("Helvetica")
            .text(employeeData.ifscCode || "HDFC0001234", 410, detailY + 60);
          
          doc.moveDown(2);

          // Attendance Summary Section
          const attY = doc.y;
          doc
            .rect(50, attY, 495, 25)
            .fill(secondaryColor);
          doc
            .fontSize(11)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("ATTENDANCE SUMMARY", 60, attY + 7);
          
          const attDetailY = attY + 25;
          doc
            .rect(50, attDetailY, 495, 45)
            .fill(headerBgColor)
            .stroke(borderColor);
          
          const attData = [
            { label: "Working Days", value: slip.attendanceSummary?.totalWorkingDays || 0, x: 60 },
            { label: "Present Days", value: slip.attendanceSummary?.presentDays || 0, x: 180 },
            { label: "Absent Days", value: slip.attendanceSummary?.absentDays || 0, x: 300 },
            { label: "Late Days", value: slip.attendanceSummary?.lateDays || 0, x: 420 }
          ];
          
          attData.forEach(item => {
            doc
              .fontSize(9)
              .font("Helvetica-Bold")
              .fillColor(primaryColor)
              .text(item.label + ":", item.x, attDetailY + 12);
            doc
              .font("Helvetica")
              .fillColor("#333333")
              .text(String(item.value), item.x + 85, attDetailY + 12);
          });
          
          doc
            .font("Helvetica-Bold")
            .text("Working Hours:", 60, attDetailY + 28);
          doc
            .font("Helvetica")
            .text(`${slip.attendanceSummary?.totalWorkingHours || 0} hrs`, 170, attDetailY + 28);
          
          doc
            .font("Helvetica-Bold")
            .text("Overtime Hours:", 300, attDetailY + 28);
          doc
            .font("Helvetica")
            .text(`${slip.attendanceSummary?.totalOvertimeHours || 0} hrs`, 420, attDetailY + 28);
          
          doc.moveDown(1.5);

          // Earnings & Deductions Table
          const tableY = doc.y;
          
          doc
            .rect(50, tableY, 247, 25)
            .fill(secondaryColor);
          doc
            .rect(297, tableY, 248, 25)
            .fill(secondaryColor);
          
          doc
            .fontSize(11)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("EARNINGS", 60, tableY + 7);
          doc.text("DEDUCTIONS", 307, tableY + 7);
          
          const earningsData = [
            { label: "Basic Salary", value: slip.earnings.basic || 0 },
            { label: "HRA", value: slip.earnings.hra || 0 },
            { label: "Allowances", value: slip.earnings.allowances || 0 },
            { label: "Dearness Allowance", value: slip.earnings.dearnessAllowance || 0 },
            { label: "Conveyance Allowance", value: slip.earnings.conveyanceAllowance || 0 },
            { label: "Medical Allowance", value: slip.earnings.medicalAllowance || 0 },
            { label: "Special Allowance", value: slip.earnings.specialAllowance || 0 },
            { label: "Overtime Pay", value: slip.earnings.overtimePay || 0 },
            { label: "Bonus", value: slip.earnings.bonus || 0 },
            { label: "Other Earnings", value: slip.earnings.otherEarnings || 0 }
          ];
          
          const deductionsData = [
            { label: "Provident Fund", value: slip.deductions.providentFund || 0 },
            { label: "Tax Deduction (TDS)", value: slip.deductions.taxDeduction || 0 },
            { label: "Professional Tax", value: slip.deductions.professionalTax || 0 },
            { label: "Loan Deduction", value: slip.deductions.loanDeduction || 0 },
            { label: "Advance Deduction", value: slip.deductions.advanceDeduction || 0 },
            { label: "Late Deduction", value: slip.deductions.lateDeduction || 0 },
            { label: "Absent Deduction", value: slip.deductions.absentDeduction || 0 },
            { label: "Other Deductions", value: slip.deductions.otherDeductions || 0 }
          ];
          
          let rowY = tableY + 25;
          const maxRows = Math.max(earningsData.length, deductionsData.length);
          
          for (let j = 0; j < maxRows; j++) {
            const isEven = j % 2 === 0;
            const bgColor = isEven ? "#ffffff" : headerBgColor;
            
            if (j < earningsData.length) {
              doc
                .rect(50, rowY, 247, 22)
                .fill(bgColor)
                .stroke(borderColor);
              doc
                .fontSize(8)
                .font("Helvetica")
                .fillColor("#333333")
                .text(earningsData[j].label, 60, rowY + 6);
              doc
                .font("Helvetica-Bold")
                .text(`₹ ${earningsData[j].value.toLocaleString()}`, 260, rowY + 6, { align: "right" });
            } else {
              doc
                .rect(50, rowY, 247, 22)
                .fill(bgColor)
                .stroke(borderColor);
            }
            
            if (j < deductionsData.length) {
              doc
                .rect(297, rowY, 248, 22)
                .fill(bgColor)
                .stroke(borderColor);
              doc
                .fontSize(8)
                .font("Helvetica")
                .fillColor("#333333")
                .text(deductionsData[j].label, 307, rowY + 6);
              doc
                .font("Helvetica-Bold")
                .text(`₹ ${deductionsData[j].value.toLocaleString()}`, 520, rowY + 6, { align: "right" });
            } else {
              doc
                .rect(297, rowY, 248, 22)
                .fill(bgColor)
                .stroke(borderColor);
            }
            
            rowY += 22;
          }
          
          doc.moveDown(0.5);

          // Totals Section
          const totalY = rowY;
          
          doc
            .rect(50, totalY, 247, 30)
            .fill(secondaryColor)
            .stroke();
          doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("GROSS EARNINGS", 60, totalY + 9);
          doc
            .fontSize(10)
            .text(`₹ ${slip.grossEarnings.toLocaleString()}`, 260, totalY + 9, { align: "right" });
          
          doc
            .rect(297, totalY, 248, 30)
            .fill(secondaryColor)
            .stroke();
          doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("TOTAL DEDUCTIONS", 307, totalY + 9);
          doc
            .text(`₹ ${slip.totalDeductions.toLocaleString()}`, 520, totalY + 9, { align: "right" });
          
          doc.moveDown(1);

          // Net Salary Section
          const netY = doc.y;
          doc
            .rect(50, netY, 495, 45)
            .fill(accentColor)
            .stroke();
          
          doc
            .fontSize(14)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("NET SALARY", 60, netY + 12);
          doc
            .fontSize(20)
            .font("Helvetica-Bold")
            .text(`₹ ${slip.netSalary.toLocaleString()}`, 520, netY + 12, { align: "right" });
          
          doc
            .fontSize(8)
            .font("Helvetica")
            .fillColor("#ffffff")
            .text(`(In words: ${PDFGeneratorService.numberToWords(slip.netSalary)})`, 60, netY + 32);
          
          doc.moveDown(1.5);

          // Payment Details Section
          const paymentY = doc.y;
          doc
            .rect(50, paymentY, 495, 25)
            .fill(primaryColor);
          doc
            .fontSize(10)
            .font("Helvetica-Bold")
            .fillColor("#ffffff")
            .text("PAYMENT DETAILS", 60, paymentY + 7);
          
          const paymentDetailY = paymentY + 25;
          doc
            .rect(50, paymentDetailY, 495, 35)
            .fill(headerBgColor)
            .stroke(borderColor);
          
          doc
            .fontSize(8)
            .font("Helvetica-Bold")
            .fillColor(primaryColor)
            .text("Bank Name:", 60, paymentDetailY + 10);
          doc
            .font("Helvetica")
            .fillColor("#333333")
            .text(slip.bankAccountDetails?.bankName || "HDFC Bank", 170, paymentDetailY + 10);
          
          doc
            .font("Helvetica-Bold")
            .text("Account No:", 60, paymentDetailY + 24);
          doc
            .font("Helvetica")
            .text(slip.bankAccountDetails?.accountNumber || "XXXX XXXX 4782", 170, paymentDetailY + 24);
          
          doc
            .font("Helvetica-Bold")
            .text("IFSC Code:", 300, paymentDetailY + 10);
          doc
            .font("Helvetica")
            .text(slip.bankAccountDetails?.ifscCode || "HDFC0001234", 410, paymentDetailY + 10);
          
          doc
            .font("Helvetica-Bold")
            .text("Status:", 300, paymentDetailY + 24);
          doc
            .font("Helvetica")
            .fillColor(slip.paymentStatus === "Paid" ? "#27ae60" : "#e67e22")
            .text(slip.paymentStatus || "Pending", 410, paymentDetailY + 24);
          
          doc.moveDown(1.5);

          // Separator between months (except last)
          if (i < salarySlips.length - 1) {
            doc
              .fontSize(8)
              .font("Helvetica")
              .fillColor("#999999")
              .text("─".repeat(80), { align: "center" });
            doc.moveDown();
          }
        }

        // Footer on last page
        const pageHeight = doc.page.height;
        doc
          .fontSize(7)
          .font("Helvetica")
          .fillColor("#999999")
          .text("This is a computer-generated salary slip. No signature required.", 50, pageHeight - 40, { align: "center" });
        doc.text("For any discrepancies, please contact HR department within 15 days.", 50, pageHeight - 30, { align: "center" });

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }

  static numberToWords(num) {
    const ones = [
      "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
      "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
      "Seventeen", "Eighteen", "Nineteen"
    ];
    const tens = [
      "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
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