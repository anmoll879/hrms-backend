const swaggerJsdoc = require("swagger-jsdoc");

const options = {
  definition: {
    openapi: "3.0.0",
    info: {
      title: "HRMS API Documentation",
      version: "1.0.0",
      description: `
        HRMS (Human Resource Management System) API Documentation
        
        ## Features
        - Authentication & Authorization (JWT)
        - Employee Management
        - Attendance Tracking with Location
        - Department Management
        - Project & Client Management
        - Bug Tracking System
        - Real-time Chat (Private & Group)
        - Announcements
        - Reports & Analytics
        - Salary Management & Payroll
      `,
      contact: {
        name: "API Support",
        email: "support@hrms.com",
      },
    },
    servers: [
      {
        url: "http://localhost:8080",
        description: "Development Server",
      },
      {
        url: "https://your-production-url.com",
        description: "Production Server",
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
          description: "Enter JWT token: Bearer <token>",
        },
      },
      schemas: {
        // ==================== AUTH SCHEMAS ====================
        RegisterRequest: {
          type: "object",
          required: ["name", "email", "phone", "password"],
          properties: {
            name: { type: "string", example: "John Doe" },
            email: { type: "string", format: "email", example: "john@example.com" },
            phone: { type: "string", example: "+1234567890" },
            password: { type: "string", format: "password", example: "password123" },
            role: { type: "string", enum: ["Admin", "Manager", "Employee"], default: "Employee" },
            employeeId: { type: "string", example: "EMP001" },
            departmentId: { type: "string", example: "60f7c5c5c5c5c5c5c5c5c5c5" },
            personalDetails: {
              type: "object",
              properties: {
                dateOfBirth: { type: "string", format: "date" },
                gender: { type: "string", enum: ["Male", "Female", "Other"] },
                bloodGroup: { type: "string", enum: ["A+", "A-", "B+", "B-", "O+", "O-", "AB+", "AB-"] },
              },
            },
            jobDetails: {
              type: "object",
              properties: {
                designation: { type: "string" },
                joiningDate: { type: "string", format: "date" },
                employmentType: { type: "string", enum: ["Full-Time", "Part-Time", "Intern", "Contract"] },
              },
            },
          },
        },
        LoginRequest: {
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email", example: "admin@hrms.com" },
            password: { type: "string", format: "password", example: "admin123" },
          },
        },
        LoginResponse: {
          type: "object",
          properties: {
            message: { type: "string" },
            token: { type: "string" },
            user: { $ref: "#/components/schemas/User" },
          },
        },
        
        // ==================== USER SCHEMAS ====================
        User: {
          type: "object",
          properties: {
            _id: { type: "string" },
            name: { type: "string" },
            email: { type: "string" },
            phone: { type: "string" },
            role: { type: "string", enum: ["Admin", "Manager", "Employee"] },
            employeeId: { type: "string" },
            department: { $ref: "#/components/schemas/Department" },
            status: { type: "string", enum: ["Active", "Inactive"] },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        
        // ==================== ATTENDANCE SCHEMAS ====================
        CheckInRequest: {
          type: "object",
          description: "Check-in is automatic with IP location tracking",
        },
        CheckInResponse: {
          type: "object",
          properties: {
            message: { type: "string" },
            data: { $ref: "#/components/schemas/Attendance" },
          },
        },
        Attendance: {
          type: "object",
          properties: {
            _id: { type: "string" },
            employeeId: { type: "string" },
            date: { type: "string", format: "date", example: "2024-01-15" },
            checkIn: {
              type: "object",
              properties: {
                time: { type: "string", format: "date-time" },
                ip: { type: "string" },
                location: {
                  type: "object",
                  properties: {
                    city: { type: "string" },
                    country: { type: "string" },
                    lat: { type: "number" },
                    lon: { type: "number" },
                  },
                },
              },
            },
            checkOut: {
              type: "object",
              properties: {
                time: { type: "string", format: "date-time" },
                ip: { type: "string" },
              },
            },
            totalHours: { type: "number", example: 8.5 },
            status: { type: "string", enum: ["Present", "Absent", "Half-Day", "Late"] },
            isLate: { type: "boolean" },
          },
        },
        AttendanceFilter: {
          type: "object",
          properties: {
            employeeId: { type: "string" },
            department: { type: "string" },
            startDate: { type: "string", format: "date" },
            endDate: { type: "string", format: "date" },
            status: { type: "string", enum: ["Present", "Absent", "Half-Day", "Late"] },
          },
        },
        
        // ==================== DEPARTMENT SCHEMAS ====================
        Department: {
          type: "object",
          required: ["name", "code"],
          properties: {
            _id: { type: "string" },
            name: { type: "string", example: "Engineering" },
            description: { type: "string", example: "Software Development Department" },
            code: { type: "string", example: "ENG" },
            status: { type: "string", enum: ["Active", "Inactive"], default: "Active" },
            createdBy: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        CreateDepartmentRequest: {
          type: "object",
          required: ["name", "code"],
          properties: {
            name: { type: "string", example: "Marketing" },
            description: { type: "string", example: "Marketing and Communications" },
            code: { type: "string", example: "MKT" },
          },
        },
        
        // ==================== PROJECT SCHEMAS ====================
        Client: {
          type: "object",
          required: ["name", "email", "phone"],
          properties: {
            _id: { type: "string" },
            name: { type: "string", example: "Acme Corp" },
            email: { type: "string", email: true, example: "contact@acme.com" },
            phone: { type: "string", example: "+1234567890" },
            companyName: { type: "string", example: "Acme Corporation" },
            address: {
              type: "object",
              properties: {
                line1: { type: "string" },
                city: { type: "string" },
                state: { type: "string" },
                country: { type: "string" },
                zip: { type: "string" },
              },
            },
          },
        },
        CreateClientRequest: {
          type: "object",
          required: ["name", "email", "phone"],
          properties: {
            name: { type: "string", example: "John Client" },
            email: { type: "string", format: "email", example: "john@client.com" },
            phone: { type: "string", example: "+1234567890" },
            companyName: { type: "string", example: "Client Corp" },
            address: {
              type: "object",
              properties: {
                line1: { type: "string" },
                city: { type: "string" },
                state: { type: "string" },
                country: { type: "string" },
                zip: { type: "string" },
              },
            },
          },
        },
        Project: {
          type: "object",
          required: ["title", "assignedManager", "dueDate"],
          properties: {
            _id: { type: "string" },
            title: { type: "string", example: "E-commerce Website" },
            description: { type: "string" },
            billingType: { type: "string", enum: ["Fixed", "Hourly", "Retainer", "Milestone"] },
            projectPrice: { type: "number", example: 50000 },
            status: { type: "string", enum: ["Not Started", "In Progress", "On Hold", "Completed", "Cancelled"] },
            priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"] },
            client: { $ref: "#/components/schemas/Client" },
            assignedManager: { $ref: "#/components/schemas/User" },
            startDate: { type: "string", format: "date" },
            dueDate: { type: "string", format: "date" },
            modules: { type: "array", items: { $ref: "#/components/schemas/ProjectModule" } },
          },
        },
        CreateProjectRequest: {
          type: "object",
          required: ["title", "assignedManager", "dueDate"],
          properties: {
            title: { type: "string", example: "Mobile App Development" },
            description: { type: "string" },
            billingType: { type: "string", enum: ["Fixed", "Hourly", "Retainer", "Milestone"], default: "Fixed" },
            projectPrice: { type: "number", example: 25000 },
            hourlyRate: { type: "number", example: 50 },
            estimatedHours: { type: "number", example: 500 },
            assignedManager: { type: "string", description: "Manager User ID" },
            client: { type: "string", description: "Client ID" },
            priority: { type: "string", enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
            dueDate: { type: "string", format: "date", example: "2024-12-31" },
          },
        },
        
        // ==================== MODULE & BUG SCHEMAS ====================
        ProjectModule: {
          type: "object",
          required: ["projectId", "title"],
          properties: {
            _id: { type: "string" },
            projectId: { type: "string" },
            title: { type: "string", example: "User Authentication" },
            description: { type: "string" },
            assignedUsers: { type: "array", items: { type: "string" } },
            status: { type: "string", enum: ["Not Started", "In Progress", "On Hold", "Completed"] },
            dueDate: { type: "string", format: "date" },
          },
        },
        CreateModuleRequest: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string", example: "Payment Gateway" },
            description: { type: "string" },
            assignedUsers: { type: "array", items: { type: "string" } },
            status: { type: "string", enum: ["Not Started", "In Progress", "On Hold", "Completed"] },
            dueDate: { type: "string", format: "date" },
          },
        },
        Bug: {
          type: "object",
          required: ["title"],
          properties: {
            _id: { type: "string" },
            projectId: { type: "string" },
            moduleId: { type: "string" },
            title: { type: "string", example: "Login button not working" },
            description: { type: "string" },
            severity: { type: "string", enum: ["Low", "Medium", "High", "Critical"] },
            status: { type: "string", enum: ["Open", "In Progress", "Resolved", "Closed"] },
            assignedTo: { type: "string" },
            reportedBy: { type: "string" },
          },
        },
        CreateBugRequest: {
          type: "object",
          required: ["title"],
          properties: {
            title: { type: "string", example: "API timeout error" },
            description: { type: "string" },
            severity: { type: "string", enum: ["Low", "Medium", "High", "Critical"], default: "Medium" },
            assignedTo: { type: "string" },
          },
        },
        
        // ==================== ANNOUNCEMENT SCHEMAS ====================
        Announcement: {
          type: "object",
          required: ["title", "message"],
          properties: {
            _id: { type: "string" },
            title: { type: "string", example: "Company Holiday" },
            message: { type: "string", example: "Office will remain closed on 15th August" },
            createdBy: { $ref: "#/components/schemas/User" },
            attachments: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  url: { type: "string" },
                  fileName: { type: "string" },
                },
              },
            },
            expiresAt: { type: "string", format: "date-time" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        CreateAnnouncementRequest: {
          type: "object",
          required: ["title", "message"],
          properties: {
            title: { type: "string", example: "New Policy Update" },
            message: { type: "string", example: "Please read the updated HR policy" },
            attachments: { type: "array", items: { type: "object" } },
            expiresAt: { type: "string", format: "date-time" },
          },
        },
        
        // ==================== CHAT SCHEMAS ====================
        CreateGroupRequest: {
          type: "object",
          required: ["name", "description"],
          properties: {
            name: { type: "string", example: "Development Team" },
            description: { type: "string", example: "Team discussion group" },
          },
        },
        AddGroupMembersRequest: {
          type: "object",
          required: ["members"],
          properties: {
            members: { type: "array", items: { type: "string" }, example: ["userId1", "userId2"] },
          },
        },
        ClearChatRequest: {
          type: "object",
          required: ["chatType", "chatId"],
          properties: {
            chatType: { type: "string", enum: ["private", "group"] },
            chatId: { type: "string" },
          },
        },
        
        // ==================== SALARY SCHEMAS ====================
        SalarySlip: {
          type: "object",
          properties: {
            _id: { type: "string" },
            employeeId: { type: "string" },
            month: { type: "string", example: "2024-01" },
            slipNumber: { type: "string", example: "SAL/2024/01/0001" },
            earnings: {
              type: "object",
              properties: {
                basic: { type: "number", example: 20000 },
                hra: { type: "number", example: 10000 },
                allowances: { type: "number", example: 5000 },
                dearnessAllowance: { type: "number", example: 0 },
                conveyanceAllowance: { type: "number", example: 0 },
                medicalAllowance: { type: "number", example: 0 },
                specialAllowance: { type: "number", example: 0 },
                overtimePay: { type: "number", example: 1500 },
                bonus: { type: "number", example: 2000 },
                otherEarnings: { type: "number", example: 0 },
              },
            },
            deductions: {
              type: "object",
              properties: {
                providentFund: { type: "number", example: 1800 },
                professionalTax: { type: "number", example: 200 },
                taxDeduction: { type: "number", example: 0 },
                loanDeduction: { type: "number", example: 0 },
                advanceDeduction: { type: "number", example: 0 },
                lateDeduction: { type: "number", example: 500 },
                absentDeduction: { type: "number", example: 1000 },
                otherDeductions: { type: "number", example: 0 },
              },
            },
            attendanceSummary: {
              type: "object",
              properties: {
                totalWorkingDays: { type: "number", example: 22 },
                presentDays: { type: "number", example: 20 },
                absentDays: { type: "number", example: 2 },
                lateDays: { type: "number", example: 1 },
                halfDays: { type: "number", example: 0 },
                totalOvertimeHours: { type: "number", example: 10 },
                totalWorkingHours: { type: "number", example: 160 },
              },
            },
            grossEarnings: { type: "number", example: 38500 },
            totalDeductions: { type: "number", example: 3500 },
            netSalary: { type: "number", example: 35000 },
            paymentStatus: { type: "string", enum: ["Pending", "Processed", "Paid"], example: "Pending" },
            paymentDate: { type: "string", format: "date-time" },
            paymentMethod: { type: "string", enum: ["Bank Transfer", "Cash", "Cheque"] },
            generatedBy: { type: "string" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        GenerateSalaryRequest: {
          type: "object",
          required: ["employeeId", "month", "year"],
          properties: {
            employeeId: { type: "string", example: "60f7c5c5c5c5c5c5c5c5c5c5" },
            month: { type: "integer", minimum: 1, maximum: 12, example: 1 },
            year: { type: "integer", example: 2024 },
          },
        },
        BulkSalaryRequest: {
          type: "object",
          required: ["month", "year"],
          properties: {
            month: { type: "integer", minimum: 1, maximum: 12, example: 1 },
            year: { type: "integer", example: 2024 },
            departmentId: { type: "string", example: "60f7c5c5c5c5c5c5c5c5c5c5" },
          },
        },
        UpdateSalaryStatusRequest: {
          type: "object",
          properties: {
            paymentStatus: { type: "string", enum: ["Pending", "Processed", "Paid"] },
            paymentMethod: { type: "string", enum: ["Bank Transfer", "Cash", "Cheque"] },
            remarks: { type: "string" },
          },
        },
        
        // ==================== RESPONSE SCHEMAS ====================
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string" },
            data: { type: "object" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string" },
            error: { type: "string" },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
    tags: [
      { name: "Authentication", description: "Login, Register, Token Refresh" },
      { name: "Admin", description: "Admin-only operations (Departments, Clients, Projects, etc.)" },
      { name: "Employee", description: "Employee operations (Attendance, Profile, etc.)" },
      { name: "Attendance", description: "Check-in/out, Attendance reports" },
      { name: "Departments", description: "Department CRUD operations" },
      { name: "Projects", description: "Project, Module, Bug management" },
      { name: "Clients", description: "Client management" },
      { name: "Chat", description: "Private and Group chat" },
      { name: "Announcements", description: "Company announcements" },
      { name: "Salary", description: "Salary slip generation, payroll management" },
      { name: "Cron Jobs", description: "Automated background jobs" },
    ],
  },
  apis: ["./src/Routers/*.routes.js"], // Path to the API routes
};

module.exports = swaggerJsdoc(options);