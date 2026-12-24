import { applyDrop, itemsInStore, tabDropId, UNSORTED } from "./groceryStores";

const stores = [{ id: "a", name: "Aldi" }, { id: "b", name: "Jewel" }];
const items = [
  { id: 1, text: "milk", checked: false },
  { id: 2, text: "eggs", checked: false, storeId: "a" },
  { id: 3, text: "rice", checked: false },
];

test("items without a store are unsorted", () => {
  expect(itemsInStore(items, stores, UNSORTED).map(i => i.id)).toEqual([1, 3]);
  expect(itemsInStore(items, stores, "a").map(i => i.id)).toEqual([2]);
});

test("items pointing at a store that no longer exists are unsorted", () => {
  const orphan = [{ id: 9, text: "tea", checked: false, storeId: "gone" }];
  expect(itemsInStore(orphan, stores, UNSORTED)).toEqual(orphan);
});

test("dropping on a store tab moves the item to that store", () => {
  const next = applyDrop(items, 1, tabDropId("b"));
  expect(itemsInStore(next, stores, "b").map(i => i.id)).toEqual([1]);
  expect(itemsInStore(next, stores, UNSORTED).map(i => i.id)).toEqual([3]);
});

test("dropping on the Unsorted tab removes the store", () => {
  const next = applyDrop(items, 2, tabDropId(UNSORTED));
  expect(itemsInStore(next, stores, UNSORTED).map(i => i.id)).toEqual([1, 2, 3]);
});

test("dropping on another item reorders", () => {
  expect(applyDrop(items, 3, 1).map(i => i.id)).toEqual([3, 1, 2]);
});

test("dropping on nothing leaves the list alone", () => {
  expect(applyDrop(items, 1, undefined)).toBe(items);
});
