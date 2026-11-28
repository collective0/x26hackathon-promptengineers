import { maximumMoneyCents, portfolioLimit } from "./portfolio-store.js";

/**
 * @typedef {import("../../src/contracts/portfolio.ts").PortfolioProperty} Property
 * @typedef {{lat: number, lng: number}} Coordinates
 */

/** Same keys as amenityKeys in src/contracts/portfolio.ts. */
export const amenityOptions = [
  ["in-suite-laundry", "In-suite laundry"], ["dishwasher", "Dishwasher"], ["air-conditioning", "Air conditioning"],
  ["updated-kitchen", "Updated kitchen"], ["updated-bathroom", "Updated bathroom"], ["modern-flooring", "Modern flooring"],
  ["fresh-paint", "Fresh paint"], ["led-lighting", "LED lighting"], ["smart-lock", "Keyless entry"],
  ["furnished", "Furnished"], ["parking", "Parking"], ["ev-charger", "EV charger"],
];
const amenityKeys = new Set(amenityOptions.map(([key]) => key));

/** Reads amenity checkboxes only when the form recorded them (hidden `amenitiesRecorded` field). */
export function amenitiesFromForm(form, existing) {
  if (form.get("amenitiesRecorded") !== "1") return existing;
  return [...new Set(form.getAll("amenity").map(String).filter((key) => amenityKeys.has(key)))];
}

/** Stores an area score typed by the user, or keeps the OpenStreetMap one when unchanged. */
export function areaFromForm(form, existing) {
  const raw = String(form.get("areaIndex") ?? "").trim();
  if (!raw) return undefined;
  const index = Number(raw);
  if (!Number.isInteger(index) || index < 0 || index > 100) throw new Error("Enter an area score from 0 to 100.");
  if (existing && existing.index === index) return existing;
  return { index, source: "user", observedAt: new Date().toISOString() };
}

export function splitAddress(label) {
  const [address = "", city = ""] = String(label ?? "").split(",").map((part) => part.trim());
  return { address, city };
}

/** @param {unknown} value */
export function moneyCents(value) {
  if ((typeof value !== "string" && typeof value !== "number") || String(value).trim() === "") {
    throw new Error("Enter the monthly rent and costs in CAD.");
  }
  const amount = Number(value);
  const cents = Math.round(amount * 100);
  if (!Number.isFinite(amount) || amount < 0 || cents > maximumMoneyCents) {
    throw new Error("Enter amounts from $0 to $1,000,000 CAD.");
  }
  return cents;
}

/** @param {Coordinates | undefined} coordinates */
export function hasCoordinates(coordinates) {
  return coordinates && Number.isFinite(coordinates.lat) && Number.isFinite(coordinates.lng)
    && Math.abs(coordinates.lat) <= 90 && Math.abs(coordinates.lng) <= 180;
}

/** @param {FormData} form @param {Property | undefined} existing @param {Coordinates | undefined} coordinates @returns {Property} */
export function propertyFromForm(form, existing, coordinates) {
  const address = String(form.get("address") ?? "").trim();
  const city = String(form.get("city") ?? "").trim();
  const bedrooms = Number(form.get("bedrooms"));
  if (!address || address.length > 100 || !city || city.length > 60 || !Number.isInteger(bedrooms) || bedrooms < 0 || bedrooms > 8) {
    throw new Error("Enter a street address, Ontario city and bedroom count.");
  }
  const strategy = form.get("strategy") === "lease-to-sublet" ? "lease-to-sublet" : "buy-to-rent";
  const amenities = amenitiesFromForm(form, existing?.amenities);
  const condition = ["dated", "average", "updated"].includes(String(form.get("condition"))) ? String(form.get("condition")) : existing?.condition;
  const moved = existing && (existing.address !== address || existing.city !== city);
  const kept = form.has("areaIndex") ? areaFromForm(form, existing?.area) : existing?.area;
  // A map-derived score belongs to the old address; a new address needs a new lookup.
  const area = moved && kept === existing?.area && kept?.source === "openstreetmap" ? undefined : kept;
  return {
    id: existing?.id ?? crypto.randomUUID(),
    address,
    city,
    bedrooms,
    strategy,
    subletPermission: strategy === "lease-to-sublet" && form.get("permission") === "on",
    monthlyRentCents: moneyCents(form.get("rent")),
    // Legacy CRM expenses are carried into the separate "other costs" field.
    monthlyMaintenanceCents: moneyCents(form.get("maintenance") || "0"),
    monthlyOtherCostCents: moneyCents(form.get("expense") || "0"),
    monthlyPaymentCents: moneyCents(form.get("payment") || "0"),
    observedAt: new Date().toISOString(),
    ...(hasCoordinates(coordinates) ? { coordinates } : {}),
    upgrades: existing?.upgrades ?? [],
    ...(amenities ? { amenities } : {}),
    ...(condition ? { condition } : {}),
    ...(area ? { area } : {}),
  };
}

/** @param {Property[]} entries @param {Property} record */
export function replaceProperty(entries, record) {
  if (entries.some((property) => property.id === record.id)) {
    return entries.map((property) => property.id === record.id ? record : property);
  }
  if (entries.length >= portfolioLimit) throw new Error(`Your portfolio can contain up to ${portfolioLimit} properties.`);
  return [...entries, record];
}

/**
 * Imports legacy pins only when figures were entered. Keeps a previously saved
 * property's quotes and financial data and adds its map coordinates if needed.
 * @param {Property[]} entries
 * @param {{address?: string, lat: number, lng: number}[]} pins
 * @param {Record<string, {rent?: number | null, expense?: number | null}>} figures
 */
export function migrateCrmProperties(entries, pins, figures) {
  let properties = entries;
  const imported = new Set();
  for (const pin of pins) {
    const key = `${pin.lat},${pin.lng}`;
    const old = figures[key];
    const { address, city } = splitAddress(pin.address);
    if (typeof old?.rent !== "number" || !address || !city) continue;
    const existing = properties.find((p) => p.address.toLowerCase() === address.toLowerCase() && p.city.toLowerCase() === city.toLowerCase());
    try {
      const coordinates = hasCoordinates(pin) ? { lat: pin.lat, lng: pin.lng } : undefined;
      let record;
      if (existing) {
        record = { ...existing, coordinates: existing.coordinates ?? coordinates };
      } else {
        const form = new FormData();
        for (const [name, value] of Object.entries({ address, city, bedrooms: 2, rent: old.rent, expense: old.expense ?? 0 })) {
          form.set(name, String(value));
        }
        record = propertyFromForm(form, undefined, coordinates);
      }
      properties = replaceProperty(properties, record);
      imported.add(key);
    } catch {
      // The older address and figures remain in the CRM if they need correction.
    }
  }
  return { properties, imported };
}
