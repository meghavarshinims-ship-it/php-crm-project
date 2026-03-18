import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    // getSortedRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import SalesMonthToolbar from "./SalesMonthToolbar";
import Pagination from "@/components/pagination/pagination";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";
import type { SortingState } from "@tanstack/react-table";
import SpinnerRow from "@/components/ui/spinloader";
import { useTranslation } from "react-i18next"


export const getSortIcon = (sort: any) => {
    if (sort === "asc") return <ArrowUp className="ml-2 w-4 h-4" />;
    if (sort === "desc") return <ArrowDown className="ml-2 w-4 h-4" />;
    return <ArrowUpDown className="ml-2 w-4 h-4" />;
};

interface SalesPerformanceRow {
    Salesperson: string;
    Total_Opportunities: number;
    Deals_Won: number;
    Total_Value: number;
    Average_Deal_Size: number;
    Win_Rate: number;
}

const SalesMonthTable: React.FC = () => {
    const [data, setData] = useState<SalesPerformanceRow[]>([]);
    const [searchTriggered, setSearchTriggered] = useState(false);
    const [page, setPage] = useState(1);
    const [perPage] = useState(10);
    const [total, setTotal] = useState(0);
    const [lastPage, setLastPage] = useState(1);
    const [loading, setLoading] = useState(false);


    // SORTING STATE
    const [sorting, setSorting] = useState<SortingState>([]);
    const { t } = useTranslation();


    const sort_by = sorting[0]?.id || undefined;
    const sort_order = sorting[0]?.desc ? "desc" : "asc";

    const handleDataFetched = (rows: any, totalRecords: number, lastPageNo: number) => {
        setData(Array.isArray(rows) ? rows : []);
        setTotal(totalRecords);
        setLastPage(lastPageNo);
    };

    const columns: ColumnDef<SalesPerformanceRow>[] = [
        { accessorKey: "Salesperson", header: t("report.label_employee") },
        { accessorKey: "Total_Opportunities", header: t("report.total_opportunities") },
        { accessorKey: "Deals_Won", header: t("report.deals_won") },
        { accessorKey: "Total_Value", header: t("report.total_value") },
        { accessorKey: "Average_Deal_Size", header: t("report.average_deal_size") },
        { accessorKey: "Win_Rate", header: t("report.win_rate") },

    ];

    const table = useReactTable({
        data,
        columns,
        state: { sorting },
        onSortingChange: setSorting,
        getCoreRowModel: getCoreRowModel(),
        // getSortedRowModel: getSortedRowModel(),
    });

    return (
        <div className="w-full space-y-4">
            <Card className="p-3 gap-0 mb-0">
                <SalesMonthToolbar
                    onDataFetched={handleDataFetched}
                    tableData={data}
                    page={page}
                    perPage={perPage}
                    onSearchTriggered={setSearchTriggered}
                    sort_order={sort_order}
                    sort_by={sort_by}
                    setLoading={setLoading}
                    loading={loading}


                />

                <CardContent className="p-0">
                    <div className="overflow-x-auto mt-3">
                        <table className="min-w-full border border-gray-200 text-sm">
                            <thead className="bg-gray-100">
                                {table.getHeaderGroups().map((headerGroup) => (
                                    <tr key={headerGroup.id}>
                                        {headerGroup.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="px-4 py-2 text-left text-black border-b border-gray-200 font-semibold cursor-pointer select-none whitespace-nowrap"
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
                                        <tr key={row.id} className="hover:bg-gray-50">
                                            {row.getVisibleCells().map((cell) => (
                                                <td key={cell.id} className="px-4 py-2 border-b border-gray-200">
                                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                {!loading && data.length === 0 && (
                                    <tr>
                                        <td colSpan={columns.length} className="text-center py-6 text-gray-500">
                                            {searchTriggered ? t("report.no_data_available") : t("report.click_the_filter")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </CardContent>
            </Card>

            {/* PAGINATION BELOW TABLE */}
            {total >= 0 && (
                <div className="pb-4 pt-0">
                    <Pagination
                        page={page}
                        total={total}
                        pageSize={perPage}
                        lastSize={lastPage}
                        onPageChange={setPage}

                    />
                </div>
            )}
        </div>
    );
};

export default SalesMonthTable;
