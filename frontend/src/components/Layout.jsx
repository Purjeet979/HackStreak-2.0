import { Link, useLocation } from "react-router-dom";
import { useState } from "react";


const navigation = {
  admin: [{ to: "/admin", label: "Analytics Command" }],
  doctor: [{ to: "/doctor", label: "Clinical Access" }],
  patient: [{ to: "/patient", label: "My Health Card" }],
};


export default function Layout({ profile, onLogout, children }) {
  const [largeText, setLargeText] = useState(false);
  const location = useLocation();
  const links = profile ? navigation[profile.user.role] || [] : [];
  const isPatientPortal = profile?.user?.role === "patient";

  if (profile && isPatientPortal) {
    return (
      <div className={`app-shell patient-shell ${largeText ? "large-text" : ""}`}>
        <div className="patient-portal-shell">
          <aside className="patient-sidebar">
            <div className="patient-brand">
              <img src="/sehatlink-logo.png" alt="SehatLink logo" className="patient-brand-logo" onError={(event) => { event.currentTarget.style.display = "none"; }} />
              <div>
                <h2>SehatLink</h2>
                <p>PATIENT PORTAL</p>
              </div>
            </div>

            <nav className="patient-menu">
              <a href="#health-card">My Health Card</a>
              <a href="#medical-history">Medical History</a>
              <a href="#emergency-info">Emergency Info</a>
            </nav>

            <div className="patient-sidebar-footer">
              <button className="secondary-button" type="button" onClick={() => setLargeText((current) => !current)}>
                {largeText ? "Standard Text" : "Accessibility Text"}
              </button>
              <button className="secondary-button" type="button" onClick={onLogout}>
                Switch Role
              </button>
            </div>
          </aside>

          <main className="patient-main">{children}</main>
        </div>
      </div>
    );
  }

  return (
    <div className={`app-shell ${largeText ? "large-text" : ""}`}>
      <header className="topbar">
        <div className="brand-headline">
          <img src="/sehatlink-logo.png" alt="SehatLink logo" className="brand-logo" onError={(event) => { event.currentTarget.style.display = "none"; }} />
          <div>
          <p className="eyebrow">MedTech Hack Stack</p>
            <h1>SehatLink</h1>
          </div>
        </div>
        <div className="topbar-actions">
          <button className="secondary-button" type="button" onClick={() => setLargeText((current) => !current)}>
            {largeText ? "Standard Text" : "Accessibility Text"}
          </button>
          {profile ? (
            <>
              <span className="user-pill">{profile.user.role}</span>
              <button className="secondary-button" type="button" onClick={onLogout}>
                Log Out
              </button>
            </>
          ) : null}
        </div>
      </header>

      {profile ? (
        <nav className="nav-strip">
          {links.map((link) => (
            <Link key={link.to} className={location.pathname === link.to ? "nav-link active" : "nav-link"} to={link.to}>
              {link.label}
            </Link>
          ))}
        </nav>
      ) : null}

      <main>{children}</main>
    </div>
  );
}