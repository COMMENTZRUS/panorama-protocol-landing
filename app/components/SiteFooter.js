import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="site-footer text-sm text-[#cfc3e8]">
      <div className="site-footer__banner flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
            Ready to test Panorama?
          </p>
          <h3 className="mt-1 mb-0 text-lg font-bold text-[#f7f1e6]">
            Drop in your own ad or kick off a Solana pilot
          </h3>
        </div>
        <div className="cta" style={{ marginTop: 0 }}>
          <Link href="/demo">Test Your Own Ad →</Link>
          <Link href="/#pilot" className="cta__secondary">
            Run a Pilot
          </Link>
        </div>
      </div>

      <div className="site-footer__grid">
        <div className="site-footer__tile">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Product</h4>
          <ul className="space-y-2 text-xs list-none pl-0">
            <li>
              <Link href="/demo" className="text-[#cfc3e8] no-underline hover:text-white">
                Interactive Demo &amp; BYOA Sandbox
              </Link>
            </li>
            <li>
              <Link href="/ad-network" className="text-[#cfc3e8] no-underline hover:text-white">
                UGC Ad Network &amp; Embed Builder
              </Link>
            </li>
            <li>
              <Link href="/marketplace" className="text-[#cfc3e8] no-underline hover:text-white">
                Ad Placement Marketplace
              </Link>
            </li>
            <li>
              <Link href="/marketplace/protocol-status" className="text-[#cfc3e8] no-underline hover:text-white">
                Live Protocol Status
              </Link>
            </li>
            <li>
              <Link href="/marketplace/splits" className="text-[#cfc3e8] no-underline hover:text-white">
                Revenue Splits &amp; Data Unions
              </Link>
            </li>
          </ul>
        </div>

        <div className="site-footer__tile">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Learn</h4>
          <ul className="space-y-2 text-xs list-none pl-0">
            <li>
              <Link href="/about" className="text-[#cfc3e8] no-underline hover:text-white">
                How Panorama Works
              </Link>
            </li>
            <li>
              <Link href="/user-journey" className="text-[#cfc3e8] no-underline hover:text-white">
                Example User Journey
              </Link>
            </li>
            <li>
              <Link href="/proof-of-impression" className="text-[#cfc3e8] no-underline hover:text-white">
                Proof of Impression (RISC Zero)
              </Link>
            </li>
            <li>
              <Link href="/data-unions" className="text-[#cfc3e8] no-underline hover:text-white">
                Data Unions
              </Link>
            </li>
            <li>
              <Link href="/dcommerce" className="text-[#cfc3e8] no-underline hover:text-white">
                dCommerce &amp; zkRTB
              </Link>
            </li>
            <li>
              <Link href="/integrations/comment-protocol" className="text-[#cfc3e8] no-underline hover:text-white">
                Comment Protocol Integration Guide
              </Link>
            </li>
          </ul>
        </div>

        <div className="site-footer__tile">
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Developers</h4>
          <ul className="space-y-2 text-xs list-none pl-0">
            <li>
              <Link href="/docs" className="text-[#cfc3e8] no-underline hover:text-white">
                API &amp; Solana Architecture
              </Link>
            </li>
            <li>
              <Link href="/roadmap" className="text-[#cfc3e8] no-underline hover:text-white">
                Delivery Roadmap
              </Link>
            </li>
            <li>
              <Link href="/saas/login" className="text-[#cfc3e8] no-underline hover:text-white">
                Operator Portal Login
              </Link>
            </li>
            <li>
              <Link href="/#pilot" className="text-[#cfc3e8] no-underline hover:text-white">
                Partner &amp; Pilot Inquiry
              </Link>
            </li>
            <li>
              <Link href="/terms" className="text-[#cfc3e8] no-underline hover:text-white">
                Terms of Service &amp; Ad Policy
              </Link>
            </li>
            <li>
              <Link href="/privacy" className="text-[#cfc3e8] no-underline hover:text-white">
                Privacy Policy
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#a89bc4]">
        <span>© {new Date().getFullYear()} Unstoppable Code LLC (Wyoming LLC) · Panorama Protocol</span>
        <span>
          Open HTTP API · RISC Zero Proof of Impression · Zero Viewer PII on Proof Pipeline ·{" "}
          <Link href="/terms" className="text-[#cfc3e8] underline hover:text-white">
            Terms
          </Link>
          {" · "}
          <Link href="/terms#ad-policy" className="text-[#cfc3e8] underline hover:text-white">
            Ad Policy
          </Link>
          {" · "}
          <Link href="/privacy" className="text-[#cfc3e8] underline hover:text-white">
            Privacy
          </Link>
          {" · "}
          <Link href="/terms#dmca" className="text-[#cfc3e8] underline hover:text-white">
            DMCA
          </Link>
        </span>
      </div>
    </footer>
  );
}
