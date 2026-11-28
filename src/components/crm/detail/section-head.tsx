import type { ReactNode } from "react";
import { Reveal } from "@/components/ui/reveal";

type Props = {
  /** id for the <h2>, referenced by the section's aria-labelledby. */
  id: string;
  icon: ReactNode;
  eyebrow: string;
  /** Headline; wrap one phrase in <b> for the two-weight treatment. */
  title: ReactNode;
  children?: ReactNode;
};

export function SectionHead({ id, icon, eyebrow, title, children }: Props) {
  return (
    <Reveal>
      <p className="eyebrow">
        {icon}
        {eyebrow}
      </p>
      <h2 id={id} className="h-section mt-4 max-w-[24ch] text-balance text-ink">
        {title}
      </h2>
      {children ? <p className="lead mt-4 max-w-[44rem]">{children}</p> : null}
    </Reveal>
  );
}
