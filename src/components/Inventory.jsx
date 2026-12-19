import React from "react";
import {
  Package,
  CheckCircle2,
  ArrowUpRight,
  Clock3,
  Search,
  Camera,
  Mic,
  Laptop,
  Cable,
  CornerDownLeft,
} from "lucide-react";
import { labels } from "../inventory.js";
const icons = { Camera, Audio: Mic, Computer: Laptop, Accessory: Cable };

const statIcons = {
  all: Package,
  available: CheckCircle2,
  checkedOut: ArrowUpRight,
  overdue: Clock3,
};
const dueFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});
export function StatusCards({ counts, filter, setFilter }) {
  return (
    <div className="stats">
      {Object.entries(labels).map(([key, label]) => {
        const Icon = statIcons[key];
        return (
          <button
            key={key}
            aria-pressed={filter === key}
            className={key}
            onClick={() => setFilter(key)}
          >
            <i>
              <Icon />
            </i>
            <div>
              {label}
              <strong>{counts[key]}</strong>
            </div>
          </button>
        );
      })}
    </div>
  );
}
function ItemRow({ item, status, busy, onSelect }) {
  const Icon = icons[item.category] ?? Package;
  return (
    <div className="row">
      <div className="equipment">
        <i>
          <Icon />
        </i>
        <div>
          <b>{item.name}</b>
          <div className="tag">
            {item._id} · {item.category}
          </div>
        </div>
      </div>
      <span className={"pill " + status}>{labels[status]}</span>
      <span>{item.loan?.borrower || "—"}</span>
      <span className={status === "overdue" ? "late" : ""}>
        {item.loan ? dueFormat.format(new Date(item.loan.due)) : "—"}
      </span>
      <button
        disabled={busy}
        onClick={() => {
          onSelect(item);
        }}
      >
        {item.loan ? (
          <>
            <CornerDownLeft /> Return
          </>
        ) : (
          <>
            Check out <ArrowUpRight />
          </>
        )}
      </button>
    </div>
  );
}
export function Inventory({
  rows,
  filter,
  query,
  setQuery,
  busy,
  onSelect,
  hasItems,
}) {
  return (
    <article>
      <section>
        <h2>
          {labels[filter]} <em>{rows.length}</em>
        </h2>
        <label className="search">
          <Search />
          <input
            aria-label="Search inventory"
            placeholder="Search items, tags or borrowers"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      </section>
      <div className="row headings">
        <span>Equipment</span>
        <span>Status</span>
        <span>Borrower</span>
        <span>Due date · UTC</span>
        <span>Action</span>
      </div>
      {rows.map(({ item, status }) => (
        <ItemRow
          key={item._id}
          item={item}
          status={status}
          busy={busy}
          onSelect={onSelect}
        />
      ))}{" "}
      {!rows.length && (
        <p>
          {busy
            ? "Loading…"
            : hasItems
              ? "No matching items. Try a different search or status."
              : "Add an item to start tracking equipment."}
        </p>
      )}
    </article>
  );
}
