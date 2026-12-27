import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import cityModel from "../models/cityModel.js";
import collegeModel from "../models/collegeModel.js";
import contributeModel from "../models/contributeModel.js";
import hostelModel from "../models/hostelModel.js";
import escapeRegex from "../utils/escapeRegex.js";
import verifyRecaptcha from "../utils/validateRecaptcha.js";
import {
  cleanupFiles,
  isValidHttpUrl,
  normalizePhone,
  parseBoolean,
  parseCoordinates,
  parsePrice,
} from "../utils/validation.js";

const adminHostelList = async (req, res) => {
  try {
    const hostels = await hostelModel.find({}).populate("city college", "name");
    res.json({ success: true, hostels });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const hostelList = async (req, res) => {
  try {
    const hostels = await hostelModel
      .find({ isVerified: true })
      .populate("city college", "name");
    res.json({ success: true, hostels });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const hostelDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid hostel ID" });
    }
    const hostel = await hostelModel
      .findById(id)
      .populate("city college", "name");
    if (!hostel) {
      return res
        .status(404)
        .json({ success: false, message: "Hostel not found" });
    }
    res.json({ success: true, hostel });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addHostel = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const gender = String(req.body?.gender || "").trim().toLowerCase();
    const city = String(req.body?.city || "").trim();
    const college = String(req.body?.college || "").trim();
    const address = String(req.body?.address || "").trim();
    const normalizedPhone = normalizePhone(req.body?.phone);
    const numericPrice = parsePrice(req.body?.price);
    const coordinates = parseCoordinates(req.body?.lat, req.body?.lng);
    const images = [req.body?.img1, req.body?.img2, req.body?.img3]
      .map((item) => String(item || "").trim())
      .filter(Boolean);

    if (!name || !gender || !city || !address) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required hostel details" });
    }
    if (images.length === 0 || !images.every(isValidHttpUrl)) {
      return res.status(400).json({
        success: false,
        message: "Provide at least one valid image URL",
      });
    }
    if (!normalizedPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid 10-digit phone number" });
    }
    if (numericPrice === null) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid monthly price" });
    }
    if (!coordinates) {
      return res
        .status(400)
        .json({ success: false, message: "Enter valid latitude and longitude" });
    }

    const cityDoc = await cityModel.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(city)}$`, "i") },
    });
    if (!cityDoc) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }

    const collegeDoc = college
      ? await collegeModel.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(college)}$`, "i") },
        })
      : null;

    const newHostel = new hostelModel({
      name,
      gender,
      city: cityDoc._id,
      college: collegeDoc ? collegeDoc._id : null,
      image: images,
      nonveg: parseBoolean(req.body?.nonveg, true),
      phone: Number(normalizedPhone),
      price: numericPrice,
      isVerified: true,
      locations: {
        type: "Point",
        coordinates,
        address,
      },
    });

    await newHostel.save();
    cityDoc.hostels.push(newHostel._id);
    if (collegeDoc) {
      collegeDoc.hostels.push(newHostel._id);
      await collegeDoc.save();
    }
    await cityDoc.save();

    res.status(201).json({
      success: true,
      message: "Hostel added successfully",
      hostel: newHostel,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public contribution (pending verification)
const hostelAdd = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const gender = String(req.body?.gender || "").trim().toLowerCase();
    const city = String(req.body?.city || "").trim();
    const college = String(req.body?.college || "").trim();
    const address = String(req.body?.address || "").trim();
    const recaptchaToken = req.body?.recaptchaToken;
    const normalizedPhone = normalizePhone(req.body?.phone);
    const numericPrice = parsePrice(req.body?.price);
    const coordinates = parseCoordinates(req.body?.lat, req.body?.lng);

    const captcha = await verifyRecaptcha(recaptchaToken);
    if (!captcha.success) {
      return res
        .status(captcha.status)
        .json({ success: false, message: captcha.message });
    }

    const imageFiles = req.files;
    if (!imageFiles || imageFiles.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one image",
      });
    }

    if (!name || !gender || !city || !address) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required hostel details" });
    }
    if (!normalizedPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid 10-digit phone number" });
    }
    if (numericPrice === null) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid monthly price" });
    }
    if (!coordinates) {
      return res
        .status(400)
        .json({ success: false, message: "Enter valid latitude and longitude" });
    }

    const cityDoc = await cityModel.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(city)}$`, "i") },
    });
    if (!cityDoc) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }

    const collegeDoc = college
      ? await collegeModel.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(college)}$`, "i") },
        })
      : null;

    const imageUrls = await Promise.all(
      imageFiles.map(async (file) => {
        const result = await cloudinary.uploader.upload(file.path, {
          resource_type: "image",
          timeout: 60000,
        });
        return result.secure_url;
      })
    );

    const newHostel = new hostelModel({
      name,
      gender,
      city: cityDoc._id,
      college: collegeDoc ? collegeDoc._id : null,
      image: imageUrls,
      nonveg: parseBoolean(req.body?.nonveg, true),
      phone: Number(normalizedPhone),
      price: numericPrice,
      isVerified: false,
      locations: {
        type: "Point",
        coordinates,
        address,
      },
    });

    const savedHostel = await newHostel.save();
    cityDoc.hostels.push(savedHostel._id);
    if (collegeDoc) {
      collegeDoc.hostels.push(savedHostel._id);
      await collegeDoc.save();
    }
    await cityDoc.save();

    await contributeModel.findOneAndUpdate(
      {},
      { $push: { hostels: savedHostel._id } },
      { upsert: true, returnDocument: "after" }
    );

    res.status(201).json({
      success: true,
      message:
        "Your contribution has been received and is under review.\nThank you!",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    cleanupFiles(req.files);
  }
};

const editHostel = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid hostel ID" });
    }

    const existingHostel = await hostelModel.findById(id);
    if (!existingHostel) {
      return res
        .status(404)
        .json({ success: false, message: "Hostel not found" });
    }

    const updateData = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "Hostel name cannot be empty" });
      }
      updateData.name = name;
    }

    if (req.body?.gender !== undefined) {
      updateData.gender = String(req.body.gender).trim().toLowerCase();
    }

    if (req.body?.nonveg !== undefined) {
      updateData.nonveg = parseBoolean(req.body.nonveg, existingHostel.nonveg);
    }

    if (req.body?.phone !== undefined) {
      const normalizedPhone = normalizePhone(req.body.phone);
      if (!normalizedPhone) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid 10-digit phone number" });
      }
      updateData.phone = Number(normalizedPhone);
    }

    if (req.body?.price !== undefined) {
      const numericPrice = parsePrice(req.body.price);
      if (numericPrice === null) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid monthly price" });
      }
      updateData.price = numericPrice;
    }

    let cityDoc = null;
    if (req.body?.city !== undefined) {
      const city = String(req.body.city).trim();
      cityDoc = await cityModel.findOne({
        name: { $regex: new RegExp(`^${escapeRegex(city)}$`, "i") },
      });
      if (!cityDoc) {
        return res
          .status(404)
          .json({ success: false, message: "City not found" });
      }
      updateData.city = cityDoc._id;
    }

    let nextCollegeId;
    if (req.body?.college !== undefined) {
      const college = String(req.body.college).trim();
      if (!college) {
        nextCollegeId = null;
      } else {
        const collegeDoc = await collegeModel.findOne({
          name: { $regex: new RegExp(`^${escapeRegex(college)}$`, "i") },
        });
        nextCollegeId = collegeDoc ? collegeDoc._id : null;
      }
      updateData.college = nextCollegeId;
    }

    const hasLat = req.body?.lat !== undefined;
    const hasLng = req.body?.lng !== undefined;
    const hasAddress = req.body?.address !== undefined;
    if (hasLat || hasLng || hasAddress) {
      const existingCoords = existingHostel.locations?.coordinates || [];
      const coordinates = parseCoordinates(
        hasLat ? req.body.lat : existingCoords[1],
        hasLng ? req.body.lng : existingCoords[0]
      );
      if (!coordinates) {
        return res
          .status(400)
          .json({ success: false, message: "Enter valid latitude and longitude" });
      }
      updateData.locations = {
        type: "Point",
        coordinates,
        address: hasAddress
          ? String(req.body.address).trim()
          : existingHostel.locations?.address,
      };
    }

    if (req.files && req.files.length > 0) {
      updateData.image = await Promise.all(
        req.files.map(async (file) => {
          const result = await cloudinary.uploader.upload(file.path, {
            resource_type: "image",
            timeout: 60000,
          });
          return result.secure_url;
        })
      );
    } else if (
      req.body?.img1 !== undefined ||
      req.body?.img2 !== undefined ||
      req.body?.img3 !== undefined
    ) {
      const images = [req.body?.img1, req.body?.img2, req.body?.img3]
        .map((item) => String(item || "").trim())
        .filter(Boolean);
      if (images.length === 0 || !images.every(isValidHttpUrl)) {
        return res.status(400).json({
          success: false,
          message: "Provide at least one valid image URL",
        });
      }
      updateData.image = images;
    }

    const updatedHostel = await hostelModel
      .findByIdAndUpdate(id, updateData, { returnDocument: "after" })
      .populate("city college", "name");

    if (cityDoc && existingHostel.city.toString() !== cityDoc._id.toString()) {
      await cityModel.findByIdAndUpdate(existingHostel.city, {
        $pull: { hostels: id },
      });
      await cityModel.findByIdAndUpdate(cityDoc._id, {
        $addToSet: { hostels: id },
      });
    }

    if (
      nextCollegeId !== undefined &&
      String(existingHostel.college || "") !== String(nextCollegeId || "")
    ) {
      if (existingHostel.college) {
        await collegeModel.findByIdAndUpdate(existingHostel.college, {
          $pull: { hostels: id },
        });
      }
      if (nextCollegeId) {
        await collegeModel.findByIdAndUpdate(nextCollegeId, {
          $addToSet: { hostels: id },
        });
      }
    }

    res.json({
      success: true,
      message: "Hostel updated successfully",
      hostel: updatedHostel,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    cleanupFiles(req.files);
  }
};

const removeHostel = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid hostel ID" });
    }
    const hostel = await hostelModel.findById(id);
    if (!hostel) {
      return res
        .status(404)
        .json({ success: false, message: "Hostel not found" });
    }
    const cityId = hostel.city;
    const collegeId = hostel.college;

    await hostelModel.findByIdAndDelete(id);
    await cityModel.findByIdAndUpdate(cityId, {
      $pull: { hostels: id },
    });
    if (collegeId) {
      await collegeModel.findByIdAndUpdate(collegeId, {
        $pull: { hostels: id },
      });
    }
    await contributeModel.updateMany({}, { $pull: { hostels: id } });

    res.json({
      success: true,
      message: "Hostel deleted",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifyHostel = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid hostel ID" });
    }
    const hostel = await hostelModel
      .findByIdAndUpdate(id, { isVerified: true }, { returnDocument: "after" })
      .populate("city college", "name");
    if (!hostel) {
      return res
        .status(404)
        .json({ success: false, message: "Hostel not found" });
    }
    res.json({ success: true, message: "Hostel Verified", hostel });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const unverifyHostel = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid hostel ID" });
    }
    const hostel = await hostelModel
      .findByIdAndUpdate(id, { isVerified: false }, { returnDocument: "after" })
      .populate("city college", "name");
    if (!hostel) {
      return res
        .status(404)
        .json({ success: false, message: "Hostel not found" });
    }
    res.json({ success: true, message: "Hostel Unverified", hostel });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  adminHostelList,
  hostelList,
  hostelDetails,
  hostelAdd,
  addHostel,
  editHostel,
  removeHostel,
  verifyHostel,
  unverifyHostel,
};
