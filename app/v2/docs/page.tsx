import { permanentRedirect } from "next/navigation";

export default function V2DocsRedirectPage() {
  permanentRedirect("/docs");
}
