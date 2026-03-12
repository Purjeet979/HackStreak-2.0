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

  return (
    <div className={`app-shell ${largeText ? "large-text" : ""}`}>
      <header className="topbar">
        <div>
          <p className="eyebrow">MedTech Hack Stack</p>
          <h1>Smart Healthcare Grid</h1>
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