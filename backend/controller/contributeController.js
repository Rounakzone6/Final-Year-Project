import contributeModel from "../models/contributeModel.js";

const contribution = async (req, res) => {
  try {
    const contributions = await contributeModel
      .find()
      .populate("colleges hostels pgs messes", "name isVerified city");
    res.json({ success: true, contributions });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const contributionCount = async (req, res) => {
  try {
    const docs = await contributeModel.find();
    const count = docs.reduce(
      (total, doc) =>
        total +
        (doc.colleges?.length || 0) +
        (doc.hostels?.length || 0) +
        (doc.messes?.length || 0) +
        (doc.pgs?.length || 0),
      0
    );
    res.json({ success: true, count });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

export { contribution, contributionCount };
