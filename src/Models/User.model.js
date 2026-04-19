//src/Models/User.model.js
const mongoose = require("mongoose");

// Personal Details Schema (Referenced inside User)
const PersonalDetailsSchema = new mongoose.Schema(
    {
        dateOfBirth: { type: Date, default: null },
        gender: {
            type: String,
            enum: ["Male", "Female", "Other"],
            default: null,
        },
        address: {
            line1: { type: String, default: null },
            line2: { type: String, default: null },
            city: { type: String, default: null },
            state: { type: String, default: null },
            country: { type: String, default: null },
            pincode: { type: String, default: null },
        },
        emergencyContact: {
            name: { type: String, default: null },
            phone: { type: String, default: null },
            relation: { type: String, default: null },
        },
        bloodGroup: {
            type: String,
            enum: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"],
            default: null,
        },
        profileImage: { type: String, default: null },
    },
    { timestamps: true }
);

// Job Details Schema
const JobDetailsSchema = new mongoose.Schema(
    {
        designation: { type: String, required: true },
        joiningDate: { type: Date, required: true },
        employmentType: {
            type: String,
            enum: ["Full-Time", "Part-Time", "Intern", "Contract"],
            default: "Full-Time",
        },
        shiftTiming: {
            start: { type: String, default: null }, // e.g., "09:00"
            end: { type: String, default: null },   // e.g., "18:00"
        },
        weeklyOff: {
            type: [String],
            enum: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            default: ["Sunday"],
        },
        salary: {
            basic: { type: Number, default: 0 },
            hra: { type: Number, default: 0 },
            allowances: { type: Number, default: 0 },
            totalCTC: { type: Number, default: 0 },
        },
        probationPeriodMonths: { type: Number, default: 3 },
        manager: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
        },
    },
    { timestamps: true }
);

// User Schema with Roles + Reference to Personal Details
const UserSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },

        phone: {
            type: String,
            required: true,
            trim: true,
        },

        password: {
            type: String,
            required: true,
        },

        role: {
            type: String,
            enum: ["Admin", "Manager", "Employee"],
            default: "Employee",
        },

        department: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Department",
            default: null,
        },

        employeeId: {
            type: String,
            unique: true,
            sparse: true,
        },

        personalDetails: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "PersonalDetails",
            default: null,
        },

        jobDetails: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "JobDetails",
            default: null,
        },

        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
        },

        lastLogin: {
            type: Date,
            default: null,
        },
        refreshToken: {
            type: String,
            default: null,
        },
    },
    { timestamps: true }
);



module.exports = {
    User: mongoose.model("User", UserSchema),
    PersonalDetails: mongoose.model("PersonalDetails", PersonalDetailsSchema),
    JobDetails: mongoose.model("JobDetails", JobDetailsSchema),
};
