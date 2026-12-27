import mongoose from "mongoose";
import stateModel from "../models/stateModel.js";
import cityModel from "../models/cityModel.js";
import escapeRegex from "../utils/escapeRegex.js";
import { isValidHttpUrl } from "../utils/validation.js";

const addCity = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    const state = String(req.body?.state || "").trim();
    const image = String(req.body?.image || "").trim();

    if (!name || !state || !image) {
      return res
        .status(400)
        .json({ success: false, message: "Name, state, and image are required" });
    }

    if (!isValidHttpUrl(image)) {
      return res
        .status(400)
        .json({ success: false, message: "Enter a valid image URL" });
    }

    const existingCity = await cityModel.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });
    if (existingCity) {
      return res
        .status(409)
        .json({ success: false, message: "City Already Exists" });
    }

    const stateDoc = await stateModel.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(state)}$`, "i") },
    });

    if (!stateDoc) {
      return res.status(404).json({
        success: false,
        message: "State not found. Create the state first.",
      });
    }

    const newCity = new cityModel({
      name,
      state: stateDoc._id,
      image,
    });
    await newCity.save();

    stateDoc.cities.push(newCity._id);
    await stateDoc.save();

    const populatedCity = await cityModel
      .findById(newCity._id)
      .populate("state", "name");

    res.status(201).json({
      success: true,
      message: "City Added and linked to State",
      city: populatedCity,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const cityList = async (req, res) => {
  try {
    const cities = await cityModel.find({}).populate("state", "name");
    res.status(200).json({ success: true, cities });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const editCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }

    const existingCity = await cityModel.findById(id);
    if (!existingCity) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }

    const updateData = {};

    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (!name) {
        return res
          .status(400)
          .json({ success: false, message: "City name cannot be empty" });
      }
      const duplicate = await cityModel.findOne({
        _id: { $ne: id },
        name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
      });
      if (duplicate) {
        return res
          .status(409)
          .json({ success: false, message: "Another city with this name already exists" });
      }
      updateData.name = name;
    }

    if (req.body?.image !== undefined) {
      const image = String(req.body.image).trim();
      if (!image || !isValidHttpUrl(image)) {
        return res
          .status(400)
          .json({ success: false, message: "Enter a valid image URL" });
      }
      updateData.image = image;
    }

    let nextStateDoc = null;
    if (req.body?.state !== undefined) {
      const stateName = String(req.body.state).trim();
      nextStateDoc = await stateModel.findOne({
        name: { $regex: new RegExp(`^${escapeRegex(stateName)}$`, "i") },
      });
      if (!nextStateDoc) {
        return res
          .status(404)
          .json({ success: false, message: "State not found" });
      }
      updateData.state = nextStateDoc._id;
    }

    const updatedCity = await cityModel
      .findByIdAndUpdate(id, updateData, { returnDocument: "after" })
      .populate("state", "name");

    if (
      nextStateDoc &&
      existingCity.state.toString() !== nextStateDoc._id.toString()
    ) {
      await stateModel.findByIdAndUpdate(existingCity.state, {
        $pull: { cities: id },
      });
      await stateModel.findByIdAndUpdate(nextStateDoc._id, {
        $addToSet: { cities: id },
      });
    }

    res.json({
      success: true,
      message: "City updated successfully",
      city: updatedCity,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const removeCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }

    const city = await cityModel.findById(id);
    if (!city) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }

    const linkedCount =
      (city.colleges?.length || 0) +
      (city.hostels?.length || 0) +
      (city.pgs?.length || 0) +
      (city.mess?.length || 0);

    if (linkedCount > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete city with linked listings. Remove associated colleges, hostels, PGs, and mess units first.",
      });
    }

    await cityModel.findByIdAndDelete(id);
    await stateModel.findByIdAndUpdate(city.state, {
      $pull: { cities: id },
    });

    res.json({ success: true, message: "City removed" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const collegeInCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }
    const city = await cityModel.findById(id).populate({
      path: "colleges",
      match: { isVerified: true },
    });
    if (!city) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }
    res.json({
      success: true,
      colleges: city.colleges,
      cityName: city.name,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const hostelInCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }
    const city = await cityModel.findById(id).populate({
      path: "hostels",
      match: { isVerified: true },
      populate: { path: "college", select: "name" },
    });
    if (!city) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }
    res.json({
      success: true,
      hostels: city.hostels,
      cityName: city.name,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const pgInCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }
    const city = await cityModel.findById(id).populate({
      path: "pgs",
      match: { isVerified: true },
      populate: { path: "college", select: "name" },
    });
    if (!city) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }
    res.json({
      success: true,
      pgs: city.pgs,
      cityName: city.name,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const messInCity = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid city ID" });
    }
    const city = await cityModel.findById(id).populate({
      path: "mess",
      match: { isVerified: true },
      populate: { path: "college", select: "name" },
    });
    if (!city) {
      return res
        .status(404)
        .json({ success: false, message: "City not found" });
    }
    res.json({
      success: true,
      mess: city.mess,
      cityName: city.name,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export {
  cityList,
  addCity,
  editCity,
  removeCity,
  collegeInCity,
  hostelInCity,
  pgInCity,
  messInCity,
};
