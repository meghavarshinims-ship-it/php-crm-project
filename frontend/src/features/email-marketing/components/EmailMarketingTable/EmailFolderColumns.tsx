import type { ColumnDef } from "@tanstack/react-table"
import { MoreVertical, Trash2, PencilLine, Folder } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useTranslation } from "react-i18next" // ✅ added import

// ===== Type =====
export interface DocumentFolderItem {
    id: number
    name: string
    updated_at?: string
    updated_by?: {
        first_name: string
        profile_picture?: string
    }
}

// ===== Main Component =====
export const getDocumentColumns = (
    onDelete?: (id: number) => void,
    onEdit?: (id: number) => void
): ColumnDef<DocumentFolderItem, any>[] => [
        {
            accessorKey: "name",
            header: () => {
                const { t } = useTranslation() // ✅ added translation
                return <div className="font-semibold">{t('email_template.label_title')}</div>
            },
            cell: ({ row }) => (
                <div className="font-medium text-gray-700 max-w-[30vw]">
                    <div className="flex gap-2 items-center">
                        <Folder className="h-4 w-4" />
                        <div className="w-full truncate">{row.original.name}</div>
                    </div>
                </div>
            ),
        },
        {
            accessorKey: "updated_at",
            header: () => {
                const { t } = useTranslation() // ✅ added translation
                return <div className="font-semibold">{t('email_template.label_updated_on')}</div>
            },
            cell: ({ row }) => (
                <div className="text-gray-600 font-medium">{row.original.updated_at}</div>
            ),
        },
        {
            accessorKey: "updated_by.first_name",
            header: () => {
                const { t } = useTranslation() // ✅ added translation
                return <div className="font-semibold">{t('contact.created_by')}</div>
            },
            cell: ({ row }) => (
                <div className="text-gray-600 font-medium">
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
                const { t } = useTranslation() // ✅ added translation
                return <div className="font-semibold">{t('email_template.label_actions')}</div>
            },
            cell: ({ row }) => {
                const { t } = useTranslation() // ✅ added translation inside cell
                const item = row.original

                return (
                    <>
                        {/* ===== Action Menu ===== */}
                        <Popover>
                            <PopoverTrigger asChild onClick={(e) => e.stopPropagation()}>
                                <Button size="icon" variant="ghost">
                                    <MoreVertical className="w-4 h-4" />
                                </Button>
                            </PopoverTrigger>

                            <PopoverContent className="w-[150px] p-0 right-0 absolute">
                                <div className="flex flex-col">
                                    {/* ===== Edit ===== */}
                                    <div
                                        className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onEdit?.(item.id)
                                        }}
                                    >
                                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium">
                                            {t('email_template.label_rename')}
                                        </span>
                                    </div>

                                    {/* ===== Delete ===== */}
                                    <div
                                        className="flex items-center gap-3 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4"
                                        onClick={(event) => {
                                            event.stopPropagation()
                                            onDelete?.(item.id)
                                        }}
                                    >
                                        <Trash2 className="w-5 h-5 text-muted-foreground" />
                                        <span className="text-sm text-muted-foreground font-medium">
                                            {t('email_template.button_delete')}{/* ✅ translated */}
                                        </span>
                                    </div>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </>
                )
            },
        },
    ]