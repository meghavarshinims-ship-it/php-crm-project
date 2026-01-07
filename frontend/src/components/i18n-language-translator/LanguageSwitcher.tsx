import { useTranslation } from "react-i18next";
import axios from "axios";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export default function LanguageSwitcher() {
  const { i18n } = useTranslation();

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

    // 2️⃣ Save to database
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
      <SelectTrigger className="w-[160px] !h-[30px]">
        <SelectValue placeholder="Select language" />
      </SelectTrigger>

      <SelectContent className="w-[160px] cursor-pointer !p-0">
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="en">English</SelectItem>
        {/* <SelectItem value="hi">Hindi</SelectItem> */}
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="fr">French</SelectItem>
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="es">Español</SelectItem>
        <SelectItem className="cursor-pointer data-[state=checked]:bg-gray-200 data-[state=checked]:text-gray-900 !rounded-[2px] focus:bg-gray-100" value="pt">Portuguese</SelectItem>
        {/* <SelectItem value="ar">Arabic</SelectItem> */}
      </SelectContent>
    </Select>
  );
}
