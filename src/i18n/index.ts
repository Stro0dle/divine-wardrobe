/** New language: add `<code>.json` and register it below. Missing keys fall back to English. */
import { createTranslator, type Dictionary } from "./translator";
import en from "./locales/en.json";
import fr from "./locales/fr.json";

/** Codes match Bondage Club's TranslationLanguage, lowercased. */
export const LANGUAGES: readonly { code: string; name: string; dictionary: Dictionary }[] = [
    { code: "en", name: "English", dictionary: en },
    { code: "fr", name: "Français", dictionary: fr }
];

const DICTIONARIES: Record<string, Dictionary> = Object.fromEntries(LANGUAGES.map((language) => [language.code, language.dictionary]));

export const isLanguage = (code: unknown): code is string => LANGUAGES.some((language) => language.code === code);

let chosen: string | undefined;

/** `undefined` follows the game's language. */
export function setLanguage(code: string | undefined): void {
    chosen = isLanguage(code) ? code : undefined;
}

function currentLocale(): string {
    if (chosen) return chosen;
    return typeof TranslationLanguage === "string" && TranslationLanguage ? TranslationLanguage.toLowerCase() : "en";
}

export const t = createTranslator(DICTIONARIES, "en", currentLocale);
