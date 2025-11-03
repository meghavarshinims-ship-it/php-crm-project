import React, { useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import SalesMonthToolbar from "./SalesMonthToolbar";

// ✅ Define the data structure
interface SalesPerformanceRow {
    salesperson: string;
    totalOpportunities: number;
    dealsWon: number;
    totalValue: number;
    averageDealSize: string;
    winRate: string;
}

// ✅ Define columns
const columns: ColumnDef<SalesPerformanceRow>[] = [
    {
        accessorKey: "salesperson",
        header: "Owner",
    },
    {
        accessorKey: "totalOpportunities",
        header: "Total Opportunities",
    },
    {
        accessorKey: "dealsWon",
        header: "Deals Won",
    },
    {
        accessorKey: "totalValue",
        header: "Total Value",
        cell: ({ getValue }) => {
            const value = getValue<number>();
            return `$${value.toLocaleString()}`;
        },
    },
    {
        accessorKey: "averageDealSize",
        header: "Average Deal Size",
    },
    {
        accessorKey: "winRate",
        header: "Win Rate",
    },
];

// ✅ Generate static + computed data
const baseData = [
    { salesperson: "John Doe", totalOpportunities: 50, dealsWon: 20, totalValue: 150000 },
    { salesperson: "Aisha Khan", totalOpportunities: 45, dealsWon: 18, totalValue: 120000 },
    { salesperson: "Michael Smith", totalOpportunities: 60, dealsWon: 25, totalValue: 200000 },
    { salesperson: "Sara Johnson", totalOpportunities: 40, dealsWon: 15, totalValue: 95000 },
    { salesperson: "David Brown", totalOpportunities: 55, dealsWon: 22, totalValue: 180000 },
    { salesperson: "Sophia Lee", totalOpportunities: 48, dealsWon: 17, totalValue: 110000 },
    { salesperson: "Daniel Adams", totalOpportunities: 42, dealsWon: 14, totalValue: 90000 },
    { salesperson: "Emily Clark", totalOpportunities: 38, dealsWon: 12, totalValue: 80000 },
    { salesperson: "William Turner", totalOpportunities: 52, dealsWon: 19, totalValue: 130000 },
];

const DocumentListView: React.FC = () => {
    const data = useMemo(() => {
        const rows: SalesPerformanceRow[] = baseData.map((d) => {
            const avgSize = d.dealsWon ? d.totalValue / d.dealsWon : 0;
            const winRate = d.totalOpportunities
                ? (d.dealsWon / d.totalOpportunities) * 100
                : 0;
            return {
                ...d,
                averageDealSize: `$${avgSize.toLocaleString(undefined, {
                    maximumFractionDigits: 0,
                })}`,
                winRate: `${winRate.toFixed(1)}%`,
            };
        });

        // ✅ Add total row
        const totalOpportunities = rows.reduce((sum, r) => sum + r.totalOpportunities, 0);
        const totalDealsWon = rows.reduce((sum, r) => sum + r.dealsWon, 0);
        const totalValue = rows.reduce((sum, r) => sum + r.totalValue, 0);
        const avgDealSize = totalDealsWon ? totalValue / totalDealsWon : 0;
        const winRate = totalOpportunities
            ? (totalDealsWon / totalOpportunities) * 100
            : 0;

        rows.push({
            salesperson: "Total",
            totalOpportunities,
            dealsWon: totalDealsWon,
            totalValue,
            averageDealSize: `$${avgDealSize.toLocaleString(undefined, {
                maximumFractionDigits: 0,
            })}`,
            winRate: `${winRate.toFixed(1)}%`,
        });

        return rows;
    }, []);

    const table = useReactTable<SalesPerformanceRow>({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <Card className="w-full rounded-xl shadow-sm bg-white p-3">
            <CardContent className="p-0">
                <SalesMonthToolbar />

                {/* React Table - Light Theme */}
                <div className="overflow-x-auto rounded-lg mt-3">
                    <table className="min-w-full text-sm text-left border-collapse">
                        <thead className="bg-gray-100 text-gray-700">
                            {table.getHeaderGroups().map((headerGroup) => (
                                <tr key={headerGroup.id}>
                                    {headerGroup.headers.map((header) => (
                                        <th
                                            key={header.id}
                                            className="px-4 py-2 font-semibold border border-gray-200"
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
                            {table.getRowModel().rows.map((row, index) => (
                                <tr
                                    key={row.id}
                                    className={`border border-gray-200 ${index === data.length - 1
                                            ? "font-semibold bg-gray-50"
                                            : "hover:bg-gray-50"
                                        } transition-colors`}
                                >
                                    {row.getVisibleCells().map((cell) => (
                                        <td
                                            key={cell.id}
                                            className="px-4 py-2 border border-gray-200 text-left"
                                        >
                                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                                        </td>
                                    ))}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </CardContent>
        </Card>
    );
};

export default DocumentListView;
