import { useTranslation } from "react-i18next";
import axios from 'axios'
export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

  // prevent crash
  if (!i18n) {
    console.warn("i18n not initialized yet");
    return null;
  }

  if (!i18n.language) {
    console.warn("language not loaded yet",i18n);
    return null;
  }

  return (
    <select
  value={i18n.language}
  onChange={async (e) => {
    const newLang = e.target.value;

    // 1️⃣ Change language in React
    i18n.changeLanguage(newLang);

    // 2️⃣ Save to database
    try {
      await axios.post(`/save-language`, {
       params: JSON.stringify({ language: newLang }),
      });
    } catch (error) {
      console.error("Failed to save language:", error);
    }
    window.dispatchEvent(new Event("languageChanged"));
  }}
  className="border p-1 rounded"
>
  <option value="en">English</option>
  {/* <option value="hi">Hindi</option> */}
  <option value="fr">French</option>
  <option value="es">Spanish</option>
  <option value="pt">Portuguese</option>
  {/* <option value="ar">Arabic</option> */}
</select>

  );
}
