import { ColumnDef } from "@tanstack/react-table";
import { Button } from "@/components/ui/button";
import { Edit2, Send, Link2 } from "lucide-react";

export interface SiteRow {
    id: number;
    url: string;
    avatar: string;
}

export const getSitesColumns = ({ onEdit }: { onEdit: (id: number) => void }): ColumnDef<SiteRow>[] => [
    {
        accessorKey: "url",
        header: () => (
            <div className="font-semibold w-[450px]">Website Name</div>
        ),
        cell: ({ row }) => {
            const site = row.original;
            return (
                <div className="flex items-center gap-3">
                    <img src={site.avatar} alt="avatar" className="rounded-full border w-8 h-8" />
                    <span>{site.url}</span>
                </div>
            );
        },
    },
    {
        id: "actions",
        header: () => (
            <div className="font-semibold">Action</div>
        ),
        cell: ({ row }) => {
            const site = row.original;
            return (
                <div className="flex justify-start gap-3">
                    <Button variant="ghost" size="icon" onClick={() => onEdit(site.id)} aria-label="Edit site">
                        <Edit2 className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Share site">
                        <Send className="w-4 h-4" />
                    </Button>
                    <Button variant="ghost" size="icon" aria-label="Copy link">
                        <Link2 className="w-4 h-4" />
                    </Button>
                </div>
            );
        },
    },
];
