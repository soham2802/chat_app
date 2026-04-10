import Group from "../models/Group.js";
import User from "../models/User.js";

export const createGroup = async (req, res) => {
  try {
    const { name, members, admin } = req.body;

    if (!name || !members || !admin) {
      return res.status(400).json({ message: "Please provide all fields" });
    }

    // Include the admin in the members array if not already present
    const groupMembers = members.includes(admin) ? members : [...members, admin];

    const group = await Group.create({
      name,
      members: groupMembers,
      admin,
    });

    const populatedGroup = await Group.findById(group._id)
      .populate("members", "name email image")
      .populate("admin", "name email");

    // Emit event to all members that a new group has been created so they can join the room via socket
    const io = req.app.get("io");
    const onlineUsers = req.app.get("onlineUsers");

    groupMembers.forEach((memberId) => {
      const socketId = onlineUsers[memberId];
      if (socketId) {
        io.to(socketId).emit("newGroupCreated", populatedGroup);
      }
    });

    res.status(201).json({ group: populatedGroup });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error creating group" });
  }
};

export const getUserGroups = async (req, res) => {
  try {
    const { userId } = req.params;

    const groups = await Group.find({ members: userId })
      .populate("members", "name email image")
      .sort({ updatedAt: -1 });

    res.json({ groups });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error fetching groups" });
  }
};
