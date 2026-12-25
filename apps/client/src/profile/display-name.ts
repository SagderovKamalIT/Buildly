export const defaultDisplayName = "Buildly User";
export const maxDisplayNameLength = 32;

export function displayNameStorageKey(accountId?: string) {
  const key = "buildly.displayName.v1";
  return accountId ? `${key}:${accountId}` : key;
}

export function normalizeDisplayName(value: string) {
  const name = value.trim().replace(/\s+/gu, " ");
  return name.length > 0 && name.length <= maxDisplayNameLength ? name : null;
}
