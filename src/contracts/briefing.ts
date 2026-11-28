/**
 * The portfolio's open work: what is overdue, what is booked, what is still
 * only a plan. This is what the assistant reads out when asked for a debrief.
 */

export type TaskKind = "repair" | "maintenance" | "inspection" | "renovation" | "admin";

export type TaskUrgency = "overdue" | "due-soon" | "scheduled" | "planned";

export type PortfolioTask = {
  id: string;
  propertyId: string;
  kind: TaskKind;
  urgency: TaskUrgency;
  title: string;
  /** One sentence a person would actually say about it. */
  detail: string;
  /** Days past due for "overdue", days remaining for "due-soon". */
  days: number;
  /** Estimated cost, CAD. Absent when there is no figure yet. */
  cost?: number;
  /** Who raised it, so the briefing can say where it came from. */
  raisedBy: "tenant" | "inspection" | "schedule" | "contractor";
};

export type BriefingGroup = {
  urgency: TaskUrgency;
  label: string;
  tasks: PortfolioTask[];
};

export type Briefing = {
  generatedFor: string;
  groups: BriefingGroup[];
  counts: Record<TaskUrgency, number>;
  /** Total estimated cost of everything overdue or due soon. */
  committedCost: number;
  /** What the assistant says out loud, as a few short sentences. */
  spoken: string[];
};
