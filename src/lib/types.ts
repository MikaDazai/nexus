export type Language = "en" | "ru" | "pl" | "uk";
export type Theme = "light" | "dark" | "system";
export type Page = "dashboard" | "moneyflow" | "webscraper" | "worktracker" | "quicktools" | "settings" | "privacy" | "terms";
export type Transaction = {
  id: string; type: "income" | "expense"; amountCents: number; currency: string;
  category: string; description: string; date: string; sourceShiftId?: string;
  paymentMethod?: string; accountName?: string;
};
export type Shift = {
  id: string; date: string; start: string; end: string; earningsCents: number;
  expensesCents: number; orders: number; note: string; transactionId: string;
  currency?: string; paymentMethod?: string;
};
export type AccountBalance = { id: string; name: string; balanceCents: number; currency: string };
export type Allocation = { id: string; name: string; kind: "budget" | "savings"; targetCents: number; currentCents?: number; currency: string; period?: string; category?: string };
export type SavedLink = { id: string; url: string; title: string; createdAt: string };
export type ScrapeSource = { id: string; url: string; label: string; title?: string; excerpt?: string; checkedAt?: string; error?: string };
export type WorkspaceData = {
  transactions: Transaction[]; shifts: Shift[]; notes: string; links: SavedLink[];
  sources: ScrapeSource[]; currency: string; visibleWidgets: string[]; budgetCents: number;
  accounts: AccountBalance[]; allocations: Allocation[];
};

export const STORAGE_KEY = "nexus-workspace-v1";
export const SETTINGS_KEY = "nexus-settings-v1";
export const emptyData: WorkspaceData = {
  transactions: [], shifts: [], notes: "", links: [], sources: [], currency: "PLN",
  visibleWidgets: ["balance", "spending", "work", "activity"], budgetCents: 0, accounts: [], allocations: [],
};

export function newId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function toCents(value: string) {
  const parsed = Number(value.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? Math.round(parsed * 100) : 0;
}

export function formatMoney(cents: number, currency: string, locale: string) {
  return new Intl.NumberFormat(locale, { style: "currency", currency, maximumFractionDigits: 2 }).format(cents / 100);
}
