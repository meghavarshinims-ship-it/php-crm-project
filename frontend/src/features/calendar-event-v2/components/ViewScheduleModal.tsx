"use client"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Clock, Users, Link as LinkIcon, FileText, MapPin, Pencil, Trash2, Copy } from "lucide-react"
import { format, parse } from "date-fns"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import axios from "axios"
import defaultAvatar from "@/assets/defaultcontactIMGSchedule.svg"
import AddScheduleModal from "./AddScheduleModal"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface ViewScheduleModalProps {
    open: boolean
    onClose: () => void
    appointmentId: string | null
}

interface Appointment {
    id: number
    appointment_title: string
    start_time: string
    end_time: string
    meeting_url?: string
    person_address?: string
    meeting_location?: string
    additional_info?: string
    guest_list?: any[]
    guest_non_contacts?: string[]
}

const getAppointmentById = async (id: string) => {
    const res = await axios.get(`/calendar-appointment/${id}`)
    return res?.data?.data as Appointment
}

export default function ViewScheduleModal({
    open,
    onClose,
    appointmentId,
}: ViewScheduleModalProps) {
    const [openEditModal, setOpenEditModal] = useState(false)
    const [editData, setEditData] = useState<Appointment | null>(null);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["appointment", appointmentId],
        queryFn: () => getAppointmentById(appointmentId!),
        enabled: !!appointmentId && open,
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    })

    const handleCopy = () => {
        if (!data?.meeting_url) return;

        navigator.clipboard.writeText(data.meeting_url)
            .then(() => {
                toast.success("Successfully copied to clipboard", { duration: 2000 });
            })
            .catch(() => {
                toast.error("Failed to copy link", { duration: 2000 });
            });
    };

    const formatDateTime = (start: string, end: string) => {
        if (!start || !end) return "--"
        try {
            const startDate = parse(start, "MMM dd, yyyy hh:mm a", new Date())
            const endDate = parse(end, "MMM dd, yyyy hh:mm a", new Date())
            return (
                <div>
                    <div className="font-medium">{format(startDate, "dd MMM")}</div>
                    <div className="text-sm text-muted-foreground">
                        {format(startDate, "h:mm a")} – {format(endDate, "h:mm a")}
                    </div>
                </div>
            )
        } catch {
            return (
                <div className="text-sm text-muted-foreground">
                    {start} – {end}
                </div>
            )
        }
    }

    const queryClient = useQueryClient();

    const handleDelete = async () => {
        if (!appointmentId) return;
        setIsDeleting(true);

        try {
            await axios.delete(`/calendar-appointment/${appointmentId}`);
            toast.success("Appointment deleted successfully", { duration: 3000 });
            queryClient.invalidateQueries({ queryKey: ["list-appointments"] });
            setOpenDeleteDialog(false);
            onClose();
        } catch (error) {
            console.error("❌ Delete failed:", error);
            toast.error("Failed to delete appointment", { duration: 3000 });
        } finally {
            setIsDeleting(false);
        }
    };


    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-sm md:w-[25vw] lg:w-[60vw] bg-white rounded-lg p-0 gap-0">
                {/* Header with Edit button */}
                <DialogHeader className="p-4 border-b flex justify-between items-center border-0 pb-0">
                    <DialogTitle className="text-lg font-semibold flex items-center gap-3 w-full pr-[30px]">
                        {data?.appointment_title || "Meeting Details"}
                        {data && (
                            <>
                                <div className="flex items-center gap-2">
                                    <TooltipProvider>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button className="w-[22px] h-[22px]"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={async () => {
                                                        try {
                                                            // ✅ Refetch latest appointment details before opening
                                                            const freshData = await getAppointmentById(appointmentId!);
                                                            setOpenEditModal(true);
                                                            setEditData(freshData); // We'll store it in local state below
                                                        } catch (error) {
                                                            console.error("❌ Failed to fetch latest appointment details:", error);
                                                        }
                                                    }}
                                                >
                                                    <Pencil className="!h-[14px] !w-[14px]" />
                                                </Button>
                                            </TooltipTrigger>

                                            <TooltipContent side="top" align="center">
                                            Edit
                                            </TooltipContent>
                                        </Tooltip>
                                    </TooltipProvider>
                                    

                                    <AlertDialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
                                        <AlertDialogTrigger asChild>
                                            <Button variant="destructive" size="sm" className="w-[22px] h-[22px]">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <span>
                                                                <Trash2 className="!h-[14px] !w-[14px]" />
                                                            </span>
                                                        </TooltipTrigger>

                                                        <TooltipContent side="top" align="center">
                                                        Delete
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent className="bg-white rounded-lg">
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>Delete Appointment</AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Are you sure you want to delete this appointment? This action cannot be undone.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
                                                <AlertDialogAction
                                                    onClick={handleDelete}
                                                    disabled={isDeleting}
                                                    className="bg-red-600 text-white hover:bg-red-700"
                                                >
                                                    {isDeleting ? "Deleting..." : "Yes, Delete"}
                                                </AlertDialogAction>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </>
                        )}
                    </DialogTitle>

                </DialogHeader>

                <div className="p-4 pt-3 space-y-5">
                    {isLoading && (
                        <div className="text-sm text-muted-foreground">Loading...</div>
                    )}

                    {isError && (
                        <div className="text-sm text-red-500">
                            Failed to fetch appointment details.
                        </div>
                    )}

                    {!isLoading && data && (
                        <>
                            {(data.start_time || data.end_time) && (
                                <div className="flex flex-col items-start md:items-center md:grid grid-cols-[120px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <Clock className="!h-[14px] !w-[14px] text-muted-foreground mt-0" />
                                        <div className="font-medium mb-0 text-sm">Time</div>
                                    </div>
                                    <div className="text-sm">{formatDateTime(data.start_time, data.end_time)}</div>
                                </div>
                            )}

                            {(data.guest_list && data.guest_list?.length > 0 ||
                                data.guest_non_contacts && data.guest_non_contacts?.length > 0) && (
                                    <div className="flex flex-col items-start md:items-center md:grid grid-cols-[120px_1fr] gap-1 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <Users className="!h-[14px] !w-[14px] text-muted-foreground mt-0" />
                                            <div className="font-medium mb-0 text-sm">Guests</div>
                                        </div>
                                        <div className="flex flex-col gap-2 overflow-hidden">
                                            {data.guest_list?.map((guest: any, idx: number) => (
                                                <div
                                                    key={idx}
                                                    className="flex items-center gap-2 bg-gray-100 px-2 py-1 rounded-md max-w-fit"
                                                >
                                                    <img
                                                        src={defaultAvatar}
                                                        alt="guest"
                                                        className="w-5 h-5 rounded-full"
                                                    />
                                                    <span className="text-xs truncate ps-1">
                                                        {typeof guest === "string"
                                                            ? guest
                                                            : guest?.email || guest?.name || "Unnamed Guest"}
                                                    </span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                            {data.meeting_url && (
                                <div className="flex flex-col items-start md:items-center md:grid grid-cols-[120px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <LinkIcon className="!h-[14px] !w-[14px] text-muted-foreground mt-0" />
                                        <div className="font-medium mb-0 text-sm">Meeting Link</div>
                                    </div>
                                    <div className="overflow-hidden">
                                        <div className="flex gap-2 items-center">
                                            <a
                                                href={data.meeting_url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="text-blue-600 text-sm underline truncate block"
                                            >
                                                {data.meeting_url}
                                            </a>
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                    <div
                                                        onClick={handleCopy}
                                                        className="p-1 rounded-full hover:bg-gray-200 transition cursor-pointer"
                                                    >
                                                        <Copy className="w-4 h-4" />
                                                    </div>
                                                    </TooltipTrigger>

                                                    <TooltipContent side="top" align="center">
                                                    Copy link
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </div>
                                    </div>
                                </div>
                            )}

                            {data.meeting_location === "In Person" &&
                                data.person_address && (
                                    <div className="flex flex-col items-start md:items-center md:grid grid-cols-[120px_1fr] gap-1 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <MapPin className="!h-[14px] !w-[14px] text-muted-foreground mt-0" />
                                            <div className="font-medium mb-0 text-sm">Address</div>
                                        </div>
                                        <div>
                                            <div className="text-sm text-muted-foreground">
                                                {data.person_address}
                                            </div>
                                        </div>
                                    </div>
                                )}

                            {data.additional_info && (
                                <div className="flex flex-col items-start md:items-center md:grid grid-cols-[120px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <FileText className="!h-[14px] !w-[14px] text-muted-foreground mt-0" />
                                        <div className="font-medium mb-0 text-sm">Description</div>
                                    </div>
                                    <div>
                                        <p className="text-xs text-muted-foreground whitespace-pre-line">
                                            {data.additional_info}
                                        </p>
                                    </div>
                                </div>
                            )}
                        </>
                    )}

                    {!isLoading && !data && !isError && (
                        <div className="text-center text-muted-foreground text-sm py-6">
                            No appointment found.
                        </div>
                    )}
                </div>

                <AddScheduleModal
                    open={openEditModal}
                    onClose={() => setOpenEditModal(false)}
                    isEditMode
                    appointmentId={appointmentId || ""}
                    editData={editData}
                />
            </DialogContent>
        </Dialog>
    )
}
