"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { X, Loader2, AlertCircle, ChevronDown } from "lucide-react";
// import { getContacts } from "@/api/contact"; // Using direct axios for cancellation now
import { useTranslation } from "react-i18next";
import { useDebounce } from "@/features/media-storage/hooks/useDebounce";
import axios from "axios";

export default function GuestSelect({ contacts, setContacts, error }: any) {
    const [allContacts, setAllContacts] = useState<any[]>([]);
    const [query, setQuery] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const [nextCursor, setNextCursor] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(false);
    const [isFetchingMore, setIsFetchingMore] = useState(false);
    const observer = useRef<IntersectionObserver | null>(null);

    const { t, i18n } = useTranslation();
    const debouncedQuery = useDebounce(query, 500);

    const fetchContacts = useCallback(async (cursor: string | null = null) => {
        try {
            if (cursor) setIsFetchingMore(true);

            const res = await axios.get('/contacts_list', {
                params: {
                    search: debouncedQuery,
                    limit: '10',
                    lang: i18n.language,
                    has_email: 'true',
                    cursor: cursor
                }
            });

            const result = res?.data?.data ?? [];
            const meta = res?.data?.meta ?? {};

            setAllContacts(prev => {
                if (cursor) {
                    // Filter duplicates
                    const existingIds = new Set(prev.map(c => c.id));
                    const newContacts = result.filter((c: any) => !existingIds.has(c.id) && c.email && c.email.trim() !== "");
                    return [...prev, ...newContacts];
                }
                return result.filter((c: any) => c.email && c.email.trim() !== "");
            });

            setNextCursor(meta.next_cursor || null);
            setHasMore(meta.has_more || false);

        } catch (error: any) {
            console.error("Failed to fetch contacts", error);
        } finally {
            setIsFetchingMore(false);
        }
    }, [debouncedQuery, i18n.language]);

    useEffect(() => {
        setNextCursor(null);
        setHasMore(false);
        fetchContacts(null);
    }, [fetchContacts]);

    const lastContactElementRef = useCallback((node: any) => {
        if (isFetchingMore) return;
        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMore && nextCursor) {
                fetchContacts(nextCursor);
            }
        });

        if (node) observer.current.observe(node);
    }, [isFetchingMore, hasMore, nextCursor, fetchContacts]);

    const filtered = allContacts;

    const isValidEmail = (email: string) =>
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    const handleSelect = (item: any) => {
        const email = item.email;
        if (!email || email.trim() === "") return; // Strict check unique to this item
        if (contacts.some((c: any) => c.email === email)) {
            setContacts(contacts.filter((c: any) => c.email !== email));
            return;
        }

        setContacts([...contacts, {
            id: item.id || `external-${Date.now()}`,
            email,
            profile: item.profile || null
        }]);
        setQuery("");
        setIsOpen(false);
    };

    const handleAddExternal = () => {

        if (!isValidEmail(query) || contacts.some((c: any) => c.email === query)) return;
        setContacts([...contacts, { id: `external-${Date.now()}`, email: query }]);
        setQuery("");
        setIsOpen(false);
    };

    return (
        <div className="w-full relative guest-input-container">
            <div className="relative w-full">
                <Input
                    placeholder={t("calendar.add_guest")}
                    value={query}
                    onChange={(e) => {
                        setQuery(e.target.value);
                        if (!isOpen) setIsOpen(true);
                    }}
                    onFocus={() => setIsOpen(true)}
                    className={` ${error ? 'border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20' : ''}`}
                />
                <ChevronDown className="h-4 w-4 opacity-100 absolute right-3 top-2.5" />
            </div>

            {isOpen && (
                <>
                    {/* Click-away overlay */}
                    <div
                        className="fixed inset-0 z-[100]"
                        onClick={() => setIsOpen(false)}
                    />

                    {/* Dropdown list */}
                    <div className="absolute top-full left-0 w-full mt-1 bg-white border rounded-md shadow-lg z-[101] max-h-52 overflow-hidden flex flex-col">
                        <ul
                            className="w-full overflow-auto bg-white"
                            onWheel={(e) => e.stopPropagation()}
                        >
                            {filtered.map((c: any, index: number) => {
                                const isSelected = contacts.some((selected: any) => selected.email === c.email);
                                return (
                                    <li
                                        key={c.id}
                                        ref={index === filtered.length - 1 ? lastContactElementRef : null}
                                        className={`px-3 py-2 text-sm cursor-pointer hover:bg-gray-100 ${isSelected ? "bg-gray-200" : ""}`}
                                        onClick={() => handleSelect(c)}
                                    >
                                        {c.first_name} {c.last_name} — {c.email}
                                    </li>
                                );
                            })}

                            {isFetchingMore && (
                                <li className="px-3 py-2 flex justify-center border-t">
                                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                                </li>
                            )}

                            {isValidEmail(query) && !filtered.find((f: any) => f.email === query) && (
                                <li
                                    className="px-3 py-2 cursor-pointer hover:bg-gray-100 text-blue-600 font-medium"
                                    onClick={handleAddExternal}
                                >
                                    {t("calendar.invite")} "{query}"
                                </li>
                            )}

                            {!filtered.length && !isValidEmail(query) && !isFetchingMore && (
                                <li className="px-3 py-2 text-muted-foreground cursor-default text-sm">
                                    {t("common.no_results")}
                                </li>
                            )}
                        </ul>
                    </div>
                </>
            )}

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

            {error &&
                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {error}
                </p>
            }
        </div>
    );
}
