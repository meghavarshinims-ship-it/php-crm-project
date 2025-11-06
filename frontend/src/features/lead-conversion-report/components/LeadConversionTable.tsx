import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import LeadConversionToolbar from "./LeadConversionToolbar";

interface LeadConversionRow {
    Source: string;
    Total_Leads: number | string;
    Opportunities: number | string;
    Deals_Won: string | number;
    Revenue: string;
    Conversion_Rate: string;
}

const columns: ColumnDef<LeadConversionRow>[] = [
    { accessorKey: "Source", header: "Source" },
    { accessorKey: "Total_Leads", header: "Total Leads" },
    { accessorKey: "Opportunities", header: "Opportunities" },
    { accessorKey: "Deals_Won", header: "Deals Won" },
    { accessorKey: "Conversion_Rate", header: "Conversion Rate (%)" },
    { accessorKey: "Revenue", header: "Revenue" },
];

const LeadConversionTable: React.FC = () => {
    const [data, setData] = useState<LeadConversionRow[]>([]);
    const [searchTriggered, setSearchTriggered] = useState(false); // ✅ track search

    const table = useReactTable({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <Card className="w-full rounded-xl shadow-sm bg-white p-3">
            <CardContent className="p-0">
                <LeadConversionToolbar
                    onDataFetched={setData}
                    tableData={data}
                    onSearchTriggered={setSearchTriggered} // ✅ pass it
                />

                <div className="overflow-x-auto mt-3">
                    <table className="min-w-full text-sm text-left border-collapse">
                        <thead className="bg-gray-100 text-gray-700">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <th
                                            key={header.id}
                                            className="px-4 py-2 font-semibold border border-gray-200 text-left"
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
                                <tr key={row.id} className="hover:bg-gray-50 border border-gray-200">
                                    {row.getVisibleCells().map((cell) => (
                                        <td
                                            key={cell.id}
                                            className="px-4 py-2 border border-gray-200 text-left"
                                        >
                                            {flexRender(
                                                cell.column.columnDef.cell,
                                                cell.getContext()
                                            )}
                                        </td>
                                    ))}
                                </tr>
                            ))}

                            {/* ✅ Show messages based on state */}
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
                </div>
            </CardContent>
        </Card>
    );
};

export default LeadConversionTable;
