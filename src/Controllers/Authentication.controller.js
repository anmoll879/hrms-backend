//src/Controllers/Authentication.controller.js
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
            return res.status(400).json({ message: "User already exists" });
        }

        // Validate Department ID
        let department = null;
        if (departmentId) {
            department = await Department.findById(departmentId);
            if (!department) {
                return res.status(400).json({ message: "Invalid department ID" });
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

        return res.status(201).json({
            message: "User registered successfully",
            userId: newUser._id,
            department: department ? department.name : null,
        });
        
    } catch (error) {
        console.error("Registration Error:", error);

        return res.status(500).json({
            message: "Server error",
            error: error.message,
        });
    }
};


// ---------------- LOGIN CONTROLLER ----------------
const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const user = await User.findOne({ email }).populate("personalDetails jobDetails");
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid credentials" });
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
            secure: true,    
            sameSite: "strict",
            path: "/",
            maxAge: 7 * 24 * 60 * 60 * 1000
        });
        
        return res.status(200).json({
            message: "Login successful",
            token:accessToken,
            user,
        });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: "Server error" });
    }
};



const refreshAccessToken = async (req, res) => {
    try {
        const token = req.cookies.refreshToken;
        if (!token) return res.status(401).json({ message: "No refresh token" });

        const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);

        const user = await User.findById(decoded.id);
        if (!user || user.refreshToken !== token) {
            return res.status(403).json({ message: "Invalid refresh token" });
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
            secure: true,
            sameSite: "strict",
        }); 
        
        return res.json({
            accessToken: newAccessToken
        });

    } catch (err) {
        console.error(err);
        return res.status(403).json({ message: "Invalid or expired refresh token" });
    }
};


module.exports = {
    register,
    login,
    refreshAccessToken,
};
