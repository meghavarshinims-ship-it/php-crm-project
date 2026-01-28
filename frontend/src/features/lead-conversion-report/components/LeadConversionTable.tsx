import React, { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import LeadConversionToolbar from "./LeadConversionToolbar";
import Pagination from "@/components/pagination/pagination";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortingState } from "@tanstack/react-table";
import SpinnerRow from "@/components/ui/spinloader";
import { useTranslation } from "react-i18next";

interface LeadConversionRow {
    Source: string | null;
    Total_Leads: number | string;
    Opportunities: number | string;
    Deals_Won: string | number;
    Revenue: string;
    Conversion_Rate: string;
}

export const getSortIcon = (sort: any) => {
    if (sort === "asc") return <ArrowUp className="ml-2 w-4 h-4" />;
    if (sort === "desc") return <ArrowDown className="ml-2 w-4 h-4" />;
    return <ArrowUpDown className="ml-2 w-4 h-4" />;
};

const LeadConversionTable: React.FC = () => {
    const { t } = useTranslation();
    
    const columns: ColumnDef<LeadConversionRow>[] = useMemo(() => [
        { 
            accessorKey: "Source", 
            header: t("report.source") 
        },
        { 
            accessorKey: "Total_Leads", 
            header: t("report.total_leads")
        },
        { 
            accessorKey: "Opportunities", 
            header: t("report.opportunities")
        },
        { 
            accessorKey: "Deals_Won", 
            header: t("report.deals_won")
        },
        { 
            accessorKey: "Revenue", 
            header: t("report.revenue")
        },
        { 
            accessorKey: "Conversion_Rate", 
            header: t("report.conversion_rate")
        },
    ], [t]);

    const [data, setData] = useState<LeadConversionRow[]>([]);
    const [searchTriggered, setSearchTriggered] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [total, setTotal] = useState(0);
    const [lastPage, setLastPage] = useState(1);
    const [searchSignal, setSearchSignal] = useState(0);
    const [sorting, setSorting] = useState<SortingState>([]);
    const [loading, setLoading] = useState(false);
    
    const sort_by = sorting[0]?.id || undefined;
    const sort_order = sorting[0]?.desc ? "desc" : "asc";

    const table = useReactTable({
        data,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
    });

    const handleDataFetched = (rows: any[], totalRecords: number, lastPageNo: number) => {
        setData(Array.isArray(rows) ? rows : []);
        setTotal(totalRecords);
        setLastPage(lastPageNo);
    };

    return (
        <div className="w-full">
            <Card className="w-full rounded-xl shadow-sm bg-white p-3">
                <CardContent className="p-0">
                    <LeadConversionToolbar
                        page={page}
                        perPage={perPage}
                        onDataFetched={handleDataFetched}
                        onSearchTriggered={setSearchTriggered}
                        searchSignal={searchSignal}
                        sort_order={sort_order}
                        sort_by={sort_by}
                        setLoading={setLoading}
                        loading={loading}
                    />

                    <div className="overflow-x-auto mt-3">
                        <table className="min-w-full text-sm text-left border-collapse">
                            <thead className="bg-gray-100 text-gray-700">
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <tr key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="px-4 py-2 text-left border-b border-gray-200 font-medium cursor-pointer select-none"
                                                onClick={header.column.getToggleSortingHandler()}
                                            >
                                                <div className="flex items-center">
                                                    {flexRender(header.column.columnDef.header, header.getContext())}
                                                    {getSortIcon(header.column.getIsSorted())}
                                                </div>
                                            </th>
                                        ))}
                                    </tr>
                                ))}
                            </thead>

                            <tbody>
                                {loading && <SpinnerRow colSpan={columns.length} />}
                                {!loading &&
                                    table.getRowModel().rows.map((row) => (
                                        <tr key={row.id} className="hover:bg-gray-50 border border-gray-200">
                                            {row.getVisibleCells().map((cell) => (
                                                <td key={cell.id} className="px-4 py-2 border">
                                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                {!loading && data.length === 0 && (
                                    <tr>
                                        <td colSpan={columns.length} className="text-center py-6 text-gray-500">
                                            {searchTriggered 
                                                ?  t("report.no_data_available")
                                                :  t("report.use_filter")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

            {total > 0 && (
                <div className="pb-4 pt-0">
                    <Pagination
                        page={page}
                        total={total}
                        pageSize={perPage}
                        lastSize={lastPage}
                        onPageChange={(newPage) => {
                            setPage(newPage);
                            setSearchSignal(prev => prev + 1);
                        }}
                    />
                </div>
            )}
        </div>
    );
};

export default LeadConversionTable;