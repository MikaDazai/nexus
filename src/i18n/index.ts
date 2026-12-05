import en from "../../messages/en.json";
import ru from "../../messages/ru.json";
import pl from "../../messages/pl.json";
import uk from "../../messages/uk.json";
import type { Language } from "@/lib/types";

export const messages = { en, ru, pl, uk } as const;
export type MessageKey = keyof typeof en;
export const locales: Language[] = ["en", "ru", "pl", "uk"];
export const localeNames: Record<Language, string> = { en: "English", ru: "Русский", pl: "Polski", uk: "Українська" };
export function translate(language: Language, key: MessageKey) { return messages[language][key] ?? messages.en[key]; }
