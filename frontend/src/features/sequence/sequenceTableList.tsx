import { useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import {
  getAllsequence,
  updateSequenceStatus,
} from "@/api/sequenceApi";
import { toast } from "sonner";
// import {
//   Tooltip,
//   TooltipContent,
//   TooltipProvider,
//   TooltipTrigger,
// } from "@radix-ui/react-tooltip";
import { useNavigate, useParams } from "@tanstack/react-router";
// ✅ Import route file for navigation
import { Route as SwitchTabsRoute } from "@/routes/$identifier/_authenticated/sequence/switchTabs";
import { Switch } from "@/components/ui/switch";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import {  MoreVertical, Pencil, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import axios from "axios";

// import { Button } from "react-day-picker";


interface SequenceTableListProps {
  setShowSequenceTable?: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedSequence?: React.Dispatch<React.SetStateAction<any>>;
}

export default function SequenceTableList({ }: SequenceTableListProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  // ✅ FIX 1: Ensure correct 'from' path matches your current route
  const { identifier } = useParams({ from: '/$identifier/_authenticated/sequence/' })
  console.log(identifier);

  const handleDeleteSequence = async (id: number) => {
    try {
      await axios.delete(`/email-sequences/${id}/force`); // 🔥 axios delete by ID

      // remove from UI after success
      setData(prev => prev.filter(seq => seq.id !== id));

      toast.success("Sequence deleted successfully", { duration: 1500 });
    } catch (error) {
      toast.error("Failed to delete sequence");
      console.error(error);
    } finally {
      setDeleteTarget(null); // close dialog
    }
  };


  // ✅ Fetch all sequences
  useEffect(() => {
    const fetchSequences = async () => {
      try {
        const apiData = await getAllsequence();
        const normalized = apiData.data.map((item: any) => ({
          id: item.id ?? 0,
          title: item.title ?? item.name ?? "Untitled",
          created_at: item.title ?? new Date(item.created_at).toLocaleString() ?? "N/A",
          totalEnrolled: item.total_enrolled ?? 0,
          activeEnrolled: item.active_enrolled ?? 0,
          delivered: item.delivered ?? 0,
          Opened: item.emails_opened ?? "0%",
          Clicked: item.emails_clicked ?? "0%",
          Replied: item.emails_replied ?? "0%",
          bounced: item.emails_bounced ?? "0%",
          Owner: item.employee.username ?? item.owner ?? "Unknown",
          status: item.status ?? "inactive",
          lastUpdated: item.updated_at ?? item.updatedAt ?? "N/A",
          record_status: item.record_status ?? 0,
          publish_at: item.publish_at ?? false,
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

  // ✅ Toggle status
  const handleToggleStatus = async (id: number, checked: boolean) => {
    const status = checked ? 1 : 0; // <-- THIS IS THE FIX

    try {
      // instantly update UI
      setData(prev =>
        prev.map(seq =>
          seq.id === id ? { ...seq, record_status: status } : seq
        )
      );

      // API call
      await updateSequenceStatus(id, status);

      toast.success(
        checked ? "Sequence activated successfully" : "Sequence deactivated successfully",
        { duration: 1000 }
      );

    } catch (error) {
      console.error(error);

      // rollback on error
      setData(prev =>
        prev.map(seq =>
          seq.id === id ? { ...seq, record_status: checked ? 0 : 1 } : seq
        )
      );
    }
  };

  const avatarColors = [
    { bg: "bg-red-100", text: "text-red-700" },
    { bg: "bg-green-100", text: "text-green-700" },
    { bg: "bg-blue-100", text: "text-blue-700" },
    { bg: "bg-yellow-100", text: "text-yellow-700" },
    { bg: "bg-purple-100", text: "text-purple-700" },
    { bg: "bg-pink-100", text: "text-pink-700" },
    { bg: "bg-orange-100", text: "text-orange-700" },
    { bg: "bg-teal-100", text: "text-teal-700" },
    { bg: "bg-cyan-100", text: "text-cyan-700" },
    { bg: "bg-indigo-100", text: "text-indigo-700" },
  ];

  const getColorByWord = (word: string) => {
    if (!word) return avatarColors[0];
    const index = word.toUpperCase().charCodeAt(0) % avatarColors.length;
    return avatarColors[index];
  };

  // ✅ Define columns
  // ✅ Define columns
  const columns: ColumnDef<any>[] = [
    // {
    //   accessorKey: "publish_at",
    //   header: "",
    //   cell: ({ row }) => {
    //     const isPublished = row.original.publish_at === 1;
    //     const tooltipText = isPublished ? "Active" : "Draft";

    //     return (
    //       <TooltipProvider delayDuration={150}>
    //         <Tooltip>
    //           <TooltipTrigger asChild>
    //             <span
    //               className={`inline-block w-3 h-3 rounded-full cursor-pointer ${
    //                 isPublished ? "bg-green-500" : "bg-gray-400"
    //               }`}
    //             />
    //           </TooltipTrigger>

    //           <TooltipContent
    //             side="top"
    //             align="center"
    //             sideOffset={8}
    //             className="relative bg-[var(--crm-btn-color)] text-white text-xs font-medium px-3 py-1.5 rounded-md shadow-md"
    //           >
    //             <p>{tooltipText}</p>
    //             <div className="absolute bottom-[-5px] left-1/2 transform -translate-x-1/2 w-2 h-2 rotate-45 bg-[var(--crm-btn-color)]"></div>
    //           </TooltipContent>
    //         </Tooltip>
    //       </TooltipProvider>
    //     );
    //   },
    // },

    {
      accessorKey: "title",
      header: "Title",
      cell: ({ row }) => {
        const text = row.original.title ?? row.original.name;
        const truncated = text?.length > 25 ? `${text.substring(0, 25)}...` : text;

        const id = row.original.id;
        const word = row.original.title; // avatar label source
        const firstLetter = word?.trim().charAt(0)?.toUpperCase() || "?";

        const { bg, text: color } = getColorByWord(word); // 👈 color based on word

        return (
          <div
            className="flex items-center gap-2 cursor-pointer max-w-[15vw] break-words"
            title={text}
            onClick={() =>
              navigate({
                to: SwitchTabsRoute.to,
                params: { identifier },
                search: { id },
              })
            }
          >
            {/* Avatar */}
            <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[13px] font-semibold ${bg} ${color}`}>
              {firstLetter}
            </div>

            {/* Title */}
            <span className="font-semibold block">
              {truncated}
            </span>
          </div>
        );
      }
    },

    { accessorKey: "totalEnrolled", header: "Total Enrolled" },
    { accessorKey: "activeEnrolled", header: "Active Enrolled" },
    { accessorKey: "delivered", header: "Delivered" },
    { accessorKey: "Opened", header: "Opened" },
    { accessorKey: "Clicked", header: "Clicked" },
    { accessorKey: "Replied", header: "Replied" },
    { accessorKey: "bounced", header: "Bounced" },
    { accessorKey: "Owner", header: "Owner" },
    { accessorKey: "created_at", header: "Created On" },

    // ============================
    // ✅ STATUS LABEL (Active / Draft)
    // ============================
    {
      accessorKey: "record_status",
      header: "Status",
      cell: ({ row }) => {
        const item = row.original;

        return (
          <span
            className={`px-3 py-1 text-xs font-semibold rounded-full ${item.publish_at === 1
              ? "bg-green-100 text-green-700"
              : "bg-gray-200 text-gray-700"
              }`}
          >
            {item.publish_at === 1 ? "Published" : "Draft"}
          </span>
        );
      },
    },

    // ============================
    // ✅ NEW ACTION COLUMN (Switch only)
    // ============================
    {
      accessorKey: "action",
      header: "Enabled / Disabled",
      cell: ({ row }) => {
        const item = row.original;

        return (
          <div className="flex items-center justify-center">
            <Switch onClick={(e) => e.stopPropagation()}
              checked={!!item.record_status}
              onCheckedChange={(checked) => handleToggleStatus(item.id, checked)}
              className={`
      ${item.record_status ? "text-blue-600" : "bg-gray-300"} 
      data-[state=checked]:text-blue-600 
      data-[state=unchecked]:bg-gray-300
    `}
            />
          </div>

        );
      },
    },

    {
      accessorKey: "actions",
      header: "Actions",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-2 hover:bg-gray-100 rounded-md">
                <MoreVertical className="w-4 h-4 text-gray-600" />
              </button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-32">
              {/* EDIT */}
              <DropdownMenuItem
                onClick={() =>
                  navigate({
                    to: SwitchTabsRoute.to,
                    params: { identifier },
                    search: { id: row.original.id },
                  })}
                className="cursor-pointer"
              >
                <Pencil className="w-4 h-4 mr-2" /> Edit
              </DropdownMenuItem>

              {/* DELETE */}
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  setDeleteTarget(item);  // 👈 open React confirm dialog
                }}
                className="cursor-pointer text-red-600 focus:text-red-700"
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },

  ];


  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading) return <div className="p-4 text-center">Loading...</div>;

  return (
    <div className="w-full overflow-x-auto">
      <table className="min-w-full border border-gray-200 text-sm">
        <thead className="bg-[#F3F4F8]">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="text-black font-bold py-[14px] px-5 text-left border-b whitespace-nowrap"
                >
                  {flexRender(header.column.columnDef.header, header.getContext())}
                </th>
              ))}
            </tr>
          ))}
        </thead>
        <tbody>
          {table.getRowModel().rows.map((row) => (
            <tr key={row.id} className="border-b hover:bg-[#E7EBF5] cursor-pointer" onClick={() =>
              navigate({
                to: SwitchTabsRoute.to,
                params: { identifier },
                search: { id: row.original.id },
              })
            }>
              {row.getVisibleCells().map((cell) => (
                <td key={cell.id} className="py-2 px-5 text-left whitespace-nowrap">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent
          onClick={(e) => e.stopPropagation()}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Delete sequence?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the sequence
              {deleteTarget?.title ? ` "${deleteTarget.title}"` : ""}.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={(e) => {
                e.stopPropagation();
                setDeleteTarget(null);
              }}
            >
              Cancel
            </AlertDialogCancel>

            <AlertDialogAction
              className="bg-red-600 hover:bg-red-700"
              onClick={(e) => {
                e.stopPropagation();
                if (deleteTarget) handleDeleteSequence(deleteTarget.id);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
