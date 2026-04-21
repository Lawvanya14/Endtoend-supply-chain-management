import { NavLink } from "react-router-dom";

const links = [
  { to: "/", label: "Onboarding" },
  { to: "/invoice", label: "Invoice Form" },
  { to: "/review", label: "Invoice Review" },
  { to: "/admin", label: "Admin" },
];

export default function Navbar() {
  return (
    <header className="app-header">
      <div className="app-header__inner">
        <div>
          <p className="app-eyebrow">End To End Supply Chain</p>
          <h1 className="app-brand">Procurement Flow</h1>
        </div>

        <nav className="navbar">
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              className={({ isActive }) =>
                `navbar__link${isActive ? " navbar__link--active" : ""}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  );
}

