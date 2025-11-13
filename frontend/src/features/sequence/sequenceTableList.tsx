import { useCallback, useEffect, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  flexRender,
  ColumnDef,
} from "@tanstack/react-table";
import { getAllsequence, updateSequenceActive, updateSequenceInActive } from "@/api/sequenceApi";
import { getSequenceDetails } from "@/api/sequenceDetailApi";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@radix-ui/react-tooltip";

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

  // ✅ Dialog-related states
  const [openDialog, setOpenDialog] = useState(false);
  const [details, setDetails] = useState<any | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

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
          status: item.status ?? "inactive",
          lastUpdated: item.updated_at ?? item.updatedAt ?? "N/A",
          record_status: item.record_status ?? 0,
          publish_at: item.publish_at ?? false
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


  const StatusSwitchComponent = ({
    id,
    status,
    handleToggleStatus,
  }: {
    id: number;
    status: number | string | null | undefined;
    handleToggleStatus: (id: number, checked: boolean) => void;
  }) => {
    const normalizeStatus = String(status) === "1" || status === 1;
    const [isActive, setIsActive] = useState(normalizeStatus);
    const [openConfirm, setOpenConfirm] = useState(false);
    const [pendingChecked, setPendingChecked] = useState<boolean | null>(null);

    // ✅ Keep in sync when API updates
    useEffect(() => {
      setIsActive(String(status) === "1" || status === 1);
    }, [status]);

    // 🔄 Called when user clicks switch
    const handleChange = useCallback((checked: boolean) => {
      setPendingChecked(checked);
      setOpenConfirm(true); // open confirm dialog
    }, []);

    // ✅ When user confirms
    const handleConfirm = () => {
      if (pendingChecked === null) return;
      setIsActive(pendingChecked);
      handleToggleStatus(id, pendingChecked);
      setOpenConfirm(false);
    };

    // ❌ When user cancels
    const handleCancel = () => {
      setPendingChecked(null);
      setOpenConfirm(false);
    };

    return (
      <div className="flex justify-center">
        <Switch
          id={`status-${id}`}
          checked={isActive}
          onCheckedChange={handleChange}
          className={`${isActive
            ? "bg-blue-600 data-[state=checked]:bg-blue-600"
            : "!bg-gray-400"
            }`}
        />

        {/* ⚡ Confirmation Dialog */}
        <Dialog open={openConfirm} onOpenChange={setOpenConfirm}>
          <DialogContent className="max-w-sm p-5 bg-white">
            <DialogHeader>
              <DialogTitle className="text-lg font-semibold">
                {pendingChecked
                  ? "Activate Sequence"
                  : "Deactivate Sequence"}
              </DialogTitle>
              <DialogDescription className="text-gray-600 mt-2">
                {pendingChecked
                  ? "Are you sure you want to activate this sequence?"
                  : "Are you sure you want to deactivate this sequence?"}
              </DialogDescription>
            </DialogHeader>

            <div className="flex justify-end gap-2 mt-5">
              <Button variant="outline" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                variant={pendingChecked ? "default" : "destructive"}
                onClick={handleConfirm}
              >
                {pendingChecked ? "Activate" : "Deactivate"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  };




  const handleViewDetails = async (row: any) => {
    setOpenDialog(true);
    setDetailsLoading(true);

    try {
      const res = await getSequenceDetails(row.id);
      setDetails(res);
    } catch (error) {
      console.error("❌ Error loading sequence details:", error);
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleToggleStatus = async (id: number, checked: boolean) => {
    try {
      // Optimistic UI update (immediately reflect change in UI)
      setData((prev) =>
        prev.map((seq) =>
          seq.id === id ? { ...seq, record_status: checked ? 1 : 0 } : seq
        )
      );

      // API call based on toggle state
      if (checked) {
        await updateSequenceActive(id);
        toast.success("Sequence activated successfully", {
          description: "The sequence is now active.",
          duration: 3000,
        });
      } else {
        await updateSequenceInActive(id);
        toast.success("Sequence deactivated successfully", {
          description: "The sequence is now inactive.",
          duration: 3000,
        });
      }

    } catch (error) {
      console.error("⚠️ Failed to update status:", error);

      // Revert state if API fails
      setData((prev) =>
        prev.map((seq) =>
          seq.id === id ? { ...seq, record_status: checked ? 0 : 1 } : seq
        )
      );
    }
  };




  const columns: ColumnDef<any>[] = [
    {
      accessorKey: "publish_at",
      header: "",
      cell: ({ row }) => {
        const isPublished = row.original.publish_at === 1;
        const tooltipText = isPublished ? "Active" : "Draft";

        return (
          <TooltipProvider delayDuration={150}>
            <Tooltip>
              <TooltipTrigger asChild>
                <span
                  className={`inline-block w-3 h-3 rounded-full cursor-pointer ${isPublished ? "bg-green-500" : "bg-gray-400"
                    }`}
                ></span>
              </TooltipTrigger>
              <TooltipContent
                side="top"
                align="center"
                sideOffset={8}
                className="relative bg-[var(--crm-btn-color)] text-white text-xs font-medium px-3 py-1.5 rounded-md shadow-md"
              >
                <p>{tooltipText}</p>
                {/* 🔽 Arrow below (same color as tooltip) */}
                <div className="absolute bottom-[-5px] left-1/2 transform -translate-x-1/2 w-2 h-2 rotate-45 bg-[var(--crm-btn-color)]"></div>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>

        );
      },
    }
    ,

    {
      accessorFn: (row) => row.title ?? row.name,
      id: "title",
      header: "Title",
      cell: ({ row }) => {
        const text = row.original.title ?? row.original.name;
        const truncated = text?.length > 25 ? `${text.substring(0, 25)}...` : text;

        return (
          <span
            className="font-medium text-blue-600 cursor-pointer hover:underline max-w-[15vw] block break-words [overflow-wrap:anywhere]"
            title={text} // shows full text on hover
            onClick={() => {
              if (setSelectedSequence) setSelectedSequence(row.original);
              if (setShowSequenceTable) setShowSequenceTable(true);
            }}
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

    {
      accessorKey: "action",
      header: "Action",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          className="text-blue-600 h-[25px] px-2 py-1 bg-white border-blue-600 rounded-sm hover:text-blue-800 hover:bg-blue-50"
          onClick={() => handleViewDetails(row.original)}
        >
          View
        </Button>
      ),
    },

    {
      accessorKey: "record_status",
      header: "Status",
      cell: ({ row }) => (
        <StatusSwitchComponent
          id={row.original.id}
          status={row.original.record_status}
          handleToggleStatus={handleToggleStatus}
        />
      ),
    },
  ];


  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
  });

  if (loading) return <div className="p-4 text-center">Loading...</div>;

  return (
    <div  className="w-full overflow-x-auto">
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
                <td
                  key={cell.id}
                  className="py-2 px-3 text-center whitespace-nowrap"
                >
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

      {/* ✅ Dialog for View Details */}
      <Dialog open={openDialog} onOpenChange={setOpenDialog}>
        <DialogContent className="!max-w-[95vw] p-4 bg-white">
          <DialogHeader>
            <DialogTitle>Sequence Details</DialogTitle>
            <DialogDescription>
              Detailed information for this sequence.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="text-center py-6 text-gray-500">Loading details...</div>
          ) : Array.isArray(details) && details.length > 0 ? (
            <div className="overflow-auto max-h-[85vh]">
              <table className="min-w-full border border-gray-200 text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Trigger For</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Step Order</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Email Sent</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Email Sent At</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Email Schedule Datetime</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Action Name</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Template Name</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Contact Name</th>
                    <th className="py-2 px-4 text-left border-b font-semibold whitespace-nowrap">Contact Email</th>
                  </tr>
                </thead>
                <tbody>
                  {details.map((item: any, index: number) => (
                    <tr key={index} className="border-b hover:bg-gray-50">
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.trigger_for ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">Step {item.step_order ?? "—"}</td>
                      <td className="py-2 px-4 text-left">
                        <span className={`whitespace-nowrap rounded-sm text-xs font-semibold px-2 py-1 font-medium
                          ${item.email_sent === 1
                            ? "text-[#2AAE6C] bg-[#E3F8EA]"
                            : item.email_sent === 0
                              ? "text-yellow-600 bg-[#f8f3b7]"
                              : "text-gray-500"
                          }`}>
                          {item.email_sent === 1
                            ? "Email Sent"
                            : item.email_sent === 0
                              ? "Pending"
                              : "—"}
                        </span>
                      </td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.email_sent_at ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.email_schedule_datetime ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.action_name ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.template_name ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.contact_name ?? "—"}</td>
                      <td className="py-2 px-4 text-left whitespace-nowrap">{item.contact_email ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center text-gray-500 py-6 border border-gray-200 rounded-md">
              No data available
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
