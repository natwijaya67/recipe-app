import { useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { UNSORTED, tabDropId } from "../utils/groceryStores";

function NameInput({ initial, onDone }) {
  const cancelled = useRef(false);
  return (
    <input
      autoFocus
      aria-label="Store name"
      placeholder="Store name"
      defaultValue={initial}
      onFocus={e => e.target.select()}
      onKeyDown={e => {
        if (e.key === "Escape") cancelled.current = true;
        if (e.key === "Enter" || e.key === "Escape") e.target.blur();
      }}
      onBlur={e => onDone(cancelled.current ? "" : e.target.value.trim())}
      style={styles.nameInput}
    />
  );
}

function StoreTab({ store, count, active, dragging, onSelect, onRename, onDelete }) {
  const { setNodeRef, isOver } = useDroppable({ id: tabDropId(store.id) });
  const editable = active && store.id !== UNSORTED;

  return (
    <div
      ref={setNodeRef}
      style={{
        ...styles.tab,
        ...(active ? styles.tabActive : {}),
        ...(dragging && !active ? styles.tabTarget : {}),
        ...(isOver && !active ? styles.tabOver : {}),
      }}
    >
      <button role="tab" aria-selected={active} style={styles.tabBtn} onClick={onSelect}>
        {store.name} <span style={styles.count}>{count}</span>
      </button>
      {editable && (
        <>
          <button aria-label={`Rename ${store.name}`} style={styles.iconBtn} onClick={onRename}>✎</button>
          <button aria-label={`Delete ${store.name}`} style={styles.iconBtn} onClick={onDelete}>✕</button>
        </>
      )}
    </div>
  );
}

export default function StoreTabs({
  stores, activeId, countFor, dragging, onSelect, onAdd, onRename, onDelete,
}) {
  // Store id being renamed, "new" while adding one, or null.
  const [editing, setEditing] = useState(null);

  return (
    <div role="tablist" aria-label="Stores" style={styles.row}>
      {[{ id: UNSORTED, name: "Unsorted" }, ...stores].map(store =>
        editing === store.id ? (
          <NameInput
            key={store.id}
            initial={store.name}
            onDone={name => { setEditing(null); if (name) onRename(store.id, name); }}
          />
        ) : (
          <StoreTab
            key={store.id}
            store={store}
            count={countFor(store.id)}
            active={store.id === activeId}
            dragging={dragging}
            onSelect={() => onSelect(store.id)}
            onRename={() => setEditing(store.id)}
            onDelete={() => onDelete(store)}
          />
        )
      )}
      {editing === "new" ? (
        <NameInput
          initial=""
          onDone={name => { setEditing(null); if (name) onAdd(name); }}
        />
      ) : (
        <button aria-label="Add store" style={styles.addTab} onClick={() => setEditing("new")}>
          + Store
        </button>
      )}
    </div>
  );
}

const styles = {
  // Pinned so the tabs stay reachable while dragging from far down a long list.
  row: {
    position: "sticky", top: 0, zIndex: 10, background: "#fff",
    display: "flex", flexWrap: "wrap", gap: "8px",
    padding: "8px 0", marginBottom: "12px",
  },
  tab: {
    display: "flex", alignItems: "center", minHeight: "44px", maxWidth: "100%",
    boxSizing: "border-box", borderWidth: "1px", borderStyle: "solid",
    borderColor: "#e5e7eb", borderRadius: "8px", background: "#fff", color: "#6b7280",
  },
  tabActive: { background: "#f3f4f6", color: "#111827", borderColor: "#9ca3af" },
  tabTarget: { borderStyle: "dashed", borderColor: "#9ca3af" },
  tabOver: { background: "#111827", color: "#fff", borderColor: "#111827" },
  tabBtn: {
    background: "none", border: "none", color: "inherit", font: "inherit",
    fontSize: "14px", fontWeight: "500", padding: "0 14px", minHeight: "42px",
    cursor: "pointer", overflowWrap: "anywhere",
  },
  count: { fontSize: "12px", fontWeight: "400", opacity: 0.7, marginLeft: "4px" },
  iconBtn: {
    background: "none", border: "none", color: "#6b7280", cursor: "pointer",
    fontSize: "14px", minWidth: "36px", minHeight: "42px", padding: 0,
  },
  addTab: {
    minHeight: "44px", padding: "0 14px", background: "none",
    border: "1px dashed #d1d5db", borderRadius: "8px",
    fontSize: "14px", color: "#6b7280", cursor: "pointer", fontFamily: "inherit",
  },
  nameInput: {
    width: "140px", height: "44px", boxSizing: "border-box", padding: "0 12px",
    border: "1px solid #111827", borderRadius: "8px",
    fontSize: "16px", outline: "none", fontFamily: "inherit",
  },
};
