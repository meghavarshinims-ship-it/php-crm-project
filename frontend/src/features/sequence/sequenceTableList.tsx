import { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import { getAllsequence } from "@/api/sequenceApi";

interface SequenceTableListProps {
  setShowSequenceTable?: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedSequence?: React.Dispatch<React.SetStateAction<any>>;
}

export default function SequenceTableList({
  setShowSequenceTable,
  setSelectedSequence,
}: SequenceTableListProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchSequences = async () => {
      try {
        const apiData = await getAllsequence();
        const normalized = apiData.map((item: any) => ({
          id: item.id ?? 0,
          title: item.title ?? item.name ?? "Untitled",
          totalEnrolled: item.total_enrolled ?? 0,
          activeEnrolled: item.active_enrolled ?? 0,
          delivered: item.delivered ?? 0,
          Opened: item.emails_opened ?? "0%",
          Clicked: item.emails_clicked ?? "0%",
          Replied: item.emails_replied ?? "0%",
          bounced: item.emails_bounced ?? "0%",
          Owner: item.Owner ?? item.owner ?? "Unknown",
          status: item.status ?? "Draft",
          lastUpdated: item.updated_at ?? item.updatedAt ?? "N/A",
        }));
        setData(normalized);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchSequences();
  }, []);

  const columns: ColumnDef<any>[] = [
    {
      accessorFn: (row) => row.title ?? row.name,
      id: "title",
      header: "Title",
      cell: ({ row }) => (
        <span
          className="font-medium text-blue-600 cursor-pointer hover:underline"
          onClick={() => {
            if (setSelectedSequence) setSelectedSequence(row.original);
            if (setShowSequenceTable) setShowSequenceTable(true); // update parent button
          }}
        >
          {row.original.title ?? row.original.name}
        </span>
      ),
    },
    { accessorKey: "totalEnrolled", header: "Total Enrolled" },
    { accessorKey: "activeEnrolled", header: "Active Enrolled" },
    { accessorKey: "delivered", header: "Delivered" },
    { accessorKey: "Opened", header: "Opened" },
    { accessorKey: "Clicked", header: "Clicked" },
    { accessorKey: "Replied", header: "Replied" },
    { accessorKey: "bounced", header: "Bounced" },
    { accessorKey: "Owner", header: "Owner" },
    { accessorKey: "status", header: "Status" },
  ];

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading) return <div className="p-4 text-center">Loading...</div>;

  return (
    <div className="p-4">
      <table className="min-w-full border border-gray-200 text-sm">
        <thead className="bg-gray-100">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="text-gray-700 font-semibold py-2 px-3 text-center border-b"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b hover:bg-gray-50">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="py-2 px-3 text-center">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {data.length === 0 && (
        <div className="text-center text-gray-500 py-4">
          No sequence data available.
        </div>
      )}
    </div>
  );
}
