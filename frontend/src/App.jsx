import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "./api";
import Layout from "./components/Layout";
import AdminDashboard from "./pages/AdminDashboard";
import DoctorDashboard from "./pages/DoctorDashboard";
import PatientDashboard from "./pages/PatientDashboard";


const initialLogin = {
  username: "",
  password: "",
};


function LoginScreen({ onLogin, error }) {
  const [credentials, setCredentials] = useState(initialLogin);

  const submit = async (event) => {
    event.preventDefault();
    await onLogin(credentials);
  };

  return (
    <div className="hero-shell">
      <section className="hero-panel">
        <p className="eyebrow">National Health Grid</p>
        <h1>Smart Healthcare History & Disease Surveillance System</h1>
        <p className="hero-copy">
          Centralized patient history, QR health cards, emergency access, and live outbreak analytics in one operational dashboard.
        </p>
        <div className="hero-metrics">
          <div>
            <strong>3</strong>
            <span>Role-aware workspaces</span>
          </div>
          <div>
            <strong>1 scan</strong>
            <span>Emergency critical data access</span>
          </div>
          <div>
            <strong>Live</strong>
            <span>Disease trend monitoring</span>
          </div>
        </div>
      </section>

      <section className="auth-panel card">
        <h2>Sign In</h2>
        <p className="muted">Use a role-specific account to enter the system.</p>
        <form className="stack-form" onSubmit={submit}>
          <label>
            Username
            <input
              value={credentials.username}
              onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))}
              placeholder="doctor.mumbai"
            />
          </label>
          <label>
            Password
            <input
              type="password"
              value={credentials.password}
              onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))}
              placeholder="At least 8 characters"
            />
          </label>
          <button type="submit">Open Dashboard</button>
          {error ? <p className="error-text">{error}</p> : null}
        </form>
      </section>
    </div>
  );
}


function LandingRedirect({ role }) {
  if (role === "admin") {
    return <Navigate to="/admin" replace />;
  }
  if (role === "doctor") {
    return <Navigate to="/doctor" replace />;
  }
  if (role === "patient") {
    return <Navigate to="/patient" replace />;
  }
  return <Navigate to="/" replace />;
}


function RequireAuth({ user, children }) {
  const location = useLocation();
  if (!user) {
    return <Navigate to="/" replace state={{ from: location }} />;
  }
  return children;
}


export default function App() {
  const [profile, setProfile] = useState(null);
  const [authError, setAuthError] = useState("");
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const initialize = async () => {
      const token = localStorage.getItem("healthcare_token");
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const currentProfile = await api.getProfile();
        setProfile(currentProfile);
      } catch {
        localStorage.removeItem("healthcare_token");
      } finally {
        setLoading(false);
      }
    };

    initialize();
  }, []);

  const handleLogin = async (credentials) => {
    setAuthError("");
    try {
      const result = await api.login(credentials);
      localStorage.setItem("healthcare_token", result.token);
      const currentProfile = await api.getProfile();
      setProfile(currentProfile);
      navigate("/");
    } catch (error) {
      setAuthError(error.message);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("healthcare_token");
    setProfile(null);
    navigate("/");
  };

  if (loading) {
    return <div className="loading-screen">Preparing health intelligence workspace...</div>;
  }

  return (
    <Layout profile={profile} onLogout={handleLogout}>
      <Routes>
        <Route path="/" element={profile ? <LandingRedirect role={profile.user.role} /> : <LoginScreen onLogin={handleLogin} error={authError} />} />
        <Route
          path="/admin"
          element={
            <RequireAuth user={profile}>
              <AdminDashboard profile={profile} />
            </RequireAuth>
          }
        />
        <Route
          path="/doctor"
          element={
            <RequireAuth user={profile}>
              <DoctorDashboard profile={profile} />
            </RequireAuth>
          }
        />
        <Route
          path="/patient"
          element={
            <RequireAuth user={profile}>
              <PatientDashboard profile={profile} />
            </RequireAuth>
          }
        />
      </Routes>
    </Layout>
  );
}