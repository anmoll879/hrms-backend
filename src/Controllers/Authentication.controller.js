const { User, PersonalDetails, JobDetails } = require("../Models/User.model");
const Department = require("../Models/Department.model");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");


// ---------------- REGISTER CONTROLLER ----------------
const register = async (req, res) => {
    try {
        const {
            name,
            email,
            phone,
            password,
            role,
            employeeId,
            personalDetails,
            jobDetails,
            departmentId
        } = req.body;

        // Check existing user
        const existingUser = await User.findOne({ email });
        if (existingUser) {
            return res.status(400).json({ 
                success: false,
                message: "User already exists" 
            });
        }

        // Validate Department ID
        let department = null;
        if (departmentId) {
            department = await Department.findById(departmentId);
            if (!department) {
                return res.status(400).json({ 
                    success: false,
                    message: "Invalid department ID" 
                });
            }
        }

        // Hash Password
        const hashedPassword = await bcrypt.hash(password, 10);

        // Save Personal Details if provided
        let personalDetailsId = null;
        if (personalDetails && Object.keys(personalDetails).length > 0) {
            const savedPersonal = await PersonalDetails.create(personalDetails);
            personalDetailsId = savedPersonal._id;
        }

        // Save Job Details if provided
        let jobDetailsId = null;
        if (jobDetails && Object.keys(jobDetails).length > 0) {
            const savedJob = await JobDetails.create(jobDetails);
            jobDetailsId = savedJob._id;
        }

        // Create new user
        const newUser = await User.create({
            name,
            email,
            phone,
            password: hashedPassword,
            role: role || "Employee",
            department: departmentId || null,
            employeeId: employeeId || null,
            personalDetails: personalDetailsId,
            jobDetails: jobDetailsId,
        });

        // ✅ Fetch complete user data with populated fields
        const completeUser = await User.findById(newUser._id)
            .populate("personalDetails")
            .populate("jobDetails")
            .populate("department", "name code description");

        return res.status(201).json({
            success: true,
            message: "User registered successfully",
            data: {
                _id: completeUser._id,
                name: completeUser.name,
                email: completeUser.email,
                phone: completeUser.phone,
                role: completeUser.role,
                employeeId: completeUser.employeeId,
                department: completeUser.department,
                status: completeUser.status,
                personalDetails: completeUser.personalDetails,
                jobDetails: completeUser.jobDetails,
                createdAt: completeUser.createdAt,
                updatedAt: completeUser.updatedAt,
            }
        });
        
    } catch (error) {
        console.error("Registration Error:", error);

        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};


// ---------------- LOGIN CONTROLLER ----------------
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email: email.toLowerCase() })
            .populate("personalDetails")
            .populate("jobDetails")
            .populate("department", "name code description");
            
        if (!user) {
            return res.status(404).json({ 
                success: false,
                message: "User not found" 
            });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ 
                success: false,
                message: "Invalid credentials" 
            });
        }

        const accessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: "3d" }
        );

        const refreshToken = jwt.sign(
            { id: user._id },
            process.env.REFRESH_TOKEN_SECRET,
            { expiresIn: "7d" }
        );

        user.refreshToken = refreshToken;
        await user.save();

        res.cookie("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: "/",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        
        return res.status(200).json({
            success: true,
            message: "Login successful",
            token: accessToken,
            data: {
                _id: user._id,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                employeeId: user.employeeId,
                department: user.department,
                status: user.status,
                personalDetails: user.personalDetails,
                jobDetails: user.jobDetails,
                lastLogin: user.lastLogin,
                createdAt: user.createdAt,
            }
        });
    } catch (error) {
        console.error("Login Error:", error);
        return res.status(500).json({ 
            success: false,
            message: "Server error",
            error: error.message 
        });
    }
};


const refreshAccessToken = async (req, res) => {
    try {
        const token = req.cookies.refreshToken;
        if (!token) return res.status(401).json({ 
            success: false,
            message: "No refresh token" 
        });

        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);

        const user = await User.findById(decoded.id);
        if (!user || user.refreshToken !== token) {
            return res.status(403).json({ 
                success: false,
                message: "Invalid refresh token" 
            });
        }

        const newAccessToken = jwt.sign(
            { id: user._id, role: user.role },
            process.env.ACCESS_TOKEN_SECRET,
            { expiresIn: "3d" }
        );

        const newRefreshToken = jwt.sign(
            { id: user._id },
            process.env.REFRESH_TOKEN_SECRET,
            { expiresIn: "7d" }
        );

        // Save new refresh token in DB
        user.refreshToken = newRefreshToken;
        await user.save();

        // Set HttpOnly cookie again
        res.cookie("refreshToken", newRefreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
        }); 
        
        return res.json({
            success: true,
            accessToken: newAccessToken
        });

    } catch (err) {
        console.error("Refresh Token Error:", err);
        return res.status(403).json({ 
            success: false,
            message: "Invalid or expired refresh token" 
        });
    }
};


module.exports = {
    register,
    login,
    refreshAccessToken,
};