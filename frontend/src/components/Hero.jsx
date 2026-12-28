import { Link } from "react-router-dom";
import "../styles/hero.css";

export default function Hero() {
  return (
    <section className="hero">

      <div className="hero-left">

        <p className="badge">
          🔐 Enterprise Grade Security
        </p>

        <h1>
          Secure Your
          <br />
          <span>Digital Files</span>
        </h1>

        <p className="hero-text">
          CipherCore helps you encrypt, protect and manage
          confidential files using AES-256 encryption,
          Email OTP authentication and a secure digital vault.
        </p>

        <div className="hero-buttons">

          <Link to="/register" className="primary-btn">
            Get Started
          </Link>

          <Link to="/login" className="secondary-btn">
            Login
          </Link>

        </div>

      </div>

      <div className="hero-right">

        <div className="lock-circle">

          <div className="lock-icon">
            🔐
          </div>

        </div>

      </div>

    </section>
  );
}