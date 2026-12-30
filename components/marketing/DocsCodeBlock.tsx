"use client";

import { useMemo, useState } from "react";
import { useClipboardCopy } from "@/lib/saasApi";

export interface DocsEndpointItem {
  method: string;
  path: string;
  category: string;
  auth: string;
  note: string;
}

export function DocsCodeBlock({
  code,
  label = "Code",
  ariaLabel,
}: {
  code: string;
  label?: string;
  ariaLabel?: string;
}) {
  const { copiedKey, copy } = useClipboardCopy(1800);
  const isCopied = copiedKey === "code";

  return (
    <div className="docs__code-wrap">
      <div className="docs__code-bar">
        <span className="docs__code-label">{label}</span>
        <button
          type="button"
          className="docs__copy-btn"
          onClick={() => void copy(code, "code")}
          aria-label={`Copy ${label}`}
        >
          {isCopied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre className="docs__flow docs__flow--attached" aria-label={ariaLabel || label}>
        <code>{code}</code>
      </pre>
    </div>
  );
}

function methodBadgeClass(method: string): string {
  const upper = method.toUpperCase();
  if (upper.startsWith("GET")) return "docs__method-badge docs__method-badge--get";
  if (upper.startsWith("POST")) return "docs__method-badge docs__method-badge--post";
  if (upper.startsWith("PUT") || upper.startsWith("PATCH")) {
    return "docs__method-badge docs__method-badge--mut";
  }
  if (upper.startsWith("DELETE")) return "docs__method-badge docs__method-badge--del";
  return "docs__method-badge";
}

export function DocsEndpointExplorer({
  endpoints,
  baseUrl,
}: {
  endpoints: DocsEndpointItem[];
  baseUrl: string;
}) {
  const categories = useMemo(() => {
    const seen = new Set<string>();
    const list: string[] = ["All"];
    for (const ep of endpoints) {
      if (!seen.has(ep.category)) {
        seen.add(ep.category);
        list.push(ep.category);
      }
    }
    return list;
  }, [endpoints]);

  const [activeCategory, setActiveCategory] = useState<string>("All");
  const [query, setQuery] = useState<string>("");
  const { copiedKey, copy } = useClipboardCopy(1600);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return endpoints.filter((ep) => {
      if (activeCategory !== "All" && ep.category !== activeCategory) return false;
      if (!q) return true;
      return (
        ep.path.toLowerCase().includes(q) ||
        ep.method.toLowerCase().includes(q) ||
        ep.note.toLowerCase().includes(q) ||
        ep.category.toLowerCase().includes(q) ||
        ep.auth.toLowerCase().includes(q)
      );
    });
  }, [endpoints, activeCategory, query]);

  return (
    <div className="docs__explorer">
      <div className="docs__filter-bar">
        <div className="docs__pill-row" role="tablist" aria-label="Filter endpoints by category">
          {categories.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                className={`docs__pill${active ? " docs__pill--active" : ""}`}
                onClick={() => setActiveCategory(cat)}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter routes (e.g. spaces, rfv, splits, siws)..."
          className="docs__search"
          aria-label="Filter API endpoints"
        />
      </div>

      <p className="docs__meta-line">
        Showing <strong>{filtered.length}</strong> of {endpoints.length} endpoint groups · Base URL:{" "}
        <code>{baseUrl}</code>
      </p>

      <div className="docs__table-scroll">
        <table className="docs__table" aria-label="Panorama HTTP API endpoints">
          <caption className="sr-only">Panorama Protocol HTTP API endpoints, methods, authentication, and purpose</caption>
          <thead>
            <tr>
              <th scope="col">Method</th>
              <th scope="col">Path</th>
              <th scope="col">Auth</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={4} style={{ textAlign: "center", opacity: 0.8 }}>
                  No endpoints match &ldquo;{query}&rdquo;.{" "}
                  <button
                    type="button"
                    className="docs__copy-btn"
                    onClick={() => {
                      setQuery("");
                      setActiveCategory("All");
                    }}
                  >
                    Reset filters
                  </button>
                </td>
              </tr>
            ) : (
              filtered.map((ep) => {
                const rowKey = `${ep.method}-${ep.path}`;
                const firstPath = ep.path.split(",")[0].trim();
                return (
                  <tr key={rowKey}>
                    <td>
                      <span className={methodBadgeClass(ep.method)}>{ep.method}</span>
                    </td>
                    <td>
                      <div className="docs__path-cell">
                        <code>{ep.path}</code>
                        <button
                          type="button"
                          className="docs__copy-mini"
                          onClick={() => void copy(`${baseUrl}${firstPath}`, rowKey)}
                          title={`Copy ${baseUrl}${firstPath}`}
                        >
                          {copiedKey === rowKey ? "✓" : "Copy"}
                        </button>
                      </div>
                    </td>
                    <td>
                      <span className="docs__auth-tag">{ep.auth}</span>
                    </td>
                    <td>{ep.note}</td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
