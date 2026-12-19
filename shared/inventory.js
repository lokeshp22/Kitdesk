export const categories = ["Camera", "Audio", "Computer", "Accessory"];
export const limits = { tag: 16, name: 60, borrower: 50 };
export const tagPattern = String.raw`[a-zA-Z0-9\-]+`;
export function utcDay(offset = 0) {
  return new Date(Date.now() + 86400000 * offset).toISOString().slice(0, 10);
}
export function validDueDate(value, today = utcDay()) {
  if (
    typeof value !== "string" ||
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    value < today
  )
    return false;
  // Date.parse normalizes impossible dates such as February 30.
  return (
    Number.isFinite(Date.parse(value)) &&
    new Date(value).toISOString().slice(0, 10) === value
  );
}
