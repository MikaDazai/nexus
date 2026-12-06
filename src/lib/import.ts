import type { AccountBalance, Allocation, Shift, Transaction } from "@/lib/types";
import { newId } from "@/lib/types";

export type ImportTransaction = Omit<Transaction, "id"> & { id: string; selected: boolean };
export type ImportShift = Omit<Shift, "id" | "transactionId"> & { id: string; transactionId?: string; selected: boolean };
export type ImportAccount = Omit<AccountBalance, "id"> & { id: string; selected: boolean };
export type ImportAllocation = Omit<Allocation, "id"> & { id: string; selected: boolean };
export type ImportBundle = {
  transactions: ImportTransaction[];
  shifts: ImportShift[];
  accounts: ImportAccount[];
  allocations: ImportAllocation[];
  notes?: string;
  budgetCents?: number;
  currency?: string;
};

const emptyBundle = (): ImportBundle => ({ transactions: [], shifts: [], accounts: [], allocations: [], notes: "" });
const CURRENCIES = new Set(["PLN", "USD", "EUR", "UAH", "GBP", "CAD", "JPY", "CHF", "CZK", "SEK", "NOK", "AUD"]);
const DATE_PATTERN = /\b(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[./-]\d{1,2}[./-]\d{2,4})\b/g;
const TIME_RANGE_PATTERN = /\b([01]?\d|2[0-3]):([0-5]\d)\s*(?:-|–|—|to|до)\s*([01]?\d|2[0-3]):([0-5]\d)\b/i;
const AMOUNT_PATTERN = /([+-]?\s*(?:[$€£₴]|PLN\b|USD\b|EUR\b|UAH\b|GBP\b|CAD\b|JPY\b|CHF\b|CZK\b|SEK\b|NOK\b|AUD\b)?\s*\d[\d\s.,]*\s*(?:PLN\b|USD\b|EUR\b|UAH\b|GBP\b|CAD\b|JPY\b|CHF\b|CZK\b|SEK\b|NOK\b|AUD\b|zł\b|грн\b|[$€£₴])?)/gi;

function normalizedKey(value: unknown): string {
  return String(value ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "");
}

function parseDate(value: unknown): string | undefined {
  const raw = String(value ?? "").trim();
  if (!raw) return undefined;
  const iso = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (iso) return `${iso[1]}-${iso[2].padStart(2, "0")}-${iso[3].padStart(2, "0")}`;
  const local = raw.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/);
  if (!local) return undefined;
  const year = local[3].length === 2 ? `20${local[3]}` : local[3];
  return `${year}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}`;
}

function currencyFrom(value: unknown, fallback = "PLN"): string {
  const raw = String(value ?? "").toUpperCase();
  const code = raw.match(/\b(PLN|USD|EUR|UAH|GBP|CAD|JPY|CHF|CZK|SEK|NOK|AUD)\b/);
  if (code) return code[1];
  if (raw.includes("€")) return "EUR";
  if (raw.includes("£")) return "GBP";
  if (raw.includes("₴") || raw.includes("ГРН")) return "UAH";
  if (raw.includes("$") || raw.includes("USD")) return "USD";
  if (raw.includes("ZŁ")) return "PLN";
  return CURRENCIES.has(fallback) ? fallback : "PLN";
}

function parseAmount(value: unknown): number | undefined {
  if (typeof value === "number") return Number.isFinite(value) ? Math.round(value * 100) : undefined;
  let raw = String(value ?? "").trim().replace(/[\s\u00a0]/g, "").replace(/[+-]/g, "");
  raw = raw.replace(/(?:PLN|USD|EUR|UAH|GBP|CAD|JPY|CHF|CZK|SEK|NOK|AUD|ZŁ|ГРН|[$€£₴])/gi, "");
  if (!raw || !/\d/.test(raw)) return undefined;
  const comma = raw.lastIndexOf(","); const dot = raw.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    const decimal = comma > dot ? "," : ".";
    raw = raw.replace(decimal === "," ? /\./g : /,/g, "").replace(decimal, ".");
  } else if (comma >= 0) {
    const parts = raw.split(",");
    raw = parts.length === 2 && parts[1].length <= 2 ? `${parts[0]}.${parts[1]}` : parts.join("");
  } else if (dot >= 0) {
    const parts = raw.split(".");
    raw = parts.length === 2 && parts[1].length <= 2 ? raw : parts.join("");
  }
  const amount = Number(raw);
  return Number.isFinite(amount) ? Math.round(amount * 100) : undefined;
}

function parseSign(value: unknown): -1 | 1 {
  const raw = String(value ?? "").trim();
  return /^\s*-/.test(raw) || /\b(expense|spent|paid|purchase|витрат|расход|wydatek|wyda|cash out)\b/i.test(raw) ? -1 : 1;
}

function paymentFrom(value: unknown): string {
  const raw = String(value ?? "").trim();
  const method = raw.match(/\b(card|cash|debit|credit|bank transfer|transfer|apple pay|google pay|готівка|наличные|карта|перевод|gotowka|karta|przelew)\b/i);
  return method?.[1] ?? "";
}

function addTransaction(bundle: ImportBundle, row: Partial<ImportTransaction>) {
  if (!row.date || !row.amountCents || row.amountCents <= 0) return;
  bundle.transactions.push({
    id: row.id || newId(), type: row.type === "income" ? "income" : "expense", amountCents: Math.abs(row.amountCents),
    currency: currencyFrom(row.currency, bundle.currency), category: row.category?.trim() || (row.type === "income" ? "Other" : "Other"),
    description: row.description?.trim() || row.category?.trim() || (row.type === "income" ? "Imported income" : "Imported expense"),
    date: row.date, selected: row.selected ?? true, paymentMethod: row.paymentMethod || undefined,
    accountName: row.accountName || undefined,
  });
}

function addShift(bundle: ImportBundle, row: Partial<ImportShift>) {
  if (!row.date || !row.earningsCents || row.earningsCents <= 0) return;
  bundle.shifts.push({
    id: row.id || newId(), date: row.date, start: row.start || "09:00", end: row.end || "17:00",
    earningsCents: Math.abs(row.earningsCents), expensesCents: Math.abs(row.expensesCents || 0),
    orders: Math.max(0, Math.round(row.orders || 0)), note: row.note || "", selected: row.selected ?? true,
    transactionId: row.transactionId, currency: currencyFrom(row.currency, bundle.currency), paymentMethod: row.paymentMethod,
  });
}

function addAccount(bundle: ImportBundle, name: string, value: unknown, currency: unknown) {
  const parsed = parseAmount(value);
  const balanceCents = parsed === undefined ? undefined : typeof value === "number" ? value < 0 ? -Math.abs(parsed) : parsed : /^-/.test(String(value ?? "").trim()) ? -Math.abs(parsed) : parsed;
  if (balanceCents === undefined) return;
  bundle.accounts.push({ id: newId(), name: name.trim() || "Account", balanceCents, currency: currencyFrom(currency, bundle.currency), selected: true });
}

function addAllocation(bundle: ImportBundle, name: string, target: unknown, currency: unknown, kind: "budget" | "savings" = "budget", extra: Partial<ImportAllocation> = {}) {
  const targetCents = parseAmount(target);
  if (!targetCents || targetCents <= 0) return;
  bundle.allocations.push({ id: newId(), name: name.trim() || (kind === "budget" ? "Spending limit" : "Savings goal"), kind, targetCents, currentCents: parseAmount(extra.currentCents) || 0, currency: currencyFrom(currency, bundle.currency), period: extra.period, category: extra.category, selected: true });
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const cells: string[] = []; let cell = ""; let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"' && line[index + 1] === '"' && quoted) { cell += '"'; index += 1; }
    else if (char === '"') quoted = !quoted;
    else if (char === delimiter && !quoted) { cells.push(cell.trim()); cell = ""; }
    else cell += char;
  }
  cells.push(cell.trim()); return cells;
}

function parseCsv(text: string): ImportBundle {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim());
  if (!lines.length) return emptyBundle();
  const first = lines[0]; const delimiter = [",", ";", "\t"].sort((a, b) => splitCsvLine(first, b).length - splitCsvLine(first, a).length)[0];
  const headers = splitCsvLine(first, delimiter).map(normalizedKey);
  const hasHeaders = headers.some((h) => ["date", "occurredon", "amount", "type", "category", "description", "balance", "account"].includes(h));
  const bundle: ImportBundle = emptyBundle(); let defaultCurrency = "PLN";
  const body = hasHeaders ? lines.slice(1) : lines;
  const keys = hasHeaders ? headers : ["date", "type", "amount", "currency", "category", "description", "paymentmethod", "account", "start", "end", "orders"];
  for (const line of body) {
    const cells = splitCsvLine(line, delimiter); const row: Record<string, string> = {};
    keys.forEach((key, index) => { if (key) row[key] = cells[index] ?? ""; });
    const currency = currencyFrom(row.currency || row.amount, defaultCurrency); defaultCurrency = currency;
    const name = row.account || row.accountname || row.name;
    if ((row.balance || row.type === "account" || row.kind === "account") && (name || row.type === "account" || row.kind === "account")) { addAccount(bundle, name || "Account", row.balance || row.amount, currency); continue; }
    const allocation = row.limit || row.budget || row.targetamount || row.target || (/budget|limit|saving|goal|bucket|allocation/i.test(`${row.type} ${row.kind}`) ? row.amount : undefined);
    if (allocation && /budget|limit|saving|goal|bucket|allocation/i.test(`${row.type} ${row.kind} ${row.category}`)) {
      addAllocation(bundle, row.name || row.category, allocation, currency, /saving|goal/i.test(`${row.type} ${row.kind}`) ? "savings" : "budget", { currentCents: row.currentamount ? (parseAmount(row.currentamount) || 0) / 100 : 0, period: row.period, category: row.category }); continue;
    }
    const date = parseDate(row.date || row.occurredon || row.workedon);
    const amountRaw = row.amount || row.earnings || row.income || row.expense;
    const amountCents = parseAmount(amountRaw); if (!date || amountCents === undefined) continue;
    const kind = normalizedKey(row.type || row.kind || row.recordtype);
    const timeRange = TIME_RANGE_PATTERN.exec(`${row.start || ""}-${row.end || ""}`);
    const isShift = /^(shift|workshift|work|earningstshift)$/.test(kind) || Boolean((row.start && row.end) || row.orders);
    if (isShift) {
      const start = row.start || (timeRange ? `${timeRange[1].padStart(2, "0")}:${timeRange[2]}` : "09:00");
      const end = row.end || (timeRange ? `${timeRange[3].padStart(2, "0")}:${timeRange[4]}` : "17:00");
      addShift(bundle, { date, start, end, earningsCents: Math.abs(amountCents), expensesCents: parseAmount(row.workexpenses || row.expenses) || 0, orders: Number(row.orders) || 0, note: row.description || row.note, currency, paymentMethod: row.paymentmethod });
    } else {
      const sign = parseSign(`${row.type} ${amountRaw}`);
      addTransaction(bundle, { type: kind === "income" || kind === "credit" || kind === "salary" ? "income" : sign < 0 ? "expense" : "income", amountCents, currency, date, category: row.category, description: row.description || row.note, paymentMethod: row.paymentmethod || row.method, accountName: name });
    }
  }
  bundle.currency = defaultCurrency; return bundle;
}

function parseJson(text: string): ImportBundle {
  const root = JSON.parse(text) as Record<string, unknown>;
  const data = (root.data && typeof root.data === "object" ? root.data : root) as Record<string, unknown>;
  const bundle: ImportBundle = { ...emptyBundle(), currency: currencyFrom(data.currency, "PLN"), notes: typeof data.notes === "string" ? data.notes : "" };
  const arr = (...keys: string[]) => keys.flatMap((key) => Array.isArray(data[key]) ? data[key] as Record<string, unknown>[] : []);
  for (const item of arr("accounts", "balances")) {
    const value = item.balanceCents !== undefined ? Number(item.balanceCents) / 100 : item.balance;
    addAccount(bundle, String(item.name || item.account || "Account"), value, item.currency);
  }
  for (const item of arr("allocations", "buckets", "budgets", "goals", "financialGoals")) {
    const kind = /goal|saving/i.test(String(item.kind || item.type || "")) ? "savings" : "budget";
    const target = item.targetCents !== undefined ? Number(item.targetCents) / 100 : item.limitCents !== undefined ? Number(item.limitCents) / 100 : item.targetAmount ?? item.limit ?? item.amount;
    addAllocation(bundle, String(item.name || item.category || item.label || ""), target, item.currency, kind, { currentCents: item.currentCents !== undefined ? Number(item.currentCents) / 100 : parseAmount(item.currentAmount), period: String(item.period || item.month || "") || undefined, category: String(item.category || "") || undefined });
  }
  if (typeof data.budgetCents === "number" && data.budgetCents > 0) bundle.budgetCents = data.budgetCents;
  else if (typeof data.monthlyBudget === "number" && data.monthlyBudget > 0) bundle.budgetCents = Math.round(data.monthlyBudget * 100);
  const shiftMap = new Map<string, Record<string, unknown>>();
  for (const item of arr("shifts", "workShifts")) {
    const shift: Partial<ImportShift> = {
      id: String(item.id || newId()), transactionId: String(item.transactionId || "") || undefined,
      date: parseDate(item.date || item.workedOn), start: String(item.start || item.startedAt || "09:00"), end: String(item.end || item.endedAt || "17:00"),
      earningsCents: item.earningsCents !== undefined ? Number(item.earningsCents) : item.earnings !== undefined ? Math.round(Number(item.earnings) * 100) : item.amount !== undefined ? Math.round(Number(item.amount) * 100) : undefined,
      expensesCents: item.expensesCents !== undefined ? Number(item.expensesCents) : item.expenses !== undefined ? Math.round(Number(item.expenses) * 100) : 0,
      orders: Number(item.orders) || 0, note: String(item.note || ""), currency: currencyFrom(item.currency, bundle.currency), paymentMethod: String(item.paymentMethod || "") || undefined,
    };
    if (shift.id) shiftMap.set(shift.id, item); addShift(bundle, shift);
  }
  const transactionRows: (Record<string, unknown> & { _defaultType: string })[] = [
    ...arr("transactions").map((item) => ({ ...item, _defaultType: "expense" })),
    ...arr("income").map((item) => ({ ...item, _defaultType: "income" })),
    ...arr("expenses").map((item) => ({ ...item, _defaultType: "expense" })),
  ];
  for (const item of transactionRows) {
    const sourceShiftId = String(item.sourceShiftId || ""); if (sourceShiftId && shiftMap.has(sourceShiftId)) continue;
    const rawType = normalizedKey(item.type || item.kind || item._defaultType);
    const amountCents = item.amountCents !== undefined ? Number(item.amountCents) : item.amount !== undefined ? Math.round(Number(item.amount) * 100) : undefined;
    addTransaction(bundle, { id: String(item.id || newId()), type: rawType === "income" || rawType === "credit" ? "income" : "expense", amountCents, currency: currencyFrom(item.currency, bundle.currency), date: parseDate(item.date || item.occurredOn), category: String(item.category || ""), description: String(item.description || item.note || ""), paymentMethod: String(item.paymentMethod || "") || undefined, accountName: String(item.accountName || item.account || "") || undefined });
  }
  return bundle;
}

function textMoney(text: string): { raw: string; amountCents: number; currency: string; index: number }[] {
  const values: { raw: string; amountCents: number; currency: string; index: number }[] = [];
  for (const match of text.matchAll(AMOUNT_PATTERN)) {
    const raw = match[0]; const amountCents = parseAmount(raw); if (amountCents === undefined || amountCents === 0) continue;
    values.push({ raw, amountCents, currency: currencyFrom(raw), index: match.index ?? 0 });
  }
  return values;
}

function parseText(text: string): ImportBundle {
  const bundle: ImportBundle = emptyBundle(); const noteLines: string[] = []; const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).map((line) => line.replace(/^\s*(?:[-*+]\s+|\d+[.)]\s+)/, "").trim()).filter(Boolean);
  for (const line of lines) {
    const dates = [...line.matchAll(DATE_PATTERN)].map((match) => parseDate(match[1])).filter((date): date is string => Boolean(date));
    const amounts = textMoney(line.replace(DATE_PATTERN, " ").replace(TIME_RANGE_PATTERN, " ")).filter((value) => value.amountCents > 0);
    const amount = amounts[0];
    if (!amount) { noteLines.push(line); continue; }
    const currency = amount.currency; const date = dates[0] || new Date().toISOString().slice(0, 10);
    const monthPeriod = dates.length === 0 ? line.match(/\b(20\d{2})[-/.](0?[1-9]|1[0-2])\b/)?.[0] : undefined;
    const dateRange = dates.length > 1 ? `${dates[0]}–${dates[1]}` : monthPeriod || "";
    if (/\b(balance|saldo|account balance|баланс|сч[её]т|saldo konta)\b/i.test(line)) {
      let accountText = line.replace(/^.*?\b(balance|saldo|баланс|сч[её]т)\b\s*/i, "");
      for (const item of amounts) accountText = accountText.replace(item.raw, "");
      const name = accountText.replace(DATE_PATTERN, "").replace(/[|:—–-]/g, " ").trim();
      addAccount(bundle, name || "Account", `${parseSign(amount.raw) < 0 ? "-" : ""}${(amount.amountCents / 100).toFixed(2)}`, currency); continue;
    }
    if (/\b(budget|limit|saving|savings|goal|bucket|allocation|лимит|бюджет|цель|цели|накоплен|limit|cel)\b/i.test(line)) {
      const isSavings = /saving|savings|goal|накоплен|цель|цел|cel/i.test(line);
      let allocationText = line; for (const item of amounts) allocationText = allocationText.replace(item.raw, "");
      const name = allocationText.replace(/\b(budget|limit|saving|savings|goal|bucket|allocation|лимит|бюджет|цель|цели|накоплен|saved|current|for)\b/ig, "").replace(DATE_PATTERN, "").replace(/[|:—–-]/g, " ").replace(/\s*,\s*/g, " ").trim();
      const currentCents = isSavings && amounts.length > 1 ? amounts[1].amountCents / 100 : 0;
      addAllocation(bundle, name, (amount.amountCents / 100).toFixed(2), currency, isSavings ? "savings" : "budget", { currentCents, period: dateRange || undefined }); continue;
    }
    const range = line.match(TIME_RANGE_PATTERN); const isShift = /\b(shift|work|worked|orders|courier|смен|заказ|змін|замов|zmian|zlecen|godzin)\b/i.test(line);
    const paymentMethod = paymentFrom(line); const category = line.replace(DATE_PATTERN, "").replace(TIME_RANGE_PATTERN, "").replace(amount.raw, "").replace(paymentMethod, "").replace(/\b(income|expense|spent|paid|shift|work|cash|card|debit|credit|готівка|наличные|карта|перевод|зміна|смена|приход|витрат|расход)\b/ig, "").replace(/[|:—–]/g, " ").replace(/\s*,\s*/g, " ").trim();
    if (isShift && parseSign(line) > 0) {
      addShift(bundle, { date, start: range ? `${range[1].padStart(2, "0")}:${range[2]}` : "09:00", end: range ? `${range[3].padStart(2, "0")}:${range[4]}` : "17:00", earningsCents: amount.amountCents, expensesCents: 0, orders: Number(line.match(/\b(\d+)\s*(?:orders?|заказ|замов|zlecen)/i)?.[1]) || 0, note: category || line, currency, paymentMethod });
    } else {
      const type = parseSign(amount.raw) < 0 || /\b(expense|spent|paid|purchase|витрат|расход|wydatek)\b/i.test(line) ? "expense" : "income";
      addTransaction(bundle, { type, amountCents: amount.amountCents, currency, date, category: category || "Other", description: dateRange ? `${category || (type === "income" ? "Income" : "Expense")} · ${dateRange}` : category || line, paymentMethod });
    }
  }
  bundle.notes = noteLines.join("\n");
  bundle.currency = bundle.transactions[0]?.currency || bundle.shifts[0]?.currency || bundle.accounts[0]?.currency || "PLN";
  return bundle;
}

export async function parseImportFile(file: File): Promise<ImportBundle> {
  const text = await file.text(); const extension = file.name.split(".").pop()?.toLowerCase();
  if (extension === "json") return parseJson(text);
  if (extension === "csv") return parseCsv(text);
  if (extension === "txt" || extension === "md" || extension === "markdown") return parseText(text);
  throw new Error("unsupported");
}

export function sampleImport(format: "csv" | "json" | "txt"): { filename: string; content: string; mime: string } {
  if (format === "json") return { filename: "nexus-import-sample.json", mime: "application/json", content: JSON.stringify({ currency: "PLN", accounts: [{ name: "Everyday account", balance: 2450.75, currency: "PLN" }], allocations: [{ name: "Groceries", kind: "budget", limit: 600, currency: "PLN", period: "2026-12" }, { name: "Emergency fund", kind: "savings", targetAmount: 5000, currentAmount: 1250, currency: "PLN" }], transactions: [{ date: "2026-12-01", type: "income", amount: 3200, currency: "PLN", category: "Salary", description: "Monthly salary", paymentMethod: "Bank transfer" }, { date: "2026-12-02", type: "expense", amount: 42.5, currency: "PLN", category: "Food", description: "Lunch", paymentMethod: "Card" }], shifts: [{ date: "2026-12-03", start: "09:00", end: "17:00", earnings: 180, expenses: 12, orders: 8, currency: "PLN", note: "Courier shift" }] }, null, 2) };
  if (format === "txt") return { filename: "nexus-import-sample.txt", mime: "text/plain", content: "Account balance: 2,450.75 PLN — Everyday account\nBudget Groceries: 600 PLN for 2026-12\nSavings goal Emergency fund: 5,000 PLN, saved 1,250 PLN\n2026-12-01 +3,200 PLN Salary bank transfer\n2026-12-02 -42.50 PLN Food card\nShift 2026-12-03 09:00-17:00 +180 PLN 8 orders card" };
  return { filename: "nexus-import-sample.csv", mime: "text/csv", content: [
    "date,type,amount,currency,category,description,paymentMethod,account,start,end,orders",
    "2026-12-01,income,3200,PLN,Salary,Monthly salary,Bank transfer,Everyday account,,,",
    "2026-12-02,expense,42.50,PLN,Food,Lunch,Card,Everyday account,,,",
    "2026-12-03,shift,180,PLN,Work,Courier shift,Card,,09:00,17:00,8",
    "2026-12-01,account,2450.75,PLN,,,,Everyday account,,,",
    "2026-12-01,budget,600,PLN,Groceries,Monthly limit,,,,,",
  ].join("\n") };
}
