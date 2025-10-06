import { Table } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { useEffect } from "react";
import {
    getContactsMetaData,
    getContactsByPage,
} from "@/api/contact";
import {
    FormattedContact,
    RawContact,
} from "@/types/contact";
import { useContactStore } from "@/stores/contactStore";
import { transformContactData } from "@/features/contacts/components/ContactTable/table";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface Props<T> {
    table: Table<T>;
    children?: React.ReactNode;
    moduleName: string
}

export function DataTableNewPagination<T>({ table, moduleName }: Props<T>) {
    const page = useContactStore((state) => state.page);
    const setPage = useContactStore((state) => state.setPage);
    const setMetaData = useContactStore((state) => state.setMetaData);
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails);
    const metaData = useContactStore((state) => state.metaData);

    const totalResults = metaData?.meta?.total ?? 0;
    const lastPage = metaData?.meta?.last_page ?? 1;
    const perPage = metaData?.meta?.per_page ?? 20;

    useEffect(() => {
        if (moduleName === "contacts") {
            getContactsMetaData().then((res) => {
                if (res?.meta) {
                    setMetaData({
                        meta: res.meta,
                        links: res.links,
                    });
                }
            });
    
            getContactsByPage(page).then((res) => {
                const data: FormattedContact[] = transformContactData(
                    res as unknown as RawContact[]
                );
                useContactStore.setState({ contacts: data });
            });
        }
    }, [page, setMetaData, isAnyThingChangedInContactDetails]);

    const generatePages = () => {
        const pages: (number | string)[] = [];
        if (lastPage <= 7) {
            for (let i = 1; i <= lastPage; i++) pages.push(i);
        } else {
            if (page <= 4) {
                pages.push(1, 2, 3, 4, 5, "...", lastPage);
            } else if (page >= lastPage - 3) {
                pages.push(
                    1,
                    "...",
                    lastPage - 4,
                    lastPage - 3,
                    lastPage - 2,
                    lastPage - 1,
                    lastPage
                );
            } else {
                pages.push(
                    1,
                    "...",
                    page - 1,
                    page,
                    page + 1,
                    "...",
                    lastPage
                );
            }
        }
        return pages;
    };
    // console.log("metaData", page);

    return (
        <div className="flex items-center justify-between px-4 py-3 text-sm">
            {/* Left section */}
            <div className="flex items-center space-x-2">
                {/* Previous */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => {
                        if (page > 1) {
                            table.setPageIndex(page - 2); // tanstack 0-based
                            setPage(page - 1);
                        }
                    }}
                    className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
                >
                    <ChevronLeft className="text-[var(--crm-btn-color)]" /> Go Back
                </Button>

                {/* Page numbers */}
                <div className="flex items-center space-x-1">
                    {generatePages().map((p, idx) =>
                        p === "..." ? (
                            <span key={idx} className="px-2">
                                ...
                            </span>
                        ) : (
                            <Button
                                key={p}
                                variant={p === page ? "default" : "ghost"}
                                size="sm"
                                className={
                                    p === page
                                        ? "bg-[var(--crm-btn-color)] text-white rounded w-[48px] h-[40px] hover:bg-[var(--crm-btnHover-color)]"
                                        : "text-gray-700 hover:text-[var(--crm-btn-color)]"
                                }
                                onClick={() => {
                                    table.setPageIndex((p as number) - 1);
                                    setPage(p as number);
                                }}
                            >
                                {p}
                            </Button>
                        )
                    )}
                </div>

                {/* Next */}
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={page >= lastPage}
                    onClick={() => {
                        if (page < lastPage) {
                            table.setPageIndex(page); // go to next (0-based)
                            setPage(page + 1);
                        }
                    }}
                    className="hover:text-[var(--crm-btn-color)]/70 disabled:text-gray-500 h-[40px]"
                >
                    Next <ChevronRight className="text-[var(--crm-btn-color)]" />
                </Button>
            </div>

            {/* Right section: results count */}
            <div className="text-[#64748B] font-semibold">
                {totalResults > 0 ? (
                    <>
                        Showing {(page - 1) * perPage + 1} -{" "}
                        {Math.min(page * perPage, totalResults)} of {totalResults} results
                    </>
                ) : (
                    "No results"
                )}
            </div>
        </div>
    );
}
