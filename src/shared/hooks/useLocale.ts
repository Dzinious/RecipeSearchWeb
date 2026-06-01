import { useTranslation } from "react-i18next";

const localeMap: Record<string, { locale: string; direction: "ltr" | "rtl" }> = {
  uk: { locale: "uk-UA", direction: "ltr" },
  en: { locale: "en-US", direction: "ltr" },
};

export function useLocale() {
  const { i18n } = useTranslation();
  const languageKey = i18n.language.split("-")[0] ?? "uk";
  const localeInfo = localeMap[languageKey] ?? localeMap.uk;

  return {
    language: i18n.language,
    locale: localeInfo.locale,
    direction: localeInfo.direction,
    formatDateTime(value: string | Date) {
      return new Intl.DateTimeFormat(localeInfo.locale, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));
    },
    sortText<T>(items: T[], selector: (item: T) => string) {
      const collator = new Intl.Collator(localeInfo.locale, {
        usage: "sort",
        sensitivity: "base",
        numeric: true,
      });
      return [...items].sort((left, right) => collator.compare(selector(left), selector(right)));
    },
  };
}
