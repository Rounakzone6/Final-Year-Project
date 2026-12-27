import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import cityModel from "../models/cityModel.js";
import collegeModel from "../models/collegeModel.js";
import contributeModel from "../models/contributeModel.js";
import escapeRegex from "../utils/escapeRegex.js";
import verifyRecaptcha from "../utils/validateRecaptcha.js";
import {
  cleanupFiles,
  isValidHttpUrl,
  normalizePhone,
  parseCoordinates,
} from "../utils/validation.js";

const adminCollegeList = async (req, res) => {
  try {
    const colleges = await collegeModel.find({}).populate({
      path: "city",
      select: "name state",
      populate: {
        path: "state",
        select: "name",
      },
    });
    res.json({ success: true, colleges });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const collegeList = async (req, res) => {
  try {
    const colleges = await collegeModel.find({ isVerified: true }).populate({
      path: "city",
      select: "name state",
      populate: {
        path: "state",
        select: "name",
      },
    });
    res.json({ success: true, colleges });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const collegeDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const college = await collegeModel.findById(id).populate({
      path: "city",
      select: "name state",
      populate: {
        path: "state",
        select: "name",
      },
    });
    if (!college) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }
    res.json({ success: true, college });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addCollege = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const city = String(req.body?.city || "").trim();
    const image = String(req.body?.image || "").trim();
    const url = String(req.body?.url || "").trim();
    const about = String(req.body?.about || "").trim();
    const address = String(req.body?.address || "").trim();
    const normalizedPhone = normalizePhone(req.body?.phone);
    const coordinates = parseCoordinates(req.body?.lat, req.body?.lng);

    if (!name || !city || !image || !url || !about || !address) {
      return res
        .status(400)
        .json({ success: false, message: "All college fields are required" });
    }
    if (!normalizedPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid 10-digit phone number" });
    }
    if (!isValidHttpUrl(image) || !isValidHttpUrl(url)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter valid website and image URLs" });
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
      return res.status(404).json({
        success: false,
        message: `City '${city}' not found. Please create the city first.`,
      });
    }

    const newCollege = new collegeModel({
      name,
      city: cityDoc._id,
      phone: Number(normalizedPhone),
      url,
      about,
      image,
      isVerified: true,
      locations: {
        type: "Point",
        coordinates,
        address,
      },
    });
    await newCollege.save();
    cityDoc.colleges.push(newCollege._id);
    await cityDoc.save();

    res.status(201).json({
      success: true,
      message: "College added successfully to " + cityDoc.name,
      college: newCollege,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public contribution (pending verification)
const collegeAdd = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const city = String(req.body?.city || "").trim();
    const url = String(req.body?.url || "").trim();
    const about = String(req.body?.about || "").trim();
    const address = String(req.body?.address || "").trim();
    const recaptchaToken = req.body?.recaptchaToken;
    const normalizedPhone = normalizePhone(req.body?.phone);
    const coordinates = parseCoordinates(req.body?.lat, req.body?.lng);

    const captcha = await verifyRecaptcha(recaptchaToken);
    if (!captcha.success) {
      return res
        .status(captcha.status)
        .json({ success: false, message: captcha.message });
    }

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload one image",
      });
    }

    if (!name || !city || !url || !about || !address) {
      return res
        .status(400)
        .json({ success: false, message: "All college fields are required" });
    }
    if (!normalizedPhone) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid 10-digit phone number" });
    }
    if (!isValidHttpUrl(url)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid website URL" });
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
        .json({ success: false, message: `City '${city}' not found.` });
    }

    const uploadResponse = await cloudinary.uploader.upload(req.file.path, {
      resource_type: "image",
      timeout: 60000,
    });

    const newCollege = new collegeModel({
      name,
      city: cityDoc._id,
      phone: Number(normalizedPhone),
      url,
      about,
      image: uploadResponse.secure_url,
      locations: {
        type: "Point",
        coordinates,
        address,
      },
      isVerified: false,
    });

    const savedCollege = await newCollege.save();

    cityDoc.colleges.push(savedCollege._id);
    await cityDoc.save();

    await contributeModel.findOneAndUpdate(
      {},
      { $push: { colleges: savedCollege._id } },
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
    cleanupFiles(req.file);
  }
};

const editCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }

    const existingCollege = await collegeModel.findById(id);
    if (!existingCollege) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }

    const updateData = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "College name cannot be empty" });
      }
      updateData.name = name;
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

    if (req.body?.phone !== undefined) {
      const normalizedPhone = normalizePhone(req.body.phone);
      if (!normalizedPhone) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid 10-digit phone number" });
      }
      updateData.phone = Number(normalizedPhone);
    }

    if (req.body?.url !== undefined) {
      const url = String(req.body.url).trim();
      if (!isValidHttpUrl(url)) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid website URL" });
      }
      updateData.url = url;
    }

    if (req.body?.about !== undefined) {
      const about = String(req.body.about).trim();
      if (!about) {
        return res
          .status(400)
          .json({ success: false, message: "Description cannot be empty" });
      }
      updateData.about = about;
    }

    const hasLat = req.body?.lat !== undefined;
    const hasLng = req.body?.lng !== undefined;
    const hasAddress = req.body?.address !== undefined;

    if (hasLat || hasLng || hasAddress) {
      const existingCoords = existingCollege.locations?.coordinates || [];
      const nextLat = hasLat ? req.body.lat : existingCoords[1];
      const nextLng = hasLng ? req.body.lng : existingCoords[0];
      const coordinates = parseCoordinates(nextLat, nextLng);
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
          : existingCollege.locations?.address,
      };
    }

    if (req.file) {
      const uploadResponse = await cloudinary.uploader.upload(req.file.path, {
        resource_type: "image",
        timeout: 60000,
      });
      updateData.image = uploadResponse.secure_url;
    } else if (req.body?.image !== undefined && String(req.body.image).trim()) {
      const imageUrl = String(req.body.image).trim();
      if (!isValidHttpUrl(imageUrl)) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid image URL" });
      }
      updateData.image = imageUrl;
    }

    const updatedCollege = await collegeModel
      .findByIdAndUpdate(id, updateData, { returnDocument: "after" })
      .populate({
        path: "city",
        select: "name state",
        populate: {
          path: "state",
          select: "name",
        },
      });

    if (cityDoc && existingCollege.city.toString() !== cityDoc._id.toString()) {
      await cityModel.findByIdAndUpdate(existingCollege.city, {
        $pull: { colleges: id },
      });
      await cityModel.findByIdAndUpdate(cityDoc._id, {
        $addToSet: { colleges: id },
      });
    }

    res.json({
      success: true,
      message: "College updated successfully",
      college: updatedCollege,
      data: updatedCollege,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    cleanupFiles(req.file);
  }
};

const removeCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const college = await collegeModel.findById(id);
    if (!college) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }
    const cityId = college.city;
    await collegeModel.findByIdAndDelete(id);
    await cityModel.findByIdAndUpdate(cityId, {
      $pull: { colleges: id },
    });
    await contributeModel.updateMany({}, { $pull: { colleges: id } });

    res.json({
      success: true,
      message: "College deleted and city records updated",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifyCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const college = await collegeModel
      .findByIdAndUpdate(id, { isVerified: true }, { returnDocument: "after" })
      .populate({
        path: "city",
        select: "name state",
        populate: { path: "state", select: "name" },
      });
    if (!college) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }
    res.json({ success: true, message: "College Verified", college });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const unverifyCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const college = await collegeModel
      .findByIdAndUpdate(id, { isVerified: false }, { returnDocument: "after" })
      .populate({
        path: "city",
        select: "name state",
        populate: { path: "state", select: "name" },
      });
    if (!college) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }
    res.json({ success: true, message: "College Unverified", college });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const hostelNearCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const collegeData = await collegeModel.findById(id).populate({
      path: "hostels",
      match: { isVerified: true },
      populate: { path: "city", select: "name" },
    });
    if (!collegeData) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }

    res.json({ success: true, hostel: collegeData.hostels });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const pgNearCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const collegeData = await collegeModel.findById(id).populate({
      path: "pgs",
      match: { isVerified: true },
      populate: { path: "city", select: "name" },
    });
    if (!collegeData) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }

    res.json({ success: true, pg: collegeData.pgs, pgs: collegeData.pgs });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const messNearCollege = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid college ID" });
    }
    const collegeData = await collegeModel.findById(id).populate({
      path: "mess",
      match: { isVerified: true },
      populate: { path: "city", select: "name" },
    });
    if (!collegeData) {
      return res
        .status(404)
        .json({ success: false, message: "College not found" });
    }

    res.json({ success: true, mess: collegeData.mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  adminCollegeList,
  collegeList,
  collegeDetails,
  collegeAdd,
  addCollege,
  editCollege,
  removeCollege,
  hostelNearCollege,
  pgNearCollege,
  messNearCollege,
  verifyCollege,
  unverifyCollege,
};
