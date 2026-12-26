import { useState } from "react";
import { Activity, Bot, LogOut, Menu, MessageCircle, Radio, RefreshCw, Settings, Trophy, Wifi, WifiOff, X, Zap } from "lucide-react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { useMatch } from "../../context/useMatch";

const links = [
  { to: "/live", label: "Live match", icon: Radio },
  { to: "/predictions", label: "Predictions", icon: Zap },
  { to: "/leaderboard", label: "Leaderboard", icon: Trophy },
  { to: "/chat", label: "Fan chat", icon: MessageCircle },
  { to: "/ask", label: "Ask the match", icon: Bot },
];

export default function Header() {
  const { user, logout } = useAuth();
  const { connection, loadInitial } = useMatch();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const navLinks = user?.role === "admin" ? [...links, { to: "/admin", label: "Admin", icon: Settings }] : links;

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <>
      <header className="topbar">
        <NavLink className="brand" to="/live" onClick={closeMobileMenu}>
          <span className="brand-mark"><Activity size={21} /></span>
          <span>KRIK<span className="brand-accent">BUZZ</span><small>LIVE MATCH CENTRE</small></span>
        </NavLink>

        <nav className="desktop-nav" aria-label="Main navigation">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
            >
              <Icon size={16} />{label}
            </NavLink>
          ))}
        </nav>

        <div className="top-actions">
          <span className={`connection ${connection}`} title={`WebSocket: ${connection}`}>
            {connection === "connected" ? <Wifi size={15} /> : <WifiOff size={15} />}
            <span>{connection === "connected" ? "Live connected" : connection}</span>
          </span>
          <button type="button" className="icon-button" aria-label="Refresh match" onClick={loadInitial}>
            <RefreshCw size={17} />
          </button>
          <div className="user-menu">
            <span className="avatar">{(user?.name || "F").slice(0, 1).toUpperCase()}</span>
            <span className="user-name">{user?.name || "Fan"}</span>
            <button type="button" className="icon-button" aria-label="Log out" onClick={handleLogout}>
              <LogOut size={16} />
            </button>
          </div>
          <button
            type="button"
            className="icon-button mobile-menu-button"
            aria-label={mobileMenuOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X /> : <Menu />}
          </button>
        </div>
      </header>

      {mobileMenuOpen && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {navLinks.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}
              onClick={closeMobileMenu}
            >
              <Icon size={17} />{label}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
