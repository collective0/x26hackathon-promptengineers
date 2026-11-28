import { marketNames, type DiscoveryQuery } from "../../contracts/discovery.ts";
import type { BudgetPlanRequest } from "../../contracts/turnover.ts";
import { generateRentalDraft } from "../calendar/drafts.ts";
import { fetchCalendarSource } from "../calendar/feed.ts";
import { datePlusDays, parseRentalCalendar, torontoDate, type CalendarAction } from "../calendar/rental-calendar.ts";
import { findRentalMarket } from "../discovery/rentals.ts";
import { generateBudgetPlan, ValidationError } from "../planning/budget-plan.ts";
import { portfolioCatalogue } from "../planning/portfolio.ts";
import type { VoiceWorkspace } from "./workspace.ts";

const documentTitles = {
  "rent-reminder": "Rent payment reminder",
  "new-lease": "Ontario standard lease draft",
  n4: "Ontario Form N4 preparation worksheet",
};

type CalendarQuery = { action?: CalendarAction; withinDays?: number };
type DocumentQuery = {
  action?: CalendarAction; eventId?: string; propertyId?: string;
  landlord?: string; tenant?: string; postal?: string; rentDay?: number; termEnd?: string;
};

export function workspaceTools(base: string, workspace: VoiceWorkspace) {
  const { portfolio, calendar } = workspace;
  const catalogue = portfolioCatalogue(portfolio);
  const documentsUrl = new URL("/dashboard/documents", base);

  async function calendarEvents({ action, withinDays = 90 }: CalendarQuery) {
    const today = torontoDate();
    let events = calendar.events;
    let calendarStatus = "imported";
    if (calendar.sourceUrl) {
      try {
        events = parseRentalCalendar(await fetchCalendarSource(calendar.sourceUrl), today);
        calendarStatus = "live";
      } catch { calendarStatus = "last-import-feed-unavailable"; }
    }
    const cutoff = datePlusDays(today, withinDays);
    const earliest = datePlusDays(today, -60);
    return {
      calendarStatus, dashboardUrl: documentsUrl.href,
      events: events.filter((event) => (!action || event.action === action)
        && (event.action === "n4" ? event.date >= earliest && event.date < today : event.date >= today && event.date <= cutoff)),
    };
  }

  return {
    listProperties: () => ({
      properties: catalogue.properties.map((summary, index) => ({
        ...summary, city: portfolio[index].city, bedrooms: portfolio[index].bedrooms,
        monthlyMaintenanceCents: portfolio[index].monthlyMaintenanceCents, upgradeQuoteCount: portfolio[index].upgrades.length,
      })),
      currency: "CAD", dataMode: "user-provided",
    }),
    planImprovements: (request: BudgetPlanRequest) => {
      if (!portfolio.length) throw new ValidationError("Add a rental property in your Turnover CRM first.");
      if (!catalogue.upgrades.length) throw new ValidationError("Add an itemized upgrade quote in your Turnover CRM first.");
      return generateBudgetPlan(request, catalogue);
    },
    async findRentals({ propertyId, ...query }: Partial<DiscoveryQuery> & { propertyId?: string }) {
      const selected = portfolio.find((property) => property.id === propertyId);
      if (propertyId && !selected) throw new ValidationError("Choose a property ID from your Turnover portfolio.");
      const cities = new Set(portfolio.map(({ city }) => city.toLowerCase()));
      const local = selected ?? (!query.city && cities.size === 1 ? portfolio[0] : undefined);
      const city = query.city ?? marketNames.find((name) => name.toLowerCase() === local?.city.toLowerCase());
      if (!city) throw new ValidationError("Which Ontario city should I search? You can also name a saved property.");
      return findRentalMarket({ ...query, city, bedrooms: query.bedrooms ?? (local ? Math.min(local.bedrooms, 3) : undefined) });
    },
    calendarEvents,
    async prepareDocument({ action, eventId, propertyId, landlord, tenant, postal, rentDay, termEnd }: DocumentQuery) {
      const calendarView = await calendarEvents({ action });
      const events = calendarView.events;
      const event = eventId ? events.find((item) => item.id === eventId) : events.length === 1 ? events[0] : undefined;
      if (!event) {
        throw new ValidationError(events.length
          ? "Choose a calendar event using List rental calendar events first."
          : "No matching rental event is available. Import or refresh your rental calendar in Turnover.");
      }
      const namedProperties = portfolio.filter((property) => event.title.toLowerCase().includes(property.address.toLowerCase()));
      const property = propertyId ? portfolio.find((item) => item.id === propertyId)
        : namedProperties.length === 1 ? namedProperties[0] : portfolio.length === 1 ? portfolio[0] : undefined;
      if (!property) throw new ValidationError("Choose a saved Turnover property for this event.");
      const link = new URL(documentsUrl);
      link.search = new URLSearchParams({ action: event.action, date: event.date, propertyId: property.id }).toString();
      const draft = event.action !== "n4" && landlord && tenant && postal && (event.action !== "new-lease" || rentDay)
        ? generateRentalDraft({ action: event.action, landlord, tenant, postal, address: property.address, city: property.city,
          eventDate: event.date, rentCents: property.monthlyRentCents, rentDay: rentDay ?? 1, termEnd: termEnd ?? "",
          periodStart: "", periodEnd: "", paidCents: 0, deliveryDate: "", terminationDate: "", confirmedArrears: false })
        : null;
      return {
        calendarStatus: calendarView.calendarStatus, event, title: documentTitles[event.action], property: property.address,
        rentCents: property.monthlyRentCents, draft, dashboardUrl: link.href,
        nextStep: event.action === "n4" ? "Review the rent ledger and complete the N4 worksheet in Turnover."
          : draft ? "Review the draft in Turnover before using it." : "Open Turnover to enter the parties, postal code and any lease details.",
      };
    },
  };
}
