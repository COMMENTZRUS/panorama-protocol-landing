import SiteNav from "../components/SiteNav";
import SiteFooter from "../components/SiteFooter";
import { MotionEnhancer } from "@/components/marketing/MotionEnhancer";

export default function MarketingLayout({ children }) {
  return (
    <div className="site-shell">
      <MotionEnhancer />
      <SiteNav />
      {children}
      <SiteFooter />
    </div>
  );
}
