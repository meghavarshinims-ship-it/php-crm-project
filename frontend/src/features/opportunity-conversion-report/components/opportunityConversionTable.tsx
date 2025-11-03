import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import OpportunityConversionToolbar from "./opportunityConversionToolbar"; // optional toolbar if needed

// ✅ Define interface for table data
interface OpportunityConversionRow {
  contactName: string;
  source: string;
  contactDate: string;
  opportunities: number;
  totalValue: string;
  status: string;
}

// ✅ Define table columns
const columns: ColumnDef<OpportunityConversionRow>[] = [
  {
    accessorKey: "contactName",
    header: "Contact Name",
  },
  {
    accessorKey: "source",
    header: "Source",
  },
  {
    accessorKey: "contactDate",
    header: "Contact Date",
  },
  {
    accessorKey: "opportunities",
    header: "Opportunities",
  },
  {
    accessorKey: "totalValue",
    header: "Total Value",
  },
  {
    accessorKey: "status",
    header: "Status",
  },
];

// ✅ Sample static data (as per screenshot)
const data: OpportunityConversionRow[] = [
  {
    contactName: "James Brooks",
    source: "Website Form",
    contactDate: "Oct 31, 2025",
    opportunities: 2,
    totalValue: "$15,000",
    status: "Converted",
  },
  {
    contactName: "Helvetica Neue",
    source: "Website Form",
    contactDate: "Oct 31, 2025",
    opportunities: 0,
    totalValue: "$0",
    status: "Not Converted",
  },
  {
    contactName: "Apple Color",
    source: "Website Form",
    contactDate: "Oct 28, 2025",
    opportunities: 1,
    totalValue: "$5,000",
    status: "Converted",
  },
  {
    contactName: "Dan Bell",
    source: "Website Form",
    contactDate: "Oct 29, 2025",
    opportunities: 0,
    totalValue: "$0",
    status: "Not Converted",
  },
  {
    contactName: "Lora Green",
    source: "LinkedIn",
    contactDate: "Oct 27, 2025",
    opportunities: 3,
    totalValue: "$12,500",
    status: "Converted",
  },
];

const OpportunityConversionTable: React.FC = () => {
  const table = useReactTable<OpportunityConversionRow>({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Card className="w-full rounded-xl shadow-sm bg-white p-3">
      <CardContent className="p-0">
        {/* Optional Toolbar */}
        <OpportunityConversionToolbar />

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
                      className={`px-4 py-2 border border-gray-200 text-left ${
                        cell.column.id === "status"
                          ? cell.getValue() === "Converted"
                            ? "text-green-600 font-medium"
                            : "text-red-600 font-medium"
                          : ""
                      }`}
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

export default OpportunityConversionTable;
