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
        { accessorKey: "Opportunity", header: "Opportunity" },
        { accessorKey: "Source", header: "Source" },
        { accessorKey: "Value", header: "Value" },
        { accessorKey: "Stage", header: "Stage" },
        { accessorKey: "Lost_Date", header: "Lost Date" },
        { accessorKey: "Owner", header: "Team Member" },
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
                                                ? "No data available"
                                                : "Click the filters above to view data."}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                </CardContent>
            </Card>

            {total >= 0 && (
                <div className="py-4">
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
