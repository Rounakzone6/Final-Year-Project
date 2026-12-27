import { v2 as cloudinary } from "cloudinary";
import mongoose from "mongoose";
import collegeModel from "../models/collegeModel.js";
import hostelModel from "../models/hostelModel.js";
import messModel from "../models/messModel.js";
import pgModel from "../models/pgModel.js";
import reviewModel from "../models/reviewModel.js";
import verifyRecaptcha from "../utils/validateRecaptcha.js";
import { cleanupFiles } from "../utils/validation.js";

const ENTITY_MODELS = {
  college: collegeModel,
  hostel: hostelModel,
  pg: pgModel,
  mess: messModel,
};

const sendReview = async (req, res) => {
  try {
    const username = String(req.body?.username || req.body?.name || "").trim();
    const comment = String(req.body?.comment || "").trim();
    const tag = String(req.body?.tag || "").trim();
    const type = String(req.body?.type || "").trim().toLowerCase();
    const id = req.body?.id;
    const rating = Number(req.body?.rating);
    const recaptchaToken = req.body?.recaptchaToken;

    if (!username || !comment) {
      return res.status(400).json({
        success: false,
        message: "Name and review comment are required",
      });
    }

    if (comment.length > 500) {
      return res.status(400).json({
        success: false,
        message: "Review comment must be 500 characters or fewer",
      });
    }

    if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a number between 1 and 5",
      });
    }

    const Model = ENTITY_MODELS[type];
    if (!Model || !id || !mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "A valid entity type and ID are required",
      });
    }

    if (process.env.RECAPTCHA_SECRET_KEY) {
      const captcha = await verifyRecaptcha(recaptchaToken);
      if (!captcha.success) {
        return res
          .status(captcha.status)
          .json({ success: false, message: captcha.message });
      }
    }

    const targetEntity = await Model.findById(id);
    if (!targetEntity) {
      return res.status(404).json({
        success: false,
        message: `${type} not found`,
      });
    }

    let images = [];
    if (req.file) {
      const uploaded = await cloudinary.uploader.upload(req.file.path, {
        resource_type: "image",
        timeout: 60000,
      });
      images = [uploaded.secure_url];
    }

    const newReview = new reviewModel({
      username,
      rating,
      comment,
      tag: tag || undefined,
      image: images,
      [type]: [targetEntity._id],
    });
    const savedReview = await newReview.save();

    await Model.findByIdAndUpdate(targetEntity._id, {
      $push: { reviews: savedReview._id },
    });

    res.status(201).json({
      success: true,
      message: "Review added successfully",
      review: savedReview,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  } finally {
    cleanupFiles(req.file);
  }
};

const reviewList = async (req, res) => {
  try {
    const type = String(req.query?.type || "").trim().toLowerCase();
    const id = req.query?.id;

    let filter = {};
    if (type || id) {
      if (!ENTITY_MODELS[type] || !mongoose.isValidObjectId(id)) {
        return res.status(400).json({
          success: false,
          message: "Provide a valid type (college, hostel, pg, mess) and id",
        });
      }
      filter = { [type]: id };
    }

    const reviews = await reviewModel.find(filter).sort({ createdAt: -1 });
    res.json({ success: true, reviews });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const deleteReview = async (req, res) => {
  try {
    const id = req.params?.id || req.query?.id || req.body?.id;
    if (!id || !mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Valid review ID is required",
      });
    }

    const deleted = await reviewModel.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Review not found",
      });
    }

    await Promise.all([
      collegeModel.updateMany({ reviews: id }, { $pull: { reviews: id } }),
      hostelModel.updateMany({ reviews: id }, { $pull: { reviews: id } }),
      pgModel.updateMany({ reviews: id }, { $pull: { reviews: id } }),
      messModel.updateMany({ reviews: id }, { $pull: { reviews: id } }),
    ]);

    res.json({ success: true, message: "Review deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { reviewList, sendReview, deleteReview };
