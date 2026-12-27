import jwt from "jsonwebtoken";
import adminModel from "../models/adminModel.js";

const authAdmin = async (req, res, next) => {
  try {
    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server authentication is not configured",
      });
    }

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Not authorized, login again",
      });
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (
      decoded.role === "superadmin" &&
      process.env.SUPER_ADMIN_EMAIL &&
      decoded.email === process.env.SUPER_ADMIN_EMAIL
    ) {
      req.superAdmin = decoded;
      req.admin = { role: "superadmin", email: decoded.email };
      return next();
    }

    if (decoded.role !== "admin" || !decoded.id) {
      return res.status(403).json({
        success: false,
        message: "Access denied",
      });
    }

    const admin = await adminModel.findById(decoded.id).select("-password");

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Admin not found",
      });
    }

    req.admin = admin;
    next();
  } catch {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired token",
    });
  }
};

export default authAdmin;
