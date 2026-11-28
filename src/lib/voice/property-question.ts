import { getSampleProperties } from "../fixtures/properties.ts";
import { generateBudgetPlan } from "../planning/budget-plan.ts";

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

export function answerPropertyQuestion(input: string): VoiceAnswer {
  const question = input.trim().toLowerCase();
  const properties = getSampleProperties();
  const mentioned = properties.filter((item) => new RegExp(`\\b${item.name.toLowerCase().split(" ")[0]}\\b`).test(question));
  const selected = mentioned.length ? mentioned : properties;
  const planning = /\b(?:budget|upgrades?|improve\w*|invest\w*|roi|r\.?o\.?i\.?|returns?|labor|labour|spend|dollars?|cad|annual (?:net )?(?:income|gain))\b|\$/.test(question);
  if (!planning) {
    if (!/\b(?:rent|rents|properties|portfolio|list|show|property)\b/.test(question)) {
      return reply("I can compare a CAD improvement budget or tell you the estimated rent for a sample property. What would you like to check?");
    }
    if (!mentioned.length && /\b(?:rent (?:at|for|on)|property (?:called|named))\s+(?!(?:my|the|each|all)\b)/.test(question)) {
      return reply("My sample portfolio includes Maple Duplex, Riverside Condo and Garden Suite. Which property do you mean?");
    }
    const rents = selected.map((p) => `${p.name} ranges from ${money(p.estimatedMonthlyRent.lowCents)} to ${money(p.estimatedMonthlyRent.highCents)} per month.`);
    return reply(`Estimated rent in the sample portfolio. ${rents.join(" ")}`);
  }
  const budgetCents = budgetInCents(question);
  if (!budgetCents) return reply("Give me one CAD budget between $0.01 and $1,000,000. For example, where would $10,000 get the best ROI?");
  const objective = /\b(?:largest|most|maximize|highest|biggest|maximum|greatest|extra)\s+(?:extra |additional )?(?:(?:annual|net|rental|cash)\s+)*(?:income|gain|cash flow)\b|\b(?:annual-income|absolute gain)\b/.test(question) ? "annual-income" : "highest-roi";
  const propertyIds = selected.map((item) => item.id);
  const plan = generateBudgetPlan({ budgetCents, propertyIds, objective });
  const query = new URLSearchParams({ budgetCents: String(budgetCents), propertyIds: propertyIds.join(","), objective });
  const link = `/dashboard?${query}`;
  if (!plan.recommendations.length) {
    const excluded = selected.every((p) => p.subletPermission === "unverified");
    return reply(excluded ? "The sample owner permission for Garden Suite is unverified. The whole budget stays available." : "No eligible sample upgrade fits this budget. The whole budget stays available.", link);
  }
  const projects = plan.recommendations.map((p) => `${p.title} at ${p.propertyName}`).join(". ");
  const labor = plan.recommendations.reduce((sum, p) => sum + p.costs.laborCents, 0);
  const annual = plan.estimatedAnnualNetIncomeIncrease;
  const rate = plan.estimatedAnnualReturnPercent!;
  return reply(`${projects}. Of your ${money(budgetCents)} budget, the project cost is ${money(plan.totalCostCents)} including ${money(labor)} in labor. You’d keep ${money(plan.unallocatedCents)}. Estimated annual ROI is ${rate.low}% to ${rate.high}% on a sample net gain of ${money(annual.lowCents)} to ${money(annual.highCents)} per year.`, link);
}
