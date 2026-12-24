import { scaleAmount } from "./scaleAmount";

test.each([
  // amount, multiplier, shown
  ["2", 2, "4"],
  ["1 1/2", 2, "3"],
  ["3/2", 1, "1 1/2"],
  ["1/3", 0.5, "1/6"],
  ["1½", 1, "1 1/2"],
  ["1 ½", 2, "3"],
  ["½", 3, "1 1/2"],
  ["1-1/2", 1, "1 1/2"],
  ["1,5", 1, "1 1/2"],
  ["1,000", 2, "2000"],
  ["2-3", 1, "2-3"],
  ["2-3", 2, "4-6"],
  ["1½ – 2", 2, "3 – 4"],
  ["1/2-1", 1, "1/2-1"],
  ["2 to 3", 2, "4 to 6"],
  ["about 2", 2, "about 4"],
  ["400g", 2, "800g"],
  ["1 (14 oz)", 2, "2 (14 oz)"],
  ["1.2", 1, "1.2"],
  ["0.33", 1, "1/3"],
])("%s at %sx shows %s", (amount, multiplier, shown) => {
  expect(scaleAmount(amount, multiplier)).toBe(shown);
});

test("amounts without a usable number are left as written", () => {
  expect(scaleAmount("a pinch", 3)).toBe("a pinch");
  expect(scaleAmount("1/0", 2)).toBe("1/0");
});

test("no amount stays empty", () => {
  expect(scaleAmount("", 2)).toBeNull();
  expect(scaleAmount(null, 2)).toBeNull();
});
