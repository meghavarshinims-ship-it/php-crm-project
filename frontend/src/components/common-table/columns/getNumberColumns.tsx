import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EllipsisVertical } from "lucide-react";
import { useState } from "react";
// import ReactCountryFlag from "react-country-flag";
import type { ColumnDef } from "@tanstack/react-table";
import Warning from "@/assets/whatsappNumber/warning.svg";
import Tickmark from "@/assets/whatsappNumber/tickmarkIcon.svg";

export interface PhoneRow {
    id: number;
    number: string;
    countryName: string;
    countryCode: string;
    company: string;
    companyStatus: "Approved" | "Unapproved";
    messagingLimit: string;
}

export const getNumberColumns = (): ColumnDef<PhoneRow>[] => [
    {
        accessorKey: "number",
        header: () => (
            <div className="font-semibold w-[190px]">Numbers</div>
        ),
        cell: ({ row }) => {
            const data = row.original;
            return (
                <div className="flex items-center gap-3 pl-1">
                    {/* <ReactCountryFlag countryCode={data.countryCode} svg style={{ width: 24, height: 24, borderRadius: '50%' }} /> */}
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
        header: () => <div className="font-semibold flex items-center gap-2">Name <img src={Warning} alt="Warning" className="w-4 h-4" /></div>,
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
            <div className="font-semibold text-center flex items-center gap-2">Messaging Limit <img src={Warning} alt="Warning" className="w-4 h-4" /></div>
        ),
        cell: ({ row }) => <div className="text-start">{row.original.messagingLimit}</div>,
    },
    {
        accessorKey: "status",
        header: () => <div className="font-semibold text-center">Status</div>,
        cell: () => (
            <div className="flex justify-center">
                <span className="flex items-center gap-1 bg-[#F0F2F5] text-[#23262F] px-2 py-1 rounded-sm text-xs font-medium ">
                    <span className="text-[#54B483]"><img src={Tickmark} alt="ticket" /></span> Label
                </span>
            </div>
        ),
    },
    {
        accessorKey: "quality",
        header: () => <div className="font-semibold text-center flex items-center gap-2">Quality <img src={Warning} alt="Warning" className="w-4 h-4" /></div>,
        cell: () => (
            <div className="flex justify-center">
                <span className="flex items-center gap-1 bg-[#F0F2F5] text-[#23262F] px-2 py-1 rounded-sm text-xs font-medium">
                    <span className="text-[#54B483]"><img src={Tickmark} alt="ticket" /></span> Label
                </span>
            </div>
        ),
    },
    {
        id: "action",
        header: () => <div className="font-semibold">Action</div>,
        cell: () => {
            const [open, setOpen] = useState(false);
            return (
                <Popover open={open} onOpenChange={setOpen}>
                    <PopoverTrigger asChild>
                        <Button size="icon" variant="ghost" aria-label="Open action menu">
                            <EllipsisVertical className="w-5 h-5" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent align="end" className="w-[120px] p-0 right-0 absolute">
                        <div className="flex flex-col gap-2 w-full">
                            <button
                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-semibold text-[#64748B]"
                                onClick={() => setOpen(false)}
                            >
                                View Details
                            </button>
                            {/* Add more actions here */}
                        </div>
                    </PopoverContent>
                </Popover>
            );
        },
        // size: 45,
        // meta: { isAction: true }
    }
];
