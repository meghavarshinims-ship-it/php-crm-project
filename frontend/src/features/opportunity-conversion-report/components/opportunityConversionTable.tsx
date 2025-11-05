import React, { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import OpportunityConversionToolbar from "./opportunityConversionToolbar";

interface OpportunityConversionRow {
  Contact_Name: string;
  Source: string;
  Contact_Date: string;
  Opportunities: number;
  Total_Value: string;
  Conversion_Status: string;
}

const columns: ColumnDef<OpportunityConversionRow>[] = [
  { accessorKey: "Contact_Name", header: "Contact Name" },
  { accessorKey: "Source", header: "Source" },
  { accessorKey: "Contact_Date", header: "Contact Date" },
  { accessorKey: "Opportunities", header: "Opportunities" },
  { accessorKey: "Total_Value", header: "Total Value" },
  { accessorKey: "Conversion_Status", header: "Status" },
];

const OpportunityConversionTable: React.FC = () => {
  const [tableData, setTableData] = useState<OpportunityConversionRow[]>([]);
  const [searchTriggered, setSearchTriggered] = useState(false); // ✅ Track search status

  const table = useReactTable<OpportunityConversionRow>({
    data: tableData,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <Card className="w-full rounded-xl shadow-sm bg-white p-3">
      <CardContent className="p-0">
        <OpportunityConversionToolbar
          onDataFetched={setTableData}
          onSearchTriggered={setSearchTriggered}
          tableData={tableData}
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
                      {flexRender(header.column.columnDef.header, header.getContext())}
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
                      className={`px-4 py-2 border border-gray-200 ${cell.column.id === "Conversion_Status"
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

              {tableData.length === 0 && (
                <tr>
                  <td
                    colSpan={columns.length}
                    className="text-center text-gray-500 py-6"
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

export default OpportunityConversionTable;
