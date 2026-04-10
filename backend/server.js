import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import path from "path";

import connectDB from "./config/db.js";

import authRoutes from "./routes/authRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import groupRoutes from "./routes/groupRoutes.js";

dotenv.config();
connectDB();

const app = express();

/* ================= MIDDLEWARE ================= */

app.use(cors());
app.use(express.json());

/* ================= ROUTES ================= */

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/groups", groupRoutes);

/* ================= FILE STORAGE ================= */

app.use("/uploads", express.static(path.join(process.cwd(), "uploads")));

/* ================= TEST ROUTE ================= */

app.get("/", (req, res) => {
  res.send("🚀 Chat API running...");
});

/* ================= HTTP SERVER ================= */

const server = http.createServer(app);

/* ================= SOCKET.IO ================= */

export const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH"],
  },
});

/* ================= ONLINE USERS & GROUP CALLS ================= */

export const onlineUsers = {};
export const groupCallRooms = {};

app.set("io", io);
app.set("onlineUsers", onlineUsers);

/* ================= SOCKET CONNECTION ================= */

io.on("connection", (socket) => {
  console.log("✅ User Connected:", socket.id);

  socket.on("sendMessage", (data) => {
    if (data.groupId) {
      const roomId = data.groupId._id ? data.groupId._id.toString() : data.groupId.toString();
      io.to(roomId).emit("receiveMessage", data);
    } else {
      const receiverSocket = onlineUsers[data.receiverId];
      if (receiverSocket) {
        io.to(receiverSocket).emit("receiveMessage", data);
      }
      const senderSocket = onlineUsers[data.senderId];
      if (senderSocket) {
        io.to(senderSocket).emit("receiveMessage", data);
      }
    }
  });

  socket.on("typing", (data) => {
    if (data.groupId) {
      const roomId = data.groupId._id ? data.groupId._id.toString() : data.groupId.toString();
      socket.broadcast.to(roomId).emit("typing", data);
    } else {
      const receiverSocket = onlineUsers[data.receiverId];
      if (receiverSocket) {
        io.to(receiverSocket).emit("typing", data);
      }
    }
  });

  socket.on("stopTyping", (data) => {
    if (data.groupId) {
      const roomId = data.groupId._id ? data.groupId._id.toString() : data.groupId.toString();
      socket.broadcast.to(roomId).emit("stopTyping", data);
    } else {
      const receiverSocket = onlineUsers[data.receiverId];
      if (receiverSocket) {
        io.to(receiverSocket).emit("stopTyping", data);
      }
    }
  });

  socket.on("messagesSeen", (data) => {
    const senderSocket = onlineUsers[data.senderId];
    if (senderSocket) {
      io.to(senderSocket).emit("messagesSeen", data);
    }
  });

  socket.on("reaction", (data) => {
    if (data.groupId) {
      const roomId = data.groupId._id ? data.groupId._id.toString() : data.groupId.toString();
      io.to(roomId).emit("reactionUpdated", data);
    } else {
      const receiverSocket = onlineUsers[data.receiverId];
      if (receiverSocket) {
        io.to(receiverSocket).emit("reactionUpdated", data);
      }
      const senderSocket = onlineUsers[data.userId];
      if (senderSocket) {
        io.to(senderSocket).emit("reactionUpdated", data);
      }
    }
  });

  socket.on("callUser", (data) => {
    const userToCallSocket = onlineUsers[data.userToCall];
    if (userToCallSocket) {
      io.to(userToCallSocket).emit("callUser", data);
    }
  });

  socket.on("answerCall", (data) => {
    const callerSocket = onlineUsers[data.to];
    if (callerSocket) {
      io.to(callerSocket).emit("callAccepted", data.signal);
    }
  });

  socket.on("endCall", (data) => {
    const receiverSocket = onlineUsers[data.to];
    if (receiverSocket) {
      io.to(receiverSocket).emit("endCall");
    }
  });

  socket.on("join", async (userId) => {
    onlineUsers[userId] = socket.id;
    io.emit("onlineUsers", Object.keys(onlineUsers));

  
    try {
      const Group = (await import("./models/Group.js")).default;
      const userGroups = await Group.find({ members: userId }).select("_id");
      userGroups.forEach((g) => {
        socket.join(g._id.toString());
      });
      console.log(`👤 User ${userId} joined ${userGroups.length} group rooms`);
    } catch (err) {
      console.error(err);
    }
  });

  socket.on("joinNewGroup", (groupId) => {
    if (groupId) {
      socket.join(groupId);
    }
  });

  socket.on("disconnect", () => {
    for (let id in onlineUsers) {
      if (onlineUsers[id] === socket.id) {
        delete onlineUsers[id];
      }
    }
    
    for (const groupId in groupCallRooms) {
      if (groupCallRooms[groupId].includes(socket.id)) {
        groupCallRooms[groupId] = groupCallRooms[groupId].filter(id => id !== socket.id);
        socket.to(groupId).emit("userLeftGroupCall", socket.id);
      }
    }

    io.emit("onlineUsers", Object.keys(onlineUsers));
  });

  /* ================= GROUP CALL ================= */
  socket.on("joinGroupCall", ({ groupId, userId }) => {
    if (!groupCallRooms[groupId]) {
      groupCallRooms[groupId] = [];
    }

    const usersInThisRoom = groupCallRooms[groupId].filter(id => id !== socket.id);
    
    if (!groupCallRooms[groupId].includes(socket.id)) {
      groupCallRooms[groupId].push(socket.id);
    }

    socket.emit("allUsersInGroupCall", usersInThisRoom);
  });

  socket.on("sendGroupSignal", (payload) => {
    io.to(payload.userToSignal).emit("userJoinedGroupCallSignal", {
      signal: payload.signal,
      callerId: payload.callerId
    });
  });

  socket.on("returnGroupSignal", (payload) => {
    io.to(payload.callerId).emit("receivingReturnedGroupSignal", {
      signal: payload.signal,
      id: socket.id
    });
  });

  socket.on("leaveGroupCall", ({ groupId }) => {
    if (groupCallRooms[groupId]) {
      groupCallRooms[groupId] = groupCallRooms[groupId].filter(id => id !== socket.id);
      socket.to(groupId).emit("userLeftGroupCall", socket.id);
    }
  });
});

/* ================= SERVER START ================= */

const PORT = process.env.PORT || 5000;

server.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
