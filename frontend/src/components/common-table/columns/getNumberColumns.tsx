import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EllipsisVertical } from "lucide-react";
import { useState } from "react";
// import ReactCountryFlag from "react-country-flag";
import type { ColumnDef } from "@tanstack/react-table";
import Warning from "@/assets/whatsappNumber/warning.svg";
import { toast } from "sonner";
import { AxiosError } from "axios";

export interface PhoneRow {
    id: number;
    number: string;
    countryName: string;
    countryCode: string;
    company: string;
    companyStatus: "Approved" | "Unapproved";
    messagingLimit: string;
    qualityRating: string;
    status: "Active" | "Inactive";
}

export const getNumberColumns = ({ onDelete }: { onDelete: (id: number) => void }): ColumnDef<PhoneRow>[] => [
    {
        accessorKey: "number",
        header: () => (
            <div className="font-semibold w-[180px] ">Numbers</div>
        ),
        cell: ({ row }) => {
            const data = row.original;
            return (
                <div className="flex items-center gap-3 pl-1">
                    <img
                        src={`https://flagcdn.com/w40/${data.countryCode.toLowerCase()}.png`}
                        alt={data.countryCode}
                        className="w-5 h-5 rounded-full"
                    />

                    <div>
                        <div className="font-semibold text-[#2d3036] text-sm">{data.number}</div>
                        <div className="text-xs text-[#97A3B6]">{data.countryName}</div>
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: "company",
        header: () => <div className="font-semibold flex items-center gap-2 w-[180px]">Name <img src={Warning} alt="Warning" className="w-4 h-4" /></div>,
        cell: ({ row }) => {
            const { company, companyStatus } = row.original;
            return (
                <div>
                    <div className="font-semibold text-[#23262F]">{company}</div>
                    <div>
                        <span
                            className={`inline-block text-xs px-2 py-[2px] rounded-sm ${companyStatus === "Approved"
                                ? "bg-[#E3F8EA] text-[#2aae6c]"
                                : "bg-[#FDE9EA] text-[#ED4C5C]"
                                }`}
                        >
                            {companyStatus}
                        </span>
                    </div>
                </div>
            );
        },
    },
    {
        accessorKey: "messagingLimit",
        header: () => (
            <div className="font-semibold text-center flex items-center gap-2 w-[180px]">Messaging Limit <img src={Warning} alt="Warning" className="w-4 h-4" /></div>
        ),
        cell: ({ row }) => <div className="text-start">{row.original.messagingLimit}</div>,
    },
    {
        accessorKey: "status",
        header: () => <div className="font-semibold text-start w-[180px]">Status</div>,
        cell: ({ row }) => {
            const status = row.original.status;
            const isActive = status === "Active";

            return (
                <div className="flex justify-start ">
                    <div
                        className={`flex items-center gap-2 px-2 py-1 rounded-sm text-xs font-medium
                    ${isActive ? "bg-[#E3F8EA] text-[#2AAE6C]" : "bg-[#FDE9EA] text-[#ED4C5C]"}`}
                    >
                        <span className="text-[12px] leading-none">{status}</span>
                    </div>
                </div>
            );
        },
    }

    ,
    // {
    //     accessorKey: "quality",
    //     header: () => <div className="font-semibold text-center flex items-center gap-2">Quality <img src={Warning} alt="Warning" className="w-4 h-4" /></div>,
    //     cell: () => (
    //         <div className="flex justify-center">
    //             <span className="flex items-center gap-1 bg-[#F0F2F5] text-[#23262F] px-2 py-1 rounded-sm text-xs font-medium">
    //                 <span className="text-[#54B483]"><img src={Tickmark} alt="ticket" /></span> Label
    //             </span>
    //         </div>
    //     ),
    // },
    {
        id: "action",
        header: () => <div className="font-semibold ">Action</div>,
        cell: ({ row }) => {
            const [open, setOpen] = useState(false);
            const [deleting, setDeleting] = useState(false);
            const handleDelete = async () => {
                setDeleting(true);
                try {
                    // await deleteWhatsappPhoneNumber(row.original.id);
                    await onDelete(row.original.id);
                    // toast.success("Phone number deleted successfully");
                    setDeleting(false);
                    setOpen(false);

                    console.log('Deleted id:', row.original.id);
                } catch (err: any) {
                    const error = err as AxiosError<any>;
                    const message =
                        error.response?.data?.message || "Failed to delete phone number.";

                    const fieldErrors = error.response?.data?.errors;

                    if (fieldErrors && typeof fieldErrors === "object") {
                        const messages = Object.values(fieldErrors)
                            .flat()
                            .filter((msg): msg is string => typeof msg === "string");

                        if (messages.length > 0) {
                            messages.forEach((msg) =>
                                toast.error(msg, { duration: 4000 })
                            );
                        } else {
                            toast.error(message, { duration: 4000 });
                        }
                    } else {
                        toast.error(message, { duration: 4000 });
                    }

                    console.error("Delete failed", error);
                } finally {
                    setDeleting(false);
                }
            }
            return (
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button size="icon" variant="ghost" aria-label="Open action menu">
                            <EllipsisVertical className="w-5 h-5" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-[155px] p-0 right-0  absolute">
                        <div className="flex flex-col gap-2 w-full">
                            <button
                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-semibold text-[#64748B]"
                                onClick={handleDelete}
                            >
                                {deleting ? 'Deleting...' : 'Delete number'}
                            </button>
                            {/* <button
                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-semibold text-[#64748B]"
                                onClick={() => setOpen(false)}
                            >
                                Set as a default phonenumber
                            </button> */}
                        </div>
                    </PopoverContent>
                </Popover>
            );
        },
        // size: 45,
        // meta: { isAction: true }
    }
];
