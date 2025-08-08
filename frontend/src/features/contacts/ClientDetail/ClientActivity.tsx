import { Card, CardContent, CardTitle } from "@/components/ui/card"
import calendar from "@/assets/appointmentCalendar.svg"
import addIcon from "@/assets/addAppointmentIcon.svg"
import locationIcon from "@/assets/appointmentLocation.svg"
import selectCalendar from "@/assets/appointmentSelectCalendar.svg"
import timerIcon from "@/assets/timer.svg"
import propertyHistoryIcon from "@/assets/propertyHistoryIcon.svg"
import GMeet from "@/assets/GMeet.svg"
// import { RichTextEditor } from "./RichTextEditor"

const propertyData = [
    {
        price: "$1,00,000",
        title: "House A",
        image: "https://via.placeholder.com/64x48.png?text=House+A"
    },
    {
        price: "$2,20,000",
        title: "House H",
        image: "https://via.placeholder.com/64x48.png?text=House+H"
    },
    {
        price: "$1,25,000",
        title: "House B",
        image: "https://via.placeholder.com/64x48.png?text=House+B"
    },
    {
        price: "$1,00,000",
        title: "House A",
        image: "https://via.placeholder.com/64x48.png?text=House+A"
    },
    {
        price: "$2,20,000",
        title: "House H",
        image: "https://via.placeholder.com/64x48.png?text=House+H"
    },
    {
        price: "$1,25,000",
        title: "House B",
        image: "https://via.placeholder.com/64x48.png?text=House+B"
    },
]

function AppointmentsCards() {
    return (
        <Card className="w-full border-[#E2E4E9] shadow-none px-0">
            <CardContent>
                <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                        <img src={calendar} alt="" />
                        <CardTitle>Appointments</CardTitle>
                    </div>
                    <img src={addIcon} alt="Add Appointment" className="w-5 h-5 cursor-pointer" />
                </div>
                <div className="mb-3">
                    <p className="font-semibold">Demo Call</p>
                    <p className="text-xs"><span className="text-[#8E8E8E]">Description: </span>Ut sodales, ex sit amet consectetur accumsan, nibh ex sollicitudin metus.</p>
                </div>
                <div className="mb-3 flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <img src="https://randomuser.me/api/portraits/men/60.jpg" alt="" className="w-6 h-6 rounded-full" />
                        <p>Eddie Lake</p>
                    </div>
                    <div className="flex items-center gap-2">
                        <img src={GMeet} alt="" className="w-6 h-6" />
                        <p className="text-blue-600 text-xs">https://meet.google.com/vvx-rbcj-gbe</p>
                    </div>
                </div>
                <div className="flex items-center justify-start">
                    <div className="flex items-center gap-3 justify-start">
                        <div className="flex items-center gap-1">
                            <img src={selectCalendar} alt="" className="w-4 h-4" />
                            <p>01/07/2025</p>
                        </div>
                        <div className="flex items-center gap-1">
                            <img src={timerIcon} alt="" className="w-4 h-4" />
                            <p>11:00AM</p>
                        </div>
                        <div className="flex items-center gap-1">
                            <img src={locationIcon} alt="" className="w-4 h-4" />
                            <p>Online</p>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    )
}

function RecentActivities() {
    const activities = [
        { time: "Dec 24, 2024 1:23 pm", message: "Sales team reviewed lead gen tactics." },
        { time: "Dec 24, 2024 1:23 pm", message: "Sales team reviewed lead gen tactics." },
        { time: "Dec 24, 2024 1:23 pm", message: "Sales team reviewed lead gen tactics." },
        { time: "Dec 24, 2024 1:23 pm", message: "Sales team reviewed lead gen tactics." },
    ]

    const groupedActivities = activities.reduce((acc: Record<string, typeof activities>, curr) => {
        const date = curr.time.split(" ")[0] + " " + curr.time.split(" ")[1] + ", " + curr.time.split(" ")[2]
        acc[date] = acc[date] || []
        acc[date].push(curr)
        return acc
    }, {})

    return (
        <Card className="max-w-md mx-auto rounded-lg border p-4">
            <CardContent className="p-0">
                <h2 className="text-lg font-medium mb-4">Recent activities</h2>
                <div className="space-y-6">
                    {Object.entries(groupedActivities).map(([date, events]) => (
                        <div key={date}>
                            <p className="text-sm mb-4 text-[#455DE4]">Dec 24, 2024 1:23 pm</p>
                            <div className="space-y-6 relative overflow-y-auto max-h-60" style={{
                                scrollbarWidth: 'none',
                                msOverflowStyle: 'none',
                            }}>
                                {events.map((event, index) => (
                                    <div key={index} className="relative pl-6">
                                        {/* Vertical line only if not last */}
                                        {index !== events.length - 1 && (
                                            <div className="absolute left-4 top-9 w-px h-full bg-[#455DE44D] z-0"></div>
                                        )}

                                        {/* Timeline dot */}
                                        <div className="flex items-center justify-center bg-[#455DE44D] rounded-full w-8 h-8 absolute left-0 top-1.5 z-10">
                                            <span className="w-2 h-2 bg-[#455DE4] rounded-full"></span>
                                        </div>

                                        {/* Content */}
                                        <div className="flex flex-col gap-2 pl-6 relative z-20">
                                            <p className="text-xs text-muted-foreground">{event.time}</p>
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
                            {/* <img
                                src={item.image}
                                alt={item.title}
                                className="w-16 h-12 rounded-md object-cover"
                            /> */}
                            <img
                                src="https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aG91c2V8ZW58MHx8MHx8fDA%3D"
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



function ClientActivity() {
    return (
        <div className="overflow-auto flex flex-col gap-4" style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
        }}>
            <AppointmentsCards />
            <RecentActivities />
            <PropertyHistory />
            {/* <RichTextEditor /> */}
        </div>
    )
}

export default ClientActivity