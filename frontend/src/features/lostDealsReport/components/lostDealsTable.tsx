import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
    useReactTable,
    getCoreRowModel,
    flexRender,
    ColumnDef,
} from "@tanstack/react-table";
import LostDealsTableToolbar from "./lostDealsTableToolbar";

// ✅ Define interface for your Lost Deals table data
interface LostDealRow {
    opportunity: string;
    source: string;
    value: string;
    stage: string;
    lostDate: string;
    owner: string;
}

// ✅ Define columns as shown in the screenshot
const columns: ColumnDef<LostDealRow>[] = [
    {
        accessorKey: "opportunity",
        header: "Opportunity",
    },
    {
        accessorKey: "source",
        header: "Source",
    },
    {
        accessorKey: "value",
        header: "Value",
    },
    {
        accessorKey: "stage",
        header: "Stage",
    },
    {
        accessorKey: "lostDate",
        header: "Lost Date",
    },
    {
        accessorKey: "owner",
        header: "Owner",
    },
];

// ✅ Static data (sample realistic entries)
const data: LostDealRow[] = [
    {
        opportunity: "ABC Corp - CRM Upgrade",
        source: "Google Ads",
        value: "$25,000",
        stage: "Negotiation",
        lostDate: "2025-09-18",
        owner: "John Doe",
    },
    {
        opportunity: "XYZ Ltd - Marketing Suite",
        source: "LinkedIn",
        value: "$40,000",
        stage: "Proposal",
        lostDate: "2025-09-22",
        owner: "Aisha Khan",
    },
    {
        opportunity: "InnovaTech Subscription",
        source: "Email Campaign",
        value: "$15,000",
        stage: "Demo Scheduled",
        lostDate: "2025-09-29",
        owner: "Michael Smith",
    },
    {
        opportunity: "BlueWave Analytics",
        source: "Referral",
        value: "$33,000",
        stage: "Contract Sent",
        lostDate: "2025-10-03",
        owner: "Sara Johnson",
    },
    {
        opportunity: "NextGen Manufacturing",
        source: "Website Form",
        value: "$28,500",
        stage: "Qualified Lead",
        lostDate: "2025-10-10",
        owner: "David Brown",
    },
    {
        opportunity: "TechNova Licensing",
        source: "Trade Show",
        value: "$19,000",
        stage: "Initial Contact",
        lostDate: "2025-10-12",
        owner: "Emily Clark",
    },
    {
        opportunity: "Pulse Dynamics",
        source: "Social Media",
        value: "$22,000",
        stage: "Negotiation",
        lostDate: "2025-10-18",
        owner: "William Turner",
    },
    {
        opportunity: "Creston Systems",
        source: "Partner Referral",
        value: "$27,000",
        stage: "Proposal Review",
        lostDate: "2025-10-21",
        owner: "Sophia Lee",
    },
    {
        opportunity: "BrightEdge AI Suite",
        source: "Organic Search",
        value: "$35,000",
        stage: "Demo Completed",
        lostDate: "2025-10-25",
        owner: "Daniel Adams",
    },
    {
        opportunity: "Nimbus Cloud Project",
        source: "Email Campaign",
        value: "$20,000",
        stage: "Proposal Sent",
        lostDate: "2025-10-29",
        owner: "John Doe",
    },
];

const LostDealsTable: React.FC = () => {
    const table = useReactTable<LostDealRow>({
        data,
        columns,
        getCoreRowModel: getCoreRowModel(),
    });

    return (
        <Card className="w-full rounded-xl shadow-sm bg-white p-3">
            <CardContent className="p-0">
                <LostDealsTableToolbar />

                {/* React Table */}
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
                            {table.getRowModel().rows.map((row) => (
                                <tr
                                    key={row.id}
                                    className="border border-gray-200 hover:bg-gray-50 transition-colors"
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

export default LostDealsTable;
