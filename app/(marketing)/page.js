const pillars = [
  "Autonomous agents for campaign orchestration",
  "Permissionless publishing and open participation",
  "Generative ad content with programmable controls",
  "Verified impressions using proof-of-impression pipelines"
];

const stats = [
  { label: "Intermediary take rates in Web2 channels", value: "Often high, varies by channel" },
  { label: "Ad traffic quality risk", value: "Still significant in many channels" },
  { label: "Design target", value: "Privacy-first ad coordination at scale" }
];

const homepagePipeline = [
  "Input: Publisher SDK",
  "Ingestion & Correlation",
  "ZK-Proving Forge",
  "Verifier Gate",
  "Settlement & Optimization",
];

export default function HomePage() {
  return (
    <main className="page">
      <section className="hero">
        <p className="eyebrow">AdTech&apos;s Next Frontier</p>
        <h1>PANORAMA PROTOCOL</h1>
        <h2>Autonomous Agents, Permissionless Publishing, Generative Ad Content, Verified Impressions</h2>
      </section>

      <section className="copy">
        <p>
          Panorama provides a protocol for privacy-preserving programmable advertising through a permissionless
          AI + crypto native display ad network. The stack combines zero knowledge, MPC, and modular blockchain
          primitives so advanced privacy-first ad systems can operate at real market scale.
        </p>
        <p>
          As digital advertising and transactional commerce evolve toward autonomous agents, generative content,
          and new behavioral formats, Panorama introduces a public ledger layer to track these interactions with
          verifiable integrity. In a market where intermediaries capture most value and fraud remains high,
          Panorama reconnects publishers and creators directly to measurable outcomes.
        </p>
        <p>
          By connecting creators and publishers to a permissionless real-time bidding network that verifies
          Proof-of-Impression events, Panorama enables attribution, settlement, and optimization loops that are
          transparent by default. The protocol is designed to support UGC ecosystems, data unions, and privacy-safe
          zkRTB across millions of users.
        </p>
      </section>

      <section className="grid">
        <div className="card">
          <h3>Core Capabilities</h3>
          <ul>
            {pillars.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Why Now</h3>
          <ul>
            {stats.map((item) => (
              <li key={item.label}>
                <span>{item.label}</span>
                <strong>{item.value}</strong>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="copy longTerm">
        <h3>Long-Term Outlook</h3>
        <p>
          As AI agents become economic actors and onchain commerce scales, Panorama is positioned as a foundational
          attention layer for agent-web ecosystems. Proof of Impression, composable data unions, and permissionless
          auction logic can underpin B2B agent negotiation, autonomous brand strategies, and new forms of
          user-generated ad networks.
        </p>
        <p>
          Over time, Panorama can evolve into a default settlement and verification layer for decentralized marketing
          flows, enabling verifiable attribution, seamless commerce, and sovereign media ownership across online stores,
          web3 applications, and emerging agent-native platforms.
        </p>
      </section>

      <section className="home-pipeline-graphic" aria-label="Simplified proof-of-impression pipeline graphic">
        <h3>Simplified Proof-of-Impression Pipeline</h3>
        <p>
          Same flow shown in the demo page, displayed here for quick homepage context.
        </p>
        <div className="home-pipeline-strip">
          {homepagePipeline.map((label, idx) => (
            <div key={label} className="home-pipeline-step">
              <strong>{label}</strong>
              <span>Step {idx + 1}</span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
