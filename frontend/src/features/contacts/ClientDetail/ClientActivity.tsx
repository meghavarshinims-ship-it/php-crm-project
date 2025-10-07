import { Card, CardContent, CardTitle } from "@/components/ui/card"
import calendar from "@/assets/appointmentCalendar.svg"
import addIcon from "@/assets/addAppointmentIcon.svg"
import locationIcon from "@/assets/appointmentLocation.svg"
import selectCalendar from "@/assets/appointmentSelectCalendar.svg"
import timerIcon from "@/assets/timer.svg"
import propertyHistoryIcon from "@/assets/propertyHistoryIcon.svg"
import GMeet from "@/assets/GMeet.svg"
import AddAppointment from "./dialogs/AddAppointment"
import { Button } from "@/components/ui/button"
import { useEffect, useMemo, useState } from "react"
import { useContactStore } from "@/stores/contactStore"
import { getAppointments, getRecentActivities } from "@/api/contact"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"

const propertyData = [
    {
        price: "$350,000",
        title: "Sunset Villa",
        image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aG91c2V8ZW58MHx8MHx8fDA%3D"
    },
    {
        price: "$420,000",
        title: "Maplewood Cottage",
        image: "https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8aG91c2V8ZW58MHx8MHx8fDA%3D"
    },
    {
        price: "$275,000",
        title: "Oakridge Apartment",
        image: "https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTR8fGhvdXNlfGVufDB8fDB8fHww"
    },
    {
        price: "$600,000",
        title: "Hilltop Mansion",
        image: "https://plus.unsplash.com/premium_photo-1661915661139-5b6a4e4a6fcc?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8aG91c2V8ZW58MHx8MHx8fDA%3D"
    },
    {
        price: "$310,000",
        title: "Gardenview Townhouse",
        image: "https://plus.unsplash.com/premium_photo-1661883964999-c1bcb57a7357?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTN8fGhvdXNlfGVufDB8fDB8fHww"
    }
]

const groupByDate = (activities: any) => {
    return activities.reduce((acc: any, activity: any) => {
        const date = activity.date_time; // keep as-is for grouping
        if (!acc[date]) {
            acc[date] = [];
        }
        acc[date].push({
            time: activity.time || "", // you can split time if you have it separately
            message: activity.title,
        });
        return acc;
    }, {});
}

function AppointmentsSkeleton() {
    return (
        <Card className="w-full border-[#E2E4E9] shadow-none px-0">
            <CardContent>
                {/* Header */}
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <Skeleton className="h-5 w-5 rounded" /> {/* calendar icon */}
                        <Skeleton className="h-5 w-32" /> {/* title */}
                    </div>
                    <Button variant="ghost" size="sm" disabled>
                        <Skeleton className="h-5 w-5 rounded" /> {/* add icon */}
                    </Button>
                </div>

                {/* List of appointments */}
                <div className="overflow-y-auto max-h-64 space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div
                            key={i}
                            className="border-b border-[#E2E4E9] pb-3 space-y-3"
                        >
                            {/* Title + description */}
                            <div className="space-y-2">
                                <Skeleton className="h-4 w-40" /> {/* title */}
                                <Skeleton className="h-3 w-60" /> {/* description */}
                            </div>

                            {/* Contact info */}
                            <div className="flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-8 w-8 rounded-full" /> {/* avatar */}
                                    <Skeleton className="h-4 w-24" /> {/* name */}
                                </div>
                                <div className="flex items-center gap-2">
                                    <Skeleton className="h-6 w-6 rounded-md" /> {/* meet icon */}
                                    <Skeleton className="h-3 w-40" /> {/* meeting link */}
                                </div>
                            </div>

                            {/* Date, time, location */}
                            <div className="flex items-center gap-4 flex-wrap">
                                <div className="flex items-center gap-1">
                                    <Skeleton className="h-4 w-4 rounded" /> {/* calendar icon */}
                                    <Skeleton className="h-3 w-20" /> {/* date */}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Skeleton className="h-4 w-4 rounded" /> {/* time icon */}
                                    <Skeleton className="h-3 w-16" /> {/* time */}
                                </div>
                                <div className="flex items-center gap-1">
                                    <Skeleton className="h-4 w-4 rounded" /> {/* location icon */}
                                    <Skeleton className="h-3 w-28" /> {/* location */}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
function AppointmentsCards({ contactId }: any) {
    const [isLoading, setLoading] = useState(true)
    const [openAddAppointment, setOpenAddAppointment] = useState(false)
    const [appointmentData, setAppointmentData] = useState([])
    const isNewAppointmentAdded = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    async function fetchAppointments() {
        setLoading(true)
        try {
            const res = await getAppointments(contactId)
            setAppointmentData(res)
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
        } catch (error) {

        } finally {
            setLoading(false)
        }
    }
    useEffect(() => {
        fetchAppointments()
    }, [])
    useMemo(() => {
        if (isNewAppointmentAdded) {
            fetchAppointments()
        }
    }, [isNewAppointmentAdded])

    if (isLoading) {
        return (
            <AppointmentsSkeleton />
        )

    }

    return (
        <Card className="w-full border-[#E2E4E9] shadow-none px-0">
            <CardContent>
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <img src={calendar} alt="" />
                        <CardTitle>Appointments</CardTitle>
                    </div>
                    <Button className="flex items-center" variant="ghost" size={"sm"} onClick={() => { setOpenAddAppointment(true) }}>
                        <img src={addIcon} alt="Add Appointment" className="w-5 h-5 cursor-pointer" />
                    </Button>
                </div>
                <div className="overflow-y-auto max-h-64" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    {Object.keys(appointmentData).length === 0 ? (
                        <div className="text-center text-sm text-gray-500 py-6">
                            No appointments available
                        </div>
                    ) : (appointmentData.map((item: any) => (
                        <div className="border-b-[1px] border-[#E2E4E9] py-3">
                            <div className="mb-3">
                                <p className="font-semibold">{item.title}</p>
                                <p className="text-xs"><span className="text-[#8E8E8E]">Description: </span>{item.description}</p>
                            </div>
                            <div className="mb-3 flex flex-col gap-2">
                                <div className="flex items-center gap-2">
                                    <Avatar className='h-8 w-8'>
                                        <AvatarImage src={item?.contact?.profile} alt={item?.contact?.profile} />
                                        <AvatarFallback>
                                            {item?.contact?.first_name ? item?.contact?.first_name.charAt(0).toUpperCase() : 'U'}
                                        </AvatarFallback>
                                    </Avatar>
                                    <p>{item?.contact?.first_name}</p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <img src={GMeet} alt="" className="w-6 h-6" />
                                    <p className="text-blue-600 text-xs">{item.meeting_link}</p>
                                </div>
                            </div>
                            <div className="flex items-center justify-start">
                                <div className="flex items-center gap-3 justify-start flex-wrap md:flex-nowrap">
                                    <div className="flex items-center gap-1">
                                        <img src={selectCalendar} alt="" className="w-4 h-4" />
                                        <p>{item.formatted_date}</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <img src={timerIcon} alt="" className="w-4 h-4" />
                                        <p className="whitespace-nowrap">{item.formatted_time}</p>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        <img src={locationIcon} alt="" className="w-4 h-4" />
                                        <p>{item.location}</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )))}
                </div>
                <AddAppointment open={openAddAppointment} setOpen={setOpenAddAppointment} contactId={contactId} />
                {/* <BookAppointmentDialog open={openAddAppointment} onOpenChange={setOpenAddAppointment} /> */}
            </CardContent>
        </Card>
    )
}

function RecentActivitiesSkeleton() {
    return (
        <Card className="max-w-full rounded-lg border p-4 min-h-1/2 overflow-y-auto" style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
        }}>
            <CardContent className="p-0">
                <h2 className="text-lg font-medium mb-4">Recent activities</h2>
                <div className="space-y-6 sticky top-10">
                    {[...Array(3)].map((_, i) => (
                        <div key={i}>
                            <Skeleton className="h-4 w-24 mb-4" />

                            <div className="space-y-6 relative overflow-y-auto max-h-60" style={{
                                scrollbarWidth: 'none',
                                msOverflowStyle: 'none',
                            }}>
                                {[...Array(2)].map((_, j) => (
                                    <div key={j} className="relative pl-6">
                                        {/* Vertical line (not for last one) */}
                                        {j !== 1 && (
                                            <div className="absolute left-4 top-9 w-px h-full bg-[#455DE44D] z-0"></div>
                                        )}

                                        {/* Timeline dot */}
                                        <div className="flex items-center justify-center bg-[#455DE44D] rounded-full w-8 h-8 absolute left-0 top-1.5 z-10">
                                            <span className="w-2 h-2 bg-[#455DE4] rounded-full"></span>
                                        </div>

                                        {/* Skeleton content */}
                                        <div className="flex flex-col gap-2 pl-6 relative z-20">
                                            <Skeleton className="h-3 w-16" />
                                            <Skeleton className="h-4 w-40" />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
function RecentActivities({ contactId }: any) {
    const [isLoading, setLoading] = useState(false)
    const [activities, setActivities] = useState([])
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    async function fetchRecentActivities() {
        setLoading(true)
        try {
            const res = await getRecentActivities(contactId)
            setActivities(res)
        } catch (error) {
            // console.log("New Error")
        } finally {
            setLoading(false)
        }
    }
    useEffect(() => {
        fetchRecentActivities()
    }, [])
    useMemo(() => {
        if (isAnyThingChangedInContactDetails) {
            fetchRecentActivities()
        }
    }, [isAnyThingChangedInContactDetails])
    const groupedActivities = groupByDate(activities)

    if (isLoading) {
        return <RecentActivitiesSkeleton />
    }
    return (
        <Card className="max-w-full rounded-lg border p-4 min-h-1/2 overflow-y-auto" style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
        }}>
            <CardContent className="p-0">
                <h2 className="text-lg font-medium mb-4">Recent activities</h2>
                <div className="space-y-6 sticky top-10 overflow-y-auto max-h-80">
                    {Object.entries(groupedActivities).map(([date, events]: any) => (
                        <div key={date}>
                            <p className="text-sm mb-4 text-[#455DE4]">{date}</p>
                            <div className="space-y-6 relative" style={{
                                scrollbarWidth: 'none',
                                msOverflowStyle: 'none',
                            }}>
                                {events.map((event: any, index: number) => (
                                    <div key={index} className="relative pl-6">
                                        {/* Vertical line only if not last */}
                                        {index !== events.length - 1 && (
                                            <div className="absolute left-4 top-6 w-px h-full bg-[#455DE44D] z-0"></div>
                                        )}

                                        {/* Timeline dot */}
                                        <div className="flex items-center justify-center bg-[#E6E8FD] rounded-full w-8 h-8 absolute left-0 top-0 z-10">
                                            <span className="w-2 h-2 bg-[#455DE4] rounded-full"></span>
                                        </div>

                                        {/* Content */}
                                        <div className="flex flex-col gap-2 pl-6 relative z-20">
                                            <p className="text-xs text-muted-foreground">{date} {event.time}</p>
                                            <p className="text-sm font-medium">{event.message}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}

function PropertyHistory() {
    return (
        <Card className="rounded-lg border p-4 min-h-96">
            <CardContent className="p-0">
                <div className="flex items-center gap-2 mb-4">
                    <img src={propertyHistoryIcon} alt="" className="w-6 h-6" />
                    <h2 className="text-sm font-medium">Property History</h2>
                </div>

                <div className="space-y-4 overflow-y-auto max-h-72" style={{
                    scrollbarWidth: 'none',
                    msOverflowStyle: 'none',
                }}>
                    {propertyData.map((item, idx) => (
                        <div key={idx} className="flex items-center gap-4">
                            <img
                                src={item.image}
                                alt={item.title}
                                className="w-24 h-16 rounded-md object-cover"
                            />
                            <div className="flex flex-col">
                                <span className="font-semibold text-sm">{item.price}</span>
                                <span className="text-sm text-muted-foreground">{item.title}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}

import { Skeleton } from "@/components/ui/skeleton"
import { usePermissionStore } from "@/stores/permissionStore"
// import { BookAppointmentDialog } from "@/features/calendar/manage-calendar/add-appointment-dialog"

export function ClientActivitySkeleton() {
    return (
        <div
            className="overflow-y-auto flex flex-col gap-4 h-[calc(100vh-100px)] p-2"
            style={{
                scrollbarWidth: "none",
                msOverflowStyle: "none",
            }}
        >
            {/* Appointments section */}
            <div className="space-y-3">
                <Skeleton className="h-5 w-32" /> {/* Section title */}
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="p-3 rounded-lg border shadow-sm space-y-2">
                        <Skeleton className="h-4 w-28" /> {/* date/time */}
                        <Skeleton className="h-4 w-40" /> {/* appointment title */}
                        <Skeleton className="h-4 w-full" /> {/* details */}
                    </div>
                ))}
            </div>

            {/* Recent Activities */}
            <div className="space-y-3">
                <Skeleton className="h-5 w-40" /> {/* Section title */}
                {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="flex items-start gap-3 p-3 border rounded-lg shadow-sm">
                        <Skeleton className="h-10 w-10 rounded-full" /> {/* avatar/icon */}
                        <div className="flex flex-col gap-2 w-full">
                            <Skeleton className="h-4 w-32" /> {/* activity title */}
                            <Skeleton className="h-3 w-24" /> {/* timestamp */}
                        </div>
                    </div>
                ))}
            </div>

            {/* Property History */}
            <div className="space-y-3">
                <Skeleton className="h-5 w-44" /> {/* Section title */}
                {Array.from({ length: 2 }).map((_, i) => (
                    <div key={i} className="p-3 border rounded-lg shadow-sm space-y-2">
                        <Skeleton className="h-4 w-36" /> {/* property name */}
                        <Skeleton className="h-4 w-28" /> {/* status/date */}
                        <Skeleton className="h-4 w-full" /> {/* extra details */}
                    </div>
                ))}
            </div>
        </div>
    )
}

function ClientActivity({ contactId }: any) {
    const permissions = usePermissionStore((state) => state.industryType)
    return (
        <div className="overflow-y-auto flex flex-col gap-4 h-[calc(100vh-100px)]" style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
        }}>
            <AppointmentsCards contactId={contactId} />
            <RecentActivities contactId={contactId} />
            {permissions === "homeBuilder" && <PropertyHistory />}
        </div>
    )
}

export default ClientActivity