import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { AuthForm } from "@/components/saas/AuthForm";

export default function SaasSignupPage() {
  return (
    <main style={{ padding: 0, maxWidth: 980, margin: "0 auto", minHeight: "100vh" }}>
      <Header />
      <AuthForm mode="signup" />
      <Footer />
    </main>
  );
}
