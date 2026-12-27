import bcrypt from "bcryptjs";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import validator from "validator";
import adminModel from "../models/adminModel.js";
import generateToken from "../utils/generateToken.js";

const safeEqual = (a, b) => {
  const hashA = crypto.createHash("sha256").update(String(a)).digest();
  const hashB = crypto.createHash("sha256").update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
};

const superAdminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (
      !process.env.SUPER_ADMIN_EMAIL ||
      !process.env.SUPER_ADMIN_PASSWORD ||
      !process.env.JWT_SECRET
    ) {
      return res.status(500).json({
        success: false,
        message: "Super admin credentials are not configured on the server",
      });
    }

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    const emailMatches = safeEqual(
      String(email).trim().toLowerCase(),
      process.env.SUPER_ADMIN_EMAIL.trim().toLowerCase()
    );
    const passwordMatches = safeEqual(
      password,
      process.env.SUPER_ADMIN_PASSWORD
    );

    if (!emailMatches || !passwordMatches) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = jwt.sign(
      {
        role: "superadmin",
        email: process.env.SUPER_ADMIN_EMAIL,
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({ success: true, role: "superadmin", token });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!process.env.JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Server authentication is not configured",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const admin = await adminModel.findOne({ email: normalizedEmail });
    if (!admin) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const isMatch = await bcrypt.compare(String(password), admin.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const token = generateToken(admin);
    res.json({ success: true, role: "admin", token });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const adminRegister = async (req, res) => {
  try {
    const { name, email, password } = req.body || {};

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email, and password are required",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    if (!validator.isEmail(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid email address",
      });
    }

    if (String(password).length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters long",
      });
    }

    const adminExists = await adminModel.findOne({ email: normalizedEmail });
    if (adminExists) {
      return res
        .status(409)
        .json({ success: false, message: "Admin already exists" });
    }

    const hashedPassword = await bcrypt.hash(String(password), 10);

    const admin = await adminModel.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: hashedPassword,
    });

    res.status(201).json({
      success: true,
      message: "Registered Successfully",
      admin: {
        _id: admin._id,
        name: admin.name,
        email: admin.email,
        createdAt: admin.createdAt,
      },
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const adminList = async (req, res) => {
  try {
    const admins = await adminModel.find().select("-password");
    res.json({ success: true, adminList: admins });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const removeAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid admin ID" });
    }
    const deletedAdmin = await adminModel.findByIdAndDelete(id);
    if (!deletedAdmin) {
      return res
        .status(404)
        .json({ success: false, message: "Admin not found" });
    }
    res.json({ success: true, message: "Admin removed" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { superAdminLogin, adminRegister, adminLogin, adminList, removeAdmin };
