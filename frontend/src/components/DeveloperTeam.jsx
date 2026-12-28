
import { motion, useReducedMotion } from "framer-motion";
import "./DeveloperTeam.css";

const developers = [
  {
    name: "Er. Divya Shree B M",
    role: "Developer",
    image: "/images/developers/divya.jpg.jpeg",
  },
  {
    name: "Er. Gopalakrishna H R",
    role: "Developer",
    image: "/images/developers/gopalakrishna.jpg.jpeg",
  },
  {
    name: "Er. Likhith Kumar T M",
    role: "Developer",
    image: "/images/developers/likhith.jpg.jpeg",
  },
];

export default function DeveloperTeam() {
  const reduceMotion = useReducedMotion();

  return (
    <section className="developer-team-section" id="developers">
      <div className="developer-team-container">

        <motion.div
          className="developer-team-heading"
          initial={reduceMotion ? false : { opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
        >
          <span className="developer-tag">MEET OUR TEAM</span>

          <h2>
            The People Behind <span>CipherCore</span>
          </h2>

          <p>
            Meet the developers behind CipherCore Security Suite.
            Together, we build smarter and more secure digital solutions.
          </p>
        </motion.div>

        <div className="developer-team-grid">
          {developers.map((developer, index) => (
            <motion.div
              className="developer-profile-card"
              key={developer.name}
              initial={reduceMotion ? false : { opacity: 0, y: 45 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: index * 0.15 }}
              whileHover={reduceMotion ? undefined : { y: -10 }}
            >
              <div className="developer-image-wrapper">
                <img
                  src={developer.image}
                  alt={developer.name}
                  className="developer-profile-image"
                  loading="eager"
                  onError={(event) => {
                    console.error("Image failed:", developer.image);
                  }}
                />
              </div>

              <div className="developer-profile-info">
                <h3>{developer.name}</h3>
                <span>{developer.role}</span>
                <div className="developer-profile-line" />
                <p>CipherCore Security Suite</p>
              </div>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
