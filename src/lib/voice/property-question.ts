import { getSampleProperties } from "../fixtures/properties.ts";
import { generateBudgetPlan } from "../planning/budget-plan.ts";
import { portfolioCatalogue } from "../planning/portfolio.ts";
import type { PortfolioProperty } from "../../contracts/portfolio.ts";

export type VoiceAnswer = { text: string; dashboardPath: string | null };
const cad = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
const money = (cents: number) => cad.format(cents / 100);
const units: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18,
  nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const scales: Record<string, number> = { k: 1000, grand: 1000, thousand: 1000, million: 1000000 };
const word = `(?:${Object.keys(units).join("|")}|hundred|thousand|grand|million)`;
const spokenAmount = new RegExp(`\\b${word}(?:\\s+(?:and\\s+)?${word})*\\b`, "g");

function budgetInCents(question: string): number | null {
  question = question.replace(/\bwhich one\b|\bone of\b|\bone (?:property|upgrade)\b/g, "");
  if (/[-−]\s*\$?\s*\d|\b(?:negative|minus|cents|usd|eur)\b/i.test(question)) return null;
  const numeric = [...question.matchAll(/\b(\d[\d,]*(?:\.\d+)?)(?:\s*(k|grand|thousand|million)\b)?/g)];
  let dollars: number;
  if (numeric.length) {
    if (numeric.length !== 1) return null;
    const [, amount, scale] = numeric[0];
    if ([...question.replace(numeric[0][0], " ").matchAll(spokenAmount)].length) return null;
    const clean = amount.replace(/,$/, "");
    if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d{1,2})?$/.test(clean)) return null;
    dollars = Number(clean.replaceAll(",", "")) * (scales[scale] ?? 1);
  } else {
    const words = question.replace(/(?<=[a-z])-(?=[a-z])/g, " ").replace(/\ba (?=hundred|thousand|grand|million)/g, "one ");
    const matches = [...words.matchAll(spokenAmount)];
    if (matches.length !== 1 || /\b(?:half|quarter|point)\b/.test(words)) return null;
    let group = 0;
    dollars = 0;
    for (const token of matches[0][0].split(/\s+/)) {
      if (token === "and") continue;
      if (token === "hundred") group = (group || 1) * 100;
      else if (scales[token]) { dollars += (group || 1) * scales[token]; group = 0; }
      else group += units[token];
    }
    dollars += group;
  }
  const cents = Math.round(dollars * 100);
  return Number.isSafeInteger(cents) && cents >= 1 && cents <= 100000000 ? cents : null;
}

const reply = (text: string, dashboardPath: string | null = null): VoiceAnswer => ({ text, dashboardPath });

const streetTerms: Record<string, string> = {
  street: "(?:street|st)", st: "(?:street|st)",
  avenue: "(?:avenue|ave)", ave: "(?:avenue|ave)",
  road: "(?:road|rd)", rd: "(?:road|rd)",
  drive: "(?:drive|dr)", dr: "(?:drive|dr)",
};

function addressPattern(address: string) {
  const parts = address.toLowerCase().match(/[\p{L}\d]+/gu) ?? [];
  return new RegExp(`(?<![\\p{L}\\d])${parts.map((part) => streetTerms[part] ?? part).join("[^\\p{L}\\d]+")}(?![\\p{L}\\d])`, "u");
}

export function answerPropertyQuestion(
  input: string,
  portfolio: PortfolioProperty[] = [],
  context: { savedOnly?: boolean; propertyId?: string } = {},
): VoiceAnswer {
  const question = input.trim().toLowerCase();
  const sampleRequested = /\b(?:sample|demo)\b/.test(question);
  const useSaved = portfolio.length > 0 && !sampleRequested;
  const catalogue = useSaved ? portfolioCatalogue(portfolio) : undefined;
  const properties = catalogue?.properties ?? (context.savedOnly && !sampleRequested ? [] : getSampleProperties());
  const mentioned = properties.filter((item) => useSaved
    ? addressPattern(item.name).test(question)
    : new RegExp(`\\b${item.name.toLowerCase().split(" ")[0]}\\b`).test(question));
  const current = useSaved ? properties.find((entry) => entry.id === context.propertyId) : undefined;
  const selected = mentioned.length ? mentioned : current ? [current] : properties;
  const planning = /\b(?:budget|upgrades?|improve\w*|invest\w*|roi|r\.?o\.?i\.?|returns?|labor|labour|spend|dollars?|cad|annual (?:net )?(?:income|gain))\b|\$/.test(question);
  const portfolioQuestion = /\b(?:rents?|renting|rental income|expenses?|maintenance|monthly costs?|cash[- ]?flow|portfolio)\b/.test(question)
    || /\b(?:my|our|saved)\s+properties\b/.test(question);
  if (!properties.length && (planning || portfolioQuestion)) {
    return reply("Add a property and its monthly figures in your CRM. Then I can use those figures to answer. You can also ask for rents in an Ontario city.", "/dashboard");
  }
  if (!planning) {
    if (!portfolioQuestion) {
      return reply("Ask which upgrade has the best return for a CAD budget, what a property rents for, or what rental opportunities are available in an Ontario city.");
    }
    if (!mentioned.length && !current && /\b(?:rent (?:at|for|on)|property (?:called|named))\s+(?!(?:my|the|each|all)\b)/.test(question)) {
      return reply(useSaved ? "Say the full address from your saved portfolio." : "My sample portfolio includes Maple Duplex, Riverside Condo and Garden Suite. Which property do you mean?");
    }
    const rents = selected.map((p) => {
      if (!useSaved) return `${p.name} ranges from ${money(p.estimatedMonthlyRent.lowCents)} to ${money(p.estimatedMonthlyRent.highCents)} per month.`;
      const costs = p.estimatedMonthlyOperatingCosts.lowCents + p.estimatedMonthlyFinancingOrLeaseCost.lowCents;
      const saved = portfolio.find((entry) => entry.id === p.id);
      const maintenance = saved && /\bmaintenance\b/.test(question) ? `, including ${money(saved.monthlyMaintenanceCents)} recorded for maintenance` : "";
      return `${p.name} has ${money(p.estimatedMonthlyRent.lowCents)} in monthly rent and ${money(costs)} in recorded monthly costs${maintenance}, leaving ${money(p.estimatedMonthlyCashFlow.lowCents)} in monthly cash flow.`;
    });
    return reply(`${useSaved ? "From your saved portfolio." : "Estimated rent in the sample portfolio."} ${rents.join(" ")}`);
  }
  const budgetWords = useSaved ? mentioned.reduce((text, property) => text.replace(addressPattern(property.name), " "), question) : question;
  const budgetCents = budgetInCents(budgetWords);
  if (!budgetCents) return reply("Give me one CAD budget between $0.01 and $1,000,000. For example, where would $10,000 get the best ROI?");
  const objective = /\b(?:largest|most|maximize|highest|biggest|maximum|greatest|extra)\s+(?:extra |additional )?(?:(?:annual|net|rental|cash)\s+)*(?:income|gain|cash flow)\b|\b(?:annual-income|absolute gain)\b/.test(question) ? "annual-income" : "highest-roi";
  const propertyIds = selected.map((item) => item.id);
  const plan = generateBudgetPlan({ budgetCents, propertyIds, objective }, catalogue);
  const query = new URLSearchParams({ budgetCents: String(budgetCents), propertyIds: propertyIds.join(","), objective });
  const link = `${useSaved ? "/dashboard/portfolio" : "/dashboard"}?${query}`;
  if (!plan.recommendations.length) {
    const excluded = selected.every((p) => p.subletPermission === "unverified");
    if (excluded) return reply("Confirm permission to sublet and make improvements. The whole budget stays available.", link);
    if (catalogue && !catalogue.upgrades.some((upgrade) => propertyIds.includes(upgrade.propertyId))) {
      return reply("Record each property's current amenities, or add an upgrade quote with labor, materials and expected monthly benefit, to compare returns.", "/dashboard/portfolio");
    }
    return reply(useSaved ? "No eligible saved upgrade fits this budget. The whole budget stays available." : "No eligible sample upgrade fits this budget. The whole budget stays available.", link);
  }
  const projects = plan.recommendations.map((p) => `${p.title} at ${p.propertyName}`.replace(/\.$/, "")).join(". ");
  const labor = plan.recommendations.reduce((sum, p) => sum + p.costs.laborCents, 0);
  const annual = plan.estimatedAnnualNetIncomeIncrease;
  const rate = plan.estimatedAnnualReturnPercent!;
  const basis = plan.recommendations.some((p) => p.basis === "estimate")
    ? "using Turnover's cost and rent estimates for the missing amenity; get a quote before committing" : "using your saved figures";
  const next = plan.alternatives?.[0];
  const runnerUp = next ? ` Next best: ${next.title} at ${next.propertyName} for ${money(next.costs.totalCents)}, about ${next.estimatedAnnualReturnPercent.low}% a year.` : "";
  const estimate = useSaved
    ? `${rate.low}% estimated annual ROI on ${money(annual.lowCents)} in annual net gain ${basis}.${runnerUp}`
    : `${rate.low}% to ${rate.high}% estimated annual ROI on a sample net gain of ${money(annual.lowCents)} to ${money(annual.highCents)} per year`;
  return reply(`${projects}. Of your ${money(budgetCents)} budget, the project cost is ${money(plan.totalCostCents)} including ${money(labor)} in labor. You’d keep ${money(plan.unallocatedCents)}. That’s ${estimate}${useSaved ? "" : "."}`, link);
}
