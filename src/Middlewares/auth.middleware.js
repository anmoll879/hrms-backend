// src/Middlewares/auth.middleware.js
const jwt = require("jsonwebtoken");
const { User } = require("../Models/User.model");

const auth = function (...allowedRoles) {
    return async (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;

            if (!authHeader || !authHeader.startsWith("Bearer ")) {
                return res.status(401).json({ message: "No token provided" });
            }

            const token = authHeader.split(" ")[1];
            const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);

            const user = await User.findById(decoded.id);
            if (!user) {
                return res.status(401).json({ message: "Invalid token" });
            }

            // ✅ Convert id to string for consistency
            req.user = {
                id: user._id.toString(),  // Convert ObjectId to string
                role: user.role,
                name: user.name,
                email: user.email,
            };
            
            console.log("Auth middleware - User ID:", req.user.id, "Role:", req.user.role);
            
            if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
                return res.status(403).json({
                    message: "Forbidden: You do not have permission",
                });
            }

            next();
        } catch (err) {
            console.error(err);
            return res.status(401).json({ message: "Invalid or expired token" });
        }
    };
};

module.exports = auth;