//src/Models/Project.model.js
const mongoose = require("mongoose");


// =======================
//  CLIENT SCHEMA
// =======================
const ClientSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },

    email: { type: String, required: true },

    phone: { type: String, required: true },

    companyName: { type: String, default: "" },

    address: {
      line1: { type: String, default: "" },
      line2: { type: String, default: "" },
      city: { type: String, default: "" },
      state: { type: String, default: "" },
      country: { type: String, default: "" },
      zip: { type: String, default: "" },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

const Client = mongoose.model("Client", ClientSchema);


const BugSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ProjectModule",
      required: true,
    },

    title: { type: String, required: true },

    description: { type: String, default: "" },

    severity: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: ["Open", "In Progress", "Resolved", "Closed"],
      default: "Open",
    },

    reportedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },

    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    attachments: [
      {
        url: String,
        fileName: String,
      },
    ],

    comments: [
      {
        text: String,
        commentedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        createdAt: { type: Date, default: Date.now },
      },
    ],

    dueDate: { type: Date },
  },
  { timestamps: true }
);

const Bug = mongoose.model("Bug", BugSchema);


const ProjectModuleSchema = new mongoose.Schema(
  {
    projectId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
    },

    title: { type: String, required: true },

    description: { type: String, default: "" },

    assignedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  
    bugs: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Bug",
      },
    ],

    status: {
      type: String,
      enum: ["Not Started", "In Progress", "On Hold", "Completed"],
      default: "Not Started",
    },

    dueDate: { type: Date },
  },
  { timestamps: true }
);

const ProjectModule = mongoose.model("ProjectModule", ProjectModuleSchema);


const ProjectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },

    description: { type: String, default: "" },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    billingType: {
      type: String,
      enum: ["Fixed", "Hourly", "Retainer", "Milestone"],
      default: "Fixed"
    },
    projectPrice: { type: Number, default: 0 },
    
    hourlyRate: { type: Number, default: 0 },
    estimatedHours: { type: Number, default: 0 },
    actualHours: { type: Number, default: 0 },
    actualCost: { type: Number, default: 0 },
    profit: { type: Number, default: 0 },
    paymentStatus: {
      type: String,
      enum: ["Pending", "Partially Paid", "Paid"],
      default: "Pending"
    },
    milestones: [
      {
        title: String,
        amount: Number,
        isPaid: { type: Boolean, default: false },
        dueDate: Date,
      }
    ],
    // Project manager
    assignedManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: [
        "Not Started",
        "In Progress",
        "On Hold",
        "Completed",
        "Cancelled",
      ],
      default: "Not Started",
    },

    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Client",
    },

    modules: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "ProjectModule",
      },
    ],

    priority: {
      type: String,
      enum: ["Low", "Medium", "High", "Critical"],
      default: "Medium",
    },
    startDate: { type: Date, default: Date.now },
    dueDate: { type: Date, required: true },

    comments: [
      {
        text: String,
        commentedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
        createdAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true }
);

const Project = mongoose.model("Project", ProjectSchema);


module.exports = {
  Client,
  ProjectModule,
  Project,
  Bug,
};
