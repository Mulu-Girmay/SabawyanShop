import Measurements from "../models/Measurements.js";

export const getMeasurements = async (req, res, next) => {
  try {
    const list = await Measurements.find({ user: req.user.id }).sort("-updatedAt");
    res.json({ success: true, data: list });
  } catch (error) {
    next(error);
  }
};

export const createMeasurement = async (req, res, next) => {
  try {
    const { label, unit = "cm", values = {} } = req.body;
    if (!label) {
      return res.status(400).json({ success: false, error: "label is required" });
    }
    const doc = await Measurements.create({
      user: req.user.id,
      label,
      unit,
      values,
    });
    res.status(201).json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

export const updateMeasurement = async (req, res, next) => {
  try {
    const doc = await Measurements.findOne({ _id: req.params.id, user: req.user.id });
    if (!doc) {
      return res.status(404).json({ success: false, error: "Measurement profile not found" });
    }
    if (req.body.label !== undefined) doc.label = req.body.label;
    if (req.body.unit !== undefined) doc.unit = req.body.unit;
    if (req.body.values !== undefined) doc.values = { ...doc.values, ...req.body.values };
    await doc.save();
    res.json({ success: true, data: doc });
  } catch (error) {
    next(error);
  }
};

export const deleteMeasurement = async (req, res, next) => {
  try {
    const deleted = await Measurements.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id,
    });
    if (!deleted) {
      return res.status(404).json({ success: false, error: "Measurement profile not found" });
    }
    res.json({ success: true, message: "Measurement profile deleted" });
  } catch (error) {
    next(error);
  }
};
