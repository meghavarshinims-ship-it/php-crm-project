import { useTranslation } from "react-i18next";
import axios from "axios";
import { useAuth } from "@/context/AuthContext";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();
  const { updateUserLanguage } = useAuth();

  // prevent crash
  if (!i18n) {
    console.warn("i18n not initialized yet");
    return null;
  }

  if (!i18n.language) {
    console.warn("language not loaded yet", i18n);
    return null;
  }

  const handleChange = async (newLang: string) => {
    // 1️⃣ Change language in React
    i18n.changeLanguage(newLang);

    // 2️⃣ Update local state and storage immediately
    updateUserLanguage(newLang);

    // 3️⃣ Save to database
    try {
      await axios.post(`/save-language`, {
        params: JSON.stringify({ language: newLang }),
      });
    } catch (error) {
      console.error("Failed to save language:", error);
    }

    window.dispatchEvent(new Event("languageChanged"));
  };

  return (
    <Select value={i18n.language} onValueChange={handleChange}>
      <SelectTrigger className="w-[160px] !h-[30px] [@media(min-width:320px)_and_(max-width:900px)]:max-w-[80px]">
        <SelectValue>
          <span className="hidden [@media(min-width:320px)_and_(max-width:900px)]:inline">
            {i18n.language === 'en' && 'Eng'}
            {i18n.language === 'fr' && 'Fre'}
            {i18n.language === 'es' && 'Spa'}
            {i18n.language === 'pt' && 'Por'}
          </span>

          <span className="inline [@media(min-width:320px)_and_(max-width:900px)]:hidden">
            {i18n.language === 'en' && 'English'}
            {i18n.language === 'fr' && 'French'}
            {i18n.language === 'es' && 'Spanish'}
            {i18n.language === 'pt' && 'Portuguese'}
          </span>
        </SelectValue>
      </SelectTrigger>

      <SelectContent className="w-[160px] cursor-pointer !p-0 [@media(min-width:320px)_and_(max-width:900px)]:max-w-[80px]">
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="en">English</SelectItem>
        {/* <SelectItem value="hi">Hindi</SelectItem> */}
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="fr">French</SelectItem>
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="es">Spanish</SelectItem>
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="pt">Portuguese</SelectItem>
        {/* <SelectItem value="ar">Arabic</SelectItem> */}
      </SelectContent>
    </Select>
  );
}
