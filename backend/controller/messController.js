import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import cityModel from "../models/cityModel.js";
import collegeModel from "../models/collegeModel.js";
import contributeModel from "../models/contributeModel.js";
import messModel from "../models/messModel.js";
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

const adminMessList = async (req, res) => {
  try {
    const mess = await messModel.find({}).populate("city college", "name");
    res.json({ success: true, mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const messList = async (req, res) => {
  try {
    const mess = await messModel
      .find({ isVerified: true })
      .populate("city college", "name");
    res.json({ success: true, mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const messDetails = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mess ID" });
    }
    const mess = await messModel.findById(id).populate("city college", "name");
    if (!mess) {
      return res
        .status(404)
        .json({ success: false, message: "Mess not found" });
    }
    res.json({ success: true, mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Public contribution (pending verification)
const messAdd = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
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

    if (!name || !city || !address) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required mess details" });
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

    const newMess = new messModel({
      name,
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

    const savedMess = await newMess.save();
    cityDoc.mess.push(savedMess._id);
    await cityDoc.save();

    if (collegeDoc) {
      collegeDoc.mess.push(savedMess._id);
      await collegeDoc.save();
    }

    await contributeModel.findOneAndUpdate(
      {},
      { $push: { messes: savedMess._id } },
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

const addMess = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const city = String(req.body?.city || "").trim();
    const college = String(req.body?.college || "").trim();
    const address = String(req.body?.address || "").trim();
    const normalizedPhone = normalizePhone(req.body?.phone);
    const numericPrice = parsePrice(req.body?.price);
    const coordinates = parseCoordinates(req.body?.lat, req.body?.lng);
    const images = [req.body?.img1, req.body?.img2, req.body?.img3]
      .map((item) => String(item || "").trim())
      .filter(Boolean);

    if (!name || !city || !address) {
      return res
        .status(400)
        .json({ success: false, message: "Missing required mess details" });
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

    const newMess = new messModel({
      name,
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

    await newMess.save();
    cityDoc.mess.push(newMess._id);
    if (collegeDoc) {
      collegeDoc.mess.push(newMess._id);
      await collegeDoc.save();
    }
    await cityDoc.save();

    res.status(201).json({
      success: true,
      message: "Mess added successfully",
      mess: newMess,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const editMess = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mess ID" });
    }

    const existingMess = await messModel.findById(id);
    if (!existingMess) {
      return res
        .status(404)
        .json({ success: false, message: "Mess not found" });
    }

    const updateData = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "Mess name cannot be empty" });
      }
      updateData.name = name;
    }

    if (req.body?.nonveg !== undefined) {
      updateData.nonveg = parseBoolean(req.body.nonveg, existingMess.nonveg);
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
      const existingCoords = existingMess.locations?.coordinates || [];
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
          : existingMess.locations?.address,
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

    const updatedMess = await messModel
      .findByIdAndUpdate(id, updateData, { returnDocument: "after" })
      .populate("city college", "name");

    if (cityDoc && existingMess.city.toString() !== cityDoc._id.toString()) {
      await cityModel.findByIdAndUpdate(existingMess.city, {
        $pull: { mess: id },
      });
      await cityModel.findByIdAndUpdate(cityDoc._id, {
        $addToSet: { mess: id },
      });
    }

    if (
      nextCollegeId !== undefined &&
      String(existingMess.college || "") !== String(nextCollegeId || "")
    ) {
      if (existingMess.college) {
        await collegeModel.findByIdAndUpdate(existingMess.college, {
          $pull: { mess: id },
        });
      }
      if (nextCollegeId) {
        await collegeModel.findByIdAndUpdate(nextCollegeId, {
          $addToSet: { mess: id },
        });
      }
    }

    res.json({
      success: true,
      message: "Mess updated successfully",
      mess: updatedMess,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    cleanupFiles(req.files);
  }
};

const removeMess = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mess ID" });
    }
    const mess = await messModel.findById(id);
    if (!mess) {
      return res
        .status(404)
        .json({ success: false, message: "Mess not found" });
    }
    const cityId = mess.city;
    const collegeId = mess.college;

    await messModel.findByIdAndDelete(id);
    await cityModel.findByIdAndUpdate(cityId, {
      $pull: { mess: id },
    });
    if (collegeId) {
      await collegeModel.findByIdAndUpdate(collegeId, {
        $pull: { mess: id },
      });
    }
    await contributeModel.updateMany({}, { $pull: { messes: id } });

    res.json({
      success: true,
      message: "Mess deleted",
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const verifyMess = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mess ID" });
    }
    const mess = await messModel
      .findByIdAndUpdate(id, { isVerified: true }, { returnDocument: "after" })
      .populate("city college", "name");
    if (!mess) {
      return res
        .status(404)
        .json({ success: false, message: "Mess not found" });
    }
    res.json({ success: true, message: "Mess Verified", mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const unverifyMess = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid mess ID" });
    }
    const mess = await messModel
      .findByIdAndUpdate(id, { isVerified: false }, { returnDocument: "after" })
      .populate("city college", "name");
    if (!mess) {
      return res
        .status(404)
        .json({ success: false, message: "Mess not found" });
    }
    res.json({ success: true, message: "Mess unverified", mess });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  adminMessList,
  messList,
  messDetails,
  messAdd,
  addMess,
  removeMess,
  editMess,
  verifyMess,
  unverifyMess,
};
