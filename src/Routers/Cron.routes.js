//src/Routers/Cron.routes.js
const router = require("express").Router();
const { User } = require("../Models/User.model");
const Attendance = require("../Models/Attendance.model");

const CRON_SECRET = process.env.CRON_SECRET;

const markAbsent = async () => {
  console.log("🕔 Running auto-absent cron job...");

  const today = new Date().toISOString().split("T")[0];

  const employees = await User.find({ role: "Employee" });

  let markedCount = 0;

  for (const emp of employees) {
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

      markedCount++;
      console.log(`❌ Marked Absent: ${emp.name}`);
    }
  }

  console.log("✅ Cron completed");
  return markedCount;
};

/**
 * @swagger
 * /crm/v1/api/cron/mark-absent:
 *   post:
 *     summary: Mark absent employees (Cron Job)
 *     description: Internal cron job to mark employees as absent if they haven't checked in by 11:30 AM. Skips Sundays.
 *     tags: [Cron Jobs]
 *     parameters:
 *       - in: header
 *         name: x-cron-secret
 *         required: true
 *         schema:
 *           type: string
 *         description: Secret key for cron authentication
 *     responses:
 *       200:
 *         description: Cron executed successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                 markedCount:
 *                   type: integer
 *       401:
 *         description: Unauthorized - Invalid cron secret
 */
router.post("/mark-absent", async (req, res) => {
  try {
    const secret = req.headers["x-cron-secret"];
    if (secret !== CRON_SECRET) {
      return res.status(401).json({ message: "Unauthorized cron access" });
    }
    
    const today = new Date();
    const day = today.getDay();

    if (day === 0) {
      return res.status(200).json({
        success: true,
        message: "Cron skipped (Sunday)",
      });
    }

    const markedCount = await markAbsent();

    res.status(200).json({
      success: true,
      message: "Auto-absent cron executed",
      markedCount,
    });
  } catch (err) {
    console.error("Cron job error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;