export const defaultDisplayName = "Buildly User";
export const maxDisplayNameLength = 32;

export function normalizeDisplayName(value: string) {
  const name = value.trim().replace(/\s+/gu, " ");
  return name.length > 0 && name.length <= maxDisplayNameLength ? name : null;
}
