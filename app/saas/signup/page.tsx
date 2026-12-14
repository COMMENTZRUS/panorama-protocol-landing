import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { AuthForm } from "@/components/saas/AuthForm";
import { SAAS_PAGE_MAIN_STYLE } from "@/components/saas/saasUi";

export default function SaasSignupPage() {
  return (
    <main style={SAAS_PAGE_MAIN_STYLE}>
      <Header />
      <AuthForm mode="signup" />
      <Footer />
    </main>
  );
}
