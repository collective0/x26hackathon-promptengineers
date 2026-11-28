import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { Reveal, Words, type WordLine } from "./reveal";

export type Crumb = { label: string; href?: string };

type Props = {
  image: string;
  imageAlt?: string;
  crumbs: Crumb[];
  title: WordLine[];
  subtitle?: string;
  /** Extra content pinned to the bottom of the hero (stats row, actions). */
  children?: ReactNode;
  /** "tall" for detail pages, "band" for list and tool pages. */
  size?: "tall" | "band";
  /** Wraps the photo, e.g. in a <ViewTransition> for shared-element morphs. */
  wrapImage?: (image: ReactNode) => ReactNode;
};

export function Breadcrumb({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="label flex flex-wrap items-center gap-x-4 gap-y-2 text-white/90">
        {crumbs.map((c, i) => (
          <li key={c.label} className="flex items-center gap-4">
            {i > 0 ? <span aria-hidden className="h-px w-6 bg-white/40" /> : null}
            {c.href ? (
              <Link href={c.href} className="transition-colors duration-500 hover:text-bronze-3">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/**
 * Dark photographic header used at the top of every inner page, so the
 * transparent site header always sits over a dark image.
 */
export function PageHero({ image, imageAlt = "", crumbs, title, subtitle, children, size = "band", wrapImage }: Props) {
  const photo = (
    <div className="absolute inset-0">
      <Image src={image} alt={imageAlt} fill preload sizes="100vw" className="object-cover" />
    </div>
  );
  return (
    <section
      className={`on-dark relative isolate flex overflow-hidden bg-night text-white ${
        size === "tall" ? "min-h-[min(100svh,940px)]" : "min-h-[clamp(460px,64svh,720px)]"
      }`}
    >
      {wrapImage ? wrapImage(photo) : photo}
      <div aria-hidden className="absolute inset-0 bg-[linear-gradient(180deg,rgba(15,14,13,0.72)_0%,rgba(15,14,13,0.38)_32%,rgba(15,14,13,0.5)_62%,rgba(15,14,13,0.86)_100%)]" />
      <div className="wrap relative flex w-full flex-col justify-end pb-[clamp(36px,5vw,64px)] pt-[190px]">
        <Reveal y={12}>
          <Breadcrumb crumbs={crumbs} />
        </Reveal>
        <Words as="h1" lines={title} className="h-page mt-6 max-w-[18ch] text-balance" delay={0.1} />
        {subtitle ? (
          <Reveal delay={0.35} className="mt-6 max-w-[38rem] text-[clamp(1rem,1.3vw,1.2rem)] leading-relaxed text-white/85">
            {subtitle}
          </Reveal>
        ) : null}
        {children ? (
          <Reveal delay={0.45} className="mt-10">
            {children}
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
