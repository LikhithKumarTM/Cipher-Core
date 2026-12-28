import "../styles/stats.css";

export default function Stats() {
  const stats = [
    { number: "10K+", title: "Encrypted Files" },
    { number: "2500+", title: "Registered Users" },
    { number: "99.99%", title: "System Uptime" },
    { number: "AES-256", title: "Military Grade Security" }
  ];

  return (
    <section className="stats-section">

      <h2>Trusted Security Platform</h2>

      <div className="stats-grid">

        {stats.map((item, index) => (

          <div className="stat-card" key={index}>

            <h1>{item.number}</h1>

            <p>{item.title}</p>

          </div>

        ))}

      </div>

    </section>
  );
}