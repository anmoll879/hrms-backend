const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const specs = require("./swagger");
const AuthenticationRoutes = require("./Routers/Authentication.routes");
const AdminRoutes = require("./Routers/Admin.routes");
const EmployeeRoutes = require("./Routers/Employee.routes");
const ChatRoutes = require("./Routers/Chat.routes");
const CronRoutes = require("./Routers/Cron.routes");
const SalaryRoutes = require("./Routers/Salary.routes"); // ADD THIS

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "https://crm-frontend-bnsv.onrender.com",
  "https://digital-crm.digitalnightowl.shop",
  "https://crm-frontend-95md.onrender.com"
];

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, origin);
    } else {
      callback(new Error("Not allowed by CORS"));
    }
  },
  credentials: true
}));

app.use(express.json());

// Swagger Documentation
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs, {
  explorer: true,
  customCss: '.swagger-ui .topbar { display: none }',
  customSiteTitle: "HRMS API Documentation",
}));

app.get("/", (req, res) => {
  res.redirect("/api-docs");
});

// Routes
app.use("/crm/v1/api/auth", AuthenticationRoutes);
app.use("/crm/v1/api/admin", AdminRoutes);
app.use("/crm/v1/api/employee", EmployeeRoutes);
app.use("/crm/v1/api/chat", ChatRoutes);
app.use("/crm/v1/api/cron", CronRoutes);
app.use("/crm/v1/api/salary", SalaryRoutes); // ADD THIS

module.exports = app;