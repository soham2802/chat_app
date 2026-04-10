import express from "express";
import Message from "../models/Message.js";
import { io, onlineUsers } from "../server.js";
import upload from "../middleware/upload.js";
const router = express.Router();
import { sendMessage } from "../controllers/messageController.js";

router.post(
  "/",
  upload.array("files"),
  async (req, res) => {
    try {
      const { senderId, receiverId, groupId, text } = req.body;

      let fileNames = [];

      if (req.files && req.files.length > 0) {
        fileNames = req.files.map((file) => file.filename);
      }

      const messageData = {
        senderId,
        text,
        files: fileNames,
      };

      if (groupId) {
        messageData.groupId = groupId;
      } else {
        messageData.receiverId = receiverId;
      }

      const message = new Message(messageData);
      await message.save();

      const populatedMessage = await Message.findById(message._id)
        .populate("senderId", "name image")
        .populate("groupId", "name")
        .populate("receiverId", "name image");

      res.json({ success: true, message: populatedMessage });
    } catch (err) {
      console.log(err);
      res.status(500).json({ message: "Error sending message" });
    }
  },
);
  
/* ===== GET CHAT HISTORY ===== */
router.get("/:senderId/:receiverId", async (req, res) => {
  try {
    const { senderId, receiverId } = req.params;

    const messages = await Message.find({
      $or: [
        { senderId, receiverId, groupId: null },
        { senderId: receiverId, receiverId: senderId, groupId: null },
      ],
    }).sort({ createdAt: 1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

/* ===== GET GROUP CHAT HISTORY ===== */
router.get("/group/:groupId", async (req, res) => {
  try {
    const { groupId } = req.params;

    const messages = await Message.find({ groupId })
      .populate("senderId", "name image")
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      messages,
    });
  } catch (error) {
    res.status(500).json({ success: false });
  }
});

router.put("/seen", async (req, res) => {
  const { senderId, receiverId } = req.body;

  const messages = await Message.updateMany(
    {
      senderId: senderId,
      receiverId: receiverId,
      seen: false,
    },
    { seen: true },
  );

  const senderSocket = onlineUsers[senderId];

  if (senderSocket) {
    io.to(senderSocket).emit("messagesSeen", {
      senderId,
      receiverId,
    });
  }

  res.json({ success: true });
});

export default router;
