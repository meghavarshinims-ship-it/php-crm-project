import { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
  SortingState,
} from "@tanstack/react-table";

import {
  getAllsequence,
  updateSequenceStatus,
} from "@/api/sequenceApi";

import { toast } from "sonner";
import { useNavigate, useParams } from "@tanstack/react-router";
import { Route as SwitchTabsRoute } from "@/routes/$identifier/_authenticated/sequence/switchTabs";

import { Switch } from "@/components/ui/switch";
import { useTranslation } from "react-i18next"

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
import SpinnerRow from "@/components/ui/spinloader";

export const getSortIcon = (sort: any) => {
  if (sort === "asc") return <ArrowUp className="ml-1 w-4 h-4" />;
  if (sort === "desc") return <ArrowDown className="ml-1 w-4 h-4" />;
  return <ArrowUpDown className="ml-1 w-4 h-4" />;
};

export default function SequenceTableList() {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const { t, i18n } = useTranslation();

  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [total, setTotal] = useState(0);
  const perPage = 10;

  const [sorting, setSorting] = useState<SortingState>([]);
  const [toggleConfirm, setToggleConfirm] = useState<{
    id: number | null;
    checked: boolean;
  } | null>(null);


  const { identifier } = useParams({
    from: "/$identifier/_authenticated/sequence/",
  });

  const handleDeleteSequence = async (id: number) => {
    try {
      await axios.delete(`/email-sequences/${id}/force`);
      setData((prev) => prev.filter((seq) => seq.id !== id));
      toast.success(("Sequence deleted successfully"), { duration: 3000 });
    } catch {
      toast.error(("Failed to delete sequence"), { duration: 3000 });
    } finally {
      setDeleteTarget(null);
    }
  };

  // FETCH WITH SORTING
  useEffect(() => {
    const fetchSequences = async () => {
      setLoading(true);

      const sortField = sorting[0]?.id; // name OR created_at
      let sortOrder = "desc";
      if (sorting[0]) {
        sortOrder = sorting[0].desc ? "desc" : "asc";
      }

      console.log("SORT FIELD:", sortField, "SORT ORDER:", sortOrder);

      try {
        const payload = {
          page,
          sort_by: sortField,
          sort_order: sortOrder,
        };

        const apiData = await getAllsequence(payload, i18n.language);

        setLastPage(apiData.pagination?.last_page || 1);
        setTotal(apiData.pagination?.total || 0);

        const normalized = apiData.data.map((item: any) => ({
          id: item.id,
          name: item.name ?? item.title ?? "Untitled",
          created_at: new Date(item.created_at).toLocaleString(),
          totalEnrolled: item.total_enrolled ?? 0,
          activeEnrolled: item.active_enrolled ?? 0,
          delivered: item.emails_delivered ?? 0,
          Opened: item.emails_opened ?? 0,
          Clicked: item.emails_clicked ?? 0,
          Replied: item.emails_replied ?? 0,
          bounced: item.emails_bounced ?? 0,
          Owner: item.employee?.username ?? "Unknown",
          publish_at: item.publish_at,
          record_status: item.record_status,
        }));

        setData(normalized);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchSequences();
  }, [page, sorting, i18n.language]);

  const handleToggleStatus = async (id: number, checked: boolean) => {
    const status = checked ? 1 : 0;

    setData((prev) =>
      prev.map((seq) =>
        seq.id === id ? { ...seq, record_status: status } : seq
      )
    );

    try {
      await updateSequenceStatus(id, status);
    } catch {
      setData((prev) =>
        prev.map((seq) =>
          seq.id === id ? { ...seq, record_status: checked ? 0 : 1 } : seq
        )
      );
    }
  };

  // Avatar colors
  const avatarColors = [
    { bg: "bg-red-100", text: "text-red-700" },
    { bg: "bg-green-100", text: "text-green-700" },
    { bg: "bg-blue-100", text: "text-blue-700" },
    { bg: "bg-yellow-100", text: "text-yellow-700" },
    { bg: "bg-purple-100", text: "text-purple-700" },
    { bg: "bg-pink-100", text: "text-pink-700" },
  ];

  const getColorByWord = (word: string) => {
    const index = word?.toUpperCase().charCodeAt(0) % avatarColors.length;
    return avatarColors[index] || avatarColors[0];
  };

  // ⭐ SORTABLE COLUMNS ⭐
  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "name",
      header: t("sequence.label_title"),
      enableSorting: true,
      cell: ({ row }) => {
        const text = row.original.name;
        const truncated = text.length > 25 ? text.slice(0, 25) + "..." : text;

        const firstLetter = text.charAt(0).toUpperCase();
        const { bg, text: color } = getColorByWord(text);

        return (
          <div className="flex items-center gap-2">
            <div className={`w-7 h-7 rounded-full flex items-center justify-center ${bg} ${color}`}>
              {firstLetter}
            </div>

            <span
              data-title-text
              className="font-semibold cursor-pointer truncate"
              onClick={() =>
                navigate({
                  to: SwitchTabsRoute.to,
                  params: { identifier },
                  search: { id: row.original.id },
                })
              }
            >
              {truncated}
            </span>
          </div>
        );
      },
    },

    { accessorKey: "totalEnrolled", header: t("sequence.label_total_enrolled") },
    { accessorKey: "activeEnrolled", header: t("sequence.label_active_enrolled") },
    { accessorKey: "delivered", header: t("sequence.label_delivered") },
    { accessorKey: "Opened", header: t("sequence.label_opened") },
    { accessorKey: "Clicked", header: t("sequence.label_clicked") },
    { accessorKey: "Replied", header: t("sequence.label_replied") },
    { accessorKey: "bounced", header: t("sequence.label_bounced") },
    { accessorKey: "Owner", header: t("sequence.label_created_by") },

    {
      accessorKey: "created_at",
      header: t("sequence.label_created_on"),
      enableSorting: true,
      cell: ({ getValue }) => {
        const value = getValue<string>();
        return value ? value.replace(/:\d{2}$/, "") : "-";
      }


    },

    {
      accessorKey: "record_status",
      header: t("sequence.label_status"),
      cell: ({ row }) => (
        <span
          className={`px-3 py-1 text-xs font-semibold rounded-full ${row.original.publish_at ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700"
            }`}
        >
          {row.original.publish_at ? t("common.published") : t("common.draft")}
        </span>
      ),
    },

    {
      accessorKey: "toggle",
      header: t("sequence.label_enabled/disabled"),
      cell: ({ row }) => (
        <Switch
          className="mx-auto !block"
          data-no-nav
          checked={!!row.original.record_status}
          onCheckedChange={(checked) =>
            setToggleConfirm({ id: row.original.id, checked })
          }
        />

      ),
    },

    {
      accessorKey: "actions",
      header: t("sequence.label_actions"),
      enableSorting: false,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger data-no-nav>
            <MoreVertical className="w-4 h-4 ml-4" />
          </DropdownMenuTrigger>

          <DropdownMenuContent side="left" align="start" sideOffset={0}>
            <DropdownMenuItem className="cursor-pointer text-muted-foreground font-medium hover:text-muted-foreground"
              data-no-nav
              onClick={() =>
                navigate({
                  to: SwitchTabsRoute.to,
                  params: { identifier },
                  search: { id: row.original.id },
                })
              }
            >
              <Pencil className="w-5 h-5 text-muted-foreground hover:text-muted-foreground" /> {t("sequence.button_edit")}
            </DropdownMenuItem>

            <DropdownMenuItem
              data-no-nav
              className="text-muted-foreground cursor-pointer font-medium"
              onClick={() => setDeleteTarget(row.original)}
            >
              <Trash2 className="w-5 h-5 text-muted-foreground" />{t("sequence.button_delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];

  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    manualSorting: true,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
  });

  return (
    <>
      <div className="w-full overflow-x-auto">
        <table className="min-w-full border border-gray-200 text-sm">
          <thead className="bg-[#F3F4F8]">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id} className="group">
                {headerGroup.headers.map((header) => (
                  <th
                    key={header.id}
                    className={`text-black font-semibold py-[14px] px-5 text-left border-b whitespace-nowrap transition-colors duration-150 group-hover:bg-[#E7EBF5] ${header.column.id === "name" ? "sticky left-0 z-20 bg-[#F3F4F8]" : "bg-[#F3F4F8]"
                      } ${header.column.getCanSort() ? "cursor-pointer" : ""
                      }`}
                    onClick={
                      header.column.getCanSort()
                        ? header.column.getToggleSortingHandler()
                        : undefined
                    }
                  >
                    <div className="flex items-center gap-1">
                      {flexRender(header.column.columnDef.header, header.getContext())}

                      {(header.column.id === "name" || header.column.id === "created_at") &&
                        getSortIcon(header.column.getIsSorted())}
                    </div>
                  </th>
                ))}
              </tr>
            ))}
          </thead>

          <tbody>
            {loading && <SpinnerRow colSpan={columns.length} />}
            {!loading && table.getRowModel().rows.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="py-10 text-center text-gray-500 font-medium"
                >
                  {t("common.no_data_found")}
                </td>
              </tr>
            )}
            {!loading &&
              table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b hover:bg-[#E7EBF5] cursor-pointer group"
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest("th")) return;
                    if ((e.target as HTMLElement).closest("[data-no-nav]")) return;
                    if ((e.target as HTMLElement).closest("[data-title-text]")) return;

                    navigate({
                      to: SwitchTabsRoute.to,
                      params: { identifier },
                      search: { id: row.original.id },
                    });
                  }}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td
                      key={cell.id}
                      className={`py-2 px-5 truncate transition-colors duration-150 group-hover:bg-[#E7EBF5] ${cell.column.id === 'name' ? 'sticky left-0 z-10 bg-white' : ''}`}
                    >
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
          </tbody>
        </table>



        <AlertDialog
          open={!!deleteTarget}
          onOpenChange={(v) => !v && setDeleteTarget(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{t("sequence.button_delete_sequence")}</AlertDialogTitle>
              <AlertDialogDescription>{t("sequence.dialog_desc")}</AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel>{t("sequence.button_cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-red-600"
                onClick={() => deleteTarget && handleDeleteSequence(deleteTarget.id)}
              >
                {t("sequence.button_delete")}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        <AlertDialog
          open={!!toggleConfirm}
          onOpenChange={(v) => !v && setToggleConfirm(null)}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {toggleConfirm?.checked
                  ? t("sequence.confirm_enable")
                  : t("sequence.confirm_disable")}
              </AlertDialogTitle>

              <AlertDialogDescription>
                {toggleConfirm?.checked
                  ? t("sequence.confirm_enable_desc")
                  : t("sequence.confirm_disable_desc")}
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel>{t("sequence.button_cancel")}</AlertDialogCancel>
              <AlertDialogAction
                className="bg-blue-600"
                onClick={() => {
                  if (toggleConfirm?.id != null) {
                    handleToggleStatus(toggleConfirm.id, toggleConfirm.checked);
                  }
                  setToggleConfirm(null);
                }}
              >
                {t("sequence.confirm")}
              </AlertDialogAction>

            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

      </div>
      <Pagination
        page={page}
        total={total}
        pageSize={perPage}
        lastSize={lastPage}
        onPageChange={setPage}
      />
    </>

  );
}
