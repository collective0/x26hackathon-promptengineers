import Link from "next/link";
import { Mark } from "./logo";

const COLUMNS = [
  {
    title: "Product",
    links: [
      { href: "/crm", label: "All properties" },
      { href: "/crm?view=portfolio", label: "My portfolio" },
      { href: "/crm/planner", label: "Budget planner" },
      { href: "/crm/compare", label: "Compare" },
    ],
  },
  {
    title: "TurnOver",
    links: [
      { href: "/#how", label: "How it works" },
      { href: "/#markets", label: "Demand map" },
      { href: "/#principles", label: "Principles" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="bg-white">
      <div className="wrap grid gap-12 py-[clamp(56px,7vw,96px)] md:grid-cols-[1.3fr_1fr_1fr_1.4fr]">
        <div>
          <Link href="/" aria-label="TurnOver, home" className="inline-flex flex-col items-start gap-4 rounded-lg">
            <Mark size={58} strokeWidth={2.6} />
            <span className="font-display text-[1.5rem] tracking-[0.3em] text-ink">
              <span className="font-light">TURN</span>
              <span className="metal-text font-semibold">OVER</span>
            </span>
          </Link>
          <p className="mt-6 font-display text-[1.35rem] font-light leading-snug tracking-[-0.01em] text-ink">
            Rental decisions,
            <br />
            <span className="font-medium">in real numbers.</span>
          </p>
        </div>

        {COLUMNS.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <h2 className="eyebrow">{col.title}</h2>
            <ul className="mt-6 space-y-3.5">
              {col.links.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="text-mute transition-colors duration-500 hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}

        <div>
          <h2 className="eyebrow">About this prototype</h2>
          <p className="mt-6 text-mute">
            TurnOver is a hackathon prototype running on a small sample dataset for Toronto. Figures are indicative
            estimates for planning. They are not listings, a professional appraisal, or financial advice.
          </p>
        </div>
      </div>

      <div className="wrap">
        <div className="flex flex-col gap-3 border-t border-line py-7 text-[0.875rem] text-mute sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 TurnOver. Hackathon prototype.</p>
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link href="/credits" className="underline decoration-line underline-offset-4 transition-colors duration-500 hover:text-ink">
              Photo and data credits
            </Link>
            <span>Photos are illustrative. Map data: City of Toronto, Open Government Licence – Toronto.</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
