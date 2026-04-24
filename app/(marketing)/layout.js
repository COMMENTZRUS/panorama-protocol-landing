import SiteNav from "../components/SiteNav";

export default function MarketingLayout({ children }) {
  return (
    <>
      <SiteNav />
      {children}
    </>
  );
}
