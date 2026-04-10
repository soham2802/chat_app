import express from "express";
import User from "../models/User.js";
import upload from "../middleware/upload.js";
import { sendMessage } from "../controllers/messageController.js";

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const users = await User.find().select("name email image");

    res.json({ users });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

router.put("/update-profile", async (req, res) => {
  try {
    const { userId, name, about, image } = req.body;

    console.log("REQ BODY:", req.body);

    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        name,
        about,
        image, 
      },
      { new: true },
    );

    console.log("UPDATED USER:", updatedUser); 

    res.json(updatedUser);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Update failed" });
  }
});

router.post("/", upload.array("files"), sendMessage);

export default router;
