import type { PlanGoal, Property } from "@/contracts/property";
import { DEMAND_ANCHORS, PROPERTIES } from "@/lib/data/properties";
import { DEFAULT_ASSUMPTIONS, cashFlowRange, planBudget } from "@/lib/finance";
import { buildBriefing } from "@/lib/briefing";
import { cad, cadRange, cadSignedRange, haversineKm, km, yearsRange } from "@/lib/format";
import { crmHref } from "@/lib/links";

/**
 * Local stand-in for the VoiceOS agent.
 *
 * It turns a typed or dictated sentence into a reply plus a URL to open. The
 * URLs are the contract: every action the assistant can take is a deep link,
 * so a VoiceOS tool (or any other client) can trigger the same views by
 * opening the same address.
 *
 *   /planner?budget=10000&goal=roi     budget plan
 *   /planner?budget=10000&save=1       save the current scenario
 *   /crm/compare?ids=a,b,c                 side-by-side comparison
 *   /crm/<slug>?focus=missing#cash-flow    expenses missing from an estimate
 *   /crm/<slug>?track=1#rent               track comparable listings
 *   /crm?view=opportunities                browse
 */

export type AssistantContext = {
  pathname: string;
  search: string;
  compareIds: string[];
};

export type AssistantReply = {
  text: string;
  /** Address to open as the action for this request. */
  href?: string;
  /** Label for the follow-up link shown under the reply. */
  hrefLabel?: string;
  /** Side effect the caller should apply (kept out of this pure function). */
  effect?: { kind: "track"; propertyId: string };
};

/** Appended to the first reply in a session that contains a figure. */
export const ESTIMATE_QUALIFIER =
  "These are planning estimates from sample data, not an appraisal or financial advice.";

export const SUGGESTIONS = [
  "I have $10,000. Which of my properties should I improve?",
  "Compare these three properties.",
  "Show expenses missing from this estimate.",
  "Save this renovation scenario.",
  "Track comparable listings near my duplex.",
];

const KEYWORDS: Record<string, string[]> = {
  "annex-duplex": ["annex", "duplex"],
  "leslieville-semi": ["leslieville", "semi"],
  "junction-triplex": ["junction", "triplex"],
  "danforth-detached": ["danforth"],
  "liberty-condo": ["liberty", "condo"],
  "eglinton-townhouse": ["eglinton", "townhouse", "town house"],
  "scarborough-bungalow": ["scarborough", "bungalow"],
  "kensington-mixed": ["kensington", "storefront"],
  "church-wellesley-sublet": ["church", "wellesley"],
  "harbord-house-sublet": ["harbord"],
};

function mentioned(text: string): Property[] {
  return PROPERTIES.filter((p) => (KEYWORDS[p.id] ?? []).some((k) => text.includes(k)));
}

function currentProperty(ctx: AssistantContext): Property | undefined {
  const m = ctx.pathname.match(/^\/crm\/([^/]+)$/);
  return m ? PROPERTIES.find((p) => p.slug === m[1]) : undefined;
}

/** "$10,000", "10k", "ten thousand" (digits only), "25 grand". */
export function parseAmount(text: string): number | undefined {
  const m = text.match(/\$?\s*(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)\s*(k\b|thousand|grand)?/i);
  if (!m) return undefined;
  let n = Number(m[1].replace(/[,\s]/g, ""));
  if (!Number.isFinite(n)) return undefined;
  if (m[2]) n *= 1000;
  return n >= 500 ? Math.min(Math.round(n), 250000) : undefined;
}

const list = (names: string[]) =>
  names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

const PEOPLE =
  /\b(tenant|applicant|renter|occupant|screen|screening|background check|credit (score|check)|rank .*(tenant|applicant)|score .*(person|tenant|applicant)|evict|bad tenant|blacklist)\b/;

export function interpret(input: string, ctx: AssistantContext): AssistantReply {
  const text = input.toLowerCase().trim();
  if (!text) return { text: "Ask me about a budget, a comparison, or what an estimate is missing." };

  if (PEOPLE.test(text)) {
    return {
      text: "I cannot screen, rate or look up people. I can compare properties, costs and estimated returns.",
    };
  }

  const named = mentioned(text);
  const here = currentProperty(ctx);
  const amount = parseAmount(text);

  // The debrief: what is outstanding across the portfolio.
  if (!amount && /(attention|overdue|outstanding|debrief|brief me|waiting|today|this month|needs doing|to do)/.test(text)) {
    const briefing = buildBriefing();
    return {
      text: briefing.spoken.join(" "),
      href: "/#briefing",
      hrefLabel: "See the debrief",
    };
  }

  // Save the scenario on screen.
  if (/\bsave\b/.test(text) && /(scenario|plan|renovation|this)/.test(text)) {
    const params = new URLSearchParams(ctx.pathname === "/planner" ? ctx.search : "");
    if (!params.get("budget")) params.set("budget", "10000");
    params.set("save", "1");
    return {
      text: "Saved. You will find it under Saved scenarios in the planner.",
      href: `/planner?${params.toString()}`,
      hrefLabel: "Open the planner",
    };
  }

  // Budget question.
  if (amount) {
    const goal: PlanGoal = /(fastest|payback|soonest|quickest)/.test(text)
      ? "payback"
      : /(biggest|largest|most rent|rent increase|highest rent)/.test(text)
        ? "uplift"
        : "roi";
    const plan = planBudget(PROPERTIES, amount, goal, DEFAULT_ASSUMPTIONS);
    const href = `/planner?budget=${amount}&goal=${goal}`;
    if (!plan.selected.length) {
      return {
        text: `Nothing in your portfolio fits ${cad(amount)} at the high end of its cost range. I have opened the planner so you can see how close each option is.`,
        href,
        hrefLabel: "Open the planner",
      };
    }
    const picks = plan.selected.map((i) => `${i.upgrade.title.toLowerCase()} at ${i.property.nickname}`);
    const aim =
      goal === "payback" ? "the fastest estimated payback" : goal === "uplift" ? "the largest estimated rent uplift" : "the strongest estimated return";
    return {
      text: `With ${cad(amount)}, ${aim} is ${list(picks)}: about ${cadRange(plan.totals.cost, 100)} all-in, ${cadRange(plan.totals.annualUplift, 10)} more cash flow a year, payback in ${yearsRange(plan.totals.paybackYears)}. I have opened the full plan.`,
      href,
      hrefLabel: "Open the planner",
    };
  }

  // Compare.
  if (/compar|side by side|versus|\bvs\b|stack up|against/.test(text) && !/comparable/.test(text)) {
    const chosen = named.length >= 2 ? named : ctx.compareIds.length >= 2 ? PROPERTIES.filter((p) => ctx.compareIds.includes(p.id)) : PROPERTIES.filter((p) => p.status === "owned");
    const picked = chosen.slice(0, 3);
    return {
      text: `${list(picked.map((p) => p.nickname))}: open the planner to see them costed against each other.`,
      href: "/planner",
      hrefLabel: "Open the planner",
    };
  }

  // Track comparable listings.
  if (/(track|watch|follow|monitor)/.test(text) && /(comparable|comps|listing)/.test(text)) {
    const p = named[0] ?? here ?? PROPERTIES.find((x) => x.status === "owned");
    if (p) {
      return {
        text: `Tracking ${p.rent.comparables.length} comparable listings near ${p.nickname}. On sample data the list is fixed; it will update once the listings feed is connected.`,
        href: "/#briefing",
        hrefLabel: "See the comparables",
        effect: { kind: "track", propertyId: p.id },
      };
    }
  }

  // Missing expenses.
  if (/(missing|left out|not included|forgot)/.test(text) || (/expense/.test(text) && /estimate/.test(text))) {
    const p = named[0] ?? here ?? PROPERTIES.find((x) => x.status === "owned");
    if (p) {
      const items = p.missingExpenses;
      return {
        text: items.length
          ? `The estimate for ${p.nickname} has no figure yet for: ${list(items.map((i) => i.toLowerCase()))}. I have highlighted them on the cash-flow statement.`
          : `Nothing is flagged as missing from the estimate for ${p.nickname}.`,
        href: "/#briefing",
        hrefLabel: "Open the cash-flow statement",
      };
    }
  }

  // A named property: answer with its numbers rather than navigating away.
  if (named.length === 1) {
    const p = named[0];

    if (/(far|distance|close|near|walk|transit|subway|campus|station)/.test(text)) {
      const nearest = DEMAND_ANCHORS.map((a) => ({ a, d: haversineKm(p, a) })).sort((x, y) => x.d - y.d)[0];
      const minutes = Math.max(1, Math.round((nearest.d / 5) * 60));
      return {
        text: `${p.nickname} is about ${km(nearest.d)} from ${nearest.a.name}, roughly ${minutes} minutes on foot. Walking time is an estimate from the straight-line distance.`,
        href: "/#markets",
        hrefLabel: "See it on the map",
      };
    }

    const flow = cashFlowRange(p, DEFAULT_ASSUMPTIONS);
    const best = [...p.upgrades]
      .map((u) => ({ u, mid: (u.rentUplift.low + u.rentUplift.high) / 2 }))
      .sort((x, y) => y.mid - x.mid)[0];
    return {
      text: `${p.nickname} is estimated to rent for ${cadRange(p.rent.range, 50)} a month, leaving ${cadSignedRange(flow, 10)} after vacancy, running costs and financing.${
        best ? ` The upgrade with the largest estimated uplift is ${best.u.title.toLowerCase()}.` : ""
      }`,
      href: best ? "/planner?budget=10000" : crmHref("/planner"),
      hrefLabel: best ? "Open the planner" : "Open the CRM",
    };
  }

  if (/(sublet|sublease|head.?lease)/.test(text)) {
    return {
      text: "Here are the lease-and-sublet opportunities. Each one shows whether the owner's written consent has been verified.",
      href: crmHref("/planner"),
      hrefLabel: "Open the list",
    };
  }
  if (/(portfolio|my properties|what i own)/.test(text)) {
    return { text: "Here is your portfolio.", href: crmHref("/planner"), hrefLabel: "Open my portfolio" };
  }
  if (/(opportunit|browse|listings|properties|find|discover)/.test(text)) {
    return { text: "Here are the opportunities in the sample dataset.", href: crmHref("/planner"), hrefLabel: "Open the list" };
  }

  return {
    text: "I can plan a budget across your portfolio, compare properties, show what an estimate is missing, save a scenario, or track comparable listings. Try one of the examples below.",
  };
}
