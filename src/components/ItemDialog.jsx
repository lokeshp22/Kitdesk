import React from "react";
import { X } from "lucide-react";
import {
  categories,
  limits,
  tagPattern,
  utcDay,
} from "../../shared/inventory.js";
export default function ItemDialog({ selected, busy, error, onClose, onSave }) {
  const action = !selected._id
    ? "Add item"
    : selected.loan
      ? "Return item"
      : "Check out";
  function submit(event) {
    event.preventDefault();
    onSave(Object.fromEntries(new FormData(event.currentTarget)));
  }
  return (
    <dialog
      aria-labelledby="dialog-title"
      ref={(el) => {
        if (el && !el.open) el.showModal();
      }}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) {
          onClose();
        }
      }}
    >
      <form onSubmit={submit}>
        <section>
          <h2 id="dialog-title">{action}</h2>
          <button
            type="button"
            aria-label="Close"
            disabled={busy}
            onClick={() => {
              onClose();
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
                Confirm that {selected.loan.borrower} has returned this item.
              </p>
            ) : (
              <>
                <label>
                  Borrower
                  <input name="borrower" required maxLength={limits.borrower} />
                </label>
                <label>
                  Due date (UTC)
                  <input name="due" type="date" min={utcDay()} required />
                </label>
              </>
            )}
          </>
        ) : (
          <>
            <label>
              Equipment name
              <input name="name" required maxLength={limits.name} />
            </label>
            <label>
              Asset tag
              <input
                name="tag"
                placeholder="KD-009"
                pattern={tagPattern}
                required
                maxLength={limits.tag}
              />
            </label>
            <label>
              Category
              <select name="category">
                {categories.map((k) => (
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
  );
}
