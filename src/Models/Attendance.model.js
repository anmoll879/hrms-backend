//src/Models/Attendance.model.js
const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema({
  employeeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  date: {
    type: String, // "2025-02-26"
    required: true,
  },

  checkIn: {
    time: { type: Date },
    ip: { type: String },
    location: {
      city: String,
      region: String,
      country: String,
      lat: Number,
      lon: Number,
      zip: String,
    },
  },

  checkOut: {
    time: { type: Date },
    ip: { type: String },
    location: {
      city: String,
      region: String,
      country: String,
      lat: Number,
      lan: Number,
      zip: String,
    },
  },

  totalHours: {
    type: Number,  // store hours in decimal (e.g., 7.5)
    default: 0,
  },

  status: {
    type: String,
    enum: ["Present", "Absent", "Half-Day", "Late"],
    default: "Present",
  },

  isLate: {
    type: Boolean,
    default: false,
  },
});

module.exports = mongoose.model("Attendance", attendanceSchema);
