import { z } from "zod";
import { ValidationError } from "../planning/budget-plan.ts";
import { datePlusDays, torontoDate, type CalendarAction } from "./rental-calendar.ts";

const name = z.string().trim().min(1).max(90);
const date = z.iso.date();
export const leaseSource = "https://forms.mgcs.gov.on.ca/en/dataset/047-2229";
export const leaseTemplateUrl = "https://forms.mgcs.gov.on.ca/dataset/edff7620-980b-455f-9666-643196d8312f/resource/44548947-1727-4928-81df-dfc33ffd649a/download/2229e_flat.pdf";
export const n4Source = "https://tribunalsontario.ca/ltb/forms-filing-and-fees/#notices-of-termination-for-landlords";
export const noticeInstructions = "https://tribunalsontario.ca/documents/ltb/Notices%20of%20Termination%20%26%20Instructions/N4.pdf";

const draftSchema = z.object({
  action: z.enum(["rent-reminder", "new-lease", "n4"]),
  landlord: name,
  tenant: name,
  address: z.string().trim().min(3).max(130),
  city: name,
  postal: z.string().trim().regex(/^[a-z]\d[a-z] ?\d[a-z]\d$/i, "Enter a Canadian postal code."),
  eventDate: date,
  rentCents: z.number().int().positive().max(10000000),
  termEnd: z.union([date, z.literal("")]),
  rentDay: z.number().int().min(1).max(28),
  periodStart: z.union([date, z.literal("")]),
  periodEnd: z.union([date, z.literal("")]),
  paidCents: z.number().int().min(0).max(10000000),
  deliveryDate: z.union([date, z.literal("")]),
  terminationDate: z.union([date, z.literal("")]),
  confirmedArrears: z.boolean(),
});

export type DraftInput = z.input<typeof draftSchema>;
export type RentalDraft = {
  title: string;
  filename: string;
  action: CalendarAction;
  sections: { heading: string; lines: string[] }[];
  officialUrl: string | null;
  fields: DraftInput;
};

const currency = new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD" });
const money = (amount: number) => `CAD ${currency.format(amount / 100)}`;

export function generateRentalDraft(input: DraftInput, today = torontoDate()): RentalDraft {
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) {
    const problem = parsed.error.issues[0];
    throw new ValidationError(problem?.path[0] === "postal" ? "Enter the unit’s Canadian postal code." : "Check the names, rental address, dates and rent amount.");
  }
  const d = parsed.data;
  const location = `${d.address}, ${d.city}, Ontario ${d.postal.toUpperCase()}`;
  const parties = { heading: "Parties and rental unit", lines: [`Landlord  ${d.landlord}`, `Tenant names  ${d.tenant}`, location] };
  if (d.action === "rent-reminder") return {
    title: "Rent payment reminder", filename: "turnover-rent-reminder", fields: d, action: d.action, officialUrl: null,
    sections: [{ heading: "Message to review", lines: [
      `Hello ${d.tenant},`,
      `This is a reminder that ${money(d.rentCents)} for ${location} ${d.eventDate < today ? "was" : "is"} due on ${d.eventDate}.`,
      "Please use the payment arrangements in your lease. Contact me if you need a copy of the payment details.",
      d.landlord,
    ] }],
  };
  if (d.action === "new-lease") {
    if (d.termEnd && d.termEnd <= d.eventDate) throw new ValidationError("Choose a fixed term end date after the lease starts.");
    return {
      title: "Ontario standard lease worksheet", filename: "turnover-ontario-lease-draft", fields: d, action: d.action, officialUrl: leaseSource,
      sections: [parties,
        { heading: "Term and rent", lines: [
          `Tenancy starts ${d.eventDate}.`,
          d.termEnd ? `Fixed term through ${d.termEnd}.` : "Monthly tenancy.",
          `Monthly rent ${money(d.rentCents)}, due on day ${d.rentDay} of each month.`,
          `Rent payable to ${d.landlord}.`,
        ] },
        { heading: "Complete the Standard Form of Lease", lines: [
          "Review the parties and dates. Fill in the service address, payment method, parking, included services and utilities.",
          "Record any deposit, insurance or additional terms that apply. Have all parties review and sign the completed Ontario standard form.",
        ] },
      ],
    };
  }
  if (!d.confirmedArrears || d.eventDate >= today || d.rentCents <= d.paidCents) {
    throw new ValidationError("Review the rent ledger and confirm an overdue balance for tenants still in possession.");
  }
  if (!d.periodStart || !d.periodEnd || d.periodEnd < d.periodStart || !d.deliveryDate || d.deliveryDate < today || d.deliveryDate <= d.eventDate
      || !d.terminationDate || d.terminationDate < datePlusDays(d.deliveryDate, 7)) {
    throw new ValidationError("Check the rent period and hand-delivery date. Use a termination date at least seven calendar days after planned hand delivery.");
  }
  return {
    title: "Ontario Form N4 preparation worksheet", filename: "turnover-ontario-n4-draft", fields: d, action: d.action, officialUrl: n4Source,
    sections: [parties,
      { heading: "Confirmed overdue rent ledger", lines: [
        `Rent period  ${d.periodStart} through ${d.periodEnd}`, `Rent due  ${d.eventDate}`,
        `Rent charged  ${money(d.rentCents)}`, `Rent paid  ${money(d.paidCents)}`, `Rent owing  ${money(d.rentCents - d.paidCents)}`,
      ] },
      { heading: "Review before completing Form N4", lines: [
        `Planned hand delivery  ${d.deliveryDate}`, `Proposed termination date  ${d.terminationDate}`,
        "Check the latest Landlord and Tenant Board instructions and dates. Update the rent ledger before transferring these entries to the official N4 form.",
        "Review each tenant’s name, the address and the required method of service. Keep the official signature and service steps separate from this worksheet.",
      ] },
    ],
  };
}
