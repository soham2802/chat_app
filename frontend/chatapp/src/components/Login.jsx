import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import "./Auth.css";

export default function Login() {
  const navigate = useNavigate();
  const [isLogin, setIsLogin] = useState(true);
  const [errorDesc, setErrorDesc] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  // Auto-Login: Check if already logged in when component mounts
  useEffect(() => {
    const token = sessionStorage.getItem("token");
    const user = sessionStorage.getItem("user");
    if (token && user) {
      navigate("/home");
    }
  }, [navigate]);

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setErrorDesc("");
    setForm({ ...form, password: "" }); // Reset password on change
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorDesc("");

    if (!form.email || !form.password) {
      setErrorDesc("Please enter email and password");
      return;
    }

    if (!isLogin && !form.name) {
      setErrorDesc("Please enter a name to sign up");
      return;
    }

    try {
      const endpoint = isLogin
        ? "http://localhost:5000/api/auth/login"
        : "http://localhost:5000/api/auth/signup";

      const payload = isLogin
        ? { email: form.email, password: form.password }
        : form;

      const res = await axios.post(endpoint, payload);

      if (res.data.success) {
        sessionStorage.setItem("user", JSON.stringify(res.data.user));
        sessionStorage.setItem("token", res.data.token);
        navigate("/home");
      } else {
        setErrorDesc(res.data.message || "Authentication failed");
      }
    } catch (error) {
      console.log(error);
      setErrorDesc("Server connection error");
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Welcome Back</h2>
          <p>Sign in to start messaging</p>
        </div>

        <div className="auth-toggle">
          <div
            className="toggle-slider"
            style={{ transform: `translateX(${isLogin ? "0%" : "100%"})` }}
          />
          <button
            className={`toggle-btn ${isLogin ? "active" : ""}`}
            onClick={() => {
              if (!isLogin) toggleMode();
            }}
          >
            Sign In
          </button>
          <button
            className={`toggle-btn ${!isLogin ? "active" : ""}`}
            onClick={() => {
              if (isLogin) toggleMode();
            }}
          >
            Sign Up
          </button>
        </div>

        {errorDesc && <div className="error-message">{errorDesc}</div>}

        <form onSubmit={handleSubmit}>
          {!isLogin && (
            <div className="form-group">
              <input
                name="name"
                className="form-input"
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
          )}
          <div className="form-group">
            <input
              name="email"
              type="email"
              className="form-input"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>

          <div className="form-group">
            <input
              type="password"
              autoComplete={isLogin ? "current-password" : "new-password"}
              className="form-input"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </div>

          <button type="submit" className="auth-submit-btn">
            {isLogin ? "Sign In" : "Create Account"}
          </button>
        </form>

        <p className="auth-footer">
          Powered by NexaChat &copy; {new Date().getFullYear()}
        </p>
      </div>
    </div>
  );
}
