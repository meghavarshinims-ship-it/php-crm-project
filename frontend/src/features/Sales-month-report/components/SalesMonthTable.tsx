import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import SalesMonthToolbar from "./SalesMonthToolbar";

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
    const [searchTriggered, setSearchTriggered] = useState(false); // ✅ track search

    const columns: ColumnDef<SalesPerformanceRow>[] = [
        { accessorKey: "Salesperson", header: "Team Member" },
        { accessorKey: "Total_Opportunities", header: "Total Opportunities" },
        { accessorKey: "Deals_Won", header: "Deals Won" },
        { accessorKey: "Total_Value", header: "Total Value" },
        { accessorKey: "Average_Deal_Size", header: "Average Deal Size" },
        { accessorKey: "Win_Rate", header: "Win Rate (%)" },
    ];

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <div className="w-full space-y-4">
            <Card className="p-3 gap-0">
                <SalesMonthToolbar
                    onDataFetched={setData}
                    tableData={data}
                    onSearchTriggered={setSearchTriggered} // ✅ connect trigger
                />
                <CardContent className="p-0">
                    <table className="min-w-full border border-gray-200 text-sm">
                        <thead className="bg-gray-100">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <th
                                            key={header.id}
                                            className="px-4 py-2 text-left border-b border-gray-200 font-medium"
                                        >
                                            {flexRender(
                                                header.column.columnDef.header,
                                                header.getContext()
                                            )}
                                        </th>
                                    ))}
                                </tr>
                            ))}
                        </thead>
                        <tbody>
                            {table.getRowModel().rows.map((row) => (
                                <tr key={row.id} className="hover:bg-gray-50">
                                    {row.getVisibleCells().map((cell) => (
                                        <td
                                            key={cell.id}
                                            className="px-4 py-2 border-b border-gray-200"
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                            {data.length === 0 && (
                                <tr>
                                    <td
                                        colSpan={columns.length}
                                        className="text-center py-6 text-gray-500"
                                    >
                                        {searchTriggered
                                            ? "No data available"
                                            : "Click the filters above to view data."}
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </CardContent>
            </Card>
        </div>
    );
};

export default SalesMonthTable;
