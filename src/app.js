const express = require("express");
const cors = require("cors");
const cookieParser = require("cookie-parser");
const swaggerUi = require("swagger-ui-express");
const specs = require("./swagger");
const AuthenticationRoutes = require("./Routers/Authentication.routes");
const AdminRoutes = require("./Routers/Admin.routes");
const EmployeeRoutes = require("./Routers/Employee.routes");
const ChatRoutes = require("./Routers/Chat.routes");
const CronRoutes = require("./Routers/Cron.routes");
const SalaryRoutes = require("./Routers/Salary.routes");
const UploadRoutes = require("../src/Routers/Upload.routes")

const app = express();

// ==================== CORS CONFIGURATION ====================
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:3000",
    "http://localhost:8080",
    "https://hrms-5zif.onrender.com",  // Add your frontend URl
    "https://hrms-2-h4ow.onrender.com"
];

// ✅ FIXED: CORS middleware without app.options('*')
app.use(cors({
    origin: function(origin, callback) {
        // Allow requests with no origin (like mobile apps or curl)
        if (!origin) return callback(null, true);
        
        if (allowedOrigins.includes(origin)) {
            callback(null, true);
        } else {
            console.log("Blocked CORS origin:", origin);
            callback(new Error("Not allowed by CORS"));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-cron-secret', 'Cookie']
}));

// ✅ Remove this line - it's causing the error
// app.options('*', cors());

app.use(cookieParser());
app.use(express.json());

// app.use("/uploads", express.static("uploads"));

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
app.use("/crm/v1/api", UploadRoutes);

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






// const express = require("express");
// const cors = require("cors");
// const cookieParser = require("cookie-parser");
// const swaggerUi = require("swagger-ui-express");
// const specs = require("./swagger");
// const AuthenticationRoutes = require("./Routers/Authentication.routes");
// const AdminRoutes = require("./Routers/Admin.routes");
// const EmployeeRoutes = require("./Routers/Employee.routes");
// const ChatRoutes = require("./Routers/Chat.routes");
// const CronRoutes = require("./Routers/Cron.routes");
// const SalaryRoutes = require("./Routers/Salary.routes");

// const app = express();

// // ==================== CORS CONFIGURATION ====================
// const allowedOrigins = [
//     "http://localhost:5173",
//     "http://localhost:3000",
//     "http://localhost:8080",
//     "https://hrms-5zif.onrender.com",
//     "https://hrms-jkh5.onrender.com"
// ];

// // ✅ FIXED: CORS middleware without app.options('*')
// app.use(cors({
//     origin: function(origin, callback) {
//         // Allow requests with no origin (like mobile apps or curl)
//         if (!origin) return callback(null, true);
        
//         if (allowedOrigins.includes(origin)) {
//             callback(null, true);
//         } else {
//             console.log("Blocked CORS origin:", origin);
//             callback(new Error("Not allowed by CORS"));
//         }
//     },
//     credentials: true,
//     methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
//     allowedHeaders: ['Content-Type', 'Authorization', 'x-cron-secret', 'Cookie']
// }));

// // ✅ Remove this line - it's causing the error
// // app.options('*', cors());

// app.use(cookieParser());
// app.use(express.json());

// // ==================== SWAGGER DOCUMENTATION WITH WHITE BACKGROUND ====================
// app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(specs, {
//     explorer: true,
//     customCss: `
//         /* White background for entire page */
//         body {
//             background-color: #ffffff !important;
//         }
        
//         /* Swagger UI container */
//         .swagger-ui {
//             background-color: #ffffff !important;
//         }
        
//         /* Hide top bar */
//         .swagger-ui .topbar {
//             display: none !important;
//         }
        
//         /* Scheme container (server selector) */
//         .swagger-ui .scheme-container {
//             background-color: #f5f5f5 !important;
//             border-bottom: 1px solid #e0e0e0 !important;
//             padding: 10px 0 !important;
//         }
        
//         /* Info section */
//         .swagger-ui .info {
//             background-color: transparent !important;
//             margin: 20px 0 !important;
//         }
        
//         /* Info title */
//         .swagger-ui .info .title {
//             color: #1a1a1a !important;
//         }
        
//         /* Info description */
//         .swagger-ui .info .description {
//             color: #333333 !important;
//         }
        
//         /* Info contact */
//         .swagger-ui .info .contact {
//             color: #555555 !important;
//         }
        
//         /* Operation blocks */
//         .swagger-ui .opblock {
//             background-color: #ffffff !important;
//             border: 1px solid #e0e0e0 !important;
//             border-radius: 8px !important;
//             margin-bottom: 12px !important;
//         }
        
//         /* Operation summary */
//         .swagger-ui .opblock .opblock-summary {
//             background-color: #fafafa !important;
//             border-radius: 8px 8px 0 0 !important;
//         }
        
//         /* Operation summary method - GET */
//         .swagger-ui .opblock.opblock-get .opblock-summary-method {
//             background-color: #61affe !important;
//             color: white !important;
//         }
        
//         /* Operation summary method - POST */
//         .swagger-ui .opblock.opblock-post .opblock-summary-method {
//             background-color: #49cc90 !important;
//             color: white !important;
//         }
        
//         /* Operation summary method - PUT */
//         .swagger-ui .opblock.opblock-put .opblock-summary-method {
//             background-color: #fca130 !important;
//             color: white !important;
//         }
        
//         /* Operation summary method - DELETE */
//         .swagger-ui .opblock.opblock-delete .opblock-summary-method {
//             background-color: #f93e3e !important;
//             color: white !important;
//         }
        
//         /* Operation summary method - PATCH */
//         .swagger-ui .opblock.opblock-patch .opblock-summary-method {
//             background-color: #50e3c2 !important;
//             color: white !important;
//         }
        
//         /* Operation summary path */
//         .swagger-ui .opblock .opblock-summary-path {
//             color: #1a1a1a !important;
//         }
        
//         /* Response section */
//         .swagger-ui .responses-inner {
//             background-color: #fafafa !important;
//         }
        
//         /* Response status */
//         .swagger-ui .response-col_status {
//             color: #1a1a1a !important;
//         }
        
//         /* Model example */
//         .swagger-ui .model-example {
//             background-color: #f5f5f5 !important;
//         }
        
//         /* Table */
//         .swagger-ui table {
//             background-color: #ffffff !important;
//         }
        
//         /* Authorize button */
//         .swagger-ui .btn.authorize {
//             background-color: #ffffff !important;
//             border: 1px solid #6c757d !important;
//             color: #1a1a1a !important;
//         }
        
//         /* Execute button */
//         .swagger-ui .btn.execute {
//             background-color: #28a745 !important;
//             color: white !important;
//         }
        
//         /* Clear button */
//         .swagger-ui .btn.clear {
//             background-color: #dc3545 !important;
//             color: white !important;
//         }
        
//         /* Parameter input */
//         .swagger-ui .parameters-col_description input {
//             background-color: #ffffff !important;
//             border: 1px solid #ced4da !important;
//         }
        
//         /* Parameter textarea */
//         .swagger-ui .parameters-col_description textarea {
//             background-color: #ffffff !important;
//             border: 1px solid #ced4da !important;
//         }
        
//         /* Response body */
//         .swagger-ui .response-col_description pre {
//             background-color: #f5f5f5 !important;
//             border: 1px solid #e0e0e0 !important;
//         }
        
//         /* Models section */
//         .swagger-ui .models {
//             background-color: #ffffff !important;
//         }
        
//         /* Model title */
//         .swagger-ui .model-title {
//             color: #1a1a1a !important;
//         }
        
//         /* Tabs */
//         .swagger-ui .tab li {
//             background-color: #f5f5f5 !important;
//             color: #333333 !important;
//         }
        
//         .swagger-ui .tab li.selected {
//             background-color: #ffffff !important;
//             border-bottom: 2px solid #61affe !important;
//             color: #1a1a1a !important;
//         }
        
//         /* Dialog */
//         .swagger-ui .dialog-ux .modal-ux {
//             background-color: #ffffff !important;
//         }
        
//         /* Parameter section */
//         .swagger-ui .opblock-section-header {
//             background-color: #fafafa !important;
//             border-bottom: 1px solid #e0e0e0 !important;
//         }
//     `,
//     customSiteTitle: "HRMS API Documentation",
// }));

// app.get("/", (req, res) => {
//     res.redirect("/api-docs");
// });

// // Routes
// app.use("/crm/v1/api/auth", AuthenticationRoutes);
// app.use("/crm/v1/api/admin", AdminRoutes);
// app.use("/crm/v1/api/employee", EmployeeRoutes);
// app.use("/crm/v1/api/chat", ChatRoutes);
// app.use("/crm/v1/api/cron", CronRoutes);
// app.use("/crm/v1/api/salary", SalaryRoutes);

// // Health check endpoint
// app.get("/health", (req, res) => {
//     res.status(200).json({
//         success: true,
//         message: "Server is running",
//         timestamp: new Date().toISOString()
//     });
// });

// // Global error handler
// app.use((err, req, res, next) => {
//     console.error("Error:", err);
//     res.status(err.status || 500).json({
//         success: false,
//         message: err.message || "Internal server error",
//         ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
//     });
// });

// // 404 handler for undefined routes
// app.use((req, res) => {
//     res.status(404).json({
//         success: false,
//         message: "Route not found",
//         path: req.originalUrl
//     });
// });

// module.exports = app;