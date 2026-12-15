import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { AuthForm } from "@/components/saas/AuthForm";

export default function SaasSignupPage() {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column" }}>
      <Header />
      <main className="v2-container" style={{ flex: 1, paddingTop: 24 }}>
        <AuthForm mode="signup" />
      </main>
      <Footer />
    </div>
  );
}
