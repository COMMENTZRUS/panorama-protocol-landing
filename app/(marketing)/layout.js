import SiteNav from "../components/SiteNav";

export default function MarketingLayout({ children }) {
  return (
    <div className="site-shell">
      <SiteNav />
      {children}
    </div>
  );
}
