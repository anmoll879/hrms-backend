/**
 * Salary Calculation Utilities
 */

// Month name to number mapping
const monthNames = {
  "january": 1,
  "february": 2,
  "march": 3,
  "april": 4,
  "may": 5,
  "june": 6,
  "july": 7,
  "august": 8,
  "september": 9,
  "october": 10,
  "november": 11,
  "december": 12,
  "jan": 1,
  "feb": 2,
  "mar": 3,
  "apr": 4,
  "jun": 6,
  "jul": 7,
  "aug": 8,
  "sep": 9,
  "oct": 10,
  "nov": 11,
  "dec": 12,
  "1": 1,
  "2": 2,
  "3": 3,
  "4": 4,
  "5": 5,
  "6": 6,
  "7": 7,
  "8": 8,
  "9": 9,
  "10": 10,
  "11": 11,
  "12": 12
};

// Get current year
const getCurrentYear = () => {
  return new Date().getFullYear();
};

// Convert month name to number
const getMonthNumber = (monthName) => {
  if (!monthName) return null;
  const lowerName = monthName.toString().toLowerCase().trim();
  return monthNames[lowerName] || null;
};

// PF Calculation (12% of Basic + DA)
const calculatePF = (basic, da = 0) => {
  const pfBase = basic + da;
  return Math.min(pfBase * 0.12, 1800); // Max PF contribution is 1800
};

// Professional Tax (based on monthly salary)
const calculateProfessionalTax = (monthlySalary) => {
  if (monthlySalary <= 3000) return 0;
  if (monthlySalary <= 6000) return 80;
  if (monthlySalary <= 9000) return 150;
  if (monthlySalary <= 12000) return 200;
  return 250;
};

// Calculate Overtime Pay
const calculateOvertimePay = (overtimeHours, hourlyRate) => {
  const overtimeRate = hourlyRate * 1.5; // 1.5x for overtime
  return overtimeHours * overtimeRate;
};

// Calculate Late/Absent Deductions
const calculateAbsentDeduction = (absentDays, dailyRate) => {
  return absentDays * dailyRate;
};

const calculateLateDeduction = (lateDays, dailyRate) => {
  // Late deduction: half-day deduction per late day
  return lateDays * (dailyRate / 2);
};

// Calculate Daily Rate from Monthly Salary
const calculateDailyRate = (monthlySalary, workingDaysInMonth) => {
  if (workingDaysInMonth <= 0) return monthlySalary / 30; // Fallback to 30 days
  return monthlySalary / workingDaysInMonth;
};

// Calculate Bonus (Diwali/Performance Bonus)
const calculateBonus = (monthlySalary, monthsInCompany) => {
  // Example: 8.33% of basic salary if more than 1 year
  if (monthsInCompany >= 12) {
    return monthlySalary * 0.0833;
  }
  return 0;
};

// Calculate Total Working Days in a Month
const getWorkingDaysInMonth = (year, month) => {
  const date = new Date(year, month, 1);
  let workingDays = 0;
  while (date.getMonth() === month) {
    const day = date.getDay();
    // Exclude Sundays (0) only, Saturdays are working days
    if (day !== 0) {
      workingDays++;
    }
    date.setDate(date.getDate() + 1);
  }
  return workingDays;
};

module.exports = {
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
};