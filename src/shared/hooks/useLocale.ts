import { useTranslation } from "react-i18next";

export function useLocale() {
  const { i18n } = useTranslation();

  return {
    language: i18n.language,
    formatDateTime(value: string | Date) {
      return new Intl.DateTimeFormat(i18n.language, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(value));
    },
    sortText<T>(items: T[], selector: (item: T) => string) {
      const collator = new Intl.Collator(i18n.language);
      return [...items].sort((left, right) => collator.compare(selector(left), selector(right)));
    },
  };
}
