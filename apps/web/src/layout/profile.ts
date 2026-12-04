/** Two-letter initials from an email's local part: "ada.phiri@x" -> "AP". */
export function initialsFromEmail(email: string | undefined): string {
  const local = (email ?? '').split('@')[0] ?? '';
  const parts = local.split(/[^a-z0-9]+/i).filter(Boolean);
  const letters =
    parts.length > 1
      ? `${parts[0]?.[0] ?? ''}${parts[1]?.[0] ?? ''}`
      : (parts[0] ?? '').slice(0, 2);
  return letters.toUpperCase() || '?';
}

/** "ada.phiri@x" -> "Ada Phiri". Display only; never sent anywhere. */
export function displayNameFromEmail(email: string | undefined): string {
  const local = (email ?? '').split('@')[0] ?? '';
  const words = local.split(/[^a-z0-9]+/i).filter(Boolean);
  if (words.length === 0) return 'Your account';
  return words.map((word) => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
}
