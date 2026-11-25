import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";

export default function MarketingLayout({ children }) {
  return (
    <div className="site-shell">
      <SiteNav />
      {children}
      <SiteFooter />
    </div>
  );
}
