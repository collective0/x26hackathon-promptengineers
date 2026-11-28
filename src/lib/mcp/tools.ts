import type { Property, Range } from "@/contracts/property";
import { buildBriefing } from "@/lib/briefing";
import { PROPERTIES, findProperty } from "@/lib/data";
import { DEFAULT_ASSUMPTIONS, cashFlow, cashFlowRange, mid, planBudget } from "@/lib/finance";
import {
  STATUS_LABEL,
  STRATEGY_LABEL,
  TYPE_LABEL,
  cad,
  cadRange,
  cadSigned,
  cadSignedRange,
  pct,
  pctRange,
  yearsRange,
} from "@/lib/format";
import { PARTNER_CRM_URL } from "@/lib/links";

/**
 * The tool layer behind the MCP server at /api/mcp.
 *
 * Every handler is synchronous, in-memory and read-only: it calls the same
 * pure functions the pages call, so a spoken answer and the screen can never
 * disagree. Nothing here throws — a handler returns either a value or a
 * failure the transport turns into a JSON-RPC error or an error result.
 *
 * Two rules shape every result:
 *  - `spoken` carries the numbers. VoiceOS narrates from the JSON, so a figure
 *    that only exists in a card cannot be said out loud.
 *  - `url` is an absolute https link to the page that shows the same numbers,
 *    because opening a link in the browser is the only thing VoiceOS can do
 *    inside this app.
 */

export type ToolContext = {
  /** Absolute origin of the incoming request, e.g. "https://turnover.app". */
  origin: string;
};

export type ToolFailure = {
  /** `invalid_params` becomes JSON-RPC -32602; `tool_error` an isError result. */
  kind: "invalid_params" | "tool_error";
  message: string;
};

export type ToolOutcome =
  | { ok: true; value: Record<string, unknown> }
  | { ok: false; error: ToolFailure };

type JsonSchema = {
  type: "object";
  properties: Record<string, unknown>;
  required?: string[];
  additionalProperties: false;
};

export type ToolDefinition = {
  name: string;
  /** Short human title, shown by MCP clients and on the setup page. */
  title: string;
  /** What the agent reads when choosing a tool. */
  description: string;
  /** One plain sentence for the setup page. */
  blurb: string;
  /** The inputs in words, for the setup page. */
  inputHint: string;
  /** Phrases a person can say. Used on the setup page and in the demo. */
  examples: string[];
  inputSchema: JsonSchema;
  run: (args: Record<string, unknown>, ctx: ToolContext) => ToolOutcome;
};

const ESTIMATE_NOTE = "Sample Toronto dataset. Planning estimates, not an appraisal.";

/* ---------------------------------------------------------------- helpers */

const absolute = (ctx: ToolContext, path: string) => new URL(path, ctx.origin).toString();

/** The partner CRM when it is configured, otherwise this site's home page. */
const crmUrl = (ctx: ToolContext, fallback = "/") => absolute(ctx, PARTNER_CRM_URL || fallback);

const whole = (n: number) => (Number.isFinite(n) ? Math.round(n) : null);
const oneDp = (n: number) => (Number.isFinite(n) ? Math.round(n * 10) / 10 : null);
const finiteRange = (r: Range) => Number.isFinite(r.low) && Number.isFinite(r.high);

const moneyRange = (r: Range, step = 10) => ({
  low: whole(r.low),
  high: whole(r.high),
  label: cadRange(r, step),
});

const signedMoneyRange = (r: Range, step = 10) => ({
  low: whole(r.low),
  high: whole(r.high),
  label: cadSignedRange(r, step),
});

const yearsOut = (r: Range) => ({ low: oneDp(r.low), high: oneDp(r.high), label: yearsRange(r) });

const percentOut = (r: Range) => ({
  low: oneDp(r.low),
  high: oneDp(r.high),
  label: finiteRange(r) ? pctRange(r) : "not recoverable",
});

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

/** Joins spoken sentences, capitalising each one — nicknames start with "the". */
const sentences = (...parts: Array<string | false | undefined>) =>
  parts
    .filter((p): p is string => Boolean(p))
    .map(cap)
    .join(" ");

const joinList = (parts: string[]) =>
  parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

/** Lowercase, punctuation-free, leading "the" removed: "The Annex Duplex" -> "annex duplex". */
const normalise = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .replace(/^the\s+/, "");

const VALID_PROPERTY_NAMES = PROPERTIES.map((p) => `${p.nickname} (${p.slug})`).join(", ");

/**
 * Resolves what a person said to a property: an exact id or slug first, then
 * an exact nickname, then a partial match on any of the three.
 */
export function resolveProperty(query: string): Property | undefined {
  const raw = query.trim();
  if (!raw) return undefined;

  const exact = findProperty(raw);
  if (exact) return exact;

  const q = normalise(raw);
  if (!q) return undefined;

  const keys = (p: Property) => [normalise(p.slug), normalise(p.id), normalise(p.nickname)];

  const sameName = PROPERTIES.find((p) => keys(p).includes(q));
  if (sameName) return sameName;

  const contained = PROPERTIES.find((p) => keys(p).some((k) => k.includes(q) || q.includes(k)));
  if (contained) return contained;

  // Last resort: every word the person said appears in one of the keys.
  const words = q.split(" ").filter((w) => w.length > 2);
  if (!words.length) return undefined;
  return PROPERTIES.find((p) => {
    const hay = keys(p).join(" ");
    return words.every((w) => hay.includes(w));
  });
}

const unknownProperty = (query: string): ToolFailure => ({
  kind: "tool_error",
  message: `No property matches "${query}". Valid names and slugs are: ${VALID_PROPERTY_NAMES}.`,
});

/* -------------------------------------------------------- shared measures */

/** The measures every property-shaped answer reports, from the same functions the pages use. */
function measures(p: Property) {
  const cf = cashFlow(p, DEFAULT_ASSUMPTIONS);
  const range = cashFlowRange(p, DEFAULT_ASSUMPTIONS);
  return {
    cf,
    range,
    out: {
      nickname: p.nickname,
      slug: p.slug,
      title: p.title,
      neighbourhood: p.neighbourhood,
      city: p.city,
      type: TYPE_LABEL[p.type] ?? p.type,
      strategy: STRATEGY_LABEL[p.strategy] ?? p.strategy,
      status: STATUS_LABEL[p.status] ?? p.status,
      units: p.units,
      beds: p.beds,
      baths: p.baths,
      sqft: p.sqft,
      rent: {
        low: p.rent.range.low,
        high: p.rent.range.high,
        label: cadRange(p.rent.range),
        confidence: p.rent.confidence,
        asOf: p.rent.asOf,
        basis: p.currentRent ? "rent collected today" : "estimated midpoint of the range",
      },
      monthlyCashFlow: signedMoneyRange(range),
      cashFlowAtMidRent: { amount: cf.net, label: cadSigned(cf.net) },
      noiMonthly: { amount: cf.noi, label: cad(cf.noi) },
      annualNet: { amount: cf.annualNet, label: cad(cf.annualNet) },
      cashInvested: { amount: cf.cashInvested, label: cad(cf.cashInvested) },
      capRatePct: cf.capRatePct === undefined ? null : oneDp(cf.capRatePct),
      cashOnCashPct: cf.cashOnCashPct === undefined ? null : oneDp(cf.cashOnCashPct),
      price: p.price ?? null,
      priceLabel: p.price ? cad(p.price) : null,
      headLeaseRent: p.headLease?.monthlyRent ?? null,
      headLeaseRentLabel: p.headLease ? cad(p.headLease.monthlyRent) : null,
      headLeasePermission: p.headLease?.permission ?? null,
      missingExpenses: p.missingExpenses,
      vacancyPct: p.demand.vacancyPct,
      walkToTransitMin: p.demand.walkToTransitMin,
    },
  };
}

const returnsPhrase = (cf: ReturnType<typeof cashFlow>) => {
  const bits: string[] = [];
  if (cf.capRatePct !== undefined) bits.push(`a ${pct(cf.capRatePct)} cap rate`);
  if (cf.cashOnCashPct !== undefined) bits.push(`${pct(cf.cashOnCashPct)} cash on cash`);
  return bits.length ? `, ${joinList(bits)}` : "";
};

/* ------------------------------------------------------------- validation */

function readString(args: Record<string, unknown>, key: string): string | ToolFailure {
  const value = args[key];
  if (typeof value !== "string" || !value.trim()) {
    return { kind: "invalid_params", message: `"${key}" is required and must be a non-empty string.` };
  }
  return value;
}

function readEnum<T extends string>(
  args: Record<string, unknown>,
  key: string,
  allowed: readonly T[],
  fallback: T,
): T | ToolFailure {
  const value = args[key];
  if (value === undefined || value === null || value === "") return fallback;
  if (typeof value !== "string" || !allowed.includes(value as T)) {
    return { kind: "invalid_params", message: `"${key}" must be one of: ${allowed.join(", ")}.` };
  }
  return value as T;
}

const isFailure = (v: unknown): v is ToolFailure =>
  typeof v === "object" && v !== null && "kind" in v && "message" in v;

/* ------------------------------------------------------------------ tools */

const FILTERS = {
  all: { phrase: "in the sample dataset", match: () => true },
  portfolio: { phrase: "in your portfolio", match: (p: Property) => p.status === "owned" },
  opportunities: { phrase: "on your watch list", match: (p: Property) => p.status !== "owned" },
  "lease-sublet": {
    phrase: "on a lease-and-sublet strategy",
    match: (p: Property) => p.strategy === "lease-sublet",
  },
} as const;

type FilterName = keyof typeof FILTERS;
const FILTER_NAMES = Object.keys(FILTERS) as FilterName[];

const GOALS = ["roi", "payback", "uplift"] as const;
type Goal = (typeof GOALS)[number];

const GOAL_PHRASE: Record<Goal, string> = {
  roi: "the most cash flow for each dollar spent",
  payback: "the fastest payback",
  uplift: "the biggest rent increase",
};

const BUDGET_MIN = 1000;
const BUDGET_MAX = 250000;

export const TOOLS: ToolDefinition[] = [
  {
    name: "get_portfolio_briefing",
    title: "Portfolio briefing",
    description:
      "Read out what needs attention across the landlord's portfolio: what is overdue, what is due this month, what is booked in, what is planned but not booked, and the estimated cost of the pressing work. Takes no arguments. Use this for 'what needs my attention', 'debrief me' or 'what is overdue'.",
    blurb: "Reads out the open work across the portfolio: overdue, due this month, booked and merely planned.",
    inputHint: "No inputs.",
    examples: [
      "Give me my portfolio debrief.",
      "What is overdue across my portfolio?",
      "What needs my attention this month?",
    ],
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    run: (_args, ctx) => {
      const b = buildBriefing();
      return {
        ok: true,
        value: {
          generatedFor: b.generatedFor,
          counts: b.counts,
          committedCost: b.committedCost,
          committedCostLabel: cad(b.committedCost),
          groups: b.groups.map((g) => ({
            urgency: g.urgency,
            label: g.label,
            tasks: g.tasks.map((t) => {
              const p = findProperty(t.propertyId);
              return {
                id: t.id,
                property: p?.nickname ?? t.propertyId,
                slug: p?.slug ?? t.propertyId,
                kind: t.kind,
                title: t.title,
                detail: t.detail,
                days: t.days,
                cost: t.cost ?? null,
                costLabel: t.cost ? cad(t.cost) : null,
                raisedBy: t.raisedBy,
              };
            }),
          })),
          spoken: b.spoken.join(" "),
          url: absolute(ctx, "/"),
          note: ESTIMATE_NOTE,
        },
      };
    },
  },

  {
    name: "list_properties",
    title: "List properties",
    description:
      "List the properties with their estimated rent range and estimated monthly cash-flow range. Optional 'filter': 'portfolio' for the ones owned, 'opportunities' for the ones being analysed or watched, 'lease-sublet' for the lease-and-sublet plays, 'all' for everything (the default).",
    blurb: "Lists the properties with estimated rent and estimated monthly cash flow, as ranges.",
    inputHint: "filter (optional): all · portfolio · opportunities · lease-sublet",
    examples: [
      "What is in my portfolio right now?",
      "List the opportunities you are tracking.",
      "Show me the lease and sublet options.",
    ],
    inputSchema: {
      type: "object",
      properties: {
        filter: {
          type: "string",
          enum: FILTER_NAMES,
          description: "Which slice of the dataset to list. Defaults to 'all'.",
        },
      },
      additionalProperties: false,
    },
    run: (args, ctx) => {
      const filter = readEnum(args, "filter", FILTER_NAMES, "all");
      if (isFailure(filter)) return { ok: false, error: filter };

      const matched = PROPERTIES.filter(FILTERS[filter].match);
      const rows = matched.map((p) => {
        const { out } = measures(p);
        return {
          nickname: out.nickname,
          slug: out.slug,
          neighbourhood: out.neighbourhood,
          type: out.type,
          strategy: out.strategy,
          status: out.status,
          units: out.units,
          rent: out.rent,
          monthlyCashFlow: out.monthlyCashFlow,
          price: out.price,
          priceLabel: out.priceLabel,
          headLeaseRent: out.headLeaseRent,
          headLeaseRentLabel: out.headLeaseRentLabel,
        };
      });

      const totalRent = matched.reduce<Range>(
        (s, p) => ({ low: s.low + p.rent.range.low, high: s.high + p.rent.range.high }),
        { low: 0, high: 0 },
      );
      const totalCashFlow = matched.reduce<Range>(
        (s, p) => {
          const r = cashFlowRange(p, DEFAULT_ASSUMPTIONS);
          return { low: s.low + r.low, high: s.high + r.high };
        },
        { low: 0, high: 0 },
      );

      const headline = rows
        .slice(0, 3)
        .map(
          (r) =>
            `${r.nickname} in ${r.neighbourhood}, rent ${r.rent.label} and cash flow ${r.monthlyCashFlow.label} a month`,
        );

      const spoken = rows.length
        ? sentences(
            `${rows.length} ${rows.length === 1 ? "property" : "properties"} ${FILTERS[filter].phrase}, with estimated rent of ${cadRange(totalRent, 100)} a month in total and estimated cash flow of ${cadSignedRange(totalCashFlow, 10)}.`,
            `${joinList(headline)}.`,
            rows.length > 3 && `Plus ${rows.length - 3} more.`,
          )
        : `Nothing in the dataset is ${FILTERS[filter].phrase}.`;

      return {
        ok: true,
        value: {
          filter,
          count: rows.length,
          properties: rows,
          totals: { rent: moneyRange(totalRent, 100), monthlyCashFlow: signedMoneyRange(totalCashFlow) },
          spoken,
          url: crmUrl(ctx),
          note: ESTIMATE_NOTE,
        },
      };
    },
  },

  {
    name: "get_property_numbers",
    title: "Property numbers",
    description:
      "The full numbers for one property: estimated rent range with its confidence, every line of the monthly cash-flow statement, net operating income, net cash flow, cap rate, cash-on-cash return, and the expense lines the estimate has no figure for yet. 'property' accepts a nickname, slug or id such as 'the Annex duplex' or 'annex-duplex'; a partial name works.",
    blurb: "Gives one property's rent range, full cash-flow statement, returns, and what the estimate is still missing.",
    inputHint: "property (required): a nickname, slug or id, e.g. “the Annex duplex”",
    examples: [
      "What are the numbers on the Annex duplex?",
      "What is the Leslieville semi missing from its estimate?",
      "How much cash flow does the Junction triplex make?",
    ],
    inputSchema: {
      type: "object",
      properties: {
        property: {
          type: "string",
          description: "Nickname, slug or id of the property, e.g. 'the Annex duplex' or 'annex-duplex'.",
          minLength: 1,
        },
      },
      required: ["property"],
      additionalProperties: false,
    },
    run: (args, ctx) => {
      const query = readString(args, "property");
      if (isFailure(query)) return { ok: false, error: query };

      const p = resolveProperty(query);
      if (!p) return { ok: false, error: unknownProperty(query) };

      const { cf, range, out } = measures(p);
      const missing = p.missingExpenses.length
        ? `, and the estimate still has no figure for ${joinList(p.missingExpenses.map((m) => m.toLowerCase()))}`
        : "";

      return {
        ok: true,
        value: {
          property: {
            nickname: out.nickname,
            slug: out.slug,
            title: out.title,
            neighbourhood: out.neighbourhood,
            city: out.city,
            type: out.type,
            strategy: out.strategy,
            status: out.status,
            units: out.units,
            beds: out.beds,
            baths: out.baths,
            sqft: out.sqft,
            yearBuilt: p.yearBuilt,
            price: out.price,
            priceLabel: out.priceLabel,
            headLeaseRent: out.headLeaseRent,
            headLeaseRentLabel: out.headLeaseRentLabel,
            headLeasePermission: out.headLeasePermission,
          },
          rent: out.rent,
          monthlyCashFlowRange: out.monthlyCashFlow,
          cashFlow: {
            rentUsed: cf.rent,
            rentUsedLabel: cad(cf.rent),
            lines: cf.lines.map((l) => ({
              key: l.key,
              label: l.label,
              amount: l.amount,
              amountLabel: cadSigned(l.amount),
              note: l.note ?? null,
            })),
            noiMonthly: cf.noi,
            noiMonthlyLabel: cad(cf.noi),
            netMonthly: cf.net,
            netMonthlyLabel: cadSigned(cf.net),
            annualNet: cf.annualNet,
            annualNetLabel: cad(cf.annualNet),
            cashInvested: cf.cashInvested,
            cashInvestedLabel: cad(cf.cashInvested),
            capRatePct: out.capRatePct,
            capRateLabel: cf.capRatePct === undefined ? null : pct(cf.capRatePct),
            cashOnCashPct: out.cashOnCashPct,
            cashOnCashLabel: cf.cashOnCashPct === undefined ? null : pct(cf.cashOnCashPct),
          },
          missingExpenses: p.missingExpenses,
          demand: { vacancyPct: out.vacancyPct, walkToTransitMin: out.walkToTransitMin, notes: p.demand.notes },
          assumptions: DEFAULT_ASSUMPTIONS,
          source: p.source,
          spoken: sentences(
            `${p.nickname} is estimated to rent for ${cadRange(p.rent.range)} a month at ${p.rent.confidence} confidence, with monthly cash flow between ${cadSigned(range.low)} and ${cadSigned(range.high)}.`,
            `On the ${out.rent.basis} of ${cad(cf.rent)}, net operating income is ${cad(cf.noi)} a month and cash flow is ${cadSigned(cf.net)}${returnsPhrase(cf)}${missing}.`,
          ),
          url: crmUrl(ctx),
          note: ESTIMATE_NOTE,
        },
      };
    },
  },

  {
    name: "rank_upgrades_for_budget",
    title: "Rank upgrades for a budget",
    description:
      "Answers 'I have $X, which of my properties should I improve?'. Costs every upgrade on every owned property, then picks the combination that does the most with the budget at the cautious end of its cost range. 'budget' is in Canadian dollars between 1000 and 250000. 'goal' is 'roi' for the most cash flow per dollar spent (the default), 'payback' for the fastest recovery, or 'uplift' for the largest rent increase.",
    blurb: "Costs every upgrade across the owned properties and picks the best combination for a given budget.",
    inputHint: "budget (required): 1000–250000 CAD · goal (optional): roi · payback · uplift",
    examples: [
      "I have $10,000. Which of my properties should I improve?",
      "Where should $25,000 go if I want the fastest payback?",
      "What gets me the biggest rent increase for $50,000?",
    ],
    inputSchema: {
      type: "object",
      properties: {
        budget: {
          type: "number",
          description: "Renovation budget in Canadian dollars.",
          minimum: BUDGET_MIN,
          maximum: BUDGET_MAX,
        },
        goal: {
          type: "string",
          enum: GOALS,
          description: "What to optimise for. Defaults to 'roi'.",
        },
      },
      required: ["budget"],
      additionalProperties: false,
    },
    run: (args, ctx) => {
      const raw = args.budget;
      const budget = typeof raw === "string" ? Number(raw.replace(/[$,\s]/g, "")) : raw;
      if (typeof budget !== "number" || !Number.isFinite(budget)) {
        return {
          ok: false,
          error: {
            kind: "invalid_params",
            message: `"budget" is required and must be a number of Canadian dollars between ${BUDGET_MIN} and ${BUDGET_MAX}.`,
          },
        };
      }
      if (budget < BUDGET_MIN || budget > BUDGET_MAX) {
        return {
          ok: false,
          error: {
            kind: "invalid_params",
            message: `"budget" must be between ${BUDGET_MIN} and ${BUDGET_MAX}; got ${budget}.`,
          },
        };
      }
      const goal = readEnum<Goal>(args, "goal", GOALS, "roi");
      if (isFailure(goal)) return { ok: false, error: goal };

      const rounded = Math.round(budget);
      const plan = planBudget(PROPERTIES, rounded, goal, DEFAULT_ASSUMPTIONS);

      const item = (i: (typeof plan.items)[number]) => ({
        property: i.property.nickname,
        slug: i.property.slug,
        neighbourhood: i.property.neighbourhood,
        upgrade: i.upgrade.title,
        upgradeId: i.upgradeId,
        category: i.upgrade.category,
        summary: i.upgrade.summary,
        cost: moneyRange(i.cost, 100),
        annualUplift: moneyRange(i.annualUplift, 10),
        monthlyRentUplift: moneyRange(i.upgrade.rentUplift, 10),
        paybackYears: yearsOut(i.paybackYears),
        roiPct: percentOut(i.roiPct),
        weeksOfWork: i.upgrade.weeksOfWork,
        vacantDuringWork: i.upgrade.vacantDuringWork,
        confidence: i.upgrade.confidence,
        selected: i.selected,
        overBudget: i.overBudget,
      });

      const picks = plan.selected.map((i) => `${i.upgrade.title.toLowerCase()} at ${i.property.nickname}`);
      const spoken = plan.selected.length
        ? sentences(
            `With ${cad(rounded)}, going for ${GOAL_PHRASE[goal]}, put it into ${joinList(picks)}: about ${cadRange(plan.totals.cost, 100)} all in, ${cadRange(plan.totals.annualUplift, 10)} more cash flow a year, paying back in ${yearsRange(plan.totals.paybackYears)}.`,
            plan.totals.unspent > 0
              ? `That leaves ${cad(plan.totals.unspent)} of the budget unspent.`
              : "That puts the whole budget to work.",
          )
        : `Nothing in your portfolio fits ${cad(rounded)} at the high end of its cost range. The cheapest option is ${plan.items.length ? `${plan.items[0].upgrade.title.toLowerCase()} at ${plan.items[0].property.nickname}, ${cadRange(plan.items[0].cost, 100)}` : "not available"}.`;

      return {
        ok: true,
        value: {
          budget: rounded,
          budgetLabel: cad(rounded),
          goal,
          chosen: plan.selected.map(item),
          ranked: plan.items.slice(0, 12).map(item),
          rankedCount: plan.items.length,
          totals: {
            cost: moneyRange(plan.totals.cost, 100),
            annualUplift: moneyRange(plan.totals.annualUplift, 10),
            paybackYears: yearsOut(plan.totals.paybackYears),
            roiPct: percentOut(plan.totals.roiPct),
            unspent: Math.round(plan.totals.unspent),
            unspentLabel: cad(plan.totals.unspent),
          },
          assumptions: DEFAULT_ASSUMPTIONS,
          spoken,
          url: absolute(ctx, `/planner?budget=${rounded}&goal=${goal}`),
          note: ESTIMATE_NOTE,
        },
      };
    },
  },

  {
    name: "compare_properties",
    title: "Compare properties",
    description:
      "Compare two or three properties on the same measures: estimated rent range, estimated monthly cash-flow range, net operating income, net cash flow, cap rate, cash-on-cash return and price or head-lease rent. Each entry in 'properties' accepts a nickname, slug or id; a partial name works.",
    blurb: "Puts two or three properties side by side on rent, cash flow, cap rate and cash-on-cash return.",
    inputHint: "properties (required): an array of 2–3 nicknames, slugs or ids",
    examples: [
      "Compare the Annex duplex and the Leslieville semi.",
      "How does the Junction triplex stack up against the Danforth detached?",
      "Compare my three owned properties.",
    ],
    inputSchema: {
      type: "object",
      properties: {
        properties: {
          type: "array",
          description: "Two or three property nicknames, slugs or ids.",
          items: { type: "string", minLength: 1 },
          minItems: 2,
          maxItems: 3,
        },
      },
      required: ["properties"],
      additionalProperties: false,
    },
    run: (args, ctx) => {
      const raw = args.properties;
      if (!Array.isArray(raw)) {
        return {
          ok: false,
          error: {
            kind: "invalid_params",
            message: '"properties" is required and must be an array of 2 to 3 property names.',
          },
        };
      }
      if (raw.length < 2 || raw.length > 3) {
        return {
          ok: false,
          error: {
            kind: "invalid_params",
            message: `"properties" must hold 2 or 3 names; got ${raw.length}.`,
          },
        };
      }
      if (!raw.every((v): v is string => typeof v === "string" && v.trim().length > 0)) {
        return {
          ok: false,
          error: { kind: "invalid_params", message: '"properties" must hold non-empty strings.' },
        };
      }

      const resolved: Property[] = [];
      for (const query of raw) {
        const p = resolveProperty(query);
        if (!p) return { ok: false, error: unknownProperty(query) };
        if (!resolved.some((r) => r.id === p.id)) resolved.push(p);
      }
      if (resolved.length < 2) {
        return {
          ok: false,
          error: {
            kind: "tool_error",
            message: `Those names all resolve to ${resolved[0]?.nickname ?? "one property"}. Name two different properties, from: ${VALID_PROPERTY_NAMES}.`,
          },
        };
      }

      const rows = resolved.map((p) => {
        const { cf, range, out } = measures(p);
        return { p, cf, range, out };
      });
      const leader = rows.reduce((best, r) => (mid(r.range) > mid(best.range) ? r : best), rows[0]);

      const phrase = rows
        .map(
          (r) =>
            `${r.p.nickname} rents for ${cadRange(r.p.rent.range)} with cash flow ${cadSignedRange(r.range)} a month`,
        )
        .join("; ");

      return {
        ok: true,
        value: {
          count: rows.length,
          properties: rows.map((r) => r.out),
          leader: {
            nickname: leader.p.nickname,
            slug: leader.p.slug,
            reason: "highest midpoint estimated monthly cash flow",
            monthlyCashFlow: signedMoneyRange(leader.range),
          },
          spoken: sentences(
            `${phrase}.`,
            `On the midpoint rent, ${leader.p.nickname} has the stronger estimated cash flow at ${cadSigned(leader.cf.net)} a month${returnsPhrase(leader.cf)}.`,
          ),
          url: absolute(ctx, "/planner"),
          note: ESTIMATE_NOTE,
        },
      };
    },
  },
];

export const TOOL_NAMES = TOOLS.map((t) => t.name);

/** The tools/list payload: the MCP fields only, with read-only annotations. */
export function listTools() {
  return TOOLS.map((t) => ({
    name: t.name,
    title: t.title,
    description: t.description,
    inputSchema: t.inputSchema,
    annotations: {
      title: t.title,
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
  }));
}

/** Runs one tool. Never throws: every failure comes back as a ToolFailure. */
export function callTool(name: unknown, args: unknown, ctx: ToolContext): ToolOutcome {
  if (typeof name !== "string" || !name) {
    return {
      ok: false,
      error: { kind: "invalid_params", message: `"name" is required. Valid tools: ${TOOL_NAMES.join(", ")}.` },
    };
  }
  const tool = TOOLS.find((t) => t.name === name);
  if (!tool) {
    return {
      ok: false,
      error: { kind: "invalid_params", message: `Unknown tool "${name}". Valid tools: ${TOOL_NAMES.join(", ")}.` },
    };
  }
  if (args !== undefined && args !== null && (typeof args !== "object" || Array.isArray(args))) {
    return { ok: false, error: { kind: "invalid_params", message: '"arguments" must be an object.' } };
  }
  try {
    return tool.run((args ?? {}) as Record<string, unknown>, ctx);
  } catch (err) {
    return {
      ok: false,
      error: {
        kind: "tool_error",
        message: `${tool.name} failed while computing the answer: ${err instanceof Error ? err.message : String(err)}`,
      },
    };
  }
}
