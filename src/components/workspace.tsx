"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { localeNames, translate, type MessageKey } from "@/i18n";
import { centsFromInput, emptyData, formatCentsInput, formatMoney, newId, SETTINGS_KEY, STORAGE_KEY, toCents, type Language, type Page, type ScrapeSource, type Shift, type Theme, type Transaction, type WorkspaceData } from "@/lib/types";
import { ImportWizard } from "@/components/import-wizard";
import type { ImportBundle } from "@/lib/import";

type Preferences = { language: Language; theme: Theme; budgetCents: number };
const defaultPreferences: Preferences = { language: "en", theme: "dark", budgetCents: 0 };
const pageKeys: Page[] = ["dashboard", "moneyflow", "webscraper", "worktracker", "quicktools", "settings"];
const iconPaths: Record<string, string> = {
  dashboard: "M3 3h7v7H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 14h7v7H3z",
  moneyflow: "M3 5.5h18v13H3z M3 9h18 M7 14h3 M17 14h1",
  webscraper: "M4 5h16v14H4z M8 9h8 M8 13h5 M8 17h3",
  worktracker: "M4 5h16v15H4z M8 3v4 M16 3v4 M4 10h16 M8 14h3",
  quicktools: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
  settings: "M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.6 2.8-.2-.1a1.7 1.7 0 0 0-1.9.3l-.2.1h-3.2l-.1-.2a1.7 1.7 0 0 0-1.6-1.1h-.3l-.2.1-2.8-1.6.1-.2a1.7 1.7 0 0 0-.3-1.9l-.1-.2v-3.2l.2-.1a1.7 1.7 0 0 0 1.1-1.6v-.3l-.1-.2 1.6-2.8.2.1a1.7 1.7 0 0 0 1.9-.3l.2-.1h3.2l.1.2a1.7 1.7 0 0 0 1.6 1.1h.3l.2-.1 2.8 1.6-.1.2a1.7 1.7 0 0 0 .3 1.9l.1.2v3.2z",
};

function Icon({ name, size = 19 }: { name: string; size?: number }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={iconPaths[name] ?? "M5 12h14 M12 5v14"} /></svg>;
}

function localDate() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function dateLabel(date: string, locale: string) { return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric" }).format(new Date(`${date}T12:00:00`)); }
function hoursBetween(start: string, end: string) {
  const [sh, sm] = start.split(":").map(Number); const [eh, em] = end.split(":").map(Number);
  let mins = eh * 60 + em - (sh * 60 + sm); if (mins < 0) mins += 24 * 60; return mins / 60;
}

export function Workspace() {
  const [page, setPage] = useState<Page>("dashboard");
  const [data, setData] = useState<WorkspaceData>(emptyData);
  const [prefs, setPrefs] = useState<Preferences>(defaultPreferences);
  const [today, setToday] = useState("");
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState("");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const t = useCallback((key: MessageKey) => translate(prefs.language, key), [prefs.language]);
  const locale = prefs.language === "uk" ? "uk-UA" : prefs.language === "ru" ? "ru-RU" : prefs.language === "pl" ? "pl-PL" : "en-GB";
  const money = (cents: number) => formatMoney(cents, data.currency, locale);

  useEffect(() => {
    setToday(localDate());
    try {
      const savedData = localStorage.getItem(STORAGE_KEY);
      const savedPrefs = localStorage.getItem(SETTINGS_KEY);
      if (savedData) setData({ ...emptyData, ...JSON.parse(savedData) });
      if (savedPrefs) setPrefs({ ...defaultPreferences, ...JSON.parse(savedPrefs) });
    } catch { setToast("Could not read saved workspace data."); }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(data)); }, [data, ready]);
  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(prefs));
    document.documentElement.dataset.theme = prefs.theme === "system" ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light") : prefs.theme;
    document.documentElement.lang = prefs.language;
  }, [prefs, ready]);
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(""), 3000); return () => clearTimeout(timer); }, [toast]);

  const monthKey = today.slice(0, 7);
  const monthTransactions = data.transactions.filter((item) => monthKey !== "" && item.date.slice(0, 7) === monthKey);
  const income = monthTransactions.filter((item) => item.type === "income").reduce((sum, item) => sum + item.amountCents, 0);
  const expenses = monthTransactions.filter((item) => item.type === "expense").reduce((sum, item) => sum + item.amountCents, 0);
  const monthShifts = data.shifts.filter((shift) => monthKey !== "" && shift.date.slice(0, 7) === monthKey);
  const activity = useMemo(() => [
    ...data.transactions.map((item) => ({ id: item.id, date: item.date, text: item.description || t(item.type === "income" ? "activityIncome" : "activityExpense"), amount: item.type === "income" ? item.amountCents : -item.amountCents })),
    ...data.shifts.map((item) => ({ id: `shift-${item.id}`, date: item.date, text: t("activityShift"), amount: item.earningsCents })),
    ...data.sources.filter((item) => item.checkedAt).map((item) => ({ id: `source-${item.id}`, date: item.checkedAt!.slice(0, 10), text: item.label || t("activitySource"), amount: 0 })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6), [data, t]);

  function navigate(next: Page) { setPage(next); setMobileOpen(false); }
  function updateData(mutator: (previous: WorkspaceData) => WorkspaceData) { setData((previous) => mutator(previous)); }
  function applyImport(bundle: ImportBundle, replace: boolean) {
    const processed = bundle.transactions.filter((item) => item.selected).length + bundle.shifts.filter((item) => item.selected).length + bundle.accounts.filter((item) => item.selected).length + bundle.allocations.filter((item) => item.selected).length + (bundle.notes?.trim() ? 1 : 0);
    updateData((previous) => {
      const base = replace ? { ...previous, transactions: [], shifts: [], accounts: [], allocations: [], notes: "", budgetCents: 0 } : previous;
      const shifts = [...base.shifts]; const transactions = [...base.transactions]; const accounts = [...base.accounts]; const allocations = [...base.allocations];
      const shiftKey = (shift: Pick<Shift, "date" | "start" | "end" | "earningsCents" | "orders">) => [shift.date, shift.start, shift.end, shift.earningsCents, shift.orders].join("|");
      for (const row of bundle.shifts.filter((item) => item.selected)) {
        const currency = row.currency || bundle.currency || base.currency;
        if (shifts.some((item) => shiftKey(item) === shiftKey(row))) continue;
        const id = newId(); const transactionId = newId();
        const shift: Shift = { id, transactionId, date: row.date, start: row.start, end: row.end, earningsCents: row.earningsCents, expensesCents: row.expensesCents, orders: row.orders, note: row.note, currency, paymentMethod: row.paymentMethod };
        const transaction: Transaction = { id: transactionId, sourceShiftId: id, type: "income", amountCents: row.earningsCents, currency, category: "Work", description: `WorkTracker · ${row.date}`, date: row.date, paymentMethod: row.paymentMethod };
        shifts.unshift(shift); transactions.unshift(transaction);
      }
      const fingerprint = (item: Pick<Transaction, "type" | "date" | "amountCents" | "currency" | "description" | "category">) => [item.type, item.date, item.amountCents, item.currency, item.description.trim().toLowerCase(), item.category.trim().toLowerCase()].join("|");
      const seen = new Set(transactions.map(fingerprint));
      for (const row of bundle.transactions.filter((item) => item.selected)) {
        const transaction: Transaction = { ...row, id: newId(), sourceShiftId: undefined };
        const key = fingerprint(transaction); if (seen.has(key)) continue;
        transactions.unshift(transaction); seen.add(key);
      }
      for (const row of bundle.accounts.filter((item) => item.selected)) {
        const existing = accounts.findIndex((item) => item.name.trim().toLowerCase() === row.name.trim().toLowerCase() && item.currency === row.currency);
        if (existing >= 0) accounts[existing] = { ...accounts[existing], balanceCents: row.balanceCents };
        else accounts.unshift({ id: newId(), name: row.name, balanceCents: row.balanceCents, currency: row.currency });
      }
      for (const row of bundle.allocations.filter((item) => item.selected)) {
        const existing = allocations.findIndex((item) => item.name.trim().toLowerCase() === row.name.trim().toLowerCase() && item.kind === row.kind && item.currency === row.currency && item.period === row.period);
        const value = { id: existing >= 0 ? allocations[existing].id : newId(), name: row.name, kind: row.kind, targetCents: row.targetCents, currentCents: row.currentCents, currency: row.currency, period: row.period, category: row.category };
        if (existing >= 0) allocations[existing] = value; else allocations.unshift(value);
      }
      const importedMonthlyLimit = bundle.allocations.find((item) => item.selected && item.kind === "budget" && !item.category)?.targetCents;
      const chosenBudget = bundle.budgetCents ?? importedMonthlyLimit;
      const importedNotes = bundle.notes?.trim() || "";
      const notes = importedNotes ? replace || !base.notes ? importedNotes : `${base.notes}\n\n${importedNotes}` : base.notes;
      return { ...base, transactions, shifts, accounts, allocations, notes, currency: bundle.currency || base.currency, budgetCents: chosenBudget === undefined ? base.budgetCents : chosenBudget };
    });
    return processed;
  }
  function exportData() {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), data }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "nexus-workspace.json"; anchor.click(); URL.revokeObjectURL(url); setToast(t("dataExported"));
  }
  function exportCsv() {
    const header = ["date", "type", "amount", "currency", "category", "description"];
    const rows = data.transactions.map((x) => [x.date, x.type, (x.amountCents / 100).toFixed(2), x.currency, x.category, x.description]);
    const csv = [header, ...rows].map((row) => row.map((field) => `"${String(field).replaceAll('"', '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); const anchor = document.createElement("a"); anchor.href = url; anchor.download = "moneyflow-transactions.csv"; anchor.click(); URL.revokeObjectURL(url);
  }

  return <div className="app-shell">
    {mobileOpen && <button className="mobile-scrim" aria-label={t("navClose")} onClick={() => setMobileOpen(false)} />}
    <aside className={`sidebar ${mobileOpen ? "sidebar-open" : ""}`}>
      <a className="brand" href="#dashboard" onClick={(event) => { event.preventDefault(); navigate("dashboard"); }}><Image className="brand-logo" src="/logo.svg" alt="" aria-hidden="true" width={58} height={48} priority /><span className="brand-copy"><strong>NEXUS</strong><small>{t("tagline")}</small></span></a>
      <div className="workspace-label">{t("workspace")}</div>
      <nav className="nav-list" aria-label={t("navMain")}>{pageKeys.map((key) => <button key={key} className={`nav-item ${page === key ? "active" : ""}`} onClick={() => navigate(key)}><Icon name={key} /><span>{t(key)}</span>{key === "moneyflow" && data.transactions.length > 0 && <span className="nav-count">{data.transactions.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><span className="status-dot" /><span>{t("local")}</span><div className="sidebar-footer"><button onClick={() => navigate("privacy")}>{t("privacy")}</button><button onClick={() => navigate("terms")}>{t("terms")}</button></div></div>
    </aside>
    <main className="main-area">
      <header className="topbar"><div className="topbar-left"><button className="icon-button mobile-menu" aria-label={t("navOpen")} onClick={() => setMobileOpen(true)}><span className="menu-lines" /></button><div className="breadcrumbs">NEXUS <span>/</span> {t(page)}</div></div><div className="topbar-right"><span className="saved-indicator"><span className="status-dot" /> {t("local")}</span><label className="sr-only" htmlFor="global-language">{t("language")}</label><select id="global-language" className="toolbar-select" value={prefs.language} onChange={(e) => setPrefs((old) => ({ ...old, language: e.target.value as Language }))}>{Object.entries(localeNames).map(([code]) => <option value={code} key={code}>{code.toUpperCase()}</option>)}</select><button className="avatar-button" title={t("settings")} onClick={() => navigate("settings")}>N</button></div></header>
      <section className="page-content">
        {page === "dashboard" && <Dashboard t={t} locale={locale} today={today} money={money} data={data} income={income} expenses={expenses} monthShifts={monthShifts} activity={activity} navigate={navigate} />}
        {page === "moneyflow" && <MoneyFlow t={t} locale={locale} today={today} data={data} updateData={updateData} money={money} onExport={exportCsv} onImport={() => setImportOpen(true)} />}
        {page === "worktracker" && <WorkTracker t={t} locale={locale} data={data} updateData={updateData} money={money} onImport={() => setImportOpen(true)} />}
        {page === "quicktools" && <QuickTools t={t} data={data} updateData={updateData} />}
        {page === "webscraper" && <WebScraper t={t} locale={locale} data={data} updateData={updateData} />}
        {page === "settings" && <Settings t={t} prefs={prefs} setPrefs={setPrefs} data={data} updateData={updateData} onExport={exportData} onImport={() => setImportOpen(true)} setToast={setToast} />}
        {(page === "privacy" || page === "terms") && <LegalPage t={t} page={page} />}
      </section>
      <footer className="page-footer"><span>© {today.slice(0, 4)} NEXUS</span><span>{t("demo")}</span><button onClick={() => navigate("privacy")}>{t("privacy")}</button><button onClick={() => navigate("terms")}>{t("terms")}</button></footer>
    </main>
    {importOpen && <ImportWizard t={t} locale={locale} onClose={() => setImportOpen(false)} onApply={applyImport} />}
    {toast && <div role="status" className="toast"><span className="toast-mark">✓</span>{toast}</div>}
  </div>;
}

type T = (key: MessageKey) => string;
function PageHeading({ eyebrow, title, description, action }: { eyebrow: string; title: string; description?: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{title}</h1>{description && <p>{description}</p>}</div>{action}</div>;
}
function Dashboard({ t, locale, today, money, data, income, expenses, monthShifts, activity, navigate }: { t: T; locale: string; today: string; money: (value: number) => string; data: WorkspaceData; income: number; expenses: number; monthShifts: Shift[]; activity: { id: string; date: string; text: string; amount: number }[]; navigate: (page: Page) => void }) {
  const date = today ? new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(new Date(`${today}T12:00:00`)) : "";
  return <><PageHeading eyebrow={`${t("today")}${date ? ` · ${date}` : ""}`} title={`${t("greeting")}.`} description={t("overview")} action={<button className="button-primary" onClick={() => navigate("moneyflow")}><span>＋</span>{t("addTransaction")}</button>} />
    <div className="dashboard-grid">
      {data.visibleWidgets.includes("balance") && <article className="stat-panel balance-panel"><div className="panel-topline"><span>{t("balance")}</span><span className="period-pill">{t("month")}</span></div><div className="balance-number">{money(income - expenses)}</div><div className="balance-foot"><span>{t("income")} <b className="positive">{money(income)}</b></span><span>{t("expenses")} <b className="negative">{money(expenses)}</b></span></div><div className="balance-rule" /></article>}
      {data.visibleWidgets.includes("spending") && <article className="stat-panel"><div className="panel-topline"><span>{t("expenses")}</span><span className="stat-mark">↘</span></div><div className="stat-number">{money(expenses)}</div><div className="stat-caption">{t("month")}</div><div className="barline"><i style={{ width: `${data.budgetCents > 0 ? Math.min(100, Math.round(expenses / data.budgetCents * 100)) : 0}%` }} /></div></article>}
      {data.visibleWidgets.includes("work") && <article className="stat-panel"><div className="panel-topline"><span>{t("shifts")}</span><Icon name="worktracker" /></div><div className="stat-number">{monthShifts.length}</div><div className="stat-caption">{formatMoney(monthShifts.filter((item) => (item.currency || data.currency) === data.currency).reduce((sum, item) => sum + item.earningsCents, 0), data.currency, locale)} · {t("month")}</div><button className="text-action" onClick={() => navigate("worktracker")}>{t("openModule")} <span>↗</span></button></article>}
      <article className="module-panel"><div className="panel-heading"><div><div className="eyebrow">{t("finance")}</div><h2>MoneyFlow</h2></div><button className="arrow-button" onClick={() => navigate("moneyflow")} aria-label={t("openModule")}>↗</button></div><p>{t("transactions")}</p><div className="module-bottom"><span>{data.transactions.length ? `${data.transactions.length} ${t("transactions").toLocaleLowerCase(locale)}` : t("noTransactions")}</span><span className="module-line" /></div></article>
      <article className="module-panel"><div className="panel-heading"><div><div className="eyebrow">{t("workEarnings")}</div><h2>WorkTracker</h2></div><button className="arrow-button" onClick={() => navigate("worktracker")} aria-label={t("openModule")}>↗</button></div><p>{t("shifts")}</p><div className="module-bottom"><span>{monthShifts.length ? `${monthShifts.length} ${t("shifts").toLocaleLowerCase(locale)}` : t("noShifts")}</span><span className="module-line" /></div></article>
      {data.visibleWidgets.includes("activity") && <article className="activity-panel"><div className="panel-heading"><div><div className="eyebrow">{t("liveModules")}</div><h2>{t("recentActivity")}</h2></div><button className="text-action" onClick={() => navigate("moneyflow")}>{t("openModule")} <span>↗</span></button></div>{activity.length ? <div className="activity-list">{activity.map((item) => <div className="activity-row" key={item.id}><span className="activity-indicator" /><span className="activity-name">{item.text}</span><span className="activity-date">{dateLabel(item.date, locale)}</span><strong className={item.amount < 0 ? "negative" : item.amount > 0 ? "positive" : "muted"}>{item.amount ? money(item.amount) : t("emptyValue")}</strong></div>)}</div> : <div className="empty-inline"><span className="empty-orbit">N</span><span>{t("noActivity")}</span><button className="text-action" onClick={() => navigate("moneyflow")}>{t("addFirstTransaction")} ↗</button></div>}</article>}
    </div>
  </>;
}

function MoneyFlow({ t, locale, today, data, updateData, money, onExport, onImport }: { t: T; locale: string; today: string; data: WorkspaceData; updateData: (fn: (value: WorkspaceData) => WorkspaceData) => void; money: (value: number) => string; onExport: () => void; onImport: () => void }) {
  const [showForm, setShowForm] = useState(false); const [editId, setEditId] = useState(""); const [query, setQuery] = useState(""); const [filter, setFilter] = useState("all"); const [type, setType] = useState<"income" | "expense">("expense"); const [amount, setAmount] = useState(""); const [category, setCategory] = useState(""); const [description, setDescription] = useState(""); const [date, setDate] = useState(""); const [budgetDraft, setBudgetDraft] = useState(() => formatCentsInput(data.budgetCents)); const [budgetFocused, setBudgetFocused] = useState(false);
  useEffect(() => { if (!date) setDate(localDate()); }, [date]);
  useEffect(() => { if (!budgetFocused) setBudgetDraft(formatCentsInput(data.budgetCents)); }, [budgetFocused, data.budgetCents]);
  const records = data.transactions.filter((item) => (filter === "all" || item.type === filter) && `${item.description} ${item.category}`.toLowerCase().includes(query.toLowerCase())).sort((a, b) => b.date.localeCompare(a.date));
  const editingTransaction = data.transactions.find((item) => item.id === editId); const editingLinkedShift = editingTransaction?.sourceShiftId; const editingCurrency = editingTransaction?.currency || data.currency;
  const monthKey = today.slice(0, 7);
  const monthSpending = data.transactions.filter((item) => monthKey !== "" && item.type === "expense" && item.date.startsWith(monthKey)).reduce((sum, item) => sum + item.amountCents, 0);
  const categories = (type === "income" ? t("incomeCategories") : t("expenseCategories")).split(", ");
  function save(event: FormEvent) { event.preventDefault(); const amountCents = toCents(amount); if (!amountCents) return;
    updateData((old) => {
      if (editId) {
        const linkedShiftId = old.transactions.find((item) => item.id === editId)?.sourceShiftId;
        return { ...old,
          transactions: old.transactions.map((item) => item.id === editId ? { ...item, type: linkedShiftId ? "income" : type, amountCents, category, description, date, currency: item.currency || old.currency } : item),
          shifts: linkedShiftId ? old.shifts.map((shift) => shift.id === linkedShiftId ? { ...shift, date, earningsCents: amountCents } : shift) : old.shifts,
        };
      }
      return { ...old, transactions: [{ id: newId(), type, amountCents, currency: old.currency, category, description: description.trim(), date }, ...old.transactions] };
    }); setShowForm(false); setEditId(""); setAmount(""); setDescription(""); setCategory("");
  }
  function edit(item: Transaction) { setEditId(item.id); setType(item.type); setAmount((item.amountCents / 100).toFixed(2)); setCategory(item.category); setDescription(item.description); setDate(item.date); setShowForm(true); }
  function remove(item: Transaction) { if (!window.confirm(`${t("delete")} “${item.description || item.category}”?`)) return; updateData((old) => ({ ...old, transactions: old.transactions.filter((x) => x.id !== item.id && x.sourceShiftId !== item.id), shifts: old.shifts.filter((shift) => shift.id !== item.sourceShiftId && shift.transactionId !== item.id) })); if (editId === item.id) { setShowForm(false); setEditId(""); } }
  function changeBudget(value: string) { if (centsFromInput(value) === undefined) return; setBudgetDraft(value); updateData((old) => ({ ...old, budgetCents: centsFromInput(value) ?? 0 })); }
  return <><PageHeading eyebrow={t("finance")} title="MoneyFlow" description={t("overview")} action={<div className="heading-actions"><button className="button-secondary" onClick={onImport}>{t("importAction")}</button><button className="button-secondary" onClick={onExport}>{t("exportCsv")}</button><button className="button-primary" onClick={() => { setEditId(""); setType("expense"); setShowForm((open) => !open); }}>{showForm ? t("cancel") : `＋ ${t("addTransaction")}`}</button></div>} />
    <div className="finance-summary"><Summary label={t("income")} value={money(data.transactions.filter((item) => monthKey !== "" && item.type === "income" && item.date.startsWith(monthKey)).reduce((sum, item) => sum + item.amountCents, 0))} tone="positive" /><Summary label={t("expenses")} value={money(monthSpending)} tone="negative" /><Summary label={t("balance")} value={money(data.transactions.filter((item) => monthKey !== "" && item.date.startsWith(monthKey)).reduce((sum, item) => sum + (item.type === "income" ? item.amountCents : -item.amountCents), 0))} /></div>
    {showForm && <form className="entry-form transaction-form" onSubmit={save}><div className="form-title"><div><div className="eyebrow">{t("moneyEntry")}</div><h2>{editId ? t("edit") : t("addTransaction")}</h2></div><button type="button" className="quiet-button" onClick={() => setShowForm(false)} aria-label={t("cancel")}>×</button></div><div className="form-grid"><label>{t("type")}<select value={type} disabled={Boolean(editingLinkedShift)} onChange={(e) => { setType(e.target.value as "income" | "expense"); setCategory(""); }}><option value="expense">{t("expense")}</option><option value="income">{t("income")}</option></select></label><label>{t("amount")} ({editingCurrency})<input autoFocus type="text" inputMode="decimal" required value={amount} onChange={(e) => { if (centsFromInput(e.target.value) !== undefined) setAmount(e.target.value); }} placeholder="0.00" /></label><label>{t("category")}<select required value={category} onChange={(e) => { setCategory(e.target.value); }}><option value="">—</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></label><label>{t("date")}<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label><label className="form-wide">{t("description")}<input value={description} onChange={(e) => setDescription(e.target.value)} placeholder={t("description")} maxLength={120} /></label></div><div className="form-actions"><button className="button-secondary" type="button" onClick={() => setShowForm(false)}>{t("cancel")}</button><button className="button-primary" type="submit">{t("save")}</button></div></form>}
    {(data.accounts.length > 0 || data.allocations.length > 0) && <section className="finance-imported-overview"><div className="imported-overview-heading"><span className="eyebrow">{t("importAccounts")} · {t("importAllocations")}</span></div>{data.accounts.length > 0 && <div className="imported-account-list">{data.accounts.map((account) => <div className="imported-account" key={account.id}><span>{account.name}</span><strong>{formatMoney(account.balanceCents, account.currency, locale)}</strong></div>)}</div>}{data.allocations.length > 0 && <div className="imported-allocation-list">{data.allocations.map((allocation) => <div className="imported-allocation" key={allocation.id}><span>{allocation.name}<small>{allocation.category || allocation.kind}</small></span><strong>{formatMoney(allocation.targetCents, allocation.currency, locale)}<small>{allocation.kind === "savings" ? t("importGoalTarget") : t("importLimit")}</small></strong></div>)}</div>}</section>}
    <section className="content-panel"><div className="content-panel-header"><div><div className="eyebrow">{t("ledger")}</div><h2>{t("transactions")}</h2></div><div className="filters"><label className="search-field"><span>⌕</span><input aria-label={t("searchTransactions")} value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchTransactions")} /></label><select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label={t("type")}><option value="all">{t("all")}</option><option value="income">{t("income")}</option><option value="expense">{t("expenses")}</option></select></div></div>
      {records.length ? <div className="table-scroll"><table><thead><tr><th>{t("date")}</th><th>{t("description")}</th><th>{t("category")}</th><th>{t("type")}</th><th className="align-right">{t("amount")}</th><th><span className="sr-only">{t("actions")}</span></th></tr></thead><tbody>{records.map((item) => <tr key={item.id}><td className="date-cell">{dateLabel(item.date, locale)}</td><td className="description-cell">{item.description || item.category}{(item.paymentMethod || item.accountName) && <small className="table-note">{[item.paymentMethod, item.accountName].filter(Boolean).join(" · ")}</small>}</td><td><span className="category-pill">{item.category === "Work" ? t("workIncomeCategory") : item.category}</span></td><td><span className={`type-dot ${item.type}`}>{item.type === "income" ? t("income") : t("expense")}</span></td><td className={`align-right amount-cell ${item.type === "income" ? "positive" : ""}`}>{item.type === "expense" ? "−" : "+"}{formatMoney(item.amountCents, item.currency, locale)}</td><td className="row-actions"><button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); edit(item); }} aria-label={`${t("edit")} ${item.description}`}>{t("edit")}</button><button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); remove(item); }} aria-label={`${t("delete")} ${item.description}`}>×</button></td></tr>)}</tbody></table></div> : <EmptyState title={t("noTransactions")} detail={query ? t("searchTransactions") : t("addFirstTransaction")} />}
    </section>
    <section className="budget-strip"><div><div className="eyebrow">{t("monthlyPlan")}</div><h3>{t("budget")}</h3><p>{t("budgetHint")}</p></div><div className="budget-input-wrap"><input type="text" inputMode="decimal" aria-label={t("budget")} placeholder="0" value={budgetDraft} onFocus={() => setBudgetFocused(true)} onBlur={() => { setBudgetFocused(false); setBudgetDraft(formatCentsInput(data.budgetCents)); }} onChange={(e) => changeBudget(e.target.value)} /><span>{data.currency}</span></div>{data.budgetCents > 0 && <div className="budget-meter"><span style={{ width: `${Math.min(100, Math.round(monthSpending / data.budgetCents * 100))}%` }} /><small>{money(monthSpending)} / {money(data.budgetCents)}</small></div>}</section>
  </>;
}
function Summary({ label, value, tone = "" }: { label: string; value: string; tone?: string }) { return <article className="summary-card"><span>{label}</span><strong className={tone}>{value}</strong><i /></article>; }

function WorkTracker({ t, locale, data, updateData, money, onImport }: { t: T; locale: string; data: WorkspaceData; updateData: (fn: (value: WorkspaceData) => WorkspaceData) => void; money: (value: number) => string; onImport: () => void }) {
  const [showForm, setShowForm] = useState(false); const [editId, setEditId] = useState(""); const [date, setDate] = useState(""); const [start, setStart] = useState("09:00"); const [end, setEnd] = useState("17:00"); const [earnings, setEarnings] = useState(""); const [expenses, setExpenses] = useState(""); const [orders, setOrders] = useState("0"); const [note, setNote] = useState("");
  useEffect(() => { if (!date) setDate(localDate()); }, [date]);
  const matchingCurrencyShifts = data.shifts.filter((shift) => (shift.currency || data.currency) === data.currency); const total = matchingCurrencyShifts.reduce((sum, shift) => sum + shift.earningsCents, 0); const worked = matchingCurrencyShifts.reduce((sum, shift) => sum + hoursBetween(shift.start, shift.end), 0); const shiftHours = hoursBetween(start, end);
  function save(event: FormEvent) { event.preventDefault(); const earningsCents = toCents(earnings); if (!earningsCents || shiftHours <= 0) return;
    updateData((old) => {
      const existing = old.shifts.find((shift) => shift.id === editId); const id = editId || newId(); const transactionId = existing?.transactionId ?? newId(); const currency = existing?.currency || old.currency;
      const shift: Shift = { id, date, start, end, earningsCents, expensesCents: toCents(expenses), orders: Math.max(0, Number(orders) || 0), note: note.trim(), transactionId, currency, paymentMethod: existing?.paymentMethod };
      const transaction: Transaction = { id: transactionId, type: "income", amountCents: earningsCents, currency, category: "Work", description: `WorkTracker · ${date}`, date, sourceShiftId: id };
      const transactions = existing ? old.transactions.some((item) => item.id === transactionId) ? old.transactions.map((item) => item.id === transactionId ? transaction : item) : [transaction, ...old.transactions] : [transaction, ...old.transactions];
      return { ...old, shifts: existing ? old.shifts.map((item) => item.id === id ? shift : item) : [shift, ...old.shifts], transactions };
    }); setShowForm(false); setEditId(""); setEarnings(""); setExpenses(""); setOrders("0"); setNote("");
  }
  function edit(shift: Shift) { setEditId(shift.id); setDate(shift.date); setStart(shift.start); setEnd(shift.end); setEarnings((shift.earningsCents / 100).toFixed(2)); setExpenses((shift.expensesCents / 100).toFixed(2)); setOrders(String(shift.orders)); setNote(shift.note); setShowForm(true); }
  function remove(shift: Shift) { if (!window.confirm(`${t("delete")} ${t("shift").toLowerCase()}?`)) return; updateData((old) => ({ ...old, shifts: old.shifts.filter((item) => item.id !== shift.id), transactions: old.transactions.filter((item) => item.id !== shift.transactionId && item.sourceShiftId !== shift.id) })); }
  return <><PageHeading eyebrow={t("workEarnings")} title="WorkTracker" description={t("shifts")} action={<div className="heading-actions"><button className="button-secondary" onClick={onImport}>{t("importAction")}</button><button className="button-primary" onClick={() => { setEditId(""); setShowForm((open) => !open); }}>{showForm ? t("cancel") : `＋ ${t("addShift")}`}</button></div>} />
    <div className="finance-summary"><Summary label={t("earnings")} value={money(total)} tone="positive" /><Summary label={t("hours")} value={`${worked.toFixed(1)} h`} /><Summary label={t("hourly")} value={money(worked ? Math.round(total / worked) : 0)} /></div>
    {showForm && <form className="entry-form" onSubmit={save}><div className="form-title"><div><div className="eyebrow">{t("shiftEntry")}</div><h2>{editId ? t("edit") : t("addShift")}</h2></div><button type="button" className="quiet-button" onClick={() => setShowForm(false)}>×</button></div><div className="form-grid"><label>{t("date")}<input type="date" value={date} required onChange={(e) => setDate(e.target.value)} /></label><label>{t("start")}<input type="time" value={start} required onChange={(e) => setStart(e.target.value)} /></label><label>{t("end")}<input type="time" value={end} required onChange={(e) => setEnd(e.target.value)} /></label><label>{t("hours")}<div className="read-only-value">{shiftHours.toFixed(1)} h</div></label><label>{t("earnings")} ({data.currency})<input type="text" inputMode="decimal" value={earnings} required onChange={(e) => { if (centsFromInput(e.target.value) !== undefined) setEarnings(e.target.value); }} placeholder="0.00" /></label><label>{t("workExpenses")} ({data.currency})<input type="text" inputMode="decimal" value={expenses} onChange={(e) => { if (centsFromInput(e.target.value) !== undefined) setExpenses(e.target.value); }} placeholder="0.00" /></label><label>{t("orders")}<input type="number" min="0" step="1" value={orders} onChange={(e) => setOrders(e.target.value)} /></label><label className="form-wide">{t("description")}<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={120} /></label></div><div className="form-footnote">{t("earnings")} will also be recorded once in MoneyFlow.</div><div className="form-actions"><button type="button" className="button-secondary" onClick={() => setShowForm(false)}>{t("cancel")}</button><button type="submit" className="button-primary">{t("save")}</button></div></form>}
    <section className="content-panel"><div className="content-panel-header"><div><div className="eyebrow">{t("shiftHistory")}</div><h2>{t("shifts")}</h2></div></div>{data.shifts.length ? <div className="table-scroll"><table><thead><tr><th>{t("date")}</th><th>{t("start")} / {t("end")}</th><th>{t("hours")}</th><th>{t("orders")}</th><th className="align-right">{t("earnings")}</th><th className="align-right">{t("workExpenses")}</th><th><span className="sr-only">{t("actions")}</span></th></tr></thead><tbody>{[...data.shifts].sort((a, b) => b.date.localeCompare(a.date)).map((shift) => <tr key={shift.id}><td className="date-cell">{dateLabel(shift.date, locale)}{shift.note && <small className="table-note">{shift.note}</small>}</td><td>{shift.start} — {shift.end}</td><td>{hoursBetween(shift.start, shift.end).toFixed(1)} h</td><td>{shift.orders}</td><td className="align-right amount-cell positive">+{formatMoney(shift.earningsCents, shift.currency || data.currency, locale)}</td><td className="align-right amount-cell">{formatMoney(shift.expensesCents, shift.currency || data.currency, locale)}</td><td className="row-actions"><button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); edit(shift); }}>{t("edit")}</button><button type="button" onClick={(event) => { event.preventDefault(); event.stopPropagation(); remove(shift); }}>×</button></td></tr>)}</tbody></table></div> : <EmptyState title={t("noShifts")} detail={t("addFirstShift")} />}</section>
  </>;
}

function QuickTools({ t, data, updateData }: { t: T; data: WorkspaceData; updateData: (fn: (value: WorkspaceData) => WorkspaceData) => void }) {
  const [expression, setExpression] = useState(""); const [result, setResult] = useState(""); const [password, setPassword] = useState(""); const [length, setLength] = useState(20); const [linkUrl, setLinkUrl] = useState(""); const [linkTitle, setLinkTitle] = useState(""); const [amount, setAmount] = useState("1"); const [fromCurrency, setFromCurrency] = useState("USD"); const [toCurrency, setToCurrency] = useState("PLN"); const [conversion, setConversion] = useState(""); const [rateTime, setRateTime] = useState(""); const [loadingRate, setLoadingRate] = useState(false); const [rateError, setRateError] = useState(""); const [copied, setCopied] = useState(false);
  function calculate() { const match = expression.replace(/\s/g, "").match(/^(-?\d+(?:\.\d+)?)([+*/-])(-?\d+(?:\.\d+)?)$/); if (!match) { setResult("Use two numbers and + − × ÷"); return; } const a = Number(match[1]); const b = Number(match[3]); const op = match[2]; const answer = op === "+" ? a + b : op === "-" ? a - b : op === "*" ? a * b : b === 0 ? NaN : a / b; setResult(Number.isFinite(answer) ? String(Number(answer.toFixed(8))) : t("divideError")); }
  function generatePassword() { const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*+-_"; const random = new Uint32Array(length); crypto.getRandomValues(random); setPassword(Array.from(random, (n) => chars[n % chars.length]).join("")); }
  async function fetchRate() { setLoadingRate(true); setRateError(""); try { const response = await fetch(`https://open.er-api.com/v6/latest/${encodeURIComponent(fromCurrency)}`); if (!response.ok) throw new Error("Unavailable"); const payload = await response.json(); const rate = payload.rates?.[toCurrency]; if (payload.result !== "success" || typeof rate !== "number") throw new Error("Unavailable"); setConversion((Number(amount) * rate).toLocaleString(undefined, { maximumFractionDigits: 2 })); setRateTime(payload.time_last_update_utc || new Date().toISOString()); } catch { setRateError(t("rateUnavailable")); setConversion(""); setRateTime(""); } finally { setLoadingRate(false); } }
  function addLink(event: FormEvent) { event.preventDefault(); try { const url = new URL(linkUrl); if (!["http:", "https:"].includes(url.protocol)) return; updateData((old) => ({ ...old, links: [{ id: newId(), url: url.href, title: linkTitle.trim() || url.hostname, createdAt: new Date().toISOString() }, ...old.links] })); setLinkUrl(""); setLinkTitle(""); } catch { return; } }
  return <><PageHeading eyebrow={t("utilities")} title="QuickTools" description={t("quickDescription")} />
    <div className="tools-grid">
      <section className="tool-card calculator-card"><div className="tool-title"><div className="tool-icon">∑</div><div><div className="eyebrow">{t("quickMath")}</div><h2>{t("calculator")}</h2></div></div><form onSubmit={(e) => { e.preventDefault(); calculate(); }} className="calculator-form"><input aria-label={t("calculator")} value={expression} onChange={(e) => setExpression(e.target.value)} placeholder="128.50 + 34" /><button className="button-primary">{t("calculate")}</button></form><div className="calc-result">{result || "="}</div><p className="tool-footnote">{t("calculatorHint")}</p></section>
      <section className="tool-card"><div className="tool-title"><div className="tool-icon">⌁</div><div><div className="eyebrow">{t("privateDesign")}</div><h2>{t("passwordGenerator")}</h2></div></div><div className="inline-control"><label>{t("passwordLength")}<input type="number" min="8" max="64" value={length} onChange={(e) => setLength(Math.min(64, Math.max(8, Number(e.target.value))))} /></label><button className="button-secondary" onClick={generatePassword}>{t("generate")}</button></div><div className="password-output">{password || "••••••••••••••••"}{password && <button className="text-action" onClick={async () => { await navigator.clipboard.writeText(password); setCopied(true); setTimeout(() => setCopied(false), 1800); }}>{copied ? t("copied") : t("copy")}</button>}</div><p className="tool-footnote">{t("passwordHint")}</p></section>
      <section className="tool-card converter-card"><div className="tool-title"><div className="tool-icon">⇄</div><div><div className="eyebrow">{t("liveSource")}</div><h2>{t("currencyConverter")}</h2></div></div><div className="converter-inputs"><label>{t("amount")}<input type="number" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} /></label><label>{t("from")}<select value={fromCurrency} onChange={(e) => setFromCurrency(e.target.value)}>{["USD", "PLN", "EUR", "UAH", "GBP", "CAD", "JPY"].map((code) => <option key={code}>{code}</option>)}</select></label><span className="converter-arrow">→</span><label>{t("to")}<select value={toCurrency} onChange={(e) => setToCurrency(e.target.value)}>{["PLN", "USD", "EUR", "UAH", "GBP", "CAD", "JPY"].map((code) => <option key={code}>{code}</option>)}</select></label></div><button className="button-secondary" disabled={loadingRate} onClick={fetchRate}>{loadingRate ? t("checking") : t("getRate")}</button>{rateError && <p className="field-error" role="alert">{rateError}</p>}{conversion && <div className="conversion-result"><strong>{conversion} {toCurrency}</strong><span>{t("rateTime")}: {rateTime}</span></div>}</section>
      <section className="tool-card notes-card"><div className="tool-title"><div className="tool-icon">≡</div><div><div className="eyebrow">{t("yourSpace")}</div><h2>{t("notes")}</h2></div><span className="autosave-label"><i /> SAVED</span></div><textarea className="notes-area" value={data.notes} onChange={(e) => updateData((old) => ({ ...old, notes: e.target.value }))} placeholder={t("noNotes")} rows={7} /></section>
      <section className="tool-card links-card"><div className="tool-title"><div className="tool-icon">↗</div><div><div className="eyebrow">{t("referenceShelf")}</div><h2>{t("savedLinks")}</h2></div></div><form className="link-form" onSubmit={addLink}><input type="url" required value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder="https://…" aria-label={t("linkUrl")} /><input value={linkTitle} onChange={(e) => setLinkTitle(e.target.value)} placeholder={t("linkTitle")} aria-label={t("linkTitle")} /><button className="button-primary">{t("addLink")}</button></form>{data.links.length ? <div className="saved-link-list">{data.links.map((link) => <div className="saved-link" key={link.id}><a href={link.url} target="_blank" rel="noreferrer">{link.title}<span>↗</span></a><button aria-label={`${t("delete")} ${link.title}`} onClick={() => updateData((old) => ({ ...old, links: old.links.filter((item) => item.id !== link.id) }))}>×</button></div>)}</div> : <p className="muted-note">{t("noLinks")}</p>}</section>
    </div>
  </>;
}

function WebScraper({ t, locale, data, updateData }: { t: T; locale: string; data: WorkspaceData; updateData: (fn: (value: WorkspaceData) => WorkspaceData) => void }) {
  const [url, setUrl] = useState(""); const [label, setLabel] = useState(""); const [busy, setBusy] = useState(""); const [serviceUrl, setServiceUrl] = useState("http://127.0.0.1:8000");
  function add(event: FormEvent) { event.preventDefault(); try { const parsed = new URL(url); if (!["http:", "https:"].includes(parsed.protocol)) return; updateData((old) => ({ ...old, sources: [{ id: newId(), url: parsed.href, label: label.trim() || parsed.hostname }, ...old.sources] })); setUrl(""); setLabel(""); } catch { return; } }
  async function check(source: ScrapeSource) { setBusy(source.id); try { const response = await fetch(`${serviceUrl.replace(/\/$/, "")}/check`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: source.url }) }); const result = await response.json(); if (!response.ok) throw new Error(result.detail || t("scrapeError")); updateData((old) => ({ ...old, sources: old.sources.map((item) => item.id === source.id ? { ...item, title: result.title, excerpt: result.excerpt, checkedAt: new Date().toISOString(), error: "" } : item) })); } catch (error) { updateData((old) => ({ ...old, sources: old.sources.map((item) => item.id === source.id ? { ...item, error: error instanceof Error ? error.message : t("scrapeError") } : item) })); } finally { setBusy(""); } }
  return <><PageHeading eyebrow={t("informationMonitoring")} title="WebScraper" description={t("scraperDescription")} action={<span className="status-chip">● {t("active")}</span>} />
    <div className="notice-bar"><span className="notice-symbol">i</span><p>{t("scraperInfo")}</p></div>
    <form className="entry-form source-form" onSubmit={add}><div className="eyebrow">{t("sourceEntry")}</div><div className="source-entry-grid"><label>{t("sourceUrl")}<input type="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/public-page" /></label><label>{t("sourceLabel")}<input value={label} onChange={(e) => setLabel(e.target.value)} placeholder={t("sourceLabel")} maxLength={80} /></label><button className="button-primary">＋ {t("addSource")}</button></div><label className="service-url">{t("scraperEndpoint")}<input value={serviceUrl} onChange={(e) => setServiceUrl(e.target.value)} /></label></form>
    <section className="source-list-panel"><div className="content-panel-header"><div><div className="eyebrow">{t("watchlist")}</div><h2>{t("sources")}</h2></div><span className="small-meta">{t("noScheduledChecks")}</span></div>{data.sources.length ? data.sources.map((source) => <article className="source-row" key={source.id}><div className="source-symbol">↗</div><div className="source-main"><strong>{source.label}</strong><a href={source.url} target="_blank" rel="noreferrer">{source.url}</a>{source.title && <h3>{source.title}</h3>}{source.excerpt && <p>{source.excerpt}</p>}{source.error && <p className="field-error" role="alert">{source.error}</p>}<small>{t("lastChecked")}: {source.checkedAt ? new Date(source.checkedAt).toLocaleString(locale) : t("emptyValue")}</small></div><div className="source-actions"><button className="button-secondary" disabled={busy === source.id} onClick={() => check(source)}>{busy === source.id ? t("checking") : t("checkNow")}</button><button className="quiet-button" aria-label={`${t("delete")} ${source.label}`} onClick={() => updateData((old) => ({ ...old, sources: old.sources.filter((item) => item.id !== source.id) }))}>×</button></div></article>) : <EmptyState title={t("noSources")} detail={t("scraperUnavailable")} />}</section>
  </>;
}

function Settings({ t, prefs, setPrefs, data, updateData, onExport, onImport, setToast }: { t: T; prefs: Preferences; setPrefs: (fn: (prev: Preferences) => Preferences) => void; data: WorkspaceData; updateData: (fn: (value: WorkspaceData) => WorkspaceData) => void; onExport: () => void; onImport: () => void; setToast: (message: string) => void }) {
  const widgets: { id: string; label: string }[] = [{ id: "balance", label: t("balance") }, { id: "spending", label: t("expenses") }, { id: "work", label: t("shifts") }, { id: "activity", label: t("recentActivity") }];
  function toggleWidget(id: string) { updateData((old) => { const has = old.visibleWidgets.includes(id); if (has && old.visibleWidgets.length === 1) { setToast(t("noWidgets")); return old; } return { ...old, visibleWidgets: has ? old.visibleWidgets.filter((item) => item !== id) : [...old.visibleWidgets, id] }; }); }
  function deleteData() { if (!window.confirm(t("confirmDelete"))) return; localStorage.removeItem(STORAGE_KEY); updateData(() => ({ ...emptyData })); setToast(t("deleted")); }
  return <><PageHeading eyebrow={t("preferences")} title={t("settings")} description={t("saveSettings")} />
    <div className="settings-layout"><div className="settings-main">
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-number">01</span><div><h2>{t("theme")}</h2><p>{t("chooseTheme")}</p></div></div><div className="theme-options">{(["light", "dark", "system"] as Theme[]).map((theme) => <button key={theme} className={`theme-option ${prefs.theme === theme ? "selected" : ""}`} onClick={() => setPrefs((old) => ({ ...old, theme }))}><span className={`theme-preview ${theme}`}><i /><i /><i /></span><span>{t(theme)}</span><span className="radio-mark" /></button>)}</div></section>
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-number">02</span><div><h2>{t("language")}</h2><p>{t("languageFormat")}</p></div></div><div className="settings-fields"><label>{t("language")}<select value={prefs.language} onChange={(e) => setPrefs((old) => ({ ...old, language: e.target.value as Language }))}>{Object.entries(localeNames).map(([code, name]) => <option key={code} value={code}>{name}</option>)}</select></label><label>{t("currency")}<select value={data.currency} onChange={(e) => updateData((old) => ({ ...old, currency: e.target.value }))}>{["PLN", "EUR", "USD", "UAH", "GBP", "CAD"].map((code) => <option key={code}>{code}</option>)}</select></label></div></section>
      <section className="settings-section"><div className="settings-section-heading"><span className="settings-number">03</span><div><h2>{t("widgetSettings")}</h2><p>{t("chooseWidgets")}</p></div></div><div className="widget-options">{widgets.map((widget) => <label key={widget.id} className="widget-check"><input type="checkbox" checked={data.visibleWidgets.includes(widget.id)} onChange={() => toggleWidget(widget.id)} /><span>{widget.label}</span></label>)}</div></section>
      <section className="settings-section account-section"><div className="settings-section-heading"><span className="settings-number">04</span><div><h2>{t("profileData")}</h2><p>{t("demo")}</p></div></div><div className="data-actions"><div><strong>{t("importAction")}</strong><span>{t("importSubtitle")}</span></div><button className="button-secondary" onClick={onImport}>{t("importAction")}</button></div><div className="data-actions"><div><strong>{t("exportData")}</strong><span>{t("dataExportHint")}</span></div><button className="button-secondary" onClick={onExport}>{t("exportData")}</button></div><div className="data-actions danger-action"><div><strong>{t("deleteData")}</strong><span>{t("dataDeleteHint")}</span></div><button className="button-danger" onClick={deleteData}>{t("delete")}</button></div></section>
    </div><aside className="settings-aside"><span className="eyebrow">{t("localFirst")}</span><div className="aside-emblem">N</div><h3>{t("workspace")}</h3><p>{t("demo")}</p><div className="aside-rule" /><span className="small-meta">{data.transactions.length} {t("transactions").toLowerCase()} · {data.shifts.length} {t("shifts").toLowerCase()} · {data.links.length} {t("savedLinks").toLowerCase()}</span></aside></div>
  </>;
}
function LegalPage({ t, page }: { t: T; page: "privacy" | "terms" }) { const privacy = page === "privacy"; return <><PageHeading eyebrow={`NEXUS / ${privacy ? "PRIVACY" : "TERMS"}`} title={privacy ? t("privacyDraft") : t("termsDraft")} description={t("legalDraft")} /><section className="legal-paper"><div className="legal-meta">DRAFT · LAST REVIEWED 05 DECEMBER 2026</div><h2>{privacy ? t("privacy") : t("terms")}</h2><p>{privacy ? t("legalPrivacy") : t("legalTerms")}</p><h3>{t("legalStorageTitle")}</h3><p>{t("legalBrowserDetails")}</p><h3>{t("legalLaunchTitle")}</h3><p>{t("legalDraft")}</p></section></>; }
function EmptyState({ title, detail }: { title: string; detail: string }) { return <div className="empty-state"><span className="empty-orbit">N</span><h3>{title}</h3><p>{detail}</p></div>; }
