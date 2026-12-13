import { Header } from "@/components/saas/Header";
import { Footer } from "@/components/saas/Footer";
import { AuthForm } from "@/components/saas/AuthForm";

export default function SaasSignupPage() {
  return (
    <main
      style={{
        padding: 0,
        maxWidth: 1180,
        width: "100%",
        minWidth: 0,
        margin: "0 auto",
        minHeight: "100vh",
        boxSizing: "border-box",
      }}
    >
      <Header />
      <AuthForm mode="signup" />
      <Footer />
    </main>
  );
}
