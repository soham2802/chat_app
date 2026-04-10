export const socketHandler = (io) => {
  const users = {};

  io.on("connection", (socket) => {
    console.log("🔌 Connected:", socket.id);

    // JOIN
    socket.on("join", (userId) => {
      users[userId] = socket.id;
      console.log("👤 User mapped:", userId, socket.id);
    });

    // CALL USER
    socket.on("callUser", (data) => {
      const targetSocket = users[data.userToCall];

      console.log("📞 Calling:", data.userToCall);
      console.log("🎯 Target socket:", targetSocket);

      if (targetSocket) {
        io.to(targetSocket).emit("callUser", {
          signalData: data.signalData,
          from: data.from,
          type: data.type,
        });
      } else {
        console.log("❌ User not found in map");
      }
    });

    // ANSWER CALL
    socket.on("answerCall", (data) => {
      const targetSocket = users[data.to];

      if (targetSocket) {
        io.to(targetSocket).emit("callAccepted", data.signal);
      }
    });

    // DISCONNECT
    socket.on("disconnect", () => {
      for (let id in users) {
        if (users[id] === socket.id) {
          delete users[id];
          console.log("❌ User removed:", id);
        }
      }
    });

    // MESSAGE
    socket.on("sendMessage", (msg) => {
      io.to(msg.receiverId).emit("receiveMessage", msg);
    });

    // TYPING
    socket.on("typing", ({ senderId, receiverId, senderName }) => {
      io.to(receiverId).emit("typing", {
        senderId,
        senderName,
      });
    });

    socket.on("stopTyping", ({ senderId, receiverId }) => {
      io.to(receiverId).emit("stopTyping", {
        senderId,
      });
    });
  });
};
