import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import LostDealsTableToolbar from "./lostDealsTableToolbar";
import Pagination from "@/components/pagination/pagination";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import type { SortingState } from "@tanstack/react-table";
import SpinnerRow from "@/components/ui/spinloader";
import { useTranslation } from "react-i18next"




interface LostDealRow {
    Opportunity: string;
    Source: string;
    Value: string;
    Stage: string;
    Lost_Date: string;
    Owner: string;
}

export const getSortIcon = (sort: any) => {
    if (sort === "asc") return <ArrowUp className="ml-2 w-4 h-4" />;
    if (sort === "desc") return <ArrowDown className="ml-2 w-4 h-4" />;
    return <ArrowUpDown className="ml-2 w-4 h-4" />;
};

const LostDealsTable: React.FC = () => {
    const { t } = useTranslation();

    const [tableData, setTableData] = useState<LostDealRow[]>([]);
    const [searchTriggered, setSearchTriggered] = useState(false);

    const [page, setPage] = useState(1);
    const [perPage] = useState(10);

    const [total, setTotal] = useState(0);
    const [lastPage, setLastPage] = useState(1);
    const [sorting, setSorting] = useState<SortingState>([]);
    const [loading, setLoading] = useState(false);

    const sort_by = sorting[0]?.id || undefined;
    const sort_order = sorting[0]?.desc ? "desc" : "asc";
    console.log("sort_by==========", sort_by)

    const handleDataFetched = (rows: any[], totalCount: number, lastPageNo: number) => {
        console.log("📌 Incoming rows:", rows);

        setTableData(rows || []);
        setTotal(totalCount || 0);
        setLastPage(lastPageNo || 1);
    };

    const columns: ColumnDef<LostDealRow>[] = [
        { accessorKey: "Opportunity", header: t("report.opportunity") },
        { accessorKey: "Source", header: t("report.source") },
        { accessorKey: "Value", header: t("report.value") },
        { accessorKey: "Stage", header: t("report.stage") },
        { accessorKey: "Lost_Date", header: t("report.lost_date") },
        { accessorKey: "Owner", header: t("report.owner") },
    ];

    const table = useReactTable({
        data: tableData,
        columns,
        getCoreRowModel: getCoreRowModel(),
        state: { sorting },
        onSortingChange: setSorting,
    });

    return (
        <div className="w-full space-y-4">
            <Card className="w-full rounded-xl shadow-sm bg-white p-3">
                <CardContent className="p-0">

                    <LostDealsTableToolbar
                        tableData={tableData}
                        onSearchTriggered={setSearchTriggered}
                        onDataFetched={handleDataFetched}
                        page={page}
                        perPage={perPage}
                        sort_order={sort_order}
                        sort_by={sort_by}
                        setLoading={setLoading}
                        loading={loading}
                    />

                    <div className="overflow-x-auto mt-3">
                        <table className="min-w-full text-sm text-left">
                            <thead className="bg-gray-100">
                                {table.getHeaderGroups().map((hg) => (
                                    <tr key={hg.id}>
                                        {hg.headers.map((header) => (
                                            <th
                                                key={header.id}
                                                className="px-4 py-2 text-left text-black border-b border-gray-200 font-semibold cursor-pointer select-none"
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
                                        <tr key={row.id} className="border">
                                            {row.getVisibleCells().map((cell) => (
                                                <td key={cell.id} className="px-4 py-2 border">
                                                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                                </td>
                                            ))}
                                        </tr>
                                    ))}

                                {!loading && tableData.length === 0 && (
                                    <tr>
                                        <td colSpan={columns.length} className="text-center py-6 text-gray-500">
                                            {searchTriggered
                                                ? t("report.no_data_available")
                                                : t("report.click_the_filter")}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                </CardContent>
            </Card>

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

export default LostDealsTable;
