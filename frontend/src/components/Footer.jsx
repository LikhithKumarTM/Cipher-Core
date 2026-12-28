import "../styles/footer.css";

export default function Footer() {
  return (
    <footer className="footer">

      <div className="footer-container">

        <div className="footer-left">

          <h2>🔐 CipherCore</h2>

          <p>
            Secure your digital world with modern encryption,
            authentication, and cloud vault protection.
          </p>

        </div>

        <div className="footer-center">

          <h3>Quick Links</h3>

          <ul>

            <li>Home</li>

            <li>Features</li>

            <li>About</li>

            <li>Contact</li>

          </ul>

        </div>

        <div className="footer-right">

          <h3>Technologies</h3>

          <ul>

            <li>React</li>

            <li>Flask</li>

            <li>MySQL</li>

            <li>AES-256</li>

          </ul>

        </div>

      </div>

      <div className="footer-bottom">

        © 2026 CipherCore Security Suite | Developed by Likhith TM

      </div>

    </footer>
  );
}