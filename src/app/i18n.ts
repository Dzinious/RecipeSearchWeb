import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import { resources } from "../shared/i18n/resources";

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

document.documentElement.lang = i18n.language;

void i18n.on("languageChanged", (language) => {
  document.documentElement.lang = language;
  document.documentElement.dir = "ltr";
});

export default i18n;
