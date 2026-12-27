import stateModel from "../models/stateModel.js";
import escapeRegex from "../utils/escapeRegex.js";

const stateList = async (req, res) => {
  try {
    const states = await stateModel.find().sort({ name: 1 });
    res.json({ success: true, states });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const addState = async (req, res) => {
  try {
    const name = String(req.body?.name || "").trim();
    if (!name) {
      return res
        .status(400)
        .json({ success: false, message: "State name is required" });
    }

    const state = await stateModel.findOne({
      name: { $regex: new RegExp(`^${escapeRegex(name)}$`, "i") },
    });
    if (state) {
      return res
        .status(409)
        .json({ success: false, message: "State already exists" });
    }

    const newState = new stateModel({ name });
    await newState.save();
    res.status(201).json({ success: true, message: "State Added", state: newState });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { stateList, addState };
