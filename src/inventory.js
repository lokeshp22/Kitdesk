import { utcDay } from "../shared/inventory.js";
export const labels = {
  all: "All items",
  available: "Available",
  checkedOut: "Checked out",
  overdue: "Overdue",
};
export function inventoryView(items, filter, query, today = utcDay()) {
  const counts = { all: items.length, available: 0, checkedOut: 0, overdue: 0 };
  const rows = [];
  const term = query.trim().toLowerCase();
  for (const item of items) {
    const { name, _id, category, loan } = item;
    const status = !loan
      ? "available"
      : loan.due < today
        ? "overdue"
        : "checkedOut";
    counts[status]++;
    // Overdue loans also count towards the total currently checked out.
    if (status === "overdue") counts.checkedOut++;
    if (
      filter !== "all" &&
      filter !== status &&
      !(filter === "checkedOut" && loan)
    )
      continue;
    if (
      !term ||
      [name, _id, category, loan?.borrower]
        .join(" ")
        .toLowerCase()
        .includes(term)
    )
      rows.push({ item, status });
  }
  return { counts, rows };
}
