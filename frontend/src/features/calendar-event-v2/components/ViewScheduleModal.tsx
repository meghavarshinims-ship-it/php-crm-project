"use client"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { NotebookText, Clock, Copy as CopyLucide } from "lucide-react"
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
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover"
import CloseIcon from "@/assets/close.svg"
import BellIcon from "@/assets/bell.svg"
import CopyIcon from "@/assets/copy.svg"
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
import { useTranslation } from "react-i18next"
import { getAllCalendarsList } from "../api/get-calendar"
import { ICalendar } from "@/features/calendar/types"
import { SearchableSelect } from "@/components/ui/searchable-dropdown"


interface ViewScheduleModalProps {
    open: boolean
    onClose: () => void
    appointmentId: string | null
    onReset?: () => void
}

interface Appointment {
    id: number
    calendar_id?: number
    appointment_title: string
    start_time: string
    end_time: string
    user_timezone?: string
    meeting_url?: string
    person_address?: string
    meeting_location?: string
    additional_info?: string
    reminder_enabled?: boolean
    reminder_type?: string
    reminder_before_minutes?: string
    guest_list?: any[]
    guest_non_contacts?: string[]
    appointment_color?: string
    appointment_source?: string
}

const getAppointmentById = async (id: string) => {
    const res = await axios.get(`/calendar-appointment/${id}/details`);
    return res?.data?.data as Appointment;
};

export default function ViewScheduleModal({
    open,
    onClose,
    appointmentId,
    onReset
}: ViewScheduleModalProps) {
    const { t, i18n } = useTranslation()
    const [openEditModal, setOpenEditModal] = useState(false)
    const [editData, setEditData] = useState<Appointment | null>(null);
    const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [copyPopoverOpen, setCopyPopoverOpen] = useState(false);
    const [isCopyMode, setIsCopyMode] = useState(false);

    const { data, isLoading, isError } = useQuery({
        queryKey: ["appointment", appointmentId,],
        queryFn: () => getAppointmentById(appointmentId!),
        enabled: !!appointmentId && open,
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    })

    const { data: copyCalendarsData, isLoading: isLoadingCopyCalendars } = useQuery({
        queryKey: ["copy-calendar-options", i18n.language],
        queryFn: () => getAllCalendarsList(i18n.language, "asc", 1, 100),
        enabled: copyPopoverOpen,
        staleTime: 1000 * 60 * 5,
    })

    const copyCalendars: ICalendar[] = Array.isArray(copyCalendarsData)
        ? copyCalendarsData
        : copyCalendarsData?.data || [];

    const getGuestDisplayName = (guest: any, appointmentSource?: string) => {
        if (typeof guest === "string") return guest;

        return (
            appointmentSource === "Task Creation"
                ? guest?.name || guest?.email
                : guest?.email || guest?.name
        ) || "Unnamed Guest";
    };



    const handleCopyMeetingLink = async () => {
        if (!data?.meeting_url) return;

        try {
            await navigator.clipboard.writeText(data.meeting_url);
            toast.success(t("calendar.copy_success"), { duration: 3000 });
        } catch {
            toast.error(t("calendar.copy_error"), { duration: 3000 });
        }
    };

    const handleCopyToCalendar = (calendarId: string) => {
        if (!data || !calendarId) return;

        setEditData({
            ...data,
            calendar_id: Number(calendarId),
            appointment_source: "Calendar Source",
        });
        setIsCopyMode(true);
        setOpenEditModal(true);
        setCopyPopoverOpen(false);
        onClose();
    };

    const formatDateTime = (start: string, end: string) => {
        if (!start || !end) return "--"
        try {
            const startDate = parse(start, "MMM dd, yyyy hh:mm a", new Date())
            const endDate = parse(end, "MMM dd, yyyy hh:mm a", new Date())
            return (
                <div className="flex items-center gap-3 flex-wrap">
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
            toast.success(t("calendar.delete_success"), { duration: 3000 });
            queryClient.invalidateQueries({ queryKey: ["list-appointments"] });
            setOpenDeleteDialog(false);
            onClose();
        } catch (error) {
            console.error("❌ Delete failed:", error);
            toast.error(t("calendar.delete_error"), { duration: 3000 });
        } finally {
            setIsDeleting(false);
        }
    };

    const formatReminderTime = (value: number | string) => {
        const minutes = Number(value);
        if (isNaN(minutes) || minutes <= 0) return "--";

        // Less than 1 hour
        if (minutes < 60) {
            return t(
                minutes === 1
                    ? "calendar.reminder_minutes"
                    : "calendar.reminder_minutes_plural",
                { count: minutes }
            );
        }

        // Less than 1 day
        if (minutes < 1440) {
            const hrs = Math.round(minutes / 60);
            return t(
                hrs === 1
                    ? "calendar.reminder_hours"
                    : "calendar.reminder_hours_plural",
                { count: hrs }
            );
        }

        // Days
        const days = Math.round(minutes / 1440);
        return t(
            days === 1
                ? "calendar.reminder_days"
                : "calendar.reminder_days_plural",
            { count: days }
        );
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
        <>
            <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className="w-fit max-w-[95vw] md:w-[600px] lg:max-w-[600px] xl:max-w-[33vw] min-w-[25vw] bg-white rounded-2xl p-0 gap-0" hideClose onOpenAutoFocus={(e) => e.preventDefault()}>
                    {/* Header with Edit button */}
                    <DialogHeader className="p-5 border-b flex justify-end items-center border-0 pb-2">
                        <div className="flex items-center justify-between gap-3 w-full">
                            {!isLoading && data && (
                                <>
                                    {(data.start_time || data.end_time) && (
                                        <div className="flex items-center gap-2 flex-1 min-w-0">
                                            {/* <div className="w-[14px] h-[14px] rounded-[4px] shrink-0" style={{ backgroundColor: data?.appointment_color || "#ccc" }}></div> */}
                                            <div className="w-[14px] h-[14px] rounded-[4px] shrink-0" style={{ backgroundColor: data?.appointment_source === "Task Creation" ? "#fae7cd" : (data?.appointment_color || "#4DB251") }}></div>
                                            {/* <Clock className="!h-[14px] !w-[14px] text-muted-foreground mt-0" /> */}
                                            {/* <div className="font-medium mb-0 text-sm">Time</div> */}
                                            <div className="text-lg font-medium truncate">{data?.appointment_title || t("calendar.meeting_details")}</div>
                                        </div>
                                    )}
                                </>
                            )}
                            <DialogTitle className="text-lg font-semibold flex items-center justify-end gap-3 shrink-0">
                                {data && (
                                    <>
                                        <div className="flex items-center gap-[6px]">
                                            <Popover
                                                open={copyPopoverOpen}
                                                onOpenChange={setCopyPopoverOpen}
                                            >
                                                <PopoverTrigger asChild>

                                                    <Button
                                                        className="px-[6px] h-[22px]"
                                                        variant="ghost"
                                                        size="sm"
                                                        aria-label={t("calendar.copy_to_calendar", "Copy to Calendar")}
                                                    //title={t("calendar.copy_to_calendar", "Copy to Calendar")}
                                                    >
                                                        <Tooltip>
                                                            <TooltipTrigger>
                                                                <CopyLucide className="h-[14px] w-[14px] text-[#505050]" />
                                                            </TooltipTrigger>
                                                            <TooltipContent>
                                                                <p>{t("calendar.copy_to_calendar", "Copy to Calendar")}</p>
                                                            </TooltipContent>
                                                        </Tooltip>
                                                    </Button>
                                                </PopoverTrigger>

                                                <PopoverContent
                                                    align="end"
                                                    className="w-[320px] space-y-4"
                                                    onOpenAutoFocus={(e) => e.preventDefault()}
                                                >
                                                    <div>
                                                        <div className="text-sm font-semibold text-[#111322]">
                                                            {t("calendar.copy_to_calendar", "Copy to Calendar")}
                                                        </div>
                                                    </div>

                                                    <SearchableSelect
                                                        value=""
                                                        placeholder={t("calendar.select_calendar_to_copy", "Select a calendar")}
                                                        searchPlaceholder={t("common.search")}
                                                        emptyMessage={t("calendar.no_calendars_found")}
                                                        isLoading={isLoadingCopyCalendars}
                                                        options={copyCalendars.map((calendar) => ({
                                                            label: calendar.name,
                                                            value: calendar.id?.toString() || "",
                                                        })).filter((calendar) => calendar.value)}
                                                        onValueChange={(calendarId) => {
                                                            if (calendarId) {
                                                                handleCopyToCalendar(calendarId);
                                                            }
                                                        }}
                                                        className="w-full"
                                                    />
                                                </PopoverContent>
                                            </Popover>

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
                                                                    setIsCopyMode(false);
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
                                                        {t("common.edit")}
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
                                                                    {t("common.delete")}
                                                                </TooltipContent>
                                                            </Tooltip>
                                                        </TooltipProvider>
                                                    </Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent className="bg-white rounded-lg">
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>{t("calendar.delete_appointment")}</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                            {t("calendar.delete_appointment_confirmation")}
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel disabled={isDeleting}>{t("common.cancel")}</AlertDialogCancel>
                                                        <AlertDialogAction
                                                            onClick={handleDelete}
                                                            disabled={isDeleting}
                                                            className="bg-red-600 text-white hover:bg-red-700"
                                                        >
                                                            {isDeleting ? t("common.deleting") : t("common.yes_delete")}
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
                                                            {t("common.close")}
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
                            <div className="text-sm text-muted-foreground">{t("common.loading")}</div>
                        )}

                        {isError && (
                            <div className="text-sm text-red-500">
                                {t("calendar.failed_to_fetch_appointment_details")}
                            </div>
                        )}

                        {!isLoading && data && (
                            <>


                                {(data.start_time || data.end_time) && (
                                    <div className="flex items-center md:grid grid-cols-[160px_1fr] gap-1 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <Clock className="!h-3 !w-3 text-muted-foreground mt-0" />
                                            </div>
                                            <label className="text-sm font-medium">{t("common.time")}</label>
                                        </div>
                                        <div className="min-w-0 w-full">
                                            <p className="text-sm text-gray-600 whitespace-pre-line leading-none">
                                                {formatDateTime(data.start_time, data.end_time)}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {data.appointment_source === "Task Creation" && (
                                    <div className="flex items-center md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <svg
                                                    xmlns="http://www.w3.org/2000/svg"
                                                    width="24"
                                                    height="24"
                                                    viewBox="0 0 24 24"
                                                    fill="none"
                                                    stroke="#4b5563"
                                                    strokeWidth="2"
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    className="w-3.5 h-3.5 shrink-0"
                                                >
                                                    <path d="M8 2v4"></path>
                                                    <path d="M12 2v4"></path>
                                                    <path d="M16 2v4"></path>
                                                    <rect width="16" height="18" x="4" y="4" rx="2"></rect>
                                                    <path d="M8 10h6"></path>
                                                    <path d="M8 14h8"></path>
                                                    <path d="M8 18h5"></path>
                                                </svg>
                                            </div>
                                            <label className="text-sm font-medium">{t("common.source")}</label>
                                        </div>
                                        <div>
                                            <div className="text-sm text-gray-600">
                                                {t("calendar.created_from_task", "Created from Task")}
                                            </div>
                                        </div>
                                    </div>
                                )}


                                {(data.guest_list && data.guest_list?.length > 0 ||
                                    data.guest_non_contacts && data.guest_non_contacts?.length > 0) && (
                                        <div className="flex items-start md:items-center md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                    <img src={UsersIcon} className="w-3 h-3" alt="Close" />
                                                </div>
                                                <label className="text-sm font-medium">
                                                    {data.appointment_source === "Task Creation"
                                                        ? t("common.contact", "Contact")
                                                        : t("calendar.guests")}
                                                </label>
                                            </div>
                                            <div className="overflow-y-auto max-h-[140px] pr-2 custom-scrollbar">
                                                <div className="flex flex-wrap gap-2 overflow-hidden">
                                                    {data.guest_list?.map((guest: any, idx: number) => {
                                                        const guestName = getGuestDisplayName(guest, data.appointment_source);

                                                        return (
                                                            <div
                                                                key={`guest-${idx}`}
                                                                className="flex items-center gap-1 bg-gray-200 pl-[5px] pr-3 py-1 rounded-xl max-w-fit"
                                                            >
                                                                {/* <img
                                                                src={defaultAvatar}
                                                                alt="guest"
                                                                className="w-5 h-5 rounded-full"
                                                            /> */}
                                                                <div className="h-4 w-4 rounded-full bg-gray-400 flex items-center justify-center text-[10px] text-white">
                                                                    {(guestName || "?").charAt(0).toUpperCase()}
                                                                </div>
                                                                <span className="text-xs truncate ps-1 leading-normal">
                                                                    {guestName}
                                                                </span>
                                                            </div>
                                                        );
                                                    })}
                                                    {data.guest_non_contacts?.map((guestEmail: string, idx: number) => (
                                                        <div
                                                            key={`non-contact-guest-${idx}`}
                                                            className="flex items-center gap-1 bg-gray-200 pl-[5px] pr-3 py-1 rounded-xl max-w-fit"
                                                        >
                                                            <div className="h-4 w-4 rounded-full bg-gray-400 flex items-center justify-center text-[10px] text-white">
                                                                {(guestEmail || "?").charAt(0).toUpperCase()}
                                                            </div>
                                                            <span className="text-xs truncate ps-1 leading-normal">
                                                                {guestEmail}
                                                            </span>
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                        </div>
                                    )}

                                {data.meeting_url && data.appointment_source !== "Task Creation" && (
                                    <div className="flex items-start md:items-center md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <img src={MeetingLinkVideoIcon} className="w-3 h-3" alt="Close" />
                                            </div>
                                            <label className="text-sm font-medium">{t("calendar.meeting_link")}</label>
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
                                                    className="text-blue-600 text-sm underline break-all"
                                                >
                                                    {data.meeting_url}
                                                </a>
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div
                                                                onClick={handleCopyMeetingLink}
                                                                className="ml-1 cursor-pointer"
                                                            >
                                                                <img src={CopyIcon} className="w-[13px] h-[13px] min-w-[13px] min-h-[13px]" alt="Copy" />
                                                            </div>
                                                        </TooltipTrigger>

                                                        <TooltipContent side="top" align="center">
                                                            {t("calendar.copy_link")}
                                                        </TooltipContent>
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {data.meeting_location === "In Person" &&
                                    data.person_address && data.appointment_source !== "Task Creation" && (
                                        <div className="flex items-center md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                            <div className="flex items-center gap-2">
                                                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                    <img src={LoactionIcon} className="w-3 h-3" alt="Close" />
                                                </div>
                                                <label className="text-sm font-medium">{t("calendar.location")}</label>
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
                                    <div className="flex items-center md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <img src={BellIcon} className="w-3 h-3" alt="Close" />
                                            </div>
                                            <label className="text-sm font-medium">{t("calendar.reminder")}</label>
                                        </div>
                                        <div className="min-w-0 w-full">
                                            <p className="text-sm text-gray-600 whitespace-pre-line leading-none">
                                                {formatReminderTime(data.reminder_before_minutes)} {t("calendar.before")}
                                            </p>
                                        </div>
                                    </div>
                                )}

                                {data.additional_info && (
                                    <div className="flex items-start md:grid grid-cols-[160px_1fr] gap-3 md:gap-4">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center flex-shrink-0">
                                                <NotebookText className="w-3 h-3 text-muted-foreground" />
                                            </div>
                                            <label className="text-sm font-medium">{t("calendar.description")}</label>
                                        </div>
                                        <div className="min-w-0 w-full overflow-y-auto max-h-[200px] pr-2 custom-scrollbar">
                                            <div
                                                className="text-sm text-gray-600 rich-text-content"
                                                dangerouslySetInnerHTML={{ __html: data.additional_info || "" }}
                                            />
                                            {/* <p className="text-sm text-gray-600 whitespace-pre-line">
                                                {data.additional_info}
                                            </p> */}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}

                        {!isLoading && !data && !isError && (
                            <div className="text-center text-muted-foreground text-sm py-6">
                                {t("calendar.no_appointment_found")}
                            </div>
                        )}
                    </div>

                </DialogContent>
            </Dialog >
            <AddScheduleModal
                open={openEditModal}
                onClose={() => {
                    setOpenEditModal(false)
                    setIsCopyMode(false)
                }}
                isEditMode
                isCopyMode={isCopyMode}
                appointmentId={isCopyMode ? "" : appointmentId || ""}
                editData={editData}
                appointmentSource={isCopyMode ? "Calendar Source" : editData?.appointment_source || "Calendar Source"}
                onReset={onReset}
            />
        </>
    )
}
