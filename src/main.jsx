import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  Boxes,
  Package,
  CheckCircle2,
  ArrowUpRight,
  Clock3,
  Plus,
  Search,
  RefreshCw,
  Camera,
  Mic,
  Laptop,
  Cable,
  X,
  CornerDownLeft,
} from "lucide-react";
import "./style.css";
const icons = { Camera, Audio: Mic, Computer: Laptop, Accessory: Cable };
const filters = ["All items", "Available", "Checked out", "Overdue"];
const today = () => new Date().toISOString().slice(0, 10);
const status = (item) => (!item.loan ? 1 : item.loan.due < today() ? 3 : 2);
async function api(path = "", body) {
  const response = await fetch(
    "/api/items" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const result = await response.json();
  if (!response.ok) throw Error(result.error);
  return result;
}
function App() {
  const [items, setItems] = useState([]),
    [filter, setFilter] = useState(0),
    [query, setQuery] = useState(""),
    [selected, select] = useState(null),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true);
    fail("");
    try {
      setItems(await api());
    } catch {
      fail("Could not load inventory. Check the server and refresh.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);
  async function submit(event) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    fail("");
    try {
      const updated = await api(
        selected._id
          ? "/" + selected._id + (selected.loan ? "/return" : "/checkout")
          : "",
        selected.loan ? { id: selected.loan.id } : fields,
      );
      setItems((current) => [
        updated,
        ...current.filter((i) => i._id !== updated._id),
      ]);
      select(null);
      setQuery("");
      setFilter(0);
    } catch (e) {
      fail(e.message);
    } finally {
      setBusy(false);
    }
  }
  const matches = (item, f) =>
    !f || status(item) === f || (f === 2 && item.loan);
  const rows = items.filter(
    (i) =>
      matches(i, filter) &&
      [i.name, i._id, i.category, i.loan?.borrower]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const action = !selected
    ? null
    : !selected._id
      ? "Add item"
      : selected.loan
        ? "Return item"
        : "Check out";
  return (
    <>
      <header>
        <nav>
          <b>
            <Boxes /> Kitdesk
          </b>
          <span>Equipment desk</span>
          <button
            aria-label="Refresh inventory"
            disabled={busy}
            onClick={refresh}
          >
            <RefreshCw />
          </button>
        </nav>
      </header>
      <main>
        <section>
          <div>
            <small>WORKSPACE</small>
            <h1>Inventory</h1>
          </div>
          <button
            className="primary"
            disabled={busy}
            onClick={() => select({})}
          >
            <Plus /> Add item
          </button>
        </section>
        <div className="stats">
          {filters.map((label, index) => {
            const Icon = [Package, CheckCircle2, ArrowUpRight, Clock3][index];
            return (
              <button
                key={label}
                aria-pressed={filter === index}
                className={"tone" + index}
                onClick={() => setFilter(index)}
              >
                <i>
                  <Icon />
                </i>
                <div>
                  {label}
                  <strong>
                    {items.filter((i) => matches(i, index)).length}
                  </strong>
                </div>
              </button>
            );
          })}
        </div>
        {!selected && error && <p role="alert">{error}</p>}
        <article>
          <section>
            <h2>
              {filters[filter]} <em>{rows.length}</em>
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
          {rows.map((item) => {
            const Icon = icons[item.category];
            return (
              <div className="row" key={item._id}>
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
                <span className={"pill tone" + status(item)}>
                  {filters[status(item)]}
                </span>
                <span>{item.loan?.borrower || "—"}</span>
                <span className={status(item) === 3 ? "late" : ""}>
                  {item.loan
                    ? new Date(item.loan.due).toLocaleDateString("en-GB", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                        timeZone: "UTC",
                      })
                    : "—"}
                </span>
                <button
                  disabled={busy}
                  onClick={() => {
                    fail("");
                    select(item);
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
          })}
          {!rows.length && (
            <p>
              {busy
                ? "Loading…"
                : items.length
                  ? "No matching items. Try a different search or status."
                  : "Add an item to start tracking equipment."}
            </p>
          )}
        </article>
      </main>
      {selected && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal();
          }}
          onCancel={(e) => {
            e.preventDefault();
            if (!busy) {
              select(null);
              fail("");
            }
          }}
        >
          <form onSubmit={submit}>
            <section>
              <h2>{action}</h2>
              <button
                type="button"
                aria-label="Close"
                disabled={busy}
                onClick={() => {
                  select(null);
                  fail("");
                }}
              >
                <X />
              </button>
            </section>
            {selected._id ? (
              <>
                <b>
                  {selected.name} · {selected._id}
                </b>
                {selected.loan ? (
                  <p>
                    Confirm that {selected.loan.borrower} has returned this
                    item.
                  </p>
                ) : (
                  <>
                    <label>
                      Borrower
                      <input name="borrower" required maxLength={50} />
                    </label>
                    <label>
                      Due date (UTC)
                      <input name="due" type="date" min={today()} required />
                    </label>
                  </>
                )}
              </>
            ) : (
              <>
                <label>
                  Equipment name
                  <input name="name" required maxLength={60} />
                </label>
                <label>
                  Asset tag
                  <input
                    name="tag"
                    placeholder="KD-009"
                    pattern="[a-zA-Z0-9\-]+"
                    required
                    maxLength={16}
                  />
                </label>
                <label>
                  Category
                  <select name="category">
                    {Object.keys(icons).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                </label>
              </>
            )}
            {error && <div role="alert">{error}</div>}
            <button className="primary" disabled={busy}>
              {busy ? "Saving…" : action}
            </button>
          </form>
        </dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
