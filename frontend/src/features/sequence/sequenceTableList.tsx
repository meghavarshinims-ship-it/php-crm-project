import { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from "@tanstack/react-table";

import { getAllsequence, updateSequenceStatus } from "@/api/sequenceApi";
import { toast } from "sonner";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Route as SwitchTabsRoute } from "@/routes/$identifier/_authenticated/sequence/switchTabs";
import { Switch } from "@/components/ui/switch";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MoreVertical,
  Pencil,
  Trash2,
} from "lucide-react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import axios from "axios";
import Pagination from "@/components/pagination/pagination";

// Sorting icon helper
export const getSortIcon = (sort: any) => {
  if (sort === "asc") return <ArrowUp className="ml-2 w-4 h-4" />;
  if (sort === "desc") return <ArrowDown className="ml-2 w-4 h-4" />;
  return <ArrowUpDown className="ml-2 w-4 h-4" />;
};

export default function SequenceTableList() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Pagination
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const perPage = 10;

  // Sorting (server side)
  const [sorting, setSorting] = useState<SortingState>([]);

  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const { identifier } = useParams({
    from: "/$identifier/_authenticated/sequence/",
  });

  // ---------------------------------------------------------------------- //
  // DELETE
  const handleDeleteSequence = async (id: number) => {
    try {
      await axios.delete(`/email-sequences/${id}/force`);
      setData((prev) => prev.filter((seq) => seq.id !== id));
      toast.success("Sequence deleted successfully", { duration: 1500 });
    } catch {
      toast.error("Failed to delete sequence");
    } finally {
      setDeleteTarget(null);
    }
  };

  // ---------------------------------------------------------------------- //
  // FETCH SEQUENCES (SERVER SORTING)
  const fetchSequences = async () => {
    setLoading(true);

    const sortField = sorting[0]?.id || undefined;
    const sortOrder = sorting[0]?.desc ? "desc" : "asc";

    try {
      const apiData = await getAllsequence({
        page,
        sort_by: sortField,    // 🔥 send to API
        sort_order: sortOrder, // 🔥 send to API
      });

      setLastPage(apiData.pagination?.last_page || 1);
      setTotal(apiData.pagination?.total || 0);

      const normalized = apiData.data.map((item: any) => ({
        id: item.id || 0,
        title: item.name || "Untitled",
        created_at: new Date(item.created_at).toLocaleString(),
        totalEnrolled: item.total_enrolled || 0,
        activeEnrolled: item.active_enrolled || 0,
        delivered: item.emails_delivered || 0,
        Opened: item.emails_opened || "0%",
        Clicked: item.emails_clicked || "0%",
        Replied: item.emails_replied || "0%",
        bounced: item.emails_bounced || "0%",
        Owner: item.employee?.username || "Unknown",
        status: item.status || "inactive",
        record_status: item.record_status || 0,
      }));

      setData(normalized);
    } catch {
      toast.error("Failed to fetch sequences");
    } finally {
      setLoading(false);
    }
  };

  // Fetch on load + on sort change + on page change
  useEffect(() => {
    fetchSequences();
  }, [page, sorting]);

  // ---------------------------------------------------------------------- //
  // STATUS TOGGLE
  const handleToggleStatus = async (id: number, checked: boolean) => {
    const status = checked ? 1 : 0;

    try {
      setData((prev) =>
        prev.map((seq) =>
          seq.id === id ? { ...seq, record_status: status } : seq
        )
      );

      await updateSequenceStatus(id, status);

      toast.success(
        checked
          ? "Sequence activated successfully"
          : "Sequence deactivated successfully",
        { duration: 1000 }
      );
    } catch {
      setData((prev) =>
        prev.map((seq) =>
          seq.id === id ? { ...seq, record_status: checked ? 0 : 1 } : seq
        )
      );
    }
  };

  // ---------------------------------------------------------------------- //
  // COLUMNS — ONLY title & created_at ARE SORTABLE
  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "title",
      header: "Title",
      enableSorting: true, // 🔥 SORTABLE
      cell: ({ row }) => (
        <div
          onClick={() =>
            navigate({
              to: SwitchTabsRoute.to,
              params: { identifier },
              search: { id: row.original.id },
            })
          }
          className="cursor-pointer font-semibold"
        >
          {row.original.title}
        </div>
      ),
    },

    { accessorKey: "totalEnrolled", header: "Total Enrolled", enableSorting: false },
    { accessorKey: "activeEnrolled", header: "Active Enrolled", enableSorting: false },
    { accessorKey: "delivered", header: "Delivered", enableSorting: false },
    { accessorKey: "Opened", header: "Opened", enableSorting: false },
    { accessorKey: "Clicked", header: "Clicked", enableSorting: false },
    { accessorKey: "Replied", header: "Replied", enableSorting: false },
    { accessorKey: "bounced", header: "Bounced", enableSorting: false },
    { accessorKey: "Owner", header: "Owner", enableSorting: false },

    {
      accessorKey: "created_at",
      header: "Created On",
      enableSorting: true, // 🔥 SORTABLE
    },

    {
      accessorKey: "status",
      header: "Enabled / Disabled",
      enableSorting: false,
      cell: ({ row }) => (
        <Switch
          checked={!!row.original.record_status}
          onCheckedChange={(checked) =>
            handleToggleStatus(row.original.id, checked)
          }
        />
      ),
    },

    {
      accessorKey: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger>
            <MoreVertical className="w-4 h-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent>
            <DropdownMenuItem
              onClick={() =>
                navigate({
                  to: SwitchTabsRoute.to,
                  params: { identifier },
                  search: { id: row.original.id },
                })
              }
            >
              <Pencil className="mr-2" /> Edit
            </DropdownMenuItem>

            <DropdownMenuItem
              className="text-red-600"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="mr-2" /> Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  // ---------------------------------------------------------------------- //
  // TABLE INSTANCE — server-only sorting (NO local sorting)
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: true,
    manualSorting: true,      // ⭐ SERVER SORTING ONLY
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading)
    return <div className="p-4 text-center">Loading Sequences...</div>;

  return (
    <div className="w-full">
      {/* TABLE */}
      <table className="min-w-full border border-gray-200 text-sm">
        <thead className="bg-gray-100">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className={`px-4 py-2 border-b font-bold text-left ${
                    header.column.getCanSort() ? "cursor-pointer" : ""
                  }`}
                  onClick={
                    header.column.getCanSort()
                      ? header.column.getToggleSortingHandler()
                      : undefined
                  }
                >
                  <div className="flex items-center">
                    {flexRender(header.column.columnDef.header, header.getContext())}

                    {/* Only show sorting icons on sortable columns */}
                    {header.column.getCanSort() &&
                      getSortIcon(header.column.getIsSorted())}
                  </div>
                </th>
              ))}
            </tr>
          ))}
        </thead>

        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b hover:bg-gray-50">
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="px-4 py-2 border-b">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      {/* PAGINATION */}
      {total >= 0 && (
        <div className="pb-4 pt-4">
          <Pagination
            page={page}
            total={total}
            pageSize={perPage}
            lastSize={lastPage}
            onPageChange={setPage}
          />
        </div>
      )}

      {/* DELETE POPUP */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(v) => !v && setDeleteTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Sequence?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction
              className="bg-red-600"
              onClick={() =>
                deleteTarget && handleDeleteSequence(deleteTarget.id)
              }
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
