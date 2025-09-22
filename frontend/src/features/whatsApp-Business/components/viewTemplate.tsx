import { useParams } from "@tanstack/react-router"
import { useEffect, useState } from "react"
import * as React from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, ChevronLeft } from "lucide-react"
import { format } from "date-fns"
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, } from "recharts"
import { DateRange } from "react-day-picker"
import { useNavigate } from '@tanstack/react-router'
import { Info, Check } from "lucide-react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger, } from "@/components/ui/tooltip"
import { getBusinessAnalticsSummary, getViewTemplateById } from "@/api/whatsAppBusiness"


export default function ViewTemplate(type: any) {
    let params: any;
    let templateViewId: any;
    if (type?.type === "view") {

        params = useParams({ from: "/$identifier/_authenticated/view-template/view/$templateViewId" });
        templateViewId = params.templateViewId ? Number(params.templateViewId) : null;

    }
    const navigate = useNavigate()
    const { identifier } = useParams({ strict: false })
    const [analytics, setAnalytics] = useState({
        messages_sent: 0,
        messages_delivered: 0,
        spam_complaints: 0,
    });
    const [templateStatus, setTemplateStatus] = useState();
    const [chartData, setChartData] = useState<any[]>([]);
    const [name, setName] = useState<any[]>([]);


    const [originalData, setOriginalData] = useState<any[]>([]); // keep full data



    const [date, setDate] = React.useState<DateRange | undefined>({
        from: new Date(2025, 0, 1),
        to: new Date(2025, 0, 2),
    })
    const range = {
        from: new Date(date?.from ?? 0),
        to: new Date(date?.to ?? 0)
    };

    const formatDate = (date: Date) => {
        // toISOString gives UTC, so slice the date part
        return date.toISOString().split("T")[0];
    };

    // convert
    const formatted = {
        start_date: formatDate(range.from),
        end_date: formatDate(range.to)
    };
    useEffect(() => {
        getBusinessAnalticsSummary(formatted.start_date, formatted.end_date).then((data: any) => {
            if (data.total_analytics.messages_sent) {
                // setDate(formatted.start_date, formatted.end_date)
            }
        })
    })


    const handleCreateTemplate = async () => {
        try {
            navigate({ to: `/${identifier}/create-template/edit/$templateViewId` })
        } catch (error) {
        }
    };

    useEffect(() => {
        if (templateViewId) {
            getViewTemplateById(templateViewId)
                .then((emp) => {

                    setAnalytics({
                        messages_sent: emp.analytics.messages_sent ?? 0,
                        messages_delivered: emp.analytics.messages_delivered ?? 0,
                        spam_complaints: emp.analytics.spam_complaints ?? 0,
                    });
                    if (emp.template.status) {
                        setTemplateStatus(emp.template.status)
                    }
                    if (emp.chart_data) {
                        const formattedData = emp.chart_data.map((item: any) => ({
                            date: new Date(item.date),
                            month: `${item.month} ${item.day}`,
                            value: item.messages_sent,
                        }));

                        setOriginalData(formattedData);
                        setChartData(formattedData); // default show all
                    }

                    if (emp.date_range) {
                        setDate({
                            from: emp.date_range.start_date ? new Date(emp.date_range.start_date) : undefined,
                            to: emp.date_range.end_date ? new Date(emp.date_range.end_date) : undefined,
                        });
                    }

                    if (emp.template.name) {
                        setName(emp.template.name)
                    }

                })
        }
    }, [templateViewId])

    useEffect(() => {
        if (date?.from && date?.to) {
            const filtered = originalData.filter(
                (d) => d.date >= date.from! && d.date <= date.to!
            );
            setChartData(filtered);
        } else {
            setChartData(originalData);
        }
    }, [date, originalData]);

    const handleBack = () => {
        return window.history.back()
    }

    return (
        <div className="p-2 sm:p-4 lg:p-1 space-y-4 font-funnel">
            {/* Back Button */}
            <div className="mt-2">
                <Button
                    variant="ghost"
                    size="sm"
                    className="bg-[#F9F9FF] hover:bg-[#E4E4FF] text-[#111322]"
                    onClick={handleBack}
                >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Back to Template
                </Button>
            </div>

            {/* Page Title */}
            <h2 className="text-md sm:text-xl lg:text-xl font-semibold">Template Report</h2>
            <div className="w-full border-b bg-white"></div>

            {/* Tabs */}
            <Tabs defaultValue="numbers" className="w-full">
                <TabsList className="w-full bg-white grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 border-b">
                    <TabsTrigger
                        value="numbers"
                        className="flex items-center relative px-3 sm:px-2 py-2 sm:py-1 text-sm sm:text-base text-gray-600
                                    data-[state=active]:text-blue-600 
                                    data-[state=active]:after:content-[''] 
                                    data-[state=active]:after:absolute 
                                    data-[state=active]:after:bottom-0 
                                    data-[state=active]:after:left-0 
                                    data-[state=active]:after:h-[2px] 
                                    data-[state=active]:after:w-full 
                                    data-[state=active]:after:bg-blue-600"
                    >
                        Deliverability
                    </TabsTrigger>
                </TabsList>
            </Tabs>

            {/* Date Picker + Edit Button */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                {/* Left side */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2">
                        <span className="font-medium">{name}</span>
                        <span
                            className={`inline-flex items-center rounded-md text-xs font-medium font-funnel p-2 
                                      ${templateStatus === "APPROVED"
                                    ? "bg-green-100 text-green-900"
                                    : "bg-red-100 text-red-600"}`}
                        >
                            {templateStatus === "APPROVED" && <Check className="mr-1 h-4 w-4" />}{templateStatus}
                        </span>
                    </div>
                    <div>
                        <span>{templateStatus}</span>
                    </div>
                </div>

                {/* Right side */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button
                                id="date"
                                variant="outline"
                                className="justify-start text-left font-normal rounded-xl border bg-blue-50 hover:bg-blue-50 h-auto py-2 w-full sm:w-auto"
                            >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {date?.from ? (
                                    date.to ? (
                                        <>
                                            {format(date.from, "dd/MM/yyyy")}
                                            <span className="mx-1">→</span>
                                            {format(date.to, "dd/MM/yyyy")}
                                            <span className="ml-1 text-blue-600 font-medium">Choose</span>
                                        </>
                                    ) : (
                                        format(date.from, "dd/MM/yyyy")
                                    )
                                ) : (
                                    <span>Pick a date</span>
                                )}
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="range"
                                defaultMonth={date?.from}
                                selected={date}
                                onSelect={setDate}
                                numberOfMonths={2}
                            />
                        </PopoverContent>
                    </Popover>

                    <Button className="flex items-center bg-blue-700 gap-2 w-full sm:w-auto"
                        onClick={handleCreateTemplate}>
                        <span>+</span>Edit Template
                    </Button>
                </div>
            </div>

            {/* Metrics + Chart */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                {/* Left Section (Metrics + Chart) */}
                <div className="flex flex-col h-full">
                    <TooltipProvider>
                        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 sm:grid-cols-2 gap-4 text-left mb-4">
                            {/* Message Sent */}
                            <div className="border rounded-sm p-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold">Message Sent</p>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Info className="h-4 w-4 text-gray-500 cursor-pointer" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Total number of messages sent.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <p className="text-lg font-bold text-blue-500 pt-2">{analytics.messages_sent}</p>
                            </div>

                            {/* Message Delivered */}
                            <div className="border rounded-sm p-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold">Message Delivered</p>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Info className="h-4 w-4 text-gray-500 cursor-pointer" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Messages that were successfully delivered.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <p className="text-lg font-bold text-blue-500 pt-2">{analytics.messages_delivered}</p>
                            </div>

                            {/* Spam Complaints */}
                            <div className="border rounded-sm p-3">
                                <div className="flex items-center justify-between">
                                    <p className="text-sm font-semibold">Spam Complaints</p>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Info className="h-4 w-4 text-gray-500 cursor-pointer" />
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Number of users who marked your message as spam.</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                                <p className="text-lg font-bold text-blue-500 pt-2">{analytics.spam_complaints}</p>
                            </div>
                        </div>
                    </TooltipProvider>

                    <Card className="flex-1">
                        <CardContent>
                            <ResponsiveContainer width="100%" height={250}>
                                <LineChart data={chartData}>
                                    <XAxis dataKey="month" />
                                    <YAxis />
                                    <Tooltip />
                                    <Line
                                        type="monotone"
                                        dataKey="value"
                                        stroke="#f59e0b"
                                        strokeWidth={2}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Section (Message Preview) */}
                <Card className="flex flex-col h-full bg-gradient-to-br from-indigo-50 via-white to-blue-50 border border-indigo-100 shadow-lg rounded-3xl">
                    <CardContent className="flex-1 flex items-start p-5">
                        <div className="w-full">
                            {/* Message Bubble */}
                            <div className="bg-blue-400 text-white rounded-2xl px-5 py-3 shadow-md relative">
                                <p className="font-medium">Hi 👋</p>
                                <p className="text-sm mt-1 opacity-90">
                                    I hope you are well. This is a beautiful chat preview designed just for you!
                                </p>
                                {/* Time */}
                                <p className="text-xs opacity-70 text-right mt-2">16:13</p>

                                {/* Tail for bubble */}
                                <div className="absolute -bottom-2 left-4 w-0 h-0 border-t-[10px] border-r-[10px] border-t-blue-400 border-r-transparent"></div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    )
}
