import { NavLink, Outlet } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/AuthContext";

export function AppLayout() {
  const { t, i18n } = useTranslation();
  const { session, signOut } = useAuth();

  return (
    <div className="shell">
      <header className="topbar">
        <div>
          <h1 className="brand">RecipeSearch</h1>
          <p className="muted">Web client</p>
        </div>
        <div className="toolbar">
          <label className="language-switcher">
            <span>{t("common.language")}</span>
            <select value={i18n.language} onChange={(event) => void i18n.changeLanguage(event.target.value)}>
              <option value="uk">Українська</option>
              <option value="en">English</option>
            </select>
          </label>
          {session ? (
            <button className="button button-secondary" onClick={signOut}>
              {t("common.signOut")}
            </button>
          ) : null}
        </div>
      </header>

      <div className="content-grid">
        <nav className="sidebar">
          <NavLink to="/">{t("nav.home")}</NavLink>
          <NavLink to="/browse">{t("nav.browse")}</NavLink>
          <NavLink to="/pantry">{t("nav.pantry")}</NavLink>
          <NavLink to="/account">{t("nav.account")}</NavLink>
          {session?.role === "Admin" ? <NavLink to="/admin">{t("nav.admin")}</NavLink> : null}
        </nav>
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
