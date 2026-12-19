import React, { useEffect, useState } from "react";
import { Boxes, Plus, RefreshCw } from "lucide-react";
import { inventoryView } from "./inventory.js";
import { listItems, saveItem } from "./api.js";
import ItemDialog from "./components/ItemDialog.jsx";
import { Inventory, StatusCards } from "./components/Inventory.jsx";

export default function App() {
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function refresh() {
    setBusy(true);
    setError("");
    try {
      setItems(await listItems());
    } catch {
      setError("Could not load inventory. Check the server and refresh.");
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    refresh();
  }, []);

  function showSelection(item) {
    setError("");
    setSelected(item);
  }
  async function save(fields) {
    setBusy(true);
    setError("");
    try {
      const updated = await saveItem(selected, fields);
      setItems((current) => [
        updated,
        ...current.filter((i) => i._id !== updated._id),
      ]);
      setSelected(null);
      setQuery("");
      setFilter("all");
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  const { counts, rows } = inventoryView(items, filter, query);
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
            onClick={() => showSelection({})}
          >
            <Plus /> Add item
          </button>
        </section>

        <StatusCards counts={counts} filter={filter} setFilter={setFilter} />
        {!selected && error && <p role="alert">{error}</p>}
        <Inventory
          rows={rows}
          filter={filter}
          query={query}
          setQuery={setQuery}
          busy={busy}
          onSelect={showSelection}
          hasItems={items.length > 0}
        />
      </main>
      {selected && (
        <ItemDialog
          selected={selected}
          busy={busy}
          error={error}
          onClose={() => showSelection(null)}
          onSave={save}
        />
      )}
    </>
  );
}
