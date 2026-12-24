import { render, screen, fireEvent } from "@testing-library/react";
import RecipePopup from "./RecipePopup";

const recipe = {
  name: "Soup", url: "https://example.com",
  versions: [{
    id: 1, tab_name: "Original",
    ingredients: [{ amount: "3", unit: "cup", item: "stock" }],
    instructions: ["Heat"],
  }],
};
const open = () => {
  render(<RecipePopup recipe={recipe} onClose={() => {}} onEdit={() => {}} onAddToGroceries={() => {}} />);
  return screen.getByRole("spinbutton", { name: "Scale" });
};
const type = (box, value) => fireEvent.change(box, { target: { value } });

test("the scale box can be cleared and retyped", () => {
  const box = open();
  type(box, "");
  expect(box).toHaveDisplayValue("");
  expect(screen.getByText("3 cup")).toBeInTheDocument();
  type(box, "2");
  expect(screen.getByText("6 cup")).toBeInTheDocument();
});

test("0.5 can be typed one character at a time", () => {
  const box = open();
  type(box, "0");
  expect(box).toHaveDisplayValue("0");
  type(box, "0.5");
  expect(screen.getByText("1 1/2 cup")).toBeInTheDocument();
});

test.each(["", "0", "-2"])("leaving the box at '%s' puts back 1", value => {
  const box = open();
  type(box, value);
  fireEvent.blur(box);
  expect(box).toHaveDisplayValue("1");
  expect(screen.getByText("3 cup")).toBeInTheDocument();
});
