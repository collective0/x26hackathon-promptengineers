import type { Metadata } from "next";
import Link from "next/link";
import credits from "../../../public/images/credits.json";

export const metadata: Metadata = {
  title: "Credits",
  description: "Photography, map data and other sources used in the TurnOver prototype.",
};

type Credit = {
  file: string;
  title?: string;
  author?: string;
  licence?: string;
  licenceUrl?: string;
  pageUrl?: string;
};

const GROUPS: Array<{ title: string; match: (file: string) => boolean }> = [
  { title: "Page headers", match: (f) => f.startsWith("hero-") },
  { title: "Home page", match: (f) => f.startsWith("home-") },
  { title: "Properties", match: (f) => f.startsWith("properties/") },
  { title: "Interiors", match: (f) => f.startsWith("interiors/") },
];

export default function CreditsPage() {
  const all = credits as Credit[];
  return (
    <div className="bg-white">
      <div className="wrap max-w-[880px] pb-[clamp(72px,9vw,128px)] pt-[clamp(140px,16vw,200px)]">
        <p className="eyebrow">Credits</p>
        <h1 className="h-page mt-6">
          Where everything
          <br />
          <b>came from.</b>
        </h1>
        <p className="lead mt-7 max-w-[44rem]">
          TurnOver is a hackathon prototype. The properties are illustrative and the photographs show unrelated
          buildings; they are not pictures of the sample properties. Every image is used under a free licence and
          credited below.
        </p>

        <section className="mt-16">
          <h2 className="h-card">Data</h2>
          <ul className="mt-5 space-y-4 border-t border-line pt-6 text-mute">
            <li>
              The dotted map of Toronto is drawn from the City of Toronto&rsquo;s{" "}
              <a className="text-ink underline decoration-line underline-offset-4 transition-colors hover:text-bronze" href="https://open.toronto.ca/dataset/neighbourhoods/">
                Neighbourhoods
              </a>{" "}
              dataset. Contains information licensed under the{" "}
              <a className="text-ink underline decoration-line underline-offset-4 transition-colors hover:text-bronze" href="https://open.toronto.ca/open-data-licence/">
                Open Government Licence &ndash; Toronto
              </a>
              .
            </li>
            <li>
              Property details, rents, comparables, expenses and upgrade costs are a hand-made sample dataset for the
              demonstration. They are plausible placeholders, not market data, and must not be used for a real
              investment decision.
            </li>
          </ul>
        </section>

        {GROUPS.map((group) => {
          const rows = all.filter((c) => group.match(c.file));
          if (!rows.length) return null;
          return (
            <section key={group.title} className="mt-14">
              <h2 className="h-card">{group.title}</h2>
              <ul className="mt-5 divide-y divide-line border-t border-line">
                {rows.map((c) => (
                  <li key={c.file} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
                    <span className="text-ink">
                      {c.pageUrl ? (
                        <a className="underline decoration-line underline-offset-4 transition-colors hover:text-bronze" href={c.pageUrl}>
                          {c.title ?? c.file}
                        </a>
                      ) : (
                        (c.title ?? c.file)
                      )}
                      {c.author ? <span className="text-mute"> &middot; {c.author}</span> : null}
                    </span>
                    <span className="note flex-none">
                      {c.licenceUrl ? (
                        <a className="transition-colors hover:text-bronze" href={c.licenceUrl}>
                          {c.licence}
                        </a>
                      ) : (
                        c.licence
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}

        <p className="note mt-14">
          Photographs are hosted here in resized form. Where a licence requires share-alike, that condition applies to
          the photograph itself, not to this site&rsquo;s code or text.
        </p>
        <Link href="/" className="link-arrow mt-10">
          Back to the home page
        </Link>
      </div>
    </div>
  );
}
