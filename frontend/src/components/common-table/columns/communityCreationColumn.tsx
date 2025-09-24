import { ColumnDef } from "@tanstack/react-table"
import { Button } from "@/components/ui/button"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { DialogClose } from "@radix-ui/react-dialog"
import { EllipsisVertical, Loader2, Trash2 } from "lucide-react"
import { useNavigate, useParams } from "@tanstack/react-router"
import { useState, useEffect } from "react"
import { toast } from "sonner"
import EditIcon from '@/assets/Employee/EditIcon.svg'

type CommunityModel = {
    id: string
    communityName: string
    Code: string
    region: string
    price: string
    status: string
}

export const getCommunityColumns = ({
    onDeleteSuccess,
}: {
    onDeleteSuccess?: (id: string) => void
}): ColumnDef<CommunityModel, any>[] => [
        {
            accessorKey: "communityName",
            header: () => <div className="font-semibold w-[160px] ml-2 pl-4">Community Name</div>,
            cell: ({ row }) => <div className="font-medium ml-2 pl-4">{row.original.communityName}</div>,
        },
        {
            accessorKey: "Code",
            header: () => <div className="font-semibold w-[140px]">Code</div>,
            cell: ({ row }) => <div>{row.original.Code}</div>,
        },
        {
            accessorKey: "region",
            header: () => <div className="font-semibold w-[160px]">Region</div>,
            cell: ({ row }) => <div>{row.original.region}</div>,
        },
             {
            accessorKey: "price",
            header: () => <div className="font-semibold w-[160px]">Price</div>,
            cell: ({ row }) => <div>{row.original.price}</div>,
        },
        {
            accessorKey: "status",
            header: () => <div className="font-semibold w-[100px]">Status</div>,
            cell: ({ row }) => {
                const status = row.original.status ?? "Unknown"
                const isActive = status.toLowerCase() === "active"
                return (
                    <div
                        className={`inline-block px-2 py-1 rounded-sm text-xs font-semibold ${isActive
                            ? "bg-[#E3F8EA] text-[#2AAE6C]"
                            : "bg-[#FDE9EA] text-[#ED4C5C]"
                            }`}
                    >
                        {status}
                    </div>
                )
            },
        },
        {
            id: "action",
            header: () => <div className="font-semibold">Action</div>,
            cell: ({ row }) => {
                const model = row.original
                const { identifier } = useParams({ strict: false })
                const navigate = useNavigate()
                const [popoverOpen, setPopoverOpen] = useState(false)
                const [dialogOpen, setDialogOpen] = useState(false)
                const [loading, setLoading] = useState(false)

                const onEdit = () => {
                    setPopoverOpen(false)
                    navigate({ to: `/${identifier}/Community-Creations/edit/${model.id}` })
                }

                const handleDelete = async () => {
                    setLoading(true)
                    try {
                        // TODO: replace with your delete API
                        await new Promise(res => setTimeout(res, 1000))
                        onDeleteSuccess?.(model.id)
                        toast.success("Deleted successfully!", { duration: 3000 })
                    } catch (error) {
                        toast.error("Failed to delete!", { duration: 3000 })
                        console.error("Delete failed", error)
                    } finally {
                        setLoading(false)
                        setDialogOpen(false)
                        setPopoverOpen(false)
                    }
                }

                useEffect(() => {
                    if (dialogOpen) setPopoverOpen(true)
                    if (!dialogOpen) setPopoverOpen(false)
                }, [dialogOpen])

                return (
                    <div className="relative flex items-center w-full">
                        <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
                            <PopoverTrigger asChild>
                                <Button size="icon" variant="ghost" aria-label="Open action menu">
                                    <EllipsisVertical className="w-4 h-4" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[155px] p-0 right-0 absolute" align="end">
                                <div className="flex flex-col gap-2 w-full">
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4 text-sm font-semibold text-[#64748B]"
                                        onClick={onEdit}
                                    >
                                        <img src={EditIcon} alt="editIcon" />
                                        Edit
                                    </button>
                                    <button
                                        className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] py-2 px-4 text-sm font-semibold text-[#64748B]"
                                        onClick={() => setDialogOpen(true)}
                                    >
                                        <Trash2 className="w-5 h-5" />
                                        Delete
                                    </button>
                                    <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                                        <DialogContent className="sm:max-w-[425px]">
                                            <DialogHeader>
                                                <DialogTitle>Delete Model</DialogTitle>
                                                <DialogDescription>
                                                    Are you sure you want to delete{" "}
                                                    <strong>{model.communityName}</strong>?
                                                </DialogDescription>
                                            </DialogHeader>
                                            <DialogFooter>
                                                <DialogClose asChild>
                                                    <Button variant="outline" disabled={loading}>
                                                        Cancel
                                                    </Button>
                                                </DialogClose>
                                                <Button
                                                    onClick={handleDelete}
                                                    variant="destructive"
                                                    disabled={loading}
                                                >
                                                    {loading ? (
                                                        <>
                                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                            Deleting...
                                                        </>
                                                    ) : (
                                                        "Delete"
                                                    )}
                                                </Button>
                                            </DialogFooter>
                                        </DialogContent>
                                    </Dialog>
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                )
            },
        },
    ]