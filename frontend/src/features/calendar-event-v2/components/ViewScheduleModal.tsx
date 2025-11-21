"use client"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Link as Copy, NotebookText, Clock } from "lucide-react"
import { format, parse } from "date-fns"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import axios from "axios"
// import defaultAvatar from "@/assets/defaultcontactIMGSchedule.svg"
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
import CloseIcon from "@/assets/close.svg"
import BellIcon from "@/assets/bell.svg"
// import MeetingLinkIcon from "@/assets/link.svg"
import MeetingLinkVideoIcon from "@/assets/video-on.svg"
import UsersIcon from "@/assets/users.svg"
// import DescriptionIcon from "@/assets/description.svg"
import LoactionIcon from "@/assets/location.svg"
import EditIcon from "@/assets/edit.svg"
import DeleteIcon from "@/assets/delete.svg"
import ZoomIconScheduleIcon from "@/assets/ZoomIconSchedule.svg"
import GoogleMeetIcon from "@/assets/GoogleMeetIcon.svg"
import TeamsIcon from "@/assets/teamsIcon.svg"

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
    reminder_before_minutes?: string
    guest_list?: any[]
    guest_non_contacts?: string[]
    appointment_color?: string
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
                <div className="flex items-center gap-3">
                    <div className="font-sm text-gray-600 whitespace-nowrap">{format(startDate, "dd MMM")}</div>
                    <span className="min-w-1 min-h-1 w-1 h-1 rounded-2xl bg-gray-500"></span>
                    <div className="font-sm text-gray-600 whitespace-nowrap">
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

    const formatReminderTime = (value: number | string) => {
        const minutes = Number(value);
        if (isNaN(minutes) || minutes <= 0) return "--";

        if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
        if (minutes < 1440) {
            const hrs = Math.round(minutes / 60);
            return `${hrs} hour${hrs === 1 ? "" : "s"}`;
        }
        const days = Math.round(minutes / 1440);
        return `${days} day${days === 1 ? "" : "s"}`;
    };

    const getPlatformIcon = (url: string | undefined) => {
        if (!url) return null;

        const lower = url.toLowerCase();
        if (lower.includes("zoom.us")) return ZoomIconScheduleIcon;
        if (lower.includes("meet.google.com")) return GoogleMeetIcon;
        if (lower.includes("teams.microsoft.com")) return TeamsIcon;

        return null;
    };


    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="w-fit md:max-w-[32vw] min-w-[25vw] bg-white rounded-2xl p-0 gap-0" hideClose onOpenAutoFocus={(e) => e.preventDefault()}>
                {/* Header with Edit button */}
                <DialogHeader className="p-5 border-b flex justify-end items-center border-0 pb-2">
                    <div className="grid grid-cols-2 items-center justify-end gap-3 w-full">
                        {!isLoading && data && (
                            <>
                            {(data.start_time || data.end_time) && (
                                <div className="flex flex-col items-start md:grid grid-cols-[20px_1fr] gap-1 md:gap-1">
                                    <div className="w-[14px] h-[14px] rounded-[4px] mt-[7px]" style={{ backgroundColor: data?.appointment_color || "#ccc" }}></div>
                                    {/* <Clock className="!h-[14px] !w-[14px] text-muted-foreground mt-0" /> */}
                                    {/* <div className="font-medium mb-0 text-sm">Time</div> */}
                                    <div className="text-lg font-medium truncate block w-full">{data?.appointment_title || "Meeting Details"}</div>
                                </div>
                            )}
                            </>
                        )}
                        <DialogTitle className="text-lg font-semibold flex items-center justify-end gap-3 w-[100px] ml-auto">
                            {data && (
                                <>
                                    <div className="flex items-center gap-[6px]">
                                        <TooltipProvider>
                                            <Tooltip>
                                                <TooltipTrigger asChild>
                                                    <Button className="px-[6px] h-[22px]"
                                                        variant="ghost"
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
                                                        <img src={EditIcon} className="w-[14px] h-[14px]" alt="Close" />
                                                    </Button>
                                                </TooltipTrigger>

                                                <TooltipContent side="top" align="center">
                                                    Edit
                                                </TooltipContent>
                                            </Tooltip>
                                        </TooltipProvider>


                                        <AlertDialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="sm" className="px-[6px] h-[22px]">
                                                    <TooltipProvider>
                                                        <Tooltip>
                                                            <TooltipTrigger asChild>
                                                                <span>
                                                                    <img src={DeleteIcon} className="w-[14px] h-[14px]" alt="Close" />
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

                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="w-[22px] h-[22px]"
                                            onClick={onClose}
                                        >
                                            <TooltipProvider>
                                                <Tooltip>
                                                    <TooltipTrigger asChild>
                                                        <span>
                                                            <img src={CloseIcon} className="w-[14px] h-[14px]" alt="Close" />
                                                        </span>
                                                    </TooltipTrigger>

                                                    <TooltipContent side="top" align="center">
                                                        Close
                                                    </TooltipContent>
                                                </Tooltip>
                                            </TooltipProvider>
                                        </Button>
                                    </div>
                                </>
                            )}
                        </DialogTitle>
                    </div>
                </DialogHeader>

                <div className="p-5 pt-2 space-y-5">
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
                                <div className="flex flex-col items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <Clock className="!h-3 !w-3 text-muted-foreground mt-0" />
                                        </div>
                                        <label className="text-sm font-medium">Time</label>
                                    </div>
                                    <div className="min-w-0 w-full">
                                        <p className="text-sm text-gray-600 whitespace-pre-line leading-none">
                                            {formatDateTime(data.start_time, data.end_time)}
                                        </p>
                                    </div>
                                </div>
                            )}

                            {(data.guest_list && data.guest_list?.length > 0 ||
                                data.guest_non_contacts && data.guest_non_contacts?.length > 0) && (
                                    <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <img src={UsersIcon} className="w-3 h-3" alt="Close" />
                                            </div>
                                            <label className="text-sm font-medium">Guests</label>
                                        </div>
                                        <div className="flex flex-wrap gap-2 overflow-hidden">
                                            {data.guest_list?.map((guest: any, idx: number) => (
                                                <div
                                                    key={idx}
                                                    className="flex items-center gap-1 bg-gray-200 pl-[5px] pr-3 py-1 rounded-xl max-w-fit"
                                                >
                                                    {/* <img
                                                        src={defaultAvatar}
                                                        alt="guest"
                                                        className="w-5 h-5 rounded-full"
                                                    /> */}
                                                    <div className="h-4 w-4 rounded-full bg-gray-400 flex items-center justify-center text-[10px] text-white">
                                                        {guest.email.charAt(0).toUpperCase()}
                                                    </div>
                                                    <span className="text-xs truncate ps-1 leading-normal">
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
                                <div className="flex flex-col items-start md:items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <img src={MeetingLinkVideoIcon} className="w-3 h-3" alt="Close" />
                                        </div>
                                        <label className="text-sm font-medium">Meeting Link</label>
                                    </div>
                                    <div className="overflow-hidden">
                                        <div className="flex gap-2 items-center">
                                            {getPlatformIcon(data.meeting_url) && (
                                                <img
                                                    src={getPlatformIcon(data.meeting_url)!}
                                                    className="w-5 h-4"
                                                    alt="Platform"
                                                />
                                            )}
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
                                                            className="ml-1 cursor-pointer"
                                                        >
                                                            <Copy className="w-[13px] h-[13px]" />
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
                                    <div className="flex flex-col items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <img src={LoactionIcon} className="w-3 h-3" alt="Close" />
                                            </div>
                                            <label className="text-sm font-medium">Location</label>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-600">
                                                {data.person_address}
                                            </div>
                                        </div>
                                    </div>
                                )
                            }



                            {data.reminder_before_minutes && (
                                <div className="flex flex-col items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <img src={BellIcon} className="w-3 h-3" alt="Close" />
                                        </div>
                                        <label className="text-sm font-medium">Reminder</label>
                                    </div>
                                    <div className="min-w-0 w-full">
                                        <p className="text-sm text-gray-600 whitespace-pre-line leading-none">
                                            {formatReminderTime(data.reminder_before_minutes)} before
                                        </p>
                                    </div>
                                </div>
                            )}

                            {data.additional_info && (
                                <div className="flex flex-col items-start md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                    <div className="flex items-center gap-2">
                                        <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                            <NotebookText className="w-3 h-3 text-muted-foreground" />
                                        </div>
                                        <label className="text-sm font-medium">Description</label>
                                    </div>
                                    <div className="min-w-0 w-full">
                                        <p className="text-sm text-gray-600 whitespace-pre-line">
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
        </Dialog >
    )
}
