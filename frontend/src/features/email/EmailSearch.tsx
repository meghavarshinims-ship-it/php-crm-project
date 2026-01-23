import React from "react";
import { useTranslation } from "react-i18next"

import { Search } from 'lucide-react'

interface EmailSearchProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
}

const EmailSearch: React.FC<EmailSearchProps> = ({ searchTerm, setSearchTerm }) => {
          const { t } = useTranslation();

  return (
    <div className="relative">
      <input
        type="text"
        placeholder={t("common.search")}
        className="w-full rounded-md border border-gray-300 px-3 py-2 pr-10 text-sm focus:ring-1 focus:ring-indigo-500 focus:outline-none h-[36px]"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
      <Search className="absolute right-3 top-1/2 h-5 w-5 text-gray-400 -translate-y-1/2" />
    </div>
  );
};

export default EmailSearch;
