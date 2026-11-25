import Link from "next/link";

export default function SiteFooter() {
  return (
    <footer className="mx-auto mt-12 w-full max-w-[1040px] border-t border-white/15 px-5 pb-12 pt-10 text-sm text-[#cfc3e8]">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-violet-300/25 bg-[rgba(20,7,54,0.72)] p-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-violet-300">
            Ready to test Panorama?
          </p>
          <h3 className="mt-1 text-lg font-bold text-[#f7f1e6]">
            Drop in your own ad or kick off a Solana pilot
          </h3>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/demo"
            className="inline-block rounded-lg bg-[#f1e6d2] px-4 py-2.5 text-xs font-bold text-[#180548] no-underline hover:bg-[#fff5e7] transition"
          >
            Test Your Own Ad →
          </Link>
          <Link
            href="/#pilot"
            className="inline-block rounded-lg border border-white/25 px-4 py-2.5 text-xs font-semibold text-[#f7f1e6] no-underline hover:bg-white/10 transition"
          >
            Run a Pilot
          </Link>
        </div>
      </div>

      <div className="grid gap-8 sm:grid-cols-3">
        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Product</h4>
          <ul className="space-y-2 text-xs">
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
          </ul>
        </div>

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Learn</h4>
          <ul className="space-y-2 text-xs">
            <li>
              <Link href="/about" className="text-[#cfc3e8] no-underline hover:text-white">
                How Panorama Works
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

        <div>
          <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-[#f1e6d2]">Developers</h4>
          <ul className="space-y-2 text-xs">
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
          </ul>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-5 text-[11px] text-[#a89bc4]">
        <span>Panorama Protocol · Verifiable Advertising on Solana</span>
        <span>Open HTTP API · RISC Zero Proof of Impression · Zero PII Stored</span>
      </div>
    </footer>
  );
}
