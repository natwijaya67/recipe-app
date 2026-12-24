import { render, screen, fireEvent } from "@testing-library/react";
import GroceryList from "./GroceryList";

const seed = (items, stores) => {
  localStorage.setItem("groceryList", JSON.stringify(items));
  if (stores) localStorage.setItem("groceryStores", JSON.stringify(stores));
};
const saved = key => JSON.parse(localStorage.getItem(key));
const tab = name => screen.getByRole("tab", { name: new RegExp(name) });

const stores = [{ id: "a", name: "Aldi" }];
const items = [
  { id: 1, text: "milk", checked: false },
  { id: 2, text: "eggs", checked: false, storeId: "a" },
];

beforeEach(() => localStorage.clear());
afterEach(() => jest.restoreAllMocks());

test("existing lists show up under Unsorted", () => {
  seed([items[0]]);
  render(<GroceryList />);
  expect(tab("Unsorted")).toHaveAttribute("aria-selected", "true");
  expect(screen.getByText("milk")).toBeInTheDocument();
});

test("adding a store opens it and new items go into it", () => {
  render(<GroceryList />);
  fireEvent.click(screen.getByRole("button", { name: "Add store" }));
  const nameInput = screen.getByLabelText("Store name");
  fireEvent.change(nameInput, { target: { value: "Aldi" } });
  fireEvent.blur(nameInput);
  expect(tab("Aldi")).toHaveAttribute("aria-selected", "true");

  fireEvent.change(screen.getByPlaceholderText(/Add an item/), { target: { value: "bread" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(saved("groceryList")[0].storeId).toBe(saved("groceryStores")[0].id);
});

test("a blank store name adds nothing", () => {
  render(<GroceryList />);
  fireEvent.click(screen.getByRole("button", { name: "Add store" }));
  fireEvent.blur(screen.getByLabelText("Store name"));
  expect(screen.getAllByRole("tab")).toHaveLength(1);
});

test("renaming a store keeps its items", () => {
  seed(items, stores);
  render(<GroceryList />);
  fireEvent.click(tab("Aldi"));
  fireEvent.click(screen.getByRole("button", { name: "Rename Aldi" }));
  const input = screen.getByLabelText("Store name");
  fireEvent.change(input, { target: { value: "Jewel" } });
  fireEvent.blur(input);
  expect(tab("Jewel")).toBeInTheDocument();
  expect(screen.getByText("eggs")).toBeInTheDocument();
});

test("deleting a store sends its items back to Unsorted", () => {
  seed(items, stores);
  jest.spyOn(window, "confirm").mockReturnValue(true);
  render(<GroceryList />);
  fireEvent.click(tab("Aldi"));
  fireEvent.click(screen.getByRole("button", { name: "Delete Aldi" }));
  expect(screen.queryByRole("tab", { name: /Aldi/ })).toBeNull();
  expect(screen.getByText("eggs")).toBeInTheDocument();
  expect(screen.getByText("milk")).toBeInTheDocument();
});

test("clear all only clears the open tab", () => {
  seed(items, stores);
  jest.spyOn(window, "confirm").mockReturnValue(true);
  render(<GroceryList />);
  fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
  expect(saved("groceryList").map(i => i.text)).toEqual(["eggs"]);
});

test("clear checked only clears the open tab", () => {
  seed(items.map(i => ({ ...i, checked: true })), stores);
  render(<GroceryList />);
  fireEvent.click(screen.getByRole("button", { name: "Clear checked" }));
  expect(saved("groceryList").map(i => i.text)).toEqual(["eggs"]);
});
