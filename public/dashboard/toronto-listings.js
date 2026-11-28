export const torontoListingDate = "Nov 28, 2026";
const observedAt = "2026-11-28T00:00:00.000Z";

// Advertised starting rents from the public listing pages in the project handoff.
/** @type {Array<[number, string, number, number, string]>} */
const rows = [
  [1, "77 Keewatin Ave.", 0, 2039, "https://www.greenwin.ca/apartments-for-rent/77-keewatin-ave"],
  [2, "88 Erskine Ave.", 1, 1749, "https://www.greenwin.ca/apartments-for-rent/88-erskine-ave"],
  [3, "133 Erskine Ave.", 2, 2500, "https://www.greenwin.ca/apartments-for-rent/133-erskine-ave"],
  [4, "2788 Keele St.", 0, 1598, "https://www.greenwin.ca/apartments-for-rent/2788-keele-st"],
  [5, "10 Ionview Rd.", 1, 1649, "https://www.greenwin.ca/apartments-for-rent/10-ionview-rd"],
  [6, "77 Huntley St.", 1, 1810, "https://www.rpmsi.ca/property/huntley-apartments-77-huntley/"],
  [7, "141 Davisville Ave.", 2, 2525, "https://www.rpmsi.ca/property/davisville-village-apartments-141-davisville/"],
  [8, "111 Davisville Ave.", 1, 1935, "https://www.rpmsi.ca/property/davisville-village-apartments-111-davisville/"],
  [9, "33 Davisville Ave.", 1, 1895, "https://www.rpmsi.ca/property/davisville-village-apartments-33-davisville/"],
  [10, "10 San Romanoway", 2, 2395, "https://www.rpmsi.ca/property/san-romanoway-apartments-10-san-romanoway/"],
];

const listings = rows.map(([number, address, bedrooms, rent, url]) => ({
  property: {
    id: `f0281128-a5c3-46ac-8ae0-${String(number).padStart(12, "0")}`, address, city: "Toronto", bedrooms,
    strategy: "lease-to-sublet", subletPermission: false, monthlyRentCents: rent * 100,
    monthlyMaintenanceCents: 0, monthlyOtherCostCents: 0, monthlyPaymentCents: rent * 100,
    observedAt, upgrades: [],
  },
  url,
}));

const byId = new Map(listings.map((listing) => [listing.property.id, listing]));
export const torontoPortfolioText = JSON.stringify(listings.map(({ property }) => property));

/** @param {import("../../src/contracts/portfolio.ts").PortfolioProperty | undefined} property */
export function torontoListingSource(property) {
  if (!property) return null;
  const listing = byId.get(property.id);
  if (!listing || property.address !== listing.property.address || property.city !== listing.property.city
    || property.bedrooms !== listing.property.bedrooms || property.monthlyRentCents !== listing.property.monthlyRentCents) {
    return null;
  }
  return { label: "Advertised starting rent", kind: /** @type {const} */ ("listing"), url: listing.url, observedAt };
}
