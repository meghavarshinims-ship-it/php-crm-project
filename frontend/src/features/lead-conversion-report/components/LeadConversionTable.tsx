import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import DocumentListToolbar from "./LeadConversionToolbar";

// ✅ Define interface for your table data
interface LeadConversionRow {
    source: string;
    totalLeads: number | string;
    opportunities: number | string;
    dealsWon: number | string;
    conversionRate: string;
    revenue: string;
}

// ✅ Define columns
const columns: ColumnDef<LeadConversionRow>[] = [
    {
        accessorKey: "source",
        header: "Source",
    },
    {
        accessorKey: "totalLeads",
        header: "Total Leads",
    },
    {
        accessorKey: "opportunities",
        header: "Opportunities",
    },
    {
        accessorKey: "dealsWon",
        header: "Deals Won",
    },
    {
        accessorKey: "conversionRate",
        header: "Conversion Rate",
    },
    {
        accessorKey: "revenue",
        header: "Revenue",
    },
];

// ✅ Static data
const data: LeadConversionRow[] = [
    {
        source: "Google Ads",
        totalLeads: 120,
        opportunities: 80,
        dealsWon: 30,
        conversionRate: "25%",
        revenue: "$45,000",
    },
    {
        source: "Social Media",
        totalLeads: 90,
        opportunities: 50,
        dealsWon: 20,
        conversionRate: "22%",
        revenue: "$30,000",
    },
    {
        source: "Website Form",
        totalLeads: 150,
        opportunities: 100,
        dealsWon: 40,
        conversionRate: "27%",
        revenue: "$60,000",
    },
    {
        source: "Email Campaign",
        totalLeads: 70,
        opportunities: 40,
        dealsWon: 15,
        conversionRate: "21%",
        revenue: "$20,000",
    },
    {
        source: "LinkedIn Outreach",
        totalLeads: 60,
        opportunities: 35,
        dealsWon: 10,
        conversionRate: "17%",
        revenue: "$15,000",
    },
    {
        source: "Referral Program",
        totalLeads: 45,
        opportunities: 25,
        dealsWon: 8,
        conversionRate: "18%",
        revenue: "$12,000",
    },
    {
        source: "Trade Shows",
        totalLeads: 80,
        opportunities: 45,
        dealsWon: 18,
        conversionRate: "23%",
        revenue: "$27,000",
    },
    {
        source: "Partner Network",
        totalLeads: 110,
        opportunities: 70,
        dealsWon: 27,
        conversionRate: "25%",
        revenue: "$40,500",
    },
    {
        source: "Direct Sales",
        totalLeads: 95,
        opportunities: 60,
        dealsWon: 22,
        conversionRate: "23%",
        revenue: "$33,000",
    },
    {
        source: "Webinar Leads",
        totalLeads: 65,
        opportunities: 38,
        dealsWon: 14,
        conversionRate: "22%",
        revenue: "$21,000",
    },
    {
        source: "Organic Search",
        totalLeads: 130,
        opportunities: 90,
        dealsWon: 36,
        conversionRate: "28%",
        revenue: "$54,000",
    },
    {
        source: "Paid Partnerships",
        totalLeads: 100,
        opportunities: 60,
        dealsWon: 25,
        conversionRate: "25%",
        revenue: "$37,500",
    },
    {
        source: "Content Marketing",
        totalLeads: 85,
        opportunities: 55,
        dealsWon: 19,
        conversionRate: "22%",
        revenue: "$28,500",
    },
    {
        source: "Cold Calling",
        totalLeads: 75,
        opportunities: 30,
        dealsWon: 10,
        conversionRate: "13%",
        revenue: "$15,000",
    },
    {
        source: "Affiliate Marketing",
        totalLeads: 60,
        opportunities: 40,
        dealsWon: 12,
        conversionRate: "20%",
        revenue: "$18,000",
    },
    {
        source: "Total",
        totalLeads: 1435,
        opportunities: 888,
        dealsWon: 336,
        conversionRate: "23%",
        revenue: "$456,000",
    },
];

const DocumentListView: React.FC = () => {
    const table = useReactTable<LeadConversionRow>({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <Card className="w-full rounded-xl shadow-sm bg-white p-3">
            <CardContent className="p-0">
                <DocumentListToolbar />

                {/* React Table - Light Theme */}
                <div className="overflow-x-auto rounded-xl mt-3">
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
