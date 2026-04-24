export const metadata = {
  title: "API — Panorama Protocol",
  description:
    "Panorama API quick reference: base URL, auth flow, core endpoints, and local testing examples.",
};

const endpoints = [
  { method: "GET", path: "/health", note: "Basic service health check." },
  { method: "POST", path: "/auth/nonce", note: "Request wallet nonce for auth flow." },
  { method: "POST", path: "/auth/verify", note: "Verify wallet signature and issue access token." },
  { method: "GET", path: "/offers/public", note: "Read public market offers." },
  { method: "POST", path: "/ingest/impression", note: "Submit signed impression event payload." },
  { method: "POST", path: "/ingest/click", note: "Submit signed click event payload." },
  { method: "GET", path: "/debug/state", note: "Inspect pipeline state for protocol status views." },
];

export default function ApiPage() {
  return (
    <main className="page docs">
      <header className="docs__header">
        <p className="eyebrow">Developer Reference</p>
        <h1>API</h1>
        <p className="docs__lede">
          This page gives a practical overview of Panorama&apos;s API surfaces used by marketplace flows, publisher event
          ingestion, and protocol status inspection.
        </p>
      </header>

      <section className="copy docs__section">
        <h2>Base URL</h2>
        <p className="docs__prose">
          <code>NEXT_PUBLIC_API_URL</code> is the frontend-facing API origin. In local development this is typically{" "}
          <code>http://localhost:4010</code>.
        </p>
      </section>

      <section className="copy docs__section">
        <h2>Authentication flow</h2>
        <ol className="docs__list">
          <li>
            Client requests a nonce from <code>/auth/nonce</code>.
          </li>
          <li>
            Wallet signs the nonce message.
          </li>
          <li>
            Client posts signature to <code>/auth/verify</code> and receives a bearer token.
          </li>
          <li>
            Protected routes use <code>Authorization: Bearer &lt;token&gt;</code>.
          </li>
        </ol>
      </section>

      <section className="copy docs__section">
        <h2>Core endpoints</h2>
        <table className="docs__table" aria-label="Panorama API endpoints">
          <thead>
            <tr>
              <th>Method</th>
              <th>Path</th>
              <th>Use</th>
            </tr>
          </thead>
          <tbody>
            {endpoints.map((ep) => (
              <tr key={`${ep.method}-${ep.path}`}>
                <td>
                  <strong>{ep.method}</strong>
                </td>
                <td>
                  <code>{ep.path}</code>
                </td>
                <td>{ep.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="copy docs__section">
        <h2>Quick request examples</h2>
        <p className="docs__prose">Health check:</p>
        <pre className="docs__flow">{`curl http://localhost:4010/health`}</pre>
        <p className="docs__prose">Protocol debug state:</p>
        <pre className="docs__flow">{`curl http://localhost:4010/debug/state`}</pre>
      </section>

      <section className="copy docs__section">
        <h2>Where full schema lives</h2>
        <p className="docs__prose">
          For field-level request/response shapes and full service references, use the market repo docs:
          <code> SERVICES_API.md </code> and <code>LOCAL_STACK.md</code>.
        </p>
      </section>
    </main>
  );
}
