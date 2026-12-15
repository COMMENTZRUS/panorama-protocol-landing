import "../v2/v2.css";
import { V2Shell } from "@/components/v2/V2Shell";
import { MotionEnhancer } from "@/components/marketing/MotionEnhancer";

export default function MarketingLayout({ children }) {
  return (
    <V2Shell>
      <MotionEnhancer />
      {children}
    </V2Shell>
  );
}
