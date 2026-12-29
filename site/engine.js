export const settings = [["Units needed", "0", 1.0, 1000000.0]];
export const columns = [
  ["Unit price", "2", 0.0, 1000000.0],
  ["Minimum units", "0", 0.0, 1000000.0],
  ["Delivery fee", "2", 0.0, 1000000.0],
];
export const example = [
  [100],
  [
    [4, 150, 0],
    [5, 50, 30],
    [4.8, 100, 75],
  ],
  ["Bid A", "Bid B", "Bid C"],
];
const decimal = (n) =>
  (n / 100).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
const money = decimal;

// Parse fixed precision fields from text to avoid floating point input rounding.
function parse(value, [label, precision, min, max]) {
  if (typeof value !== "string" && typeof value !== "number")
    throw Error(label + " is required.");
  const text = String(value).trim();
  if (precision === "time") {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(text))
      throw Error("Enter an appointment time.");
    return Number(text.slice(0, 2)) * 60 + Number(text.slice(3));
  }
  const [whole, fraction = ""] = text.split(".");
  if (
    text.length > 30 ||
    !/^\d+(?:\.\d+)?$/.test(text) ||
    fraction.length > Number(precision) ||
    Number(text) < min ||
    Number(text) > max
  )
    throw Error(
      label +
        " must be " +
        min +
        " to " +
        max +
        " with up to " +
        precision +
        " decimal places.",
    );
  return Number(whole + fraction.padEnd(Number(precision), "0"));
}
export function calculate(inputs, entries) {
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 50)
    throw Error("Include 1 to 50 rows.");
  if (!Array.isArray(inputs) || inputs.length !== settings.length)
    throw Error("Check the plan settings.");
  const [goal, second] = settings.map((field, i) => parse(inputs[i], field));
  const rows = Array.from(entries, (row, i) => {
    if (!Array.isArray(row) || row.length !== columns.length)
      throw Error("Check fields in row " + (i + 1));
    try {
      return columns.map((field, j) => parse(row[j], field));
    } catch (e) {
      throw Error("Row " + (i + 1) + ": " + e.message);
    }
  });
  const bids = rows.map(([rate, min, fee]) => {
    const units = Math.max(goal, min);
    return { units, total: units * rate + fee };
  });
  const best = Math.min(...bids.map((b) => b.total));
  return [
    money(best),
    "Lowest delivered cost",
    bids.map(({ units, total }) => [
      total === best ? "Lowest bid" : "Alternative",
      units +
        " units · " +
        (units - goal) +
        " extra · " +
        money(total - best) +
        " above lowest",
      money(total),
    ]),
  ];
}
