import type { MetadataRoute } from "next";

const ROUTES = [
  "",
  "/about",
  "/ftdp",
  "/for-publishers",
  "/for-advertisers",
  "/for-creators",
  "/for-data-unions",
  "/agentic-ad-commerce",
  "/use-cases",
  "/demo",
  "/stablecoin-flows",
  "/user-journey",
  "/ad-network",
  "/ad-networks",
  "/build-your-own-ad-network",
  "/proof-of-impression",
  "/human-traffic",
  "/data-unions",
  "/dcommerce",
  "/docs",
  "/roadmap",
  "/integrations/comment-protocol",
  "/saas",
  "/marketplace",
  "/marketplace/offers",
  "/marketplace/protocol-status",
  "/marketplace/self-serve",
  "/marketplace/splits",
  "/disputes",
  "/terms",
  "/privacy",
];

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = "https://panoramaprotocol.com";
  const lastModified = new Date();
  return ROUTES.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified,
    changeFrequency: route === "" || route === "/demo" || route === "/roadmap" ? "weekly" : "monthly",
    priority: route === "" ? 1 : route === "/demo" || route === "/ad-network" ? 0.9 : 0.75,
  }));
}
