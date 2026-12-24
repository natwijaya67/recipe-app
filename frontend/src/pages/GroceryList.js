import { useState, useEffect } from "react";
import {
  DndContext,
  DragOverlay,
  closestCenter,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import StoreTabs from "../components/StoreTabs";
import { UNSORTED, applyDrop, isTabDropId, itemsInStore } from "../utils/groceryStores";

// A tab wins when the pointer is on it; otherwise use the nearest item.
// Tabs are measured live because they're sticky, and dnd-kit's cached
// positions drift when the page scrolls mid-drag.
const detectCollision = (args) => {
  const { droppableContainers, pointerCoordinates: p } = args;
  const tab = p && droppableContainers.find(c => {
    if (!isTabDropId(c.id) || !c.node.current) return false;
    const r = c.node.current.getBoundingClientRect();
    return p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
  });
  if (tab) return [{ id: tab.id }];
  return closestCenter({
    ...args,
    droppableContainers: droppableContainers.filter(c => !isTabDropId(c.id)),
  });
};

function SortableItem({ item, onToggle, onDelete, onEdit }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div ref={setNodeRef} style={{ ...styles.item, ...style, background: item.checked ? "#f9fafb" : "#fff" }}>
      <span {...attributes} {...listeners} style={styles.dragHandle}>⠿</span>
      <input
        type="checkbox"
        checked={item.checked}
        onChange={() => onToggle(item.id)}
        style={styles.checkbox}
      />
      <span
        contentEditable
        suppressContentEditableWarning
        onDragStart={e => e.stopPropagation()}
        onBlur={e => onEdit(item.id, e.target.innerText)}
        style={{
          ...styles.itemText,
          textDecoration: item.checked ? "line-through" : "none",
          color: item.checked ? "#9ca3af" : "#111827",
          outline: "none",
          cursor: "text",
        }}
      >
        {item.text}
      </span>
      <button style={styles.deleteBtn} onClick={() => onDelete(item.id)}>✕</button>
    </div>
  );
}

export default function GroceryList() {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem("groceryList");
    return saved ? JSON.parse(saved) : [];
  });
  const [inputValue, setInputValue] = useState("");
  const [stores, setStores] = useState(() =>
    JSON.parse(localStorage.getItem("groceryStores") || "[]")
  );
  const [activeStore, setActiveStore] = useState(UNSORTED);
  const [draggingId, setDraggingId] = useState(null);
  const sensors = useSensors(
  useSensor(PointerSensor, {
    activationConstraint: { distance: 5 },
  }),
  useSensor(TouchSensor, {
    activationConstraint: {
      distance: 5 
    },
  })
);

const editItem = (id, text) => {
  setItems(prev => prev.map(item =>
    item.id === id ? { ...item, text } : item
  ));
};

const handleDragEnd = ({ active, over }) => {
  setDraggingId(null);
  setItems(prev => applyDrop(prev, active.id, over?.id));
};

  // Save to localStorage on change
  useEffect(() => {
    localStorage.setItem("groceryList", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("groceryStores", JSON.stringify(stores));
  }, [stores]);

  const visibleItems = itemsInStore(items, stores, activeStore);
  const visibleIds = new Set(visibleItems.map(i => i.id));
  const activeName = stores.find(s => s.id === activeStore)?.name ?? "Unsorted";
  const draggingItem = items.find(i => i.id === draggingId);

  const addStore = (name) => {
    const id = String(Date.now());
    setStores(prev => [...prev, { id, name }]);
    setActiveStore(id);
  };

  const renameStore = (id, name) => {
    setStores(prev => prev.map(s => s.id === id ? { ...s, name } : s));
  };

  const deleteStore = ({ id, name }) => {
    if (!window.confirm(`Delete "${name}"? Its items will move to Unsorted.`)) return;
    setItems(prev => prev.map(i => i.storeId === id ? { ...i, storeId: undefined } : i));
    setStores(prev => prev.filter(s => s.id !== id));
    setActiveStore(UNSORTED);
  };

  // Add item
  const handleAdd = () => {
    const trimmed = inputValue.trim();
    if (!trimmed) return;
    setItems(prev => [...prev, {
      id: Date.now(), text: trimmed, checked: false,
      storeId: activeStore === UNSORTED ? undefined : activeStore,
    }]);
    setInputValue("");
  };

  // Handle enter key
  const handleKeyDown = (e) => {
    if (e.key === "Enter") handleAdd();
  };

    // Toggle checked
    const toggleCheck = (id) => {
        setItems(prev => {
            const updated = prev.map(item =>
            item.id === id ? { ...item, checked: !item.checked } : item
            );
            const unchecked = updated.filter(item => !item.checked);
            const checked = updated.filter(item => item.checked);
            return [...unchecked, ...checked];
        });
    };

  // Delete single item
  const deleteItem = (id) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  // Clear all (open tab only)
  const clearAll = () => {
    if (window.confirm(`Clear all items in ${activeName}?`)) {
      setItems(prev => prev.filter(item => !visibleIds.has(item.id)));
    }
  };

  // Clear checked (open tab only)
  const clearChecked = () => {
    setItems(prev => prev.filter(item => !(item.checked && visibleIds.has(item.id))));
  };

  const checkedCount = visibleItems.filter(i => i.checked).length;

  return (
    <div style={styles.page}>

      {/* Header */}
      <div style={styles.header}>
        <h2 style={styles.title}>Grocery List</h2>
        <p style={styles.count}>{visibleItems.length} items · {checkedCount} checked</p>
        <div style={{ ...styles.headerBtns, marginTop: "12px", justifyContent: "flex-end" }}>
          <button
            style={styles.clearBtn}
            onClick={clearChecked}
            disabled={checkedCount === 0}
          >
            Clear checked
          </button>
          <button
            style={{ ...styles.clearBtn, ...styles.clearAllBtn }}
            onClick={clearAll}
            disabled={visibleItems.length === 0}
          >
            Clear all
          </button>
        </div>
      </div>

      {/* Input */}
      <div style={styles.inputRow}>
        <input
          type="text"
          placeholder={activeStore === UNSORTED ? "Add an item..." : `Add an item to ${activeName}...`}
          value={inputValue}
          onChange={e => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
          style={styles.input}
        />
        <button style={styles.addBtn} onClick={handleAdd}>Add</button>
      </div>

      {/* List */}
      <DndContext
        sensors={sensors}
        collisionDetection={detectCollision}
        onDragStart={({ active }) => setDraggingId(active.id)}
        onDragCancel={() => setDraggingId(null)}
        onDragEnd={handleDragEnd}
      >
        <StoreTabs
          stores={stores}
          activeId={activeStore}
          countFor={id => itemsInStore(items, stores, id).filter(i => !i.checked).length}
          dragging={draggingId !== null}
          onSelect={setActiveStore}
          onAdd={addStore}
          onRename={renameStore}
          onDelete={deleteStore}
        />
        <SortableContext items={visibleItems.map(i => i.id)} strategy={verticalListSortingStrategy}>
          <div style={styles.list}>
            {visibleItems.length === 0 && (
              <p style={styles.empty}>No items yet — add something above.</p>
            )}
            {visibleItems.map(item => (
              <SortableItem
                key={item.id}
                item={item}
                onToggle={toggleCheck}
                onDelete={deleteItem}
                onEdit={editItem}
              />
            ))}
          </div>
        </SortableContext>
        {/* Sits below the pinned tabs (zIndex 10) so store names stay readable */}
        <DragOverlay dropAnimation={null} zIndex={5}>
          {draggingItem && (
            <div style={{ ...styles.item, ...styles.overlay }}>
              <span style={styles.dragHandle}>⠿</span>
              <span style={styles.itemText}>{draggingItem.text}</span>
            </div>
          )}
        </DragOverlay>
      </DndContext>

    </div>
  );
}

const styles = {
  page: { maxWidth: "600px", margin: "48px auto", padding: "0 24px" },
  header: { marginBottom: "24px" },
  title: { fontSize: "22px", fontWeight: "500", marginBottom: "4px" },
  count: { fontSize: "13px", color: "#9ca3af" },
  headerBtns: { display: "flex", gap: "8px" },
  clearBtn: {
    padding: "7px 14px", background: "none",
    border: "1px solid #e5e7eb", borderRadius: "8px",
    fontSize: "13px", color: "#6b7280", cursor: "pointer",
  },
  clearAllBtn: { color: "#dc2626", borderColor: "#fca5a5" },
  inputRow: { display: "flex", gap: "8px", marginBottom: "20px" },
  input: {
    flex: 1, padding: "10px 14px", border: "1px solid #e5e7eb",
    borderRadius: "8px", fontSize: "14px", outline: "none", fontFamily: "inherit",
  },
  addBtn: {
    padding: "10px 20px", background: "#111827", color: "#fff",
    border: "none", borderRadius: "8px", fontSize: "14px",
    fontWeight: "500", cursor: "pointer",
  },
  list: { display: "flex", flexDirection: "column", gap: "6px" },
  empty: { fontSize: "14px", color: "#9ca3af", textAlign: "center", padding: "40px 0" },
  item: {
    display: "flex", alignItems: "center", gap: "10px",
    padding: "12px 14px", border: "1px solid #e5e7eb",
    borderRadius: "8px", cursor: "grab", transition: "background 0.15s", WebkitUserSelect: "none",
  userSelect: "none",
  },
overlay: { background: "#fff", opacity: 0.85, boxShadow: "0 4px 12px rgba(0,0,0,0.15)" },
dragHandle: { 
  color: "#d1d5db", 
  fontSize: "16px", 
  cursor: "grab", 
  userSelect: "none",
  touchAction: "none",
  padding: "8px",
  WebkitUserSelect: "none",      // ← Safari/iOS
  WebkitTouchCallout: "none",    // ← prevents iOS callout menu
  WebkitTapHighlightColor: "transparent", // ← removes blue highlight on tap
},
checkbox: { width: "16px", height: "16px", cursor: "pointer", flexShrink: 0 },
  itemText: { flex: 1, fontSize: "14px", outline: "none",cursor: "text", },
  deleteBtn: {
    background: "none", border: "none", color: "#d1d5db",
    cursor: "pointer", fontSize: "14px", padding: "2px 4px",
  },
};