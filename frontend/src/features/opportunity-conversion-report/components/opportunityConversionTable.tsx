// ===============================
// OpportunityConversionTable.tsx
// ===============================

import React, { useState, useMemo } from "react";
import { Card, CardContent } from "@/components/ui/card";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import OpportunityConversionToolbar from "./opportunityConversionToolbar";
import Pagination from "@/components/pagination/pagination";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import { SortingState } from "@tanstack/react-table";
import SpinnerRow from "@/components/ui/spinloader";
import { useTranslation } from "react-i18next";

export const getSortIcon = (sort: any) => {
  if (sort === "asc") return <ArrowUp className="ml-2 w-4 h-4" />;
  if (sort === "desc") return <ArrowDown className="ml-2 w-4 h-4" />;
  return <ArrowUpDown className="ml-2 w-4 h-4" />;
};

interface OpportunityConversionRow {
  Contact_Name: string;
  Source: string;
  Contact_Date: string;
  Opportunities: number;
  Total_Value: string;
  Conversion_Status: string;
}

const OpportunityConversionTable: React.FC = () => {
  const { t } = useTranslation();

  const columns: ColumnDef<OpportunityConversionRow>[] = useMemo(() => [
    {
      accessorKey: "Contact_Name",
      header: t("report.contact_name") // You might want different keys for each column
    },
    {
      accessorKey: "Source",
      header: t("report.source") // Changed to match the key from previous translations
    },
    {
      accessorKey: "Contact_Date",
      header: t("report.contact_date") // Changed to appropriate key
    },
    {
      accessorKey: "Opportunities",
      header: t("report.opportunity") // Changed to match previous translation
    },
    {
      accessorKey: "Total_Value",
      header: t("report.total_value") // Changed to match previous translation
    },
    {
      accessorKey: "Conversion_Status",
      header: t("report.conversion_status") // Changed to match previous translation
    },
  ], [t]);

  const [tableData, setTableData] = useState<OpportunityConversionRow[]>([]);
  const [searchTriggered, setSearchTriggered] = useState(false);
  const [page, setPage] = useState(1);
  const [perPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [sorting, setSorting] = useState<SortingState>([]);
  const sort_by = sorting[0]?.id || undefined;
  const sort_order = sorting[0]?.desc ? "desc" : "asc";
  const [loading, setLoading] = useState(false);

  // 🔥 Receive data from the toolbar
  const handleDataFetched = (rows: any[], totalRows: number, lastPageNo: number) => {
    setTableData(Array.isArray(rows) ? rows : []);
    setTotal(totalRows || 0);
    setLastPage(lastPageNo || 1);
  };

  const table = useReactTable({
    data: tableData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <div className="w-full space-y-4">
      <Card className="w-full rounded-xl shadow-sm bg-white p-3">
        <CardContent className="p-0">
          <OpportunityConversionToolbar
            onDataFetched={handleDataFetched}
            tableData={tableData}
            page={page}
            perPage={perPage}
            onSearchTriggered={setSearchTriggered}
            sort_order={sort_order}
            sort_by={sort_by}
            setLoading={setLoading}
            loading={loading}
          />

          <div className="overflow-x-auto mt-3">
            <table className="min-w-full text-sm text-left border-collapse">
              <thead className="bg-gray-100 text-gray-700">
                {table.getHeaderGroups().map((headerGroup) => (
                  <tr key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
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
                    <tr key={row.id} className="border border-gray-200 hover:bg-gray-50">
                      {row.getVisibleCells().map((cell) => {


                        const cellOutput = cell.column.id === "Conversion_Status"
                          ? t(`report.${String(cell.getValue())}`)
                          : flexRender(cell.column.columnDef.cell, cell.getContext());
                        return (
                          <td
                            key={cell.id}
                            className={`px-4 py-2 border border-gray-200 ${cell.column.id === "Conversion_Status"
                              ? cell.getValue() === "Converted"
                                ? "text-green-600 font-medium"
                                : "text-red-600 font-medium"
                              : ""
                              }`}
                          >
                            {cellOutput}
                          </td>
                        )
                      })}
                    </tr>
                  ))}

                {!loading && tableData.length === 0 && (
                  <tr>
                    <td
                      colSpan={columns.length}
                      className="text-center text-gray-500 py-6"
                    >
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

export default OpportunityConversionTable;