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

  const useDemo = (username) => {
    setCredentials({ username, password: "Health@123" });
  };

  const submit = async (event) => {
    event.preventDefault();
    await onLogin(credentials);
  };

  return (
    <div className="landing-shell">
      <header className="landing-topbar card">
        <div className="brand-headline">
          <img src="/sehatlink-logo.png" alt="SehatLink logo" className="brand-logo" onError={(event) => { event.currentTarget.style.display = "none"; }} />
          <div>
          <p className="eyebrow">National Health Network</p>
            <h1>SehatLink Command Center</h1>
          </div>
        </div>
        <span className="landing-status">Secure Access Enabled</span>
      </header>

      <div className="landing-grid">
        <section className="landing-visual card">
          <p className="eyebrow">Unified Clinical Platform</p>
          <h2>Smart Healthcare History and Disease Surveillance</h2>
          <p className="hero-copy">
            Track patient profiles, emergency data, and outbreak intelligence in one connected system for doctors, patients, and command admins.
          </p>

          <div className="hero-metrics">
            <div>
              <strong>3 Roles</strong>
              <span>Admin, doctor, patient workspaces</span>
            </div>
            <div>
              <strong>Instant QR</strong>
              <span>One-scan health card retrieval</span>
            </div>
            <div>
              <strong>Live Signals</strong>
              <span>Disease trend and hotspot analytics</span>
            </div>
          </div>

          <div className="preview-panel">
            <article>
              <span>Emergency Access</span>
              <strong>&lt; 8 seconds</strong>
            </article>
            <article>
              <span>Clinical Continuity</span>
              <strong>100% digital record flow</strong>
            </article>
          </div>
        </section>

        <section className="landing-auth card">
          <h2>Sign In</h2>
          <p className="muted">Use a role-specific account to enter the system.</p>

          <div className="demo-row">
            <button type="button" className="secondary-button" onClick={() => useDemo("admin.command")}>Admin Demo</button>
            <button type="button" className="secondary-button" onClick={() => useDemo("doctor.mumbai")}>Doctor Demo</button>
            <button type="button" className="secondary-button" onClick={() => useDemo("patient.aarav")}>Patient Demo</button>
          </div>

          <form className="stack-form" onSubmit={submit}>
            <label>
              Username
              <input
                value={credentials.username}
                onChange={(event) => setCredentials((current) => ({ ...current, username: event.target.value }))}
                placeholder="doctor.mumbai"
                required
              />
            </label>
            <label>
              Password
              <input
                type="password"
                value={credentials.password}
                onChange={(event) => setCredentials((current) => ({ ...current, password: event.target.value }))}
                placeholder="Health@123"
                required
              />
            </label>
            <button type="submit">Open Dashboard</button>
            {error ? <p className="error-text">{error}</p> : null}
          </form>
        </section>
      </div>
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