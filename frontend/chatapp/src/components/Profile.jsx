import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";

export default function Profile() {
  const navigate = useNavigate();

  const fileInputRef = useRef();

  const storedUser = JSON.parse(sessionStorage.getItem("user")) || {};

  const [name, setName] = useState(storedUser.name || "");
  const [about, setAbout] = useState(
    storedUser.about || "Hey there! I am using Chat App.",
  );
  const [image, setImage] = useState(storedUser.image || null);

  const [showToast, setShowToast] = useState(false);
  const [showOptions, setShowOptions] = useState(false);

  /* ================= HANDLE IMAGE ================= */
  const handleFile = (file) => {
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setImage(reader.result);
      setShowOptions(false);
    };
    reader.readAsDataURL(file);
  };

  const handleGallery = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const handleCamera = (e) => {
    const file = e.target.files[0];
    handleFile(file);
  };

  const removeImage = () => {
    setImage(null);
    setShowOptions(false);
  };

  /* ================= SAVE ================= */
  const handleSave = () => {
    const updatedUser = {
      ...storedUser,
      name,
      about,
      image,
    };

    sessionStorage.setItem("user", JSON.stringify(updatedUser));

    setShowToast(true);
    setTimeout(() => setShowToast(false), 2000);
  };

  return (
    <div style={{ background: "#f0f2f5", minHeight: "100vh" }}>
      {/* HEADER */}
      <div
        style={{
          background: "#008069",
          color: "#fff",
          padding: "12px 15px",
          display: "flex",
          alignItems: "center",
        }}
      >
        <button
          onClick={() => navigate("/home")}
          style={{
            background: "transparent",
            border: "none",
            color: "#fff",
            fontSize: "18px",
            marginRight: "10px",
          }}
        >
          ←
        </button>
        <span style={{ fontWeight: "600" }}>Profile</span>
      </div>

      {/* PROFILE IMAGE */}
      <div className="text-center mt-4">
        <div style={{ position: "relative", display: "inline-block" }}>
          <img
            src={
              image ||
              `https://ui-avatars.com/api/?name=${name}&background=25D366&color=fff`
            }
            style={{
              width: "120px",
              height: "120px",
              borderRadius: "50%",
              objectFit: "cover",
            }}
          />

          {/* CAMERA BUTTON */}
          <div
            onClick={() => setShowOptions(true)}
            style={{
              position: "absolute",
              bottom: "5px",
              right: "5px",
              background: "#25D366",
              width: "35px",
              height: "35px",
              borderRadius: "50%",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              cursor: "pointer",
            }}
          >
            📷
          </div>
        </div>
      </div>

      {/* ================= OPTIONS MODAL ================= */}
      {showOptions && (
        <div
          onClick={() => setShowOptions(false)}
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: "rgba(0,0,0,0.5)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              padding: "20px",
              borderRadius: "12px",
              width: "250px",
              textAlign: "center",
            }}
          >
            <h6 className="mb-3">Profile Photo</h6>

            {/* CAMERA */}
            <label className="btn btn-light w-100 mb-2">
              📸 Camera
              <input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleCamera}
                hidden
              />
            </label>

            {/* GALLERY */}
            <label className="btn btn-light w-100 mb-2">
              🖼️ Choose from Gallery
              <input
                type="file"
                accept="image/*"
                onChange={handleGallery}
                hidden
              />
            </label>

            {/* REMOVE */}
            {image && (
              <button
                onClick={removeImage}
                className="btn btn-danger w-100 mb-2"
              >
                ❌ Remove Photo
              </button>
            )}

            <button
              onClick={() => setShowOptions(false)}
              className="btn btn-secondary w-100"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* INFO */}
      <div className="bg-white mt-4 p-3">
        <div className="mb-3">
          <label className="text-muted">Your name</label>
          <input
            className="form-control"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div>
          <label className="text-muted">About</label>
          <input
            className="form-control"
            value={about}
            onChange={(e) => setAbout(e.target.value)}
          />
        </div>
      </div>

      {/* SAVE */}
      <div className="p-3">
        <button
          onClick={handleSave}
          className="btn w-100"
          style={{
            background: "#25D366",
            color: "#fff",
            borderRadius: "25px",
          }}
        >
          Save Changes
        </button>
      </div>

      {/* TOAST */}
      {showToast && (
        <div
          style={{
            position: "fixed",
            bottom: "20px",
            left: "50%",
            transform: "translateX(-50%)",
            background: "#323232",
            color: "#fff",
            padding: "10px 20px",
            borderRadius: "20px",
          }}
        >
          ✅ Profile Updated
        </div>
      )}
    </div>
  );
}