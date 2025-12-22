import type { ColumnDef } from "@tanstack/react-table"
import { PencilLine } from "lucide-react"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { ActionMenu } from "./ActionMenu"
import { useTranslation } from "react-i18next"

// ===== Type =====
export interface DocumentItem {
    id: number
    title: string
    name: string
    updated_at: string
    updated_by: {
        first_name: string
        profile_picture?: string
    }
}

interface GetDocumentColumnsProps {
  folderId: number
  onDelete?: (id: number) => void
}

// ===== Main Component =====
export const getDocumentColumns = ({ folderId, onDelete }: GetDocumentColumnsProps): ColumnDef<DocumentItem, any>[] => {
    // We'll return a function that uses useTranslation
    const columns: ColumnDef<DocumentItem, any>[] = [
        {
            accessorKey: "name",
            header: () => {
                const { t } = useTranslation();
                return <div className="font-semibold">{t("email_template.title")}</div>;
            },
            cell: ({ row }) => (
                <div className="font-semibold text-gray-700">
                    <div className="flex gap-2 items-center">
                        <PencilLine className="h-4 w-4" />
                        {row.original.name}
                    </div>
                </div>
            ),
        },
        {
            accessorKey: "updated_at",
            header: () => {
                const { t } = useTranslation();
                return <div className="font-semibold">{t("email_template.updated_on")}</div>;
            },
            cell: ({ row }) => (
                <div className="text-gray-600 font-semibold">{row.original.updated_at}</div>
            ),
        },
        {
            accessorKey: "updated_by.first_name",
            header: () => {
                const { t } = useTranslation();
                return <div className="font-semibold">{t("email_template.updated_by")}</div>;
            },
            cell: ({ row }) => (
                <div className="text-gray-600 font-semibold">
                    <div className="flex gap-2 items-center">
                        <Avatar>
                            <AvatarImage src={row.original.updated_by?.profile_picture || ''} />
                            <AvatarFallback className="font-bold">
                                {row.original.updated_by?.first_name
                                    ? row.original.updated_by?.first_name.charAt(0).toUpperCase()
                                    : "?"}
                            </AvatarFallback>
                        </Avatar>
                        <div>{row.original.updated_by?.first_name}</div>
                    </div>
                </div>
            ),
        },
        {
            id: "action",
            header: () => {
                const { t } = useTranslation();
                return <div className="font-semibold">{t("common.action")}</div>;
            },
            cell: ({ row }) => (
                <ActionMenu item={row.original} onDelete={onDelete} folderId={folderId}/>
            ),
        },
    ];

    return columns;
}