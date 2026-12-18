const express = require("express");
const College = require("../models/College");
const { verifyAdmin } = require("./adminRoutes");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const colleges = await College.find({ isActive: { $ne: false } })
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1 });
    res.json({ success: true, data: colleges });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.get("/admin/all", verifyAdmin, async (req, res) => {
  try {
    const colleges = await College.find({ isActive: { $ne: false } })
      .collation({ locale: "en", strength: 2 })
      .sort({ name: 1 });
    res.json({ success: true, data: colleges });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

router.post("/", verifyAdmin, async (req, res) => {
  try {
    const name = req.body.name?.trim();
    if (!name) {
      return res.status(400).json({ success: false, message: "Institute name is required." });
    }

    const existing = await College.findOne({ name }).collation({ locale: "en", strength: 2 });
    if (existing) {
      if (!existing.isActive) {
        existing.isActive = true;
        await existing.save();
        return res.status(201).json({
          success: true,
          message: "College restored to registration options.",
          data: existing,
        });
      }
      return res.status(409).json({ success: false, message: "This institute is already in the list." });
    }

    const college = await College.create({ name });
    res.status(201).json({ success: true, message: "Institute added successfully.", data: college });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: "This institute is already in the list." });
    }
    res.status(400).json({ success: false, message: error.message });
  }
});

router.delete("/:id", verifyAdmin, async (req, res) => {
  try {
    const college = await College.findById(req.params.id);
    if (!college) {
      return res.status(404).json({ success: false, message: "College not found." });
    }

    await College.findByIdAndDelete(college._id);

    res.json({ success: true, message: "College permanently removed." });
  } catch (error) {
    res.status(400).json({ success: false, message: error.message });
  }
});

module.exports = router;
