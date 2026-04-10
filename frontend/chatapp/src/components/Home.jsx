import React, { useEffect, useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import "bootstrap/dist/css/bootstrap.min.css";
import axios from "axios";
import { io } from "socket.io-client";
import "./home.css";
import EmojiPicker from "emoji-picker-react";
import Peer from "simple-peer/simplepeer.min.js";

const PeerVideo = ({ peer }) => {
  const ref = useRef();
  useEffect(() => {
    peer.on("stream", (stream) => {
      ref.current.srcObject = stream;
    });
  }, [peer]);

  return (
    <video
      ref={ref}
      playsInline
      autoPlay
      style={{
        width: "100%",
        height: "100%",
        objectFit: "cover",
        borderRadius: "12px",
        boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
      }}
    />
  );
};

export default function Home() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [users, setUsers] = useState([]);
  const [groups, setGroups] = useState([]);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const [showScrollBtn, setShowScrollBtn] = useState(false);
  const [typingUser, setTypingUser] = useState(null);
  const messagesEndRef = useRef(null);
  const chatContainerRef = useRef(null);
  const [files, setFiles] = useState([]);
  const [image, setImage] = useState(null);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [selectedMsg, setSelectedMsg] = useState(null);
  const [menuPosition, setMenuPosition] = useState(null);
  const [preview, setPreview] = useState(null);
  const [cameraOpen, setCameraOpen] = useState(false);
  const videoRef = useRef(null);
  const [viewImage, setViewImage] = useState(null);
  const [replyMsg, setReplyMsg] = useState(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showEmoji, setShowEmoji] = useState(false);
  const [sending, setSending] = useState(false);

  const [callType, setCallType] = useState("video");
  const [callAccepted, setCallAccepted] = useState(false);
  const [receivingCall, setReceivingCall] = useState(false);
  const [caller, setCaller] = useState(null);
  const [callerSignal, setCallerSignal] = useState(null);
  const [callActive, setCallActive] = useState(false);
  const [incomingCallUI, setIncomingCallUI] = useState(false);

  const [isFullScreen, setIsFullScreen] = useState(false);
  const [callStartTime, setCallStartTime] = useState(null);
  const [callInterlocutor, setCallInterlocutor] = useState(null);

  const [stream, setStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [isCameraOff, setIsCameraOff] = useState(false);

  const myVideo = useRef();
  const userVideo = useRef();
  const connectionRef = useRef();

  const [isGroupCall, setIsGroupCall] = useState(false);
  const [peers, setPeers] = useState([]);
  const peersRef = useRef([]);

  const [position, setPosition] = useState({ x: 20, y: 20 });
  const dragRef = useRef(false);
  const offsetRef = useRef({ x: 0, y: 0 });

  const handleMouseDown = (e) => {
    dragRef.current = true;
    offsetRef.current = {
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    };
  };

  const handleMouseMove = (e) => {
    if (!dragRef.current) return;

    setPosition({
      x: e.clientX - offsetRef.current.x,
      y: e.clientY - offsetRef.current.y,
    });
  };

  const handleMouseUp = () => {
    dragRef.current = false;
  };

  useEffect(() => {
    window.addEventListener("mousemove", handleMouseMove);
    window.addEventListener("mouseup", handleMouseUp);

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [position]);

  const getMedia = async (type = "video") => {
    try {
      const media = await navigator.mediaDevices.getUserMedia({
        video: type === "video",
        audio: true,
      });

      console.log("✅ Media stream:", media);
      console.log("Tracks:", media.getVideoTracks());

      setStream(media);

      return media;
    } catch (err) {
      console.error("❌ MEDIA ERROR:", err);

      alert(`Error: ${err.name}
${err.message}`);

      return null;
    }
  };

  useEffect(() => {
    if (stream && myVideo.current) {
      console.log("🎥 Binding stream");

      myVideo.current.srcObject = null;
      myVideo.current.srcObject = stream;

      myVideo.current.onloadedmetadata = () => {
        myVideo.current.play().catch((e) => {
          console.log("Play error:", e);
        });
      };
    }
  }, [stream]);

  const handleDrop = (e) => {
    e.preventDefault();

    const droppedFile = e.dataTransfer.files[0];
    if (!droppedFile) return;

    setFiles((prev) => [...prev, droppedFile]);
    if (droppedFile.type.startsWith("image")) {
      setPreview(URL.createObjectURL(droppedFile));
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
  };

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };
  const cancelImage = () => {
    setImageFile(null);
    setImagePreview(null);
  };
  /* ================= HANDLESAVE ================= */
  const handleSave = async () => {
    try {
      let finalImage = image;

      if (image && image.startsWith("data:")) {
        console.log("Uploading image...");

        const blob = await fetch(image).then((r) => r.blob());

        const formData = new FormData();
        formData.append("image", blob, "profile.png");

        const uploadRes = await axios.post(
          "http://localhost:5000/api/upload",
          formData,
        );

        finalImage = uploadRes.data.imageUrl;
      }

      console.log("FINAL IMAGE:", finalImage);

      const res = await axios.put(
        "http://localhost:5000/api/users/update-profile",
        {
          userId: userData._id,
          name,
          about,
          image: finalImage,
        },
      );

      console.log("UPDATED USER:", res.data);

      sessionStorage.setItem("user", JSON.stringify(res.data));

      setUserData(res.data);
      setImage(res.data.image);
      setName(res.data.name);
      setAbout(res.data.about);

      setShowToast(true);
      setTimeout(() => setShowToast(false), 2000);
    } catch (err) {
      console.log("SAVE ERROR:", err);
    }
  };

  /* ================= CAMERA ================= */
  const openCamera = async () => {
    setCameraOpen(true);

    const stream = await navigator.mediaDevices.getUserMedia({
      video: true,
    });

    if (videoRef.current) {
      videoRef.current.srcObject = stream;
    }
  };

  const capturePhoto = () => {
    const canvas = document.createElement("canvas");
    canvas.width = 300;
    canvas.height = 200;

    const ctx = canvas.getContext("2d");
    ctx.drawImage(videoRef.current, 0, 0, 300, 200);

    canvas.toBlob((blob) => {
      const file = new File([blob], "camera.png", { type: "image/png" });

      setFiles((prev) => [...prev, file]);
    });

    setCameraOpen(false);
  };

  /* ================= LOAD USER ================= */
  useEffect(() => {
    const storedUser = JSON.parse(sessionStorage.getItem("user"));
    if (!storedUser) {
      navigate("/");
    } else {
      setUser(storedUser);
    }
  }, []);

  /* ================= RIGHT CLICK ================= */
  useEffect(() => {
    const handleClick = () => {
      setSelectedMsg(null);
      setMenuPosition(null);
    };

    window.addEventListener("click", handleClick);

    return () => window.removeEventListener("click", handleClick);
  }, []);
  /* ================= SOCKET CONNECT ================= */
  useEffect(() => {
    if (!user?._id) return;

    const newSocket = io("http://localhost:5000");

    newSocket.on("connect", () => {
      console.log("🟢 Connected:", newSocket.id);

      newSocket.emit("join", user._id);
      console.log("👤 JOIN SENT:", user._id);
    });

    setSocket(newSocket);

    return () => newSocket.disconnect();
  }, [user]);

  /* ================= ONLINE USERS & GROUPS ================= */
  useEffect(() => {
    if (!socket) return;

    socket.on("onlineUsers", (users) => {
      setOnlineUsers(users);
    });

    socket.on("newGroupCreated", (newGroup) => {
      setGroups((prev) => {
        if (prev.some((g) => g._id === newGroup._id)) return prev;
        return [newGroup, ...prev];
      });
      socket.emit("joinNewGroup", newGroup._id);
    });

    return () => {
      socket.off("onlineUsers");
      socket.off("newGroupCreated");
    };
  }, [socket]);

  /* ====== EMOJI OUT ======= */
  useEffect(() => {
    const handleClickOutside = () => {
      setShowEmoji(false);
      setShowMenu(false);
    };

    document.addEventListener("click", handleClickOutside);

    return () => {
      document.removeEventListener("click", handleClickOutside);
    };
  }, []);
  /* ================= FETCH USERS & GROUPS ================= */
  useEffect(() => {
    const fetchData = async () => {
      try {
        const uRes = await axios.get("http://localhost:5000/api/users");
        const allUsers = uRes.data.users || uRes.data;
        const filteredUsers = allUsers.filter(
          (u) => String(u._id) !== String(user._id),
        );
        setUsers(filteredUsers);

        const gRes = await axios.get(
          `http://localhost:5000/api/groups/${user._id}`,
        );
        setGroups(gRes.data.groups || []);
      } catch (error) {
        console.log("Fetch error:", error);
      }
    };

    if (user) fetchData();
  }, [user]);

  /* ================= FETCH CHAT ================= */
  useEffect(() => {
    const fetchMessages = async () => {
      if (!selectedUser || !user?._id) return;

      let url;
      if (selectedUser.members) {
        url = `http://localhost:5000/api/messages/group/${selectedUser._id}`;
      } else {
        url = `http://localhost:5000/api/messages/${user._id}/${selectedUser._id}`;
      }

      const res = await axios.get(url);
      setMessages(res.data.messages || []);

      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView();
      }, 100);
    };

    if (selectedUser) fetchMessages();
  }, [selectedUser]);

  /* ================= MARK SEEN ================= */
  useEffect(() => {
    const markSeen = async () => {
      if (!selectedUser || !socket) return;

      await axios.put("http://localhost:5000/api/messages/seen", {
        senderId: selectedUser._id,
        receiverId: user._id,
      });

      socket.emit("messagesSeen", {
        senderId: selectedUser._id,
        receiverId: user._id,
      });
    };

    markSeen();
  }, [selectedUser, socket]);

  /* ================= REALTIME MESSAGE ================= */
  useEffect(() => {
    if (!socket || !user) return;

    const handler = (msg) => {
      const sender = String(msg.senderId?._id || msg.senderId);
      const receiver = msg.receiverId
        ? String(msg.receiverId?._id || msg.receiverId)
        : null;
      const groupId = msg.groupId
        ? String(msg.groupId?._id || msg.groupId)
        : null;

      const currentUser = String(user._id);
      const chatTarget = String(selectedUser?._id);

      let isRelevant = false;

      if (selectedUser?.members && groupId === chatTarget) {
        isRelevant = true;
      } else if (!selectedUser?.members && !groupId) {
        if (
          (sender === currentUser && receiver === chatTarget) ||
          (sender === chatTarget && receiver === currentUser)
        ) {
          isRelevant = true;
        }
      }

      if (selectedUser && isRelevant) {
        console.log("NEW MESSAGE:", msg);

        setMessages((prev) => {
          if (prev.some((m) => m._id === msg._id)) return prev;
          return [...prev, msg];
        });
      }
    };
    socket.on("receiveMessage", handler);

    return () => socket.off("receiveMessage", handler);
  }, [socket, selectedUser, user]);

  /* ================= realtime update ================= */
  useEffect(() => {
    const markIncomingSeen = async () => {
      if (!selectedUser || !user || !socket || messages.length === 0) return;

      const lastMessage = messages[messages.length - 1];
      const sender = String(lastMessage.senderId?._id || lastMessage.senderId);
      const receiver = String(
        lastMessage.receiverId?._id || lastMessage.receiverId,
      );

      if (
        sender === String(selectedUser._id) &&
        receiver === String(user._id) &&
        !lastMessage.seen
      ) {
        try {
          await axios.put("http://localhost:5000/api/messages/seen", {
            senderId: selectedUser._id,
            receiverId: user._id,
          });

          socket.emit("messagesSeen", {
            senderId: selectedUser._id,
            receiverId: user._id,
          });

          setMessages((prev) =>
            prev.map((msg) => {
              const msgSender = String(msg.senderId?._id || msg.senderId);
              const msgReceiver = String(msg.receiverId?._id || msg.receiverId);

              if (
                msgSender === String(selectedUser._id) &&
                msgReceiver === String(user._id)
              ) {
                return { ...msg, seen: true };
              }

              return msg;
            }),
          );
        } catch (error) {
          console.log("Live seen update error:", error);
        }
      }
    };

    markIncomingSeen();
  }, [messages, selectedUser, user, socket]);
  /* ================= MESSAGE SEEN ================= */
  useEffect(() => {
    if (!socket) return;

    socket.on("messagesSeen", ({ senderId, receiverId }) => {
      setMessages((prev) =>
        prev.map((msg) => {
          const sender = String(msg.senderId?._id || msg.senderId);
          const receiver = String(msg.receiverId?._id || msg.receiverId);

          if (sender === senderId && receiver === receiverId) {
            return { ...msg, seen: true };
          }

          return msg;
        }),
      );
    });

    return () => socket.off("messagesSeen");
  }, [socket]);

  /* ================= TYPING INDICATOR ================= */
  useEffect(() => {
    if (!socket) return;

    socket.on("typing", (data) => {
      if (data.senderId === selectedUser?._id) {
        setTypingUser(data.senderName);
      }
    });

    socket.on("stopTyping", (data) => {
      if (data.senderId === selectedUser?._id) {
        setTypingUser(null);
      }
    });

    return () => {
      socket.off("typing");
      socket.off("stopTyping");
    };
  }, [socket, selectedUser]);

  /* ================= SOCKET LISTENER ================= */
  useEffect(() => {
    if (!socket) return;

    socket.on("reactionUpdated", (data) => {
      setMessages((prev) =>
        prev.map((m) => {
          if (m._id === data.messageId) {
            const alreadyReacted = m.reactions?.find(
              (r) => r.userId === data.userId,
            );

            let updated;

            if (alreadyReacted) {
              updated = m.reactions.map((r) =>
                r.userId === data.userId ? { ...r, emoji: data.emoji } : r,
              );
            } else {
              updated = [
                ...(m.reactions || []),
                { userId: data.userId, emoji: data.emoji },
              ];
            }

            return { ...m, reactions: updated };
          }
          return m;
        }),
      );
    });
    return () => socket.off("reactionUpdated");
  }, [socket]);

  useEffect(() => {
    if (!socket) return;

    const handleIncomingCall = (data) => {
      console.log("📞 Incoming Call:", data);

      setIncomingCallUI(true);
      setReceivingCall(true);
      setCaller(data.from);
      setCallerSignal(data.signalData || data.signal);
      setCallType(data.type || "video");
    };

    socket.on("callUser", handleIncomingCall);

    return () => {
      socket.off("callUser", handleIncomingCall);
    };
  }, [socket]);
  /* ================= GROUP CALL LOGIC ================= */
  const joinGroupCall = async (groupId) => {
    try {
      setCallType("video");
      setIsGroupCall(true);
      setCallInterlocutor(groupId);
      const media = await getMedia("video");
      if (!media) return;
      setCallActive(true);
      socket.emit("joinGroupCall", { groupId, userId: user._id });
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    if (!socket || !stream || !isGroupCall) return;

    socket.on("allUsersInGroupCall", (users) => {
      const peersArray = [];
      users.forEach((userID) => {
        const peer = createGroupPeer(userID, socket.id, stream);
        peersRef.current.push({
          peerID: userID,
          peer,
        });
        peersArray.push({ peerID: userID, peer });
      });
      setPeers(peersArray);
    });

    socket.on("userJoinedGroupCallSignal", (payload) => {
      const peer = addGroupPeer(payload.signal, payload.callerId, stream);
      peersRef.current.push({
        peerID: payload.callerId,
        peer,
      });
      setPeers((prev) => [...prev, { peerID: payload.callerId, peer }]);
    });

    socket.on("receivingReturnedGroupSignal", (payload) => {
      const item = peersRef.current.find((p) => p.peerID === payload.id);
      if (item) {
        item.peer.signal(payload.signal);
      }
    });

    socket.on("userLeftGroupCall", (id) => {
      const item = peersRef.current.find((p) => p.peerID === id);
      if (item) item.peer.destroy();
      const peersCopy = peersRef.current.filter((p) => p.peerID !== id);
      peersRef.current = peersCopy;
      setPeers(peersCopy);
    });

    return () => {
      socket.off("allUsersInGroupCall");
      socket.off("userJoinedGroupCallSignal");
      socket.off("receivingReturnedGroupSignal");
      socket.off("userLeftGroupCall");
    };
  }, [socket, stream, isGroupCall]);

  const createGroupPeer = (userToSignal, callerId, stream) => {
    const peer = new Peer({
      initiator: true,
      trickle: false,
      stream,
    });
    peer.on("signal", (signal) => {
      socket.emit("sendGroupSignal", { userToSignal, callerId, signal });
    });
    return peer;
  };

  const addGroupPeer = (incomingSignal, callerId, stream) => {
    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });
    peer.on("signal", (signal) => {
      socket.emit("returnGroupSignal", { signal, callerId });
    });
    peer.signal(incomingSignal);
    return peer;
  };

  /* ================= CALL USER ================= */
  const callUser = async (id, type = "video") => {
    console.log("📤 Calling user ID:", id);

    console.log("👤 Current user:", user?._id);
    console.log("🎯 Selected user:", selectedUser?._id);
    try {
      setCallType(type);
      setCallInterlocutor(id);
      const media = await getMedia(type);
      if (!media) return;
      setCallActive(true);

      const peer = new Peer({
        initiator: true,
        trickle: false,
        stream: media,
      });

      peer.on("signal", (data) => {
        socket.emit("callUser", {
          userToCall: id,
          signalData: data,
          from: user._id,
          type,
        });
      });

      peer.on("stream", (currentStream) => {
        console.log("🎥 Remote stream received");

        if (userVideo.current) {
          userVideo.current.srcObject = currentStream;
          userVideo.current.play().catch(() => {});
        }
      });

      connectionRef.current = peer;
    } catch (err) {
      console.log("CALL ERROR:", err);
    }
  };
  /* ================= ANSWER CALL ================= */
  const answerCall = async () => {
    setIncomingCallUI(false);
    setReceivingCall(false);
    setCallActive(true);
    setCallInterlocutor(caller);
    setCallStartTime(Date.now());

    const stream = await getMedia(callType);

    const peer = new Peer({
      initiator: false,
      trickle: false,
      stream,
    });

    peer.on("signal", (data) => {
      socket.emit("answerCall", {
        signal: data,
        to: caller,
      });
    });

    peer.on("stream", (currentStream) => {
      if (userVideo.current) {
        userVideo.current.srcObject = currentStream;
      }
    });

    peer.signal(callerSignal);
  };

  const sendSystemMessage = async (sysText, receiverId) => {
    try {
      if (!user || !receiverId) return;
      const formData = new FormData();
      formData.append("senderId", user._id);
      formData.append("receiverId", receiverId);
      formData.append("text", sysText);

      const res = await axios.post(
        "http://localhost:5000/api/messages",
        formData,
      );
      const newMessage = res.data.message || res.data;
      setMessages((prev) => [...prev, newMessage]);
      if (socket) socket.emit("sendMessage", newMessage);
    } catch (err) {
      console.error("Sys msg error:", err);
    }
  };

  /* ================= END CALL ================= */
  const endCall = (remote = false) => {
    connectionRef.current?.destroy();

    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
    }

    if (myVideo.current) myVideo.current.srcObject = null;
    if (userVideo.current) userVideo.current.srcObject = null;

    if (isGroupCall) {
      socket.emit("leaveGroupCall", { groupId: callInterlocutor });
      peersRef.current.forEach((item) => item.peer.destroy());
      peersRef.current = [];
      setPeers([]);
      setIsGroupCall(false);
    } else if (remote !== true && callInterlocutor) {
      socket.emit("endCall", { to: callInterlocutor });

      let sysText = "📞 Video Call Ended";
      if (callStartTime) {
        const durationSecs = Math.floor((Date.now() - callStartTime) / 1000);
        const mins = Math.floor(durationSecs / 60);
        const secs = durationSecs % 60;
        sysText = `📞 Call ended • ${mins}:${secs < 10 ? "0" : ""}${secs}`;
      }
      sendSystemMessage(sysText, callInterlocutor);
    }

    setCallActive(false);
    setReceivingCall(false);
    setIncomingCallUI(false);
    setIsFullScreen(false);
    setCallAccepted(false);
    setCallInterlocutor(null);
    setStream(null);
    setCallStartTime(null);
  };
  /* ================= MUTE / CAMERA CONTROL ================= */
  const toggleMute = () => {
    if (stream?.getAudioTracks()[0]) {
      const track = stream.getAudioTracks()[0];

      track.enabled = !track.enabled;
      setIsMuted(!track.enabled);
    }
  };

  const toggleCamera = () => {
    if (stream?.getVideoTracks()[0]) {
      const track = stream.getVideoTracks()[0];

      track.enabled = !track.enabled;
      setIsCameraOff(!track.enabled);
    }
  };

  /* ================= callAccepted LISTENER ================= */
  useEffect(() => {
    if (!socket) return;

    const handleCallAccepted = (signal) => {
      console.log("✅ Call Accepted");

      setCallAccepted(true);
      setCallActive(true);
      setCallStartTime(Date.now());

      if (connectionRef.current) {
        connectionRef.current.signal(signal);
      }
    };

    const handleEndCall = () => {
      console.log("☎️ Remote ended call");
      endCall(true);
    };

    socket.on("callAccepted", handleCallAccepted);
    socket.on("endCall", handleEndCall);

    return () => {
      socket.off("callAccepted", handleCallAccepted);
      socket.off("endCall", handleEndCall);
    };
  }, [socket, stream, callInterlocutor, callStartTime, user]);
  /* ================= AUTO SCROLL ================= */
  useEffect(() => {
    if (isInitialLoad) {
      setIsInitialLoad(false);
      return;
    }

    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  /* ========= down ero for auto scroll ========= */
  useEffect(() => {
    const container = chatContainerRef.current;

    const handleScroll = () => {
      const isNearBottom =
        container.scrollHeight - container.scrollTop - container.clientHeight <
        100;

      setShowScrollBtn(!isNearBottom);
    };

    container.addEventListener("scroll", handleScroll);

    return () => container.removeEventListener("scroll", handleScroll);
  }, []);

  /* ================= SEND MESSAGE ================= */
  const sendMessage = async () => {
    try {
      if (!user || !selectedUser) return;

      const trimmedText = text.trim();

      if (!trimmedText && !imageFile && files.length === 0) return;

      const formData = new FormData();
      formData.append("senderId", user._id);

      if (selectedUser.members) {
        formData.append("groupId", selectedUser._id);
      } else {
        formData.append("receiverId", selectedUser._id);
      }

      formData.append("text", trimmedText);

      if (imageFile) {
        formData.append("files", imageFile);
      }

      files.forEach((file) => {
        if (file !== imageFile) {
          formData.append("files", file);
        }
      });

      setSending(true);

      const res = await axios.post(
        "http://localhost:5000/api/messages",
        formData,
      );

      const newMessage = res.data.message || res.data;

      setMessages((prev) => [...prev, newMessage]);
      socket.emit("sendMessage", newMessage);

      setText("");
      setImageFile(null);
      setImagePreview(null);
      setFiles([]);
    } catch (err) {
      console.log("ERROR:", err.response || err.message);
      alert("Failed to send message ❌");
    } finally {
      setSending(false);
    }
  };
  /* ================= LOGOUT ================= */
  const logout = () => {
    sessionStorage.removeItem("user");
    sessionStorage.removeItem("token");
    navigate("/");
  };
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="d-flex">
      {viewImage && (
        <div
          onClick={() => setViewImage(null)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.9)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
          }}
        >
          <img
            src={viewImage}
            style={{
              maxWidth: "90%",
              maxHeight: "90%",
              borderRadius: "10px",
            }}
          />
        </div>
      )}
      {/* ================= SIDEBAR ================= */}
      <div
        className="border-end bg-white vh-100"
        style={{ width: "320px", display: "flex", flexDirection: "column" }}
      >
        {/* User Header */}
        <div className="d-flex align-items-center justify-content-between p-3 border-bottom">
          <div className="d-flex align-items-center">
            <img
              src={
                user?.image || `https://ui-avatars.com/api/?name=${user?.name}`
              }
              width="40"
              height="40"
              className="rounded-circle me-2"
            />
            <strong>{user?.name}</strong>
          </div>

          <div>
            {/* CREATE GROUP BUTTON */}
            <button
              onClick={() => setShowCreateGroup(true)}
              className="btn btn-light me-1"
              title="Create Group"
            >
              ➕
            </button>
            {/*  PROFILE BUTTON */}
            <button
              onClick={() => navigate("/profile")}
              className="btn btn-light me-1"
              title="Profile"
            >
              👤
            </button>

            {/* LOGOUT */}
            <button onClick={logout} className="btn btn-light rounded-circle">
              🚪
            </button>
          </div>
        </div>

        {/* Users & Groups List */}
        <div style={{ overflowY: "auto", flexGrow: 1 }}>
          {groups.length > 0 && (
            <div className="p-2 bg-light fw-bold text-muted small">Groups</div>
          )}
          {groups.map((g) => (
            <div
              key={g._id}
              onClick={() => setSelectedUser(g)}
              className={`d-flex align-items-center p-3 border-bottom ${
                selectedUser?._id === g._id ? "bg-light" : ""
              }`}
              style={{ cursor: "pointer" }}
            >
              <div className="position-relative me-3">
                <img
                  src={`https://ui-avatars.com/api/?name=${g.name}&background=1472FF&color=fff`}
                  width="40"
                  height="40"
                  className="rounded-circle"
                />
              </div>
              <div>
                <div className="fw-bold">{g.name}</div>
                <small style={{ color: "#777" }}>Group Chat</small>
              </div>
            </div>
          ))}

          <div className="p-2 bg-light fw-bold text-muted small">
            Direct Messages
          </div>
          {users.map((u) => (
            <div
              key={u._id}
              onClick={() => setSelectedUser(u)}
              className={`d-flex align-items-center p-3 border-bottom ${
                selectedUser?._id === u._id ? "bg-light" : ""
              }`}
              style={{ cursor: "pointer" }}
            >
              <div className="position-relative me-3">
                <img
                  src={`https://ui-avatars.com/api/?name=${u.name}&background=25D366&color=fff`}
                  width="40"
                  height="40"
                  className="rounded-circle"
                />

                {onlineUsers.includes(String(u._id)) && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: 0,
                      right: 0,
                      width: "10px",
                      height: "10px",
                      background: "#25D366",
                      borderRadius: "50%",
                      border: "2px solid white",
                    }}
                  />
                )}
              </div>

              <div>
                <div>
                  <div className="fw-bold">{u.name}</div>
                  <small style={{ color: "#777" }}>
                    {u.lastMessage || "Start chatting"}
                  </small>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CREATE GROUP MODAL */}
      {showCreateGroup && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.5)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <div
            className="bg-white p-4 rounded shadow-lg"
            style={{
              width: "400px",
              maxHeight: "80vh",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <h4 className="mb-3">Create New Group</h4>
            <input
              type="text"
              className="form-control mb-3"
              placeholder="Group Name"
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
            />

            <div className="fw-bold mb-2">Select Members:</div>
            <div
              style={{
                overflowY: "auto",
                flexGrow: 1,
                border: "1px solid #ccc",
                padding: "10px",
                borderRadius: "5px",
                marginBottom: "15px",
              }}
            >
              {users.map((u) => (
                <div key={u._id} className="d-flex align-items-center mb-2">
                  <input
                    type="checkbox"
                    id={`chk-${u._id}`}
                    className="me-2"
                    checked={selectedMembers.includes(u._id)}
                    onChange={(e) => {
                      if (e.target.checked)
                        setSelectedMembers((prev) => [...prev, u._id]);
                      else
                        setSelectedMembers((prev) =>
                          prev.filter((id) => id !== u._id),
                        );
                    }}
                  />
                  <label htmlFor={`chk-${u._id}`}>{u.name}</label>
                </div>
              ))}
            </div>

            <div className="d-flex justify-content-end gap-2">
              <button
                className="btn btn-secondary"
                onClick={() => {
                  setShowCreateGroup(false);
                  setSelectedMembers([]);
                  setGroupName("");
                }}
              >
                Cancel
              </button>
              <button
                className="btn btn-success"
                onClick={async () => {
                  if (!groupName || selectedMembers.length === 0)
                    return alert("Enter a name and select at least 1 member.");
                  try {
                    const res = await axios.post(
                      "http://localhost:5000/api/groups/create",
                      {
                        name: groupName,
                        members: selectedMembers,
                        admin: user._id,
                      },
                    );
                    setGroups([res.data.group, ...groups]);
                    if (socket) socket.emit("joinNewGroup", res.data.group._id);
                    setShowCreateGroup(false);
                    setGroupName("");
                    setSelectedMembers([]);
                  } catch (err) {
                    console.log(err);
                    alert("Failed to create group");
                  }
                }}
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= CHAT AREA ================= */}
      <div className="flex-grow-1 d-flex flex-column vh-100">
        {/* Chat Header */}
        <div className="border-bottom p-3 bg-light d-flex justify-content-between">
          <div className="d-flex align-items-center">
            {typingUser && (
              <div style={{ fontSize: "12px", color: "#25D366" }}>
                Typing...
              </div>
            )}
            {selectedUser && (
              <>
                <img
                  src={
                    selectedUser.image
                      ? `http://localhost:5000/uploads/${selectedUser.image}`
                      : `https://ui-avatars.com/api/?name=${selectedUser.name}&background=25D366&color=fff`
                  }
                  width="40"
                  height="40"
                  className="rounded-circle me-2"
                  style={{ objectFit: "cover" }}
                />

                <div>
                  <strong>{selectedUser.name}</strong>

                  <div style={{ fontSize: "12px", color: "#777" }}>
                    {onlineUsers.includes(String(selectedUser._id))
                      ? "Online"
                      : "Offline"}
                  </div>
                </div>
              </>
            )}
          </div>{" "}
          {selectedUser && !selectedUser.members && (
            <div className="d-flex align-items-center gap-2">
              <button
                className="btn call-btn border-0 rounded-circle"
                style={{ fontSize: "1.2rem", padding: "8px" }}
                onClick={() =>
                  selectedUser && callUser(selectedUser._id, "video")
                }
              >
                🎥
              </button>
              <button
                className="btn call-btn border-0 rounded-circle"
                style={{ fontSize: "1.2rem", padding: "8px" }}
                onClick={() =>
                  selectedUser && callUser(selectedUser._id, "audio")
                }
              >
                📞
              </button>
            </div>
          )}
          {selectedUser && selectedUser.members && (
            <div className="d-flex align-items-center gap-2">
              <button
                className="btn btn-outline-success border-2 rounded-pill px-3"
                style={{ fontWeight: "bold" }}
                onClick={() => joinGroupCall(selectedUser._id)}
              >
                🎥 Join Video Call
              </button>
            </div>
          )}
        </div>

        {/* Messages */}
        <div
          ref={chatContainerRef}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onContextMenu={(e) => {
            e.preventDefault();
            setMenuPosition({ x: e.pageX, y: e.pageY });
          }}
          className="flex-grow-1 p-3 position-relative"
          style={{
            overflowY: "auto",
            background: "#f0f2f5",
          }}
        >
          {Array.isArray(messages) &&
            messages.map((msg) => {
              const sender = String(msg.senderId?._id || msg.senderId);
              const isMe = sender === String(user?._id);

              return (
                <div
                  key={msg._id}
                  className={`d-flex mb-3 ${isMe ? "justify-content-end" : ""}`}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    setSelectedMsg(msg);
                    setMenuPosition({ x: e.pageX, y: e.pageY });
                  }}
                >
                  <div
                    style={{
                      background: isMe ? "#4dda4d" : "#fff",
                      color: isMe ? "#fff" : "#000",
                      padding: "8px 14px",
                      borderRadius: "18px",
                      maxWidth: "60%",
                      wordBreak: "break-word",
                      boxShadow: "0 1px 2px rgba(0,0,0,0.1)",
                    }}
                  >
                    <div>
                      {selectedUser?.members && !isMe && msg.senderId?.name && (
                        <div
                          style={{
                            fontSize: "12px",
                            fontWeight: "bold",
                            marginBottom: "4px",
                            color: `hsl(${(msg.senderId.name.length * 45 + msg.senderId.name.charCodeAt(0) * 10) % 360}, 70%, 35%)`,
                          }}
                        >
                          ~ {msg.senderId.name}
                        </div>
                      )}
                      <div>
                        {msg.replyTo && (
                          <div
                            style={{
                              background: isMe ? "#eff0e7" : "#f1f0f0",
                              padding: "6px 8px",
                              borderLeft: "3px solid #25D366",
                              borderRadius: "8px",
                              marginBottom: "5px",
                              maxWidth: "100%",
                            }}
                          >
                            <div
                              style={{
                                fontSize: "11px",
                                fontWeight: "600",
                                color: "#555",
                              }}
                            >
                              Reply
                            </div>

                            <div
                              style={{
                                fontSize: "13px",
                                color: "#333",
                                overflow: "hidden",
                                textOverflow: "ellipsis",
                                whiteSpace: "nowrap",
                              }}
                            >
                              {msg.replyText
                                ? msg.replyText.match(/\.(jpg|jpeg|png|gif)$/i)
                                  ? "📷 Photo"
                                  : msg.replyText.match(
                                        /\.(pdf|doc|docx|zip)$/i,
                                      )
                                    ? "📄 Document"
                                    : msg.replyText
                                : "Message"}{" "}
                            </div>
                          </div>
                        )}
                        {msg.text && <div>{msg.text}</div>}
                        {msg.reactions && msg.reactions.length > 0 && (
                          <div style={{ marginTop: "5px" }}>
                            {msg.reactions.map((r, i) => (
                              <span key={i} style={{ marginRight: "5px" }}>
                                {r.emoji}
                              </span>
                            ))}
                          </div>
                        )}
                        {Array.isArray(msg.files) && msg.files.length > 0 && (
                          <div style={{ marginTop: "6px" }}>
                            {msg.files.map((file, i) => (
                              <div key={i}>
                                {file.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                  <img
                                    src={`http://localhost:5000/uploads/${file}`}
                                    style={{
                                      maxWidth: "220px",
                                      borderRadius: "10px",
                                      marginBottom: "5px",
                                      cursor: "pointer",
                                    }}
                                    onClick={() =>
                                      setViewImage(
                                        `http://localhost:5000/uploads/${file}`,
                                      )
                                    }
                                  />
                                ) : (
                                  <a
                                    href={`http://localhost:5000/uploads/${file}`}
                                    target="_blank"
                                    rel="noreferrer"
                                  >
                                    📄 {file}
                                  </a>
                                )}
                              </div>
                            ))}
                          </div>
                        )}

                        <div
                          style={{
                            fontSize: "11px",
                            display: "flex",
                            justifyContent: "flex-end",
                            gap: "5px",
                            marginTop: "3px",
                          }}
                        >
                          <span>
                            {msg.createdAt &&
                              new Date(msg.createdAt).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                          </span>

                          {isMe && (
                            <span
                              style={{ color: msg.seen ? "#2196f3" : "#999" }}
                            >
                              {msg.seen ? "✔✔" : "✔"}
                            </span>
                          )}
                        </div>
                      </div>
                      <small
                        style={{
                          fontSize: "10px",
                          opacity: 0.7,
                          display: "block",
                          textAlign: "right",
                          marginTop: "2px",
                        }}
                      ></small>
                    </div>{" "}
                  </div>
                  {selectedMsg && menuPosition && (
                    <div
                      className="menu-box"
                      style={{
                        position: "fixed",
                        top: Math.min(menuPosition.y, window.innerHeight - 200),
                        left: Math.min(menuPosition.x, window.innerWidth - 160),
                        background: "#fff",
                        borderRadius: "12px",
                        boxShadow: "0 8px 25px rgba(0,0,0,0.2)",
                        padding: "8px 0",
                        zIndex: 9999,
                        minWidth: "150px",
                        fontSize: "14px",
                      }}
                    >
                      <div
                        className="menu-item"
                        onClick={() => {
                          setReplyMsg(selectedMsg);
                          setSelectedMsg(null);
                        }}
                      >
                        ↩ Reply
                      </div>

                      <div
                        className="menu-item"
                        onClick={() => {
                          setMessages((prev) =>
                            prev.map((m) => {
                              if (m._id === selectedMsg._id) {
                                const alreadyReacted = m.reactions?.find(
                                  (r) => r.userId === user._id,
                                );

                                let newReactions;

                                if (alreadyReacted) {
                                  newReactions = m.reactions.map((r) =>
                                    r.userId === user._id
                                      ? { ...r, emoji: "👍" }
                                      : r,
                                  );
                                } else {
                                  newReactions = [
                                    ...(m.reactions || []),
                                    { userId: user._id, emoji: "👍" },
                                  ];
                                }

                                return { ...m, reactions: newReactions };
                              }
                              return m;
                            }),
                          );

                          socket.emit("reaction", {
                            messageId: selectedMsg._id,
                            userId: user._id,
                            emoji: "👍",
                            receiverId: selectedUser._id,
                          });

                          setSelectedMsg(null);
                        }}
                      >
                        👍 React
                      </div>

                      <div
                        className="menu-item"
                        onClick={() => {
                          if (
                            selectedMsg.files &&
                            selectedMsg.files.length > 0
                          ) {
                            setViewImage(
                              `http://localhost:5000/uploads/${selectedMsg.files[0]}`,
                            );
                          }
                          setSelectedMsg(null);
                        }}
                      >
                        👁 View
                      </div>

                      {selectedMsg.files && selectedMsg.files.length > 0 && (
                        <a
                          href={`http://localhost:5000/uploads/${selectedMsg.files[0]}`}
                          download
                          className="menu-item"
                          style={{ textDecoration: "none", color: "black" }}
                        >
                          💾 Save
                        </a>
                      )}

                      <div
                        className="menu-item text-danger"
                        onClick={() => {
                          setSelectedMsg(null);
                          setMenuPosition(null);
                        }}
                      >
                        ❌ Close
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

          <div ref={messagesEndRef} />
        </div>

        {/* Message Input */}
        {cameraOpen && (
          <div
            style={{
              padding: "10px",
              background: "#111",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
            }}
          >
            <video
              ref={videoRef}
              autoPlay
              style={{
                width: "100%",
                maxHeight: "300px",
                objectFit: "cover",
                borderRadius: "10px",
              }}
            />

            <button onClick={capturePhoto} className="btn btn-success mt-2">
              📸 Capture
            </button>
          </div>
        )}

        <div style={{ position: "relative" }}>
          {showMenu && (
            <div className="menu-box" onClick={(e) => e.stopPropagation()}>
              {/* DOCUMENT */}
              <label className="menu-item">
                📄 Document
                <input
                  type="file"
                  hidden
                  onChange={(e) => {
                    const selected = e.target.files[0];
                    if (selected) {
                      setFiles((prev) => [...prev, selected]);
                    }
                    e.target.value = null;
                    setShowMenu(false);
                  }}
                />
              </label>

              {/* CAMERA */}
              <div
                className="menu-item"
                onClick={() => {
                  openCamera();
                  setShowMenu(false);
                }}
              >
                📸 Camera
              </div>

              {/* PHOTO */}
              <label className="menu-item">
                🖼 Photo
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handleImageSelect}
                />
              </label>
            </div>
          )}

          {(imagePreview || files.length > 0) && (
            <div className="preview-container">
              {/* IMAGE */}
              {imagePreview && (
                <div className="preview-item">
                  <img src={imagePreview} alt="preview" />

                  <button onClick={cancelImage} className="remove-btn">
                    ✕
                  </button>
                </div>
              )}

              {/* FILE */}
              {files.map((file, index) => (
                <div key={index} className="preview-item file-item">
                  <div className="file-content">
                    📄
                    <p className="file-title">{file.name}</p>
                  </div>

                  <button
                    onClick={() =>
                      setFiles((prev) => prev.filter((_, i) => i !== index))
                    }
                    className="remove-btn"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}

          {/*  EMOJI */}
          {showEmoji && (
            <div className="emoji-box" onClick={(e) => e.stopPropagation()}>
              <EmojiPicker
                theme="dark"
                onEmojiClick={(emoji) => setText((prev) => prev + emoji.emoji)}
              />
            </div>
          )}

          <div className="input-bar">
            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowMenu(!showMenu);
                setShowEmoji(false);
              }}
            >
              +
            </button>

            <button
              className="icon-btn"
              onClick={(e) => {
                e.stopPropagation();
                setShowEmoji(!showEmoji);
                setShowMenu(false);
              }}
            >
              😊
            </button>

            {/* INPUT */}
            <input
              value={text}
              onChange={(e) => {
                setText(e.target.value);

                if (socket && selectedUser) {
                  socket.emit("typing", {
                    senderId: user._id,
                    receiverId: selectedUser._id,
                    senderName: user.name,
                  });

                  clearTimeout(window.typingTimeout);

                  window.typingTimeout = setTimeout(() => {
                    socket.emit("stopTyping", {
                      senderId: user._id,
                      receiverId: selectedUser._id,
                    });
                  }, 1000);
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();

                  if (text.trim() || imagePreview || files.length > 0) {
                    sendMessage();
                  }
                }
              }}
              placeholder="Type a message"
              className="chat-input"
            />

            {/* SEND */}
            <button
              onClick={sendMessage}
              className="send-btn"
              disabled={sending}
            >
              ➤
            </button>
          </div>
        </div>

        {showScrollBtn && (
          <button
            onClick={scrollToBottom}
            style={{
              position: "absolute",
              bottom: "80px",
              left: "60%",
              transform: "translateX(-50%)",
              padding: "10px 18px",
              borderRadius: "25px",
              border: "none",
              background: "#5ada92",
              color: "white",
              fontWeight: "600",
              fontSize: "14px",
              display: "flex",
              alignItems: "center",
              gap: "6px",
              boxShadow: "0 4px 12px rgba(0,0,0,0.25)",
              cursor: "pointer",
              transition: "all 0.2s ease",
            }}
            onMouseOver={(e) =>
              (e.currentTarget.style.transform = "translateX(-50%) scale(1.05)")
            }
            onMouseOut={(e) =>
              (e.currentTarget.style.transform = "translateX(-50%) scale(1)")
            }
          >
            ⬇ New Messages
          </button>
        )}
      </div>

      {callActive && (
        <div
          onMouseDown={!isFullScreen ? handleMouseDown : undefined}
          style={
            isFullScreen
              ? {
                  position: "fixed",
                  top: 0,
                  left: 0,
                  width: "100vw",
                  height: "100vh",
                  background: "#000",
                  zIndex: 99999,
                  overflow: "hidden",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "center",
                  alignItems: "center",
                }
              : {
                  position: "fixed",
                  top: position.y,
                  left: position.x,
                  width: "300px",
                  height: "200px",
                  background: "#000",
                  borderRadius: "12px",
                  zIndex: 9999,
                  overflow: "hidden",
                  cursor: "move",
                  boxShadow: "0 10px 30px rgba(0,0,0,0.5)",
                  transition: dragRef.current ? "none" : "0.2s",
                  backdropFilter: "blur(10px)",
                  border: "1px solid rgba(255,255,255,0.1)",
                }
          }
        >
          {isGroupCall ? (
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "grid",
                gridTemplateColumns: peers.length >= 1 ? "1fr 1fr" : "1fr",
                gridTemplateRows: peers.length > 2 ? "1fr 1fr" : "1fr",
                gridGap: "10px",
                padding: "10px",
                paddingBottom: "70px",
              }}
            >
              <video
                ref={myVideo}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  borderRadius: "12px",
                  boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
                }}
              />
              {peers.map((peerObj) => (
                <PeerVideo key={peerObj.peerID} peer={peerObj.peer} />
              ))}
            </div>
          ) : (
            <>
              <video
                ref={myVideo}
                autoPlay
                playsInline
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
              <video
                ref={userVideo}
                autoPlay
                playsInline
                style={
                  isFullScreen
                    ? {
                        width: "200px",
                        height: "150px",
                        position: "absolute",
                        bottom: "20px",
                        right: "20px",
                        borderRadius: "12px",
                        boxShadow: "0 5px 15px rgba(0,0,0,0.3)",
                      }
                    : {
                        width: "100px",
                        height: "80px",
                        position: "absolute",
                        bottom: "10px",
                        right: "10px",
                        borderRadius: "8px",
                      }
                }
              />
            </>
          )}

          <div className="call-controls">
            <button onClick={toggleMute}>{isMuted ? "🔇" : "🎤"}</button>

            {callType === "video" && (
              <button onClick={toggleCamera}>
                {isCameraOff ? "📷❌" : "📷"}
              </button>
            )}

            <button
              onClick={() => setIsFullScreen(!isFullScreen)}
              style={{ fontSize: "1.2rem" }}
            >
              {isFullScreen ? "🗗" : "⛶"}
            </button>

            <button onClick={() => endCall(false)} className="end-btn">
              ❌
            </button>
          </div>
        </div>
      )}

      {incomingCallUI && (
        <div
          style={{
            position: "fixed",
            top: "20px",
            right: "20px",
            background: "#1e1e1e",
            color: "white",
            padding: "15px",
            borderRadius: "10px",
            zIndex: 9999,
            width: "250px",
          }}
        >
          <h4>📞 Incoming {callType} Call</h4>

          <div style={{ display: "flex", gap: "10px" }}>
            <button
              onClick={answerCall}
              style={{ background: "#25D366", color: "#fff", flex: 1 }}
            >
              Accept
            </button>

            <button
              onClick={() => {
                setIncomingCallUI(false);
                setReceivingCall(false);
              }}
              style={{ background: "red", color: "#fff", flex: 1 }}
            >
              Reject
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
