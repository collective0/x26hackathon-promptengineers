/**
 * The comparison's address is its state: `/crm/compare?ids=a,b,c`.
 * Shared by the server (reading) and the client (writing); no React code here.
 */

export const COMPARE_PATH = "/crm/compare";

type Query = Record<string, string | string[] | undefined>;

/**
 * The ids named in the address, in order and without repeats.
 * `null` means the address names none at all (no `ids` parameter), which is
 * different from an empty list: `?ids=` is a deliberate "nothing selected".
 */
export function parseCompareIds(query: Query): string[] | null {
  const raw = query.ids;
  if (raw === undefined) return null;
  const joined = Array.isArray(raw) ? raw.join(",") : raw;
  return Array.from(
    new Set(
      joined
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
  );
}

export const compareHref = (ids: string[]) => `${COMPARE_PATH}?ids=${ids.map(encodeURIComponent).join(",")}`;
