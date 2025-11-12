"use client"

import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog"
import { Clock, Users, Link as LinkIcon, FileText, MapPin, Pencil } from "lucide-react"
import { format, parse } from "date-fns"
import { useQuery } from "@tanstack/react-query"
import axios from "axios"
import defaultAvatar from "@/assets/defaultcontactIMGSchedule.svg"
import AddScheduleModal from "./AddScheduleModal"
import { useState } from "react"
import { Button } from "@/components/ui/button"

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

    const { data, isLoading, isError } = useQuery({
        queryKey: ["appointment", appointmentId],
        queryFn: () => getAppointmentById(appointmentId!),
        enabled: !!appointmentId && open,
        staleTime: 1000 * 60 * 5,
        refetchOnWindowFocus: false,
    })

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

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="max-w-md w-full bg-white rounded-lg p-0">
                {/* Header with Edit button */}
                <DialogHeader className="p-4 border-b flex justify-between items-center">
                    <DialogTitle className="text-lg font-semibold">
                        {data?.appointment_title || "Meeting Details"}
                    </DialogTitle>

                    {data && (
                        <Button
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
                            <Pencil className="h-4 w-4 mr-1" /> Edit
                        </Button>
                    )}
                </DialogHeader>

                <div className="p-5 space-y-5">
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
                                <div className="flex items-start gap-3">
                                    <Clock className="h-4 w-4 text-muted-foreground mt-1" />
                                    <div>
                                        <div className="font-medium mb-1">Time</div>
                                        {formatDateTime(data.start_time, data.end_time)}
                                    </div>
                                </div>
                            )}

                            {(data.guest_list?.length > 0 ||
                                data.guest_non_contacts?.length > 0) && (
                                    <div className="flex items-start gap-3">
                                        <Users className="h-4 w-4 text-muted-foreground mt-1" />
                                        <div>
                                            <div className="font-medium mb-1">Guests</div>
                                            <div className="flex flex-col gap-2">
                                                {data.guest_list?.map((guest: any, idx: number) => (
                                                    <div
                                                        key={idx}
                                                        className="flex items-center gap-2 bg-gray-100 px-2 py-1 rounded-md w-fit"
                                                    >
                                                        <img
                                                            src={defaultAvatar}
                                                            alt="guest"
                                                            className="w-5 h-5 rounded-full"
                                                        />
                                                        <span className="text-xs">
                                                            {typeof guest === "string"
                                                                ? guest
                                                                : guest?.email || guest?.name || "Unnamed Guest"}
                                                        </span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    </div>
                                )}

                            {data.meeting_url && (
                                <div className="flex items-start gap-3">
                                    <LinkIcon className="h-4 w-4 text-muted-foreground mt-1" />
                                    <div>
                                        <div className="font-medium mb-1">Meeting Link</div>
                                        <a
                                            href={data.meeting_url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-blue-600 text-sm underline"
                                        >
                                            {data.meeting_url}
                                        </a>
                                    </div>
                                </div>
                            )}

                            {data.meeting_location === "In Person" &&
                                data.person_address && (
                                    <div className="flex items-start gap-3">
                                        <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                                        <div>
                                            <div className="font-medium mb-1">Address</div>
                                            <div className="text-sm text-muted-foreground">
                                                {data.person_address}
                                            </div>
                                        </div>
                                    </div>
                                )}

                            {data.additional_info && (
                                <div className="flex items-start gap-3">
                                    <FileText className="h-4 w-4 text-muted-foreground mt-1" />
                                    <div>
                                        <div className="font-medium mb-1">Description</div>
                                        <p className="text-sm text-muted-foreground whitespace-pre-line">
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
