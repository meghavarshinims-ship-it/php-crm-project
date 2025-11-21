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

// import { Button } from "react-day-picker";


interface SequenceTableListProps {
  setShowSequenceTable?: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedSequence?: React.Dispatch<React.SetStateAction<any>>;
}

export default function SequenceTableList({ }: SequenceTableListProps) {
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  // ✅ FIX 1: Ensure correct 'from' path matches your current route
  const { identifier } = useParams({ from: '/$identifier/_authenticated/sequence/' })
  console.log(identifier);

  // ✅ Fetch all sequences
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
        const truncated =
          text?.length > 25 ? `${text.substring(0, 25)}...` : text;
        const id = row.original.id;

        return (
          <span
            className="font-medium text-blue-600 cursor-pointer hover:underline max-w-[15vw] block break-words"
            title={text}
            onClick={() =>
              navigate({
                to: SwitchTabsRoute.to,
                params: { identifier },
                search: { id },
              })
            }
          >
            {truncated}
          </span>
        );
      },
    },

    { accessorKey: "totalEnrolled", header: "Total Enrolled" },
    { accessorKey: "activeEnrolled", header: "Active Enrolled" },
    { accessorKey: "delivered", header: "Delivered" },
    { accessorKey: "Opened", header: "Opened" },
    { accessorKey: "Clicked", header: "Clicked" },
    { accessorKey: "Replied", header: "Replied" },
    { accessorKey: "bounced", header: "Bounced" },
    { accessorKey: "Owner", header: "Owner" },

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
      header: "Enable / Disable",
      cell: ({ row }) => {
        const item = row.original;

        return (
          <div className="flex items-center justify-center">
            <Switch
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
        <thead className="bg-gray-100">
          {table.getHeaderGroups().map((headerGroup) => (
            <tr key={headerGroup.id}>
              {headerGroup.headers.map((header) => (
                <th
                  key={header.id}
                  className="text-gray-700 font-semibold py-2 px-3 text-center border-b whitespace-nowrap"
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
                <td key={cell.id} className="py-2 px-3 text-center whitespace-nowrap">
                  {flexRender(cell.column.columnDef.cell, cell.getContext())}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
