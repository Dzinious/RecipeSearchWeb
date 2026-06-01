import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { resources } from "../shared/i18n/resources";

const localeConfig: Record<string, { htmlLang: string; dir: "ltr" | "rtl" }> = {
  uk: { htmlLang: "uk-UA", dir: "ltr" },
  en: { htmlLang: "en-US", dir: "ltr" },
};

function applyDocumentLocale(language: string) {
  const normalizedLanguage = language.split("-")[0] ?? "uk";
  const config = localeConfig[normalizedLanguage] ?? localeConfig.uk;
  document.documentElement.lang = config.htmlLang;
  document.documentElement.dir = config.dir;
}

void i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    fallbackLng: "uk",
    supportedLngs: ["uk", "en"],
    interpolation: { escapeValue: false },
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
    },
  });

applyDocumentLocale(i18n.language);

void i18n.on("languageChanged", (language) => {
  applyDocumentLocale(language);
});

export default i18n;
