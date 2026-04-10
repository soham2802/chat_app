import Message from "../models/Message.js";

export const sendMessage = async (req, res) => {
  try {
    const { senderId, receiverId, text, replyTo, replyText } = req.body;

    const files = req.files ? req.files.map((file) => file.filename) : [];

    const message = await Message.create({
      senderId,
      receiverId,
      text,
      files,
      replyTo: replyTo || null,
      replyText: replyText || "",
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("senderId", "name")
      .populate("receiverId", "name");

    const io = req.app.get("io");
    const onlineUsers = req.app.get("onlineUsers");

    const receiverSocket = onlineUsers?.[receiverId];
    const senderSocket = onlineUsers?.[senderId];

    if (receiverSocket && io) {
      io.to(receiverSocket).emit("receiveMessage", populatedMessage);
    }

    if (senderSocket && io) {
      io.to(senderSocket).emit("receiveMessage", populatedMessage);
    }

    res.json({ message: populatedMessage });
  } catch (error) {
    console.log(error);
  }
};

export const getMessages = async (req, res) => {
  const { senderId, receiverId } = req.params;

  const messages = await Message.find({
    $or: [
      { senderId, receiverId },
      { senderId: receiverId, receiverId: senderId },
    ],
  }).sort({ createdAt: 1 });

  res.json({ messages });
};
const markMessagesSeen = async (req, res) => {
  const { senderId, receiverId } = req.body;

  await Message.updateMany(
    {
      senderId: senderId,
      receiverId: receiverId,
      seen: false,
    },
    { seen: true },
  );

  const io = req.app.get("io");

  io.to(senderId).emit("messagesSeen", {
    senderId,
    receiverId,
  });

  res.json({ success: true });
};
