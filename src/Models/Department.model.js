//src/Models/Department.model.js
const mongoose = require("mongoose");

const DepartmentSchema = new mongoose.Schema(
    {
        name: { type: String, required: true, unique: true, trim: true },

        description: { type: String, default: null },
        code:{
            type: String,
            required: true,            
            unique: true,
            trim: true,
        },
        status: {
            type: String,
            enum: ["Active", "Inactive"],
            default: "Active",
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User", // Admin
            default: null,
        },

    },
    { timestamps: true }
);

module.exports = mongoose.model("Department", DepartmentSchema);
