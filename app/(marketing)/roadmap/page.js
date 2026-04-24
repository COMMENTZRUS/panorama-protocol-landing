export const metadata = {
  title: "Roadmap — Panorama Protocol",
  description:
    "Current Panorama delivery status across Live Now, Implemented, and Upcoming workstreams.",
};

const roadmapRows = [
  {
    status: "Live Now",
    item: "Unified marketing, marketplace, and SaaS navigation",
    detail: "Core page structure and route-level integration are active in production.",
  },
  {
    status: "Live Now",
    item: "Proof-of-impression demo and protocol status views",
    detail: "Demo flow and protocol status pages are accessible with trace-oriented UI.",
  },
  {
    status: "Live Now",
    item: "Data Unions, dCommerce, and Proof of Impression pages",
    detail: "Dedicated educational pages are published and linked in primary navigation.",
  },
  {
    status: "Implemented",
    item: "SaaS auth UX and branding standardization",
    detail: "SaaS login/signup flow and top-left Panorama text branding are implemented site-wide.",
  },
  {
    status: "Implemented",
    item: "Marketplace fallback experience",
    detail: "Sample offers and demo protocol-state fallback are in place when live API data is absent.",
  },
  {
    status: "Implemented",
    item: "Cross-site copy consistency pass",
    detail: "Terminology, nav labels, and claim wording were normalized across marketing pages.",
  },
  {
    status: "Upcoming",
    item: "zkRTB prototype and expanded publisher tooling",
    detail: "Roadmap target for deeper proving workflows and more advanced publisher modules.",
  },
  {
    status: "Upcoming",
    item: "Autonomous targeting agents and hybrid auctions",
    detail: "Planned agentic optimization and trust-score aligned auction enhancements.",
  },
];

export default function RoadmapPage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">Delivery Status</p>
        <h1>Panorama Roadmap</h1>
        <h2>What is live, what is implemented, and what is next.</h2>
      </section>

      <section className="copy">
        <p>
          This page is the single roadmap source for the site. Inner pages focus on product explanation, while roadmap
          state is tracked here for clarity.
        </p>
      </section>

      <section className="copy">
        <h3>Status table</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="docs__table" aria-label="Panorama roadmap status table">
            <thead>
              <tr>
                <th>Status</th>
                <th>Workstream</th>
                <th>Notes</th>
              </tr>
            </thead>
            <tbody>
              {roadmapRows.map((row) => (
                <tr key={`${row.status}-${row.item}`}>
                  <td>
                    <strong>{row.status}</strong>
                  </td>
                  <td>{row.item}</td>
                  <td>{row.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
