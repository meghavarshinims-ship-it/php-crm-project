import { useEffect, useState } from "react";
import axios from "axios";
const GoogleTranslate = () => {
  const [currentLang, setCurrentLang] = useState("en");

  const languages = [
    { code: "en", name: "English" },
    { code: "fr", name: "Français" },
    { code: "pt", name: "Português" },
    { code: "es", name: "Español" },
    { code: "hi", name: "हिन्दी" },
    { code: "ta", name: "தமிழ்" }
  ];

  const saveLanguageToDB = async (lang: string) => {
    try {
      await axios.post("/save-language", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ language: lang }),
      });
    } catch (err) {
      console.error("Language save error", err);
    }
  };

  const applyTranslation = (langCode: string) => {
    const from = "en";
    const to = langCode;

    // Set Google Translate cookie
    document.cookie = `googtrans=/${from}/${to}; path=/`;
    document.cookie = `googtrans=/${from}/${to}; path=/; domain=${window.location.hostname}`;

    localStorage.setItem("savedLang", to);
    saveLanguageToDB(to);
    setCurrentLang(to);

    const combo = document.querySelector(".goog-te-combo") as HTMLSelectElement;
    if (combo) {
      combo.value = to;
      combo.dispatchEvent(new Event("change"));
    }
  };

  useEffect(() => {
    const saved = localStorage.getItem("savedLang");
    if (!saved) return;

    const interval = setInterval(() => {
      const combo = document.querySelector(".goog-te-combo") as HTMLSelectElement;
      if (combo) {
        combo.value = saved;
        combo.dispatchEvent(new Event("change"));
        setCurrentLang(saved);
        clearInterval(interval);
      }
    }, 300);
  }, []);

  return (
    <div>
      <select
        value={currentLang} className="notranslate"
        onChange={(e) => applyTranslation(e.target.value)}
        style={{
          padding: "8px 12px",
          borderRadius: "6px",
          border: "1px solid #ccc",
          backgroundColor: "white",
          cursor: "pointer",
          fontSize: "14px",
        }}
      >
        {languages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.name}
          </option>
        ))}
      </select>
    </div>
  );
};

export default GoogleTranslate;
