import { render, screen, fireEvent, within, waitFor } from "@testing-library/react";
import Collection from "./Collection";

// Saved the way recipes were before they had ids.
const recipe = (name, url, tags = []) => ({
  name, url, tags,
  versions: [{
    id: 1, tab_name: "Original",
    ingredients: [{ amount: "2", unit: "cup", item: "flour" }],
    instructions: ["Mix"],
  }],
});
const show = recipes => {
  localStorage.setItem("recipes", JSON.stringify(recipes));
  render(<Collection />);
};
const saved = () => JSON.parse(localStorage.getItem("recipes"));
const names = () => saved().map(r => r.name);

const deleteRecipe = name => {
  // eslint-disable-next-line testing-library/no-node-access
  const card = screen.getByText(name).parentElement.parentElement;
  fireEvent.click(within(card).getByRole("button", { name: "✕" }));
  expect(screen.getByText("Delete recipe?")).toBeInTheDocument();
  expect(screen.getAllByText(name)).toHaveLength(2); // the card and the dialog
  fireEvent.click(screen.getByRole("button", { name: "Delete" }));
};
const editNotes = (name, notes) => {
  fireEvent.click(screen.getByText(name));
  fireEvent.click(screen.getByRole("button", { name: "Edit" }));
  fireEvent.change(screen.getByPlaceholderText(/Personal tweaks/), { target: { value: notes } });
  fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));
};

beforeEach(() => localStorage.clear());

const three = [recipe("Zucchini", "z"), recipe("Apple pie", "a", ["sweet"]), recipe("Miso", "m")];

test("deletes the clicked recipe when sorted by name", () => {
  show(three);
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "az" } });
  deleteRecipe("Apple pie");
  expect(names()).toEqual(["Zucchini", "Miso"]);
});

test("deletes the clicked recipe when filtered by tag", () => {
  show(three);
  fireEvent.click(screen.getByRole("button", { name: "sweet" }));
  deleteRecipe("Apple pie");
  expect(names()).toEqual(["Zucchini", "Miso"]);
});

test("editing a manual recipe leaves other manual recipes alone", () => {
  show([recipe("Manual one", ""), recipe("Manual two", "")]);
  editNotes("Manual two", "less salt");
  expect(names()).toEqual(["Manual one", "Manual two"]);
  expect(saved().map(r => r.versions[0].notes)).toEqual([undefined, "less salt"]);
});

test("existing recipes get ids that don't change on the next visit", () => {
  show(three);
  const ids = saved().map(r => r.id);
  expect(ids.every(Boolean)).toBe(true);
  expect(new Set(ids).size).toBe(3);
  render(<Collection />);
  expect(saved().map(r => r.id)).toEqual(ids);
});

test("importing a backup of recipes you still have gives the copies new ids", async () => {
  show(three);
  const ids = saved().map(r => r.id);
  const file = new File([JSON.stringify(saved())], "cookmark-recipes.json");
  fireEvent.click(screen.getByRole("button", { name: "+ Add Recipe" }));
  fireEvent.click(screen.getByRole("button", { name: "Import JSON" }));
  // eslint-disable-next-line testing-library/no-node-access
  fireEvent.change(document.querySelector("input[type=file]"), { target: { files: [file] } });
  await waitFor(() => expect(saved()).toHaveLength(6));
  expect(saved().slice(0, 3).map(r => r.id)).toEqual(ids);
  expect(new Set(saved().map(r => r.id)).size).toBe(6);
});

test("Recently Added shows the newest recipe first", () => {
  show(three); // saved oldest to newest
  const shown = screen.getAllByText(/^(Zucchini|Apple pie|Miso)$/).map(el => el.textContent);
  expect(shown).toEqual(["Miso", "Apple pie", "Zucchini"]);
  expect(names()).toEqual(["Zucchini", "Apple pie", "Miso"]); // saved order is untouched
});
