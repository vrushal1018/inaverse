export const inr = (n: number, dp = 0) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: dp, maximumFractionDigits: dp });

const ONES = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];

function twoDigits(n: number) {
  if (n < 20) return ONES[n];
  return TENS[Math.floor(n / 10)] + (n % 10 ? "-" + ONES[n % 10] : "");
}
function threeDigits(n: number) {
  const h = Math.floor(n / 100), r = n % 100;
  return [h ? ONES[h] + " hundred" : "", r ? twoDigits(r) : ""].filter(Boolean).join(" ");
}

/** Indian numbering: crore, lakh, thousand. 59000 -> "Rupees fifty-nine thousand only". */
export function rupeesInWords(amount: number) {
  let n = Math.round(amount);
  if (n === 0) return "Rupees zero only";
  const parts: string[] = [];
  const crore = Math.floor(n / 1e7); n %= 1e7;
  const lakh = Math.floor(n / 1e5); n %= 1e5;
  const thousand = Math.floor(n / 1e3); n %= 1e3;
  if (crore) parts.push(threeDigits(crore) + " crore");
  if (lakh) parts.push(twoDigits(lakh) + " lakh");
  if (thousand) parts.push(twoDigits(thousand) + " thousand");
  if (n) parts.push(threeDigits(n));
  return "Rupees " + parts.join(" ") + " only";
}

export function greeting(d = new Date()) {
  const h = Number(d.toLocaleString("en-IN", { hour: "numeric", hour12: false, timeZone: "Asia/Kolkata" }));
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function longDate(d = new Date()) {
  return d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
