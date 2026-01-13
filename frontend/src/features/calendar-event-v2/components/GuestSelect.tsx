"use client";
import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { X } from "lucide-react";
import { getContacts } from "@/api/contact"; // MAKE SURE THIS API RETURNS CONTACT LIST
import { Popover, PopoverContent, PopoverAnchor } from "@/components/ui/popover";
import { useTranslation } from "react-i18next";
import { useDebounce } from "@/features/media-storage/hooks/useDebounce";


export default function GuestSelect({ contacts, setContacts, error }: any) {
    const [allContacts, setAllContacts] = useState<any[]>([]);
    const [query, setQuery] = useState("");
    const { t, i18n } = useTranslation();
    const debouncedQuery = useDebounce(query, 500);

    useEffect(() => {
        const fetchContacts = async () => {
            try {
                // If query is empty, maybe fetch default list or clear?
                // The user requested "dynamic search from DB pass params"
                // Assuming we want to search by name
                const res: any = await getContacts({ 
                    search: debouncedQuery, 
                    limit: '10', 
                    lang: i18n.language,
                    has_email: 'true'
                });
                const result = res?.data?.data ?? res?.data ?? res;
                if (Array.isArray(result)) {
                    // Filter out contacts without email
                    setAllContacts(result.filter((c: any) => c.email && c.email.trim() !== ""));
                }
            } catch (error) {
                console.error("Failed to fetch contacts", error);
            }
        };

        fetchContacts();
    }, [debouncedQuery, i18n.language]);

    const filtered = allContacts;

    const isValidEmail = (email: string) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const handleSelect = (item: any) => {
        const email = item.email;
        if (!email || email.trim() === "") return; // Strict check unique to this item
        if (contacts.some((c: any) => c.email === email)) return;

        setContacts([...contacts, {
            id: item.id || `external-${Date.now()}`,
            email,
            profile: item.profile || null
        }]);
        setQuery("");
    };

    const handleAddExternal = () => {
   
        if (!isValidEmail(query) || contacts.some((c: any) => c.email === query)) return;
        setContacts([...contacts, { id: `external-${Date.now()}`, email: query }]);
        setQuery("");
    };

    return (
        <div className="w-full relative">
                <Popover open={!!query} onOpenChange={() => {}} modal={false}>
                    <PopoverAnchor asChild>
                        <div className="relative">
                            <Input
                                placeholder={t("calendar.add_guest")}
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                            />
                        </div>
                    </PopoverAnchor>
                    <PopoverContent className="p-0 w-[--radix-popover-trigger-width] min-w-[200px]" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
                        <ul className="w-full bg-white max-h-52 overflow-auto">
                            {filtered.slice(0, 6).map((c: any) => (
                                <li
                                    key={c.id}
                                    className="px-3 py-2 text-sm cursor-pointer hover:bg-gray-100"
                                    onClick={() => handleSelect(c)}
                                >
                                    {c.first_name} {c.last_name} — {c.email}
                                </li>
                            ))}

                            {isValidEmail(query) && !filtered.find((f: any) => f.email === query) && (
                                <li
                                    className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-blue-600 font-medium"
                                    onClick={handleAddExternal}
                                >
                                    {t("calendar.invite")} "{query}"
                                </li>
                            )}

                            {!filtered.length && !isValidEmail(query) && (
                                <li className="px-3 py-2 text-muted-foreground cursor-default">
                                    {t("common.no_results")}
                                </li>
                            )}
                        </ul>
                    </PopoverContent>
                </Popover>

                <div className="flex flex-wrap gap-x-2">
                    {contacts.map((c: any) => (
                        <span
                            key={c.id}
                            className="flex items-center gap-2 bg-gray-200 pl-[5px] pr-3 py-1 rounded-xl max-w-fit mt-2"
                        >
                            {c.profile ? (
                                <img
                                    src={c.profile}
                                    alt="guest"
                                    className="h-5 w-5 rounded-full object-cover"
                                />
                            ) : (
                                <div className="h-4 w-4 rounded-full bg-gray-400 flex items-center justify-center text-[10px] text-white">
                                    {c.email.charAt(0).toUpperCase()}
                                </div>
                            )}

                            <span className="max-w-[120px] text-[12px] truncate">{c.email}</span>

                            <X
                                className="h-3 w-3 cursor-pointer"
                                onClick={() => setContacts(contacts.filter((x: any) => x.id !== c.id))}
                            />
                        </span>
                    ))}
                </div>

            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
        </div>
    );
}
