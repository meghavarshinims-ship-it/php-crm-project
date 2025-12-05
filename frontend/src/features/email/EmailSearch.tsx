import React from "react";
import { useTranslation } from "react-i18next"


interface EmailSearchProps {
  searchTerm: string;
  setSearchTerm: (value: string) => void;
}

const EmailSearch: React.FC<EmailSearchProps> = ({ searchTerm, setSearchTerm }) => {
          const { t } = useTranslation();

  return (
    <div className="relative">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500"
      >
        <circle cx="11" cy="11" r="8" />
        <path d="M21 21L16.7 16.7" />
      </svg>

      <input
        type="text"
        placeholder={t("common.search")}
        className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
      />
    </div>
  );
};

export default EmailSearch;
