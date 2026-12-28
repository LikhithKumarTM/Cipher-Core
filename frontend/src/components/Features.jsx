import "../styles/features.css";

const features = [
  {
    icon: "🔒",
    title: "AES-256 Encryption",
    desc: "Protect every uploaded file with military-grade AES-256 encryption."
  },
  {
    icon: "📧",
    title: "Email OTP",
    desc: "Multi-factor authentication keeps your account secure."
  },
  {
    icon: "🗄️",
    title: "Secure Vault",
    desc: "Store encrypted files safely and access them anytime."
  },
  {
    icon: "⚡",
    title: "Fast Processing",
    desc: "Encrypt and decrypt files within seconds."
  },
  {
    icon: "📊",
    title: "Activity Logs",
    desc: "Track every login, upload and encryption event."
  },
  {
    icon: "🛡️",
    title: "JWT Security",
    desc: "Secure APIs using JSON Web Token authentication."
  }
];

export default function Features() {
  return (
    <section className="features-section" id="features">

      <h2>Why Choose CipherCore?</h2>

      <p>
        Modern cybersecurity features designed to keep your data safe.
      </p>

      <div className="feature-grid">

        {features.map((item, index) => (

          <div className="feature-card" key={index}>

            <div className="feature-icon">
              {item.icon}
            </div>

            <h3>{item.title}</h3>

            <p>{item.desc}</p>

          </div>

        ))}

      </div>

    </section>
  );
}