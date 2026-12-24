const SYMBOLS = {
  "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3",
  "⅕": "1/5", "⅖": "2/5", "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8",
};

// "1 1/2" or "1-1/2", then "1/2", then "1,000", then "1.5" or "1,5" or "2"
const NUMBER = String.raw`\d+(?:\s+|-)\d+/\d+|\d+/\d+|\d{1,3}(?:,\d{3})+(?!\d)|\d+(?:[.,]\d+)?|\.\d+`;
// The first number in the text, or a range such as "2-3" or "2 to 3"
const QUANTITY = new RegExp(`(${NUMBER})(?:(\\s*[-–—]\\s*|\\s+(?:to|or)\\s+)(${NUMBER}))?`);

function parseNumber(str) {
  const mixed = str.match(/^(?:(\d+)[\s-]+)?(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1] || 0) + Number(mixed[2]) / Number(mixed[3]);
  if (/^\d{1,3}(,\d{3})+$/.test(str)) return Number(str.replace(/,/g, ""));
  return Number(str.replace(",", "."));
}

const COMMON_FRACTIONS = [
  [1, 16], [1, 8], [1, 6], [1, 4], [1, 3], [3, 8], [1, 2],
  [5, 8], [2, 3], [3, 4], [5, 6], [7, 8],
];

// Shows a number as a cooking fraction, or a decimal if none is close enough
function toFraction(num) {
  const whole = Math.floor(num);
  const decimal = num - whole;
  if (decimal < 0.01) return String(whole);

  const match = COMMON_FRACTIONS.find(([n, d]) => Math.abs(decimal - n / d) < 0.01);
  if (!match) return String(Number(num.toFixed(2)));

  const fraction = match.join("/");
  return whole === 0 ? fraction : `${whole} ${fraction}`;
}

// Scales the quantity in an amount and keeps any other text around it
export function scaleAmount(amount, multiplier) {
  if (!amount && amount !== 0) return null;
  const original = String(amount).trim();
  const text = original
    .replace(/⁄/g, "/")
    .replace(/[¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, symbol => ` ${SYMBOLS[symbol]}`)
    .trim();

  const match = text.match(QUANTITY);
  if (!match) return original;

  const [quantity, from, separator, to] = match;
  const numbers = [from, to].filter(Boolean).map(parseNumber);
  if (!numbers.every(Number.isFinite)) return original;

  const scaled = numbers.map(n => toFraction(n * multiplier)).join(separator);
  return text.replace(quantity, scaled);
}
