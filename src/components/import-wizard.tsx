"use client";

import { ChangeEvent, DragEvent, useEffect, useRef, useState } from "react";
import { parseImportFile, sampleImport, type ImportBundle, type ImportTransaction, type ImportShift, type ImportAccount, type ImportAllocation } from "@/lib/import";
import { centsFromInput, formatCentsInput } from "@/lib/types";
import type { MessageKey } from "@/i18n";

type T = (key: MessageKey) => string;
type Props = { t: T; locale: string; onClose: () => void; onApply: (bundle: ImportBundle, replace: boolean) => number };

export function ImportWizard({ t, locale, onClose, onApply }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [bundle, setBundle] = useState<ImportBundle | null>(null);
  const [filename, setFilename] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [replace, setReplace] = useState(false);
  const [result, setResult] = useState(0);

  async function loadFile(file?: File) {
    if (!file) return;
    setError(""); setResult(0);
    if (file.size > 5 * 1024 * 1024) { setError(t("importTooLarge")); return; }
    setBusy(true);
    try { setBundle(await parseImportFile(file)); setFilename(file.name); }
    catch { setBundle(null); setError(t("importParseError")); }
    finally { setBusy(false); }
  }
  function onFileChange(event: ChangeEvent<HTMLInputElement>) { void loadFile(event.target.files?.[0]); event.target.value = ""; }
  function onDrop(event: DragEvent) { event.preventDefault(); void loadFile(event.dataTransfer.files?.[0]); }
  function download(format: "csv" | "json" | "txt") {
    const sample = sampleImport(format); const url = URL.createObjectURL(new Blob([sample.content], { type: `${sample.mime};charset=utf-8` }));
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = sample.filename; anchor.click(); URL.revokeObjectURL(url);
  }
  function updateRow<TItem extends { selected: boolean }>(key: "transactions" | "shifts" | "accounts" | "allocations", id: string, patch: Partial<TItem>) {
    setBundle((current) => current ? { ...current, [key]: current[key].map((row) => row.id === id ? { ...row, ...patch } : row) } : current);
  }
  const included = bundle ? [...bundle.transactions, ...bundle.shifts, ...bundle.accounts, ...bundle.allocations].filter((row) => row.selected).length + (bundle.notes?.trim() ? 1 : 0) : 0;
  const count = bundle ? bundle.transactions.length + bundle.shifts.length + bundle.accounts.length + bundle.allocations.length + (bundle.notes?.trim() ? 1 : 0) : 0;

  return <div className="import-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="import-dialog" role="dialog" aria-modal="true" aria-labelledby="import-title">
      <header className="import-header"><div><div className="eyebrow">NEXUS / DATA TRANSFER</div><h2 id="import-title">{t("importTitle")}</h2><p>{t("importSubtitle")}</p></div><button className="quiet-button" onClick={onClose} aria-label={t("cancel")}>×</button></header>
      {!bundle && <>
        <div className={`import-dropzone ${busy ? "busy" : ""}`} onDragOver={(event) => event.preventDefault()} onDrop={onDrop}>
          <div className="import-file-mark">⇧</div><strong>{busy ? t("importReading") : t("importDrop")}</strong><span>{t("importFormats")}</span>
          <button className="button-secondary" type="button" disabled={busy} onClick={() => fileInput.current?.click()}>{t("importBrowse")}</button>
          <input ref={fileInput} className="sr-only" type="file" accept=".csv,.json,.txt,.md,.markdown,text/csv,application/json,text/plain,text/markdown" onChange={onFileChange} />
        </div>
        {error && <p className="import-error" role="alert">{error}</p>}
        <div className="sample-templates"><div><strong>{t("importSampleTitle")}</strong><span>{t("importSampleHint")}</span></div><div className="sample-actions"><button className="button-secondary" onClick={() => download("csv")}>CSV</button><button className="button-secondary" onClick={() => download("json")}>JSON</button><button className="button-secondary" onClick={() => download("txt")}>TXT</button></div></div>
      </>}
      {bundle && <>
        <div className="import-file-summary"><span className="import-file-mark small">✓</span><div><strong>{filename}</strong><span>{count} {t("importItemsDetected")}</span></div><button className="text-action" onClick={() => { setBundle(null); setFilename(""); }}>{t("importChooseAnother")}</button></div>
        <div className="import-summary-grid"><Summary count={bundle.accounts.length} label={t("importAccounts")} /><Summary count={bundle.allocations.length} label={t("importAllocations")} /><Summary count={bundle.transactions.length} label={t("transactions")} /><Summary count={bundle.shifts.length} label={t("shifts")} /></div>
        {count === 0 && <p className="import-empty">{t("importNoRows")}</p>}
        {bundle.accounts.length > 0 && <PreviewSection title={t("importAccounts")}><div className="import-row-list">{bundle.accounts.map((account) => <AccountRow key={account.id} row={account} locale={locale} t={t} onChange={(patch) => updateRow<ImportAccount>("accounts", account.id, patch)} />)}</div></PreviewSection>}
        {bundle.allocations.length > 0 && <PreviewSection title={t("importAllocations")}><div className="import-row-list">{bundle.allocations.map((allocation) => <AllocationRow key={allocation.id} row={allocation} locale={locale} t={t} onChange={(patch) => updateRow<ImportAllocation>("allocations", allocation.id, patch)} />)}</div></PreviewSection>}
        {bundle.transactions.length > 0 && <PreviewSection title={t("transactions")}><div className="import-row-list">{bundle.transactions.map((transaction) => <TransactionRow key={transaction.id} row={transaction} locale={locale} t={t} onChange={(patch) => updateRow<ImportTransaction>("transactions", transaction.id, patch)} />)}</div></PreviewSection>}
        {bundle.shifts.length > 0 && <PreviewSection title={t("shifts")}><div className="import-row-list">{bundle.shifts.map((shift) => <ShiftRow key={shift.id} row={shift} locale={locale} t={t} onChange={(patch) => updateRow<ImportShift>("shifts", shift.id, patch)} />)}</div></PreviewSection>}
        {bundle.notes?.trim() && <PreviewSection title={t("notes")}><textarea className="import-notes-input" value={bundle.notes} onChange={(event) => setBundle((current) => current ? { ...current, notes: event.target.value } : current)} /></PreviewSection>}
        <div className="import-apply-area"><div className="import-mode"><strong>{t("importMode")}</strong><div className="import-mode-options"><button className={`mode-option ${!replace ? "selected" : ""}`} onClick={() => setReplace(false)}>{t("importMerge")}</button><button className={`mode-option ${replace ? "selected" : ""}`} onClick={() => setReplace(true)}>{t("importReplace")}</button></div></div><div className="import-footer"><span>{included} / {count} {t("importIncluded")}</span><div><button className="button-secondary" onClick={onClose}>{t("cancel")}</button><button className="button-primary" disabled={included === 0} onClick={() => setResult(onApply(bundle, replace))}>{t("importApply")}</button></div></div>{result > 0 && <p className="import-success" role="status">{t("importDone").replace("{count}", String(result))}</p>}</div>
      </>}
      <footer className="import-privacy-note">{t("importLocalNotice")}</footer>
    </section>
  </div>;
}

function Summary({ count, label }: { count: number; label: string }) { return <div className="import-summary"><strong>{count}</strong><span>{label}</span></div>; }
function PreviewSection({ title, children }: { title: string; children: React.ReactNode }) { return <section className="import-preview-section"><h3>{title}</h3>{children}</section>; }
function Selected({ value, onChange, label }: { value: boolean; onChange: () => void; label: string }) { return <label className="import-selected"><input type="checkbox" checked={value} onChange={onChange} aria-label={label} /><span>{label}</span></label>; }

function DecimalInput({ valueCents, onChange, allowNegative = false }: { valueCents: number; onChange: (value: number) => void; allowNegative?: boolean }) {
  const formattedValue = `${allowNegative && valueCents < 0 ? "-" : ""}${formatCentsInput(Math.abs(valueCents))}`;
  const [draft, setDraft] = useState(formattedValue);
  const [focused, setFocused] = useState(false);
  useEffect(() => { if (!focused) setDraft(formattedValue); }, [focused, formattedValue]);
  function parse(value: string) {
    if (allowNegative && value.trim() === "-") return 0;
    const negative = allowNegative && value.trim().startsWith("-");
    const cents = centsFromInput(negative ? value.trim().slice(1) : value);
    return cents === undefined ? undefined : negative ? -cents : cents;
  }
  return <input type="text" inputMode="decimal" value={draft} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} onChange={(event) => { const parsed = parse(event.target.value); if (parsed !== undefined) { setDraft(event.target.value); onChange(parsed); } }} />;
}

function AccountRow({ row, locale, t, onChange }: { row: ImportAccount; locale: string; t: T; onChange: (patch: Partial<ImportAccount>) => void }) {
  return <article className={`import-row account-import-row ${row.selected ? "" : "excluded"}`}><Selected value={row.selected} label={t("importIncludeRow")} onChange={() => onChange({ selected: !row.selected })} /><label>{t("importAccountName")}<input value={row.name} onChange={(event) => onChange({ name: event.target.value })} /></label><label>{t("importBalance")}<DecimalInput valueCents={row.balanceCents} allowNegative onChange={(balanceCents) => onChange({ balanceCents })} /></label><label>{t("currency")}<input maxLength={3} value={row.currency} onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })} /></label><span className="import-row-date">{new Intl.DateTimeFormat(locale).format(new Date())}</span></article>;
}

function AllocationRow({ row, t, onChange }: { row: ImportAllocation; locale: string; t: T; onChange: (patch: Partial<ImportAllocation>) => void }) {
  return <article className={`import-row allocation-import-row ${row.selected ? "" : "excluded"}`}><Selected value={row.selected} label={t("importIncludeRow")} onChange={() => onChange({ selected: !row.selected })} /><label>{t("description")}<input value={row.name} onChange={(event) => onChange({ name: event.target.value })} /></label><label>{row.kind === "savings" ? t("importGoalTarget") : t("importLimit")}<DecimalInput valueCents={row.targetCents} onChange={(targetCents) => onChange({ targetCents })} /></label>{row.kind === "savings" && <label>{t("importCurrent")}<DecimalInput valueCents={row.currentCents || 0} onChange={(currentCents) => onChange({ currentCents })} /></label>}<label>{t("currency")}<input maxLength={3} value={row.currency} onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })} /></label><label>{t("category")}<input value={row.category || ""} onChange={(event) => onChange({ category: event.target.value })} /></label><label>{t("period")}<input value={row.period || ""} onChange={(event) => onChange({ period: event.target.value })} /></label></article>;
}

function TransactionRow({ row, locale, t, onChange }: { row: ImportTransaction; locale: string; t: T; onChange: (patch: Partial<ImportTransaction>) => void }) {
  return <article className={`import-row transaction-import-row ${row.selected ? "" : "excluded"}`}><Selected value={row.selected} label={t("importIncludeRow")} onChange={() => onChange({ selected: !row.selected })} /><label>{t("date")}<input type="date" value={row.date} onChange={(event) => onChange({ date: event.target.value })} /></label><label>{t("amount")}<DecimalInput valueCents={row.amountCents} onChange={(amountCents) => onChange({ amountCents })} /></label><label>{t("currency")}<input maxLength={3} value={row.currency} onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })} /></label><label>{t("category")}<input value={row.category} onChange={(event) => onChange({ category: event.target.value })} /></label><label>{t("paymentMethod")}<input value={row.paymentMethod || ""} onChange={(event) => onChange({ paymentMethod: event.target.value })} /></label><label className="import-description-field">{t("description")}<input value={row.description} onChange={(event) => onChange({ description: event.target.value })} /></label><span className={`import-type-pill ${row.type}`}>{t(row.type)}</span><span className="import-row-date">{new Intl.DateTimeFormat(locale).format(new Date(`${row.date}T12:00:00`))}</span></article>;
}

function ShiftRow({ row, locale, t, onChange }: { row: ImportShift; locale: string; t: T; onChange: (patch: Partial<ImportShift>) => void }) {
  return <article className={`import-row shift-import-row ${row.selected ? "" : "excluded"}`}><Selected value={row.selected} label={t("importIncludeRow")} onChange={() => onChange({ selected: !row.selected })} /><label>{t("date")}<input type="date" value={row.date} onChange={(event) => onChange({ date: event.target.value })} /></label><label>{t("start")}<input type="time" value={row.start} onChange={(event) => onChange({ start: event.target.value })} /></label><label>{t("end")}<input type="time" value={row.end} onChange={(event) => onChange({ end: event.target.value })} /></label><label>{t("earnings")}<DecimalInput valueCents={row.earningsCents} onChange={(earningsCents) => onChange({ earningsCents })} /></label><label>{t("workExpenses")}<DecimalInput valueCents={row.expensesCents} onChange={(expensesCents) => onChange({ expensesCents })} /></label><label>{t("orders")}<input type="number" min="0" step="1" value={row.orders} onChange={(event) => onChange({ orders: Number(event.target.value) || 0 })} /></label><label>{t("paymentMethod")}<input value={row.paymentMethod || ""} onChange={(event) => onChange({ paymentMethod: event.target.value })} /></label><label>{t("currency")}<input maxLength={3} value={row.currency || "PLN"} onChange={(event) => onChange({ currency: event.target.value.toUpperCase() })} /></label><label className="import-description-field">{t("description")}<input value={row.note} onChange={(event) => onChange({ note: event.target.value })} /></label><span className="import-row-date">{new Intl.DateTimeFormat(locale).format(new Date(`${row.date}T12:00:00`))}</span></article>;
}
