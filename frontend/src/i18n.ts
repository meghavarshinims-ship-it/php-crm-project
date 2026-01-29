import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

import en from "@/locales/en/translation.json";
import hi from "@/locales/hi/translation.json";
import fr from "@/locales/fr/translation.json";
import es from "@/locales/es/translation.json";
import pt from "@/locales/pt/translation.json";
import ar from "@/locales/ar/translation.json";

i18n
  .use(LanguageDetector)
  .use(initReactI18next)   // ✔ STABLE and works with your version
  .init({
    resources: {
      en: { translation: en },
      hi: { translation: hi },
      fr: { translation: fr },
      es: { translation: es },
      pt: { translation: pt },
      ar: { translation: ar },
    },
    fallbackLng: "en",
    load: "languageOnly",
    detection: {
      order: ['localStorage', 'cookie', 'htmlTag', 'navigator', 'path', 'subdomain'],
      caches: ['localStorage', 'cookie'],
    },
    interpolation: { escapeValue: false },
  });

export default i18n;
