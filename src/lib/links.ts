/**
 * The property CRM is a separate app built by the rest of the team. Point
 * this at its deployed address and every "Open the CRM" control on the site
 * follows. Keep the trailing slash off.
 *
 * While it is unset, the controls stay on this site and lead to the planner,
 * so nothing on the page is a dead end during a demo.
 */
export const PARTNER_CRM_URL = process.env.NEXT_PUBLIC_CRM_URL ?? "";

export const crmHref = (fallback = "/planner") => PARTNER_CRM_URL || fallback;

/** True when the CRM lives on another origin, so links need target and rel. */
export const crmIsExternal = PARTNER_CRM_URL.startsWith("http");
