const express = require("express");
const cors = require("cors");
const swaggerUi = require("swagger-ui-express");
const specs = require("./swagger");
const AuthenticationRoutes = require("./Routers/Authentication.routes");
const AdminRoutes = require("./Routers/Admin.routes");
const EmployeeRoutes = require("./Routers/Employee.routes");
const ChatRoutes = require("./Routers/Chat.routes");
const CronRoutes = require("./Routers/Cron.routes");
const SalaryRoutes = require("./Routers/Salary.routes");

const app = express();

// ==================== CORS CONFIGURATION ====================
// Dynamic CORS - Allow all origins with logging
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps, curl, postman)
    if (!origin) {
      return callback(null, true);
    }
    
    // Log the origin for debugging
    console.log(`CORS request from origin: ${origin}`);
    
    // Allow all origins (temporarily for testing)
    // In production, replace with allowedOrigins array
    callback(null, true);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS', 'HEAD'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-cron-secret', 'X-Requested-With', 'Accept', 'Origin'],
  exposedHeaders: ['Content-Length', 'X-Requested-With'],
  maxAge: 86400 // 24 hours cache for preflight requests
}));

// Handle preflight requests explicitly
app.options('*', cors());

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
app.use("/crm/v1/api/salary", SalaryRoutes);

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "Server is running",
    timestamp: new Date().toISOString()
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Error:", err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || "Internal server error",
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

// 404 handler for undefined routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
    path: req.originalUrl
  });
});

module.exports = app;