import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../../context/useAuth";
import { signOut } from "../../utils/auth";
import Navigation from "./Navigation/Navigation";
import QuickJump from "../QuickJump/QuickJump";
import TableMessages from "../TableMessages/TableMessages";
import NotificationBell from "../NotificationBell/NotificationBell";
import logoIcon from "../../assets/brand/questkeeper-book-logo-64.png";
import "./Header.css";

function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { user, isLoading } = useAuth();

  function handleMenuClick() {
    setIsMenuOpen(!isMenuOpen);
  }

  return (
    <header className={`header ${isMenuOpen ? "header--menu-open" : ""}`}>
      <button
        className="header__menu"
        type="button"
        aria-label="Toggle navigation menu"
        aria-expanded={isMenuOpen}
        onClick={handleMenuClick}
      >
        Menu
      </button>

      <Link className="header__brand" to="/">
        <img className="header__icon" src={logoIcon} alt="QuestKeeper logo" />

        <div className="header__text">
          <span className="header__title">QuestKeeper</span>
          <span className="header__tagline">Where Heroes Find Answers</span>
        </div>
      </Link>

      <div className="header__actions">
        <Navigation
          isMenuOpen={isMenuOpen}
          onNavigate={() => setIsMenuOpen(false)}
        />

        {/* Search, with the "/" and ⌘K shortcuts. */}
        <QuickJump />

        {/* Reactions to you and secret messages (when signed in), then Log In / Log Out. */}
        <div className="header__account">
          {user && <NotificationBell userId={user.id} key={user.id} />}
          {user && <TableMessages myId={user.id} />}
          {!isLoading &&
            (user ? (
              <button
                className="header__profile header__profile--signed-in"
                type="button"
                onClick={() => signOut()}
              >
                Log Out
              </button>
            ) : (
              <Link
                className="header__profile header__profile--signed-out"
                to="/login"
              >
                Log In
              </Link>
            ))}
        </div>
      </div>
    </header>
  );
}

export default Header;
