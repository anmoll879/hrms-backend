//src/Utils/markAbsent.cron.js
const cron = require("node-cron");
const Attendance = require("../Models/Attendance.model");
const {User} = require("../Models/User.model");

console.log("🟢 Auto-absent cron initialized");

cron.schedule("30 11 * * *", async () => {
  try {
    console.log("Running auto-absent cron job...");

    const today = new Date().toISOString().split("T")[0];

    // Get all employees (or roles that require attendance)
    const employees = await User.find({ role: "Employee" });
    
    for (let emp of employees) {  
      const existing = await Attendance.findOne({
        employeeId: emp._id,
        date: today,
      });

      if (!existing) {
        await Attendance.create({
          employeeId: emp._id,
          date: today,
          status: "Absent",
          totalHours: 0,
        });

        console.log(`Marked Absent: ${emp.name}`);
      }
    }

    console.log("Cron completed.");
  } catch (err) {
    console.error("Cron job error:", err.message);
  }
});
