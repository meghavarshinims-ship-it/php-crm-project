import { Button } from "@/components/ui/button";
import { Search } from "lucide-react";
import React, { useState } from "react";
import plusIcon from "@/assets/whatsappNumber/PlusIcon.svg";
import { useTranslation } from "react-i18next";
import { Input } from "@/components/ui/input";

type Props = {
    searchedValue: string;
    setSearchedValue: (value: string) => void;
    onAddClick?: () => void;
    loading?: boolean;
};



const PhoneNumberTableToolbar: React.FC<Props> = ({
    searchedValue,
    setSearchedValue,
    onAddClick,
    loading = false,
}) => {
    const { t } = useTranslation();
    const [searchInput, setSearchInput] = useState(searchedValue);

    return (
        <div className="flex flex-col sm:flex-row justify-end items-end sm:items-center w-full px-0 sm:px-3 py-3 gap-3 bg-white">
            <div className="relative w-full sm:w-[320px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                    type="text"
                    placeholder={t('whatsapp.search_number_or_company')}
                    value={searchInput}
                    onChange={(e) => {
                        const value = e.target.value;
                        setSearchInput(value);
                        if (value === "") setSearchedValue("");
                    }}
                    onKeyDown={(e) => {
                        if (e.key === "Enter") {
                            setSearchedValue(searchInput.trim());
                        }
                    }}
                    className="pl-10 pr-4 py-2 border border-gray-300 rounded-md w-full"
                />
            </div>
            <Button
                onClick={onAddClick}
                className="text-sm px-5 py-2 font-semibold rounded-md bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2"
                aria-label={t('whatsapp.add_number')}
                disabled={loading}
            >
                <img src={plusIcon} alt="plusIcon" />
                <span>{loading ? t('whatsapp.loading') : t('whatsapp.add_number')}</span>
            </Button>

        </div>
    );
};

export default PhoneNumberTableToolbar;
