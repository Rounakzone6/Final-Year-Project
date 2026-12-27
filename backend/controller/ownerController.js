import mongoose from "mongoose";
import validator from "validator";
import ownerModel from "../models/ownerModel.js";
import { normalizePhone } from "../utils/validation.js";

const sendRequest = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const rawPhone = req.body?.phone ?? req.body?.contact;
    const normalizedPhone = normalizePhone(rawPhone);

    if (!name || rawPhone === undefined || rawPhone === null || rawPhone === "") {
      return res
        .status(400)
        .json({ success: false, message: "Missing details" });
    }

    if (!normalizedPhone || !validator.isMobilePhone(normalizedPhone, "en-IN")) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid phone number",
      });
    }

    const newRequest = new ownerModel({
      name,
      phone: Number(normalizedPhone),
    });
    await newRequest.save();
    res.status(201).json({ success: true, message: "Request sent" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const ownerDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid owner ID" });
    }
    const owner = await ownerModel.findById(id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Owner not found" });
    }
    res.json({ success: true, owner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const requestList = async (req, res) => {
  try {
    const owners = await ownerModel.find().sort({ createdAt: -1 });
    res.json({ success: true, owners });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const rejectRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid owner ID" });
    }
    const owner = await ownerModel.findByIdAndDelete(id);
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Owner not found" });
    }
    res.json({ success: true, message: "Request rejected" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifyRequest = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid owner ID" });
    }
    const owner = await ownerModel.findByIdAndUpdate(
      id,
      { verified: true },
      { returnDocument: "after" }
    );
    if (!owner) {
      return res
        .status(404)
        .json({ success: false, message: "Owner not found" });
    }
    res.json({ success: true, message: "Owner Verified", owner });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { requestList, sendRequest, verifyRequest, rejectRequest, ownerDetails };
