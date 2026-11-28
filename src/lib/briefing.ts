import type { Briefing, BriefingGroup, PortfolioTask, TaskUrgency } from "@/contracts/briefing";
import { TASKS } from "@/lib/data/tasks";
import { findProperty } from "@/lib/data";
import { cad } from "@/lib/format";

const ORDER: TaskUrgency[] = ["overdue", "due-soon", "scheduled", "planned"];

export const URGENCY_LABEL: Record<TaskUrgency, string> = {
  overdue: "Overdue",
  "due-soon": "Due this month",
  scheduled: "Booked in",
  planned: "Planned, not booked",
};

export const taskProperty = (t: PortfolioTask) => findProperty(t.propertyId);

const list = (parts: string[]) =>
  parts.length <= 1 ? (parts[0] ?? "") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

/**
 * Builds the debrief. The spoken lines are the point: VoiceOS narrates from
 * the JSON a tool returns, so everything that must be said out loud has to
 * be a sentence here, not only a number on a card.
 */
export function buildBriefing(tasks: PortfolioTask[] = TASKS): Briefing {
  const groups: BriefingGroup[] = ORDER.map((urgency) => ({
    urgency,
    label: URGENCY_LABEL[urgency],
    tasks: tasks.filter((t) => t.urgency === urgency).sort((a, b) => b.days - a.days),
  })).filter((g) => g.tasks.length > 0);

  const counts = ORDER.reduce(
    (acc, u) => ({ ...acc, [u]: tasks.filter((t) => t.urgency === u).length }),
    {} as Record<TaskUrgency, number>,
  );

  const pressing = tasks.filter((t) => t.urgency === "overdue" || t.urgency === "due-soon");
  const committedCost = pressing.reduce((sum, t) => sum + (t.cost ?? 0), 0);

  const overdue = tasks.filter((t) => t.urgency === "overdue");
  const soon = tasks.filter((t) => t.urgency === "due-soon");
  const planned = tasks.filter((t) => t.urgency === "planned");

  const name = (t: PortfolioTask) => taskProperty(t)?.nickname ?? "a property";
  const spoken: string[] = [];

  if (overdue.length) {
    const worst = overdue[0];
    spoken.push(
      `${overdue.length} ${overdue.length === 1 ? "job is" : "jobs are"} overdue. The oldest is ${worst.title.toLowerCase()} at ${name(worst)}, ${worst.days} days past due.`,
    );
  } else {
    spoken.push("Nothing is overdue.");
  }

  if (soon.length) {
    spoken.push(
      `${soon.length} more ${soon.length === 1 ? "is" : "are"} due this month: ${list(soon.map((t) => `${t.title.toLowerCase()} at ${name(t)}`))}.`,
    );
  }

  if (committedCost > 0) {
    spoken.push(`Together those come to about ${cad(committedCost)} in estimated costs.`);
  }

  if (planned.length) {
    spoken.push(
      `${planned.length} ${planned.length === 1 ? "renovation is" : "renovations are"} planned but not booked. Ask me where a budget should go and I will rank them.`,
    );
  }

  return { generatedFor: "Your portfolio", groups, counts, committedCost, spoken };
}
