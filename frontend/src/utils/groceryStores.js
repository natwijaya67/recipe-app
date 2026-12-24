import { arrayMove } from "@dnd-kit/sortable";

export const UNSORTED = "unsorted";

const TAB_PREFIX = "tab:";
export const tabDropId = (storeId) => `${TAB_PREFIX}${storeId}`;
export const isTabDropId = (id) => String(id).startsWith(TAB_PREFIX);

// Items with no store, or a store that was deleted, count as unsorted.
export const itemsInStore = (items, stores, storeId) =>
  items.filter(item => {
    const known = stores.some(s => s.id === item.storeId);
    return (known ? item.storeId : UNSORTED) === storeId;
  });

// Dropping on a tab moves the item to that store; dropping on an item reorders.
export const applyDrop = (items, activeId, overId) => {
  if (overId == null || overId === activeId) return items;
  if (isTabDropId(overId)) {
    const target = overId.slice(TAB_PREFIX.length);
    const storeId = target === UNSORTED ? undefined : target;
    return items.map(item => item.id === activeId ? { ...item, storeId } : item);
  }
  const from = items.findIndex(i => i.id === activeId);
  const to = items.findIndex(i => i.id === overId);
  return from === -1 || to === -1 ? items : arrayMove(items, from, to);
};
