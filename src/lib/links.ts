/**
 * The property CRM is a separate app built by the rest of the team. Point
 * this at its deployed address and every "Open the CRM" control on the site
 * follows. Keep the trailing slash off.
 *
 * It defaults to the team's deployed CRM. Set NEXT_PUBLIC_CRM_URL to point
 * elsewhere.
 */
export const PARTNER_CRM_URL = process.env.NEXT_PUBLIC_CRM_URL || "https://x26hackathon-promptengineers.vercel.app";

export const crmHref = (fallback = "/planner") => PARTNER_CRM_URL || fallback;

/** True when the CRM lives on another origin, so links need target and rel. */
export const crmIsExternal = PARTNER_CRM_URL.startsWith("http");
