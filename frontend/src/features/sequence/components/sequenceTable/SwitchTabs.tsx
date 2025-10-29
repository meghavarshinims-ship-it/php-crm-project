import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState } from "react";
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronDown, X } from "lucide-react";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuLabel,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import * as Dialog from "@radix-ui/react-dialog";
import DownArrow from '@/assets/Employee/chevron-down.svg'
import DownArrowBlack from '@/assets/Employee/chevron-down-black.svg'
import { Switch } from "@radix-ui/react-switch";

export default function SwitchTabs() {
    const [activeTab, setActiveTab] = useState("overview");
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [activeField, setActiveField] = useState<"cc" | "bcc" | null>(null);


    return (
        <div className="space-y-6 rounded-md bg-white">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                <TabsList className="grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-12 shadow-none py-0 rounded-none px-0">
                    <TabsTrigger value="overview" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                        Overview
                    </TabsTrigger>

                    <TabsTrigger value="settings" className="relative pb-2 text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6">
                        Settings
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview" className="flex justify-center mt-5">
                    <div className="w-2/3 relative flex flex-col items-center">
                        {/* Vertical line */}
                        <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-px bg-gray-300"></div>

                        {/* Sequence Title */}
                        <div className="bg-white z-10 w-full mb-4">
                            <Label
                                className="block text-sm font-medium mb-1 font-funnel"
                                htmlFor="seqTitle"
                            >
                                Sequence Title
                            </Label>
                            <Input
                                type="text"
                                id="seqTitle"
                                placeholder="Enter sequence title"
                                className="w-full"
                            />
                        </div>

                        {/* Add Button (above) */}
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 mb-4 hover:bg-gray-200"
                        >
                            <span className="text-lg font-semibold text-gray-600">+</span>
                        </button>

                        {/* Execution Time */}
                        <div className="bg-[#eee] border rounded-md px-4 py-3 flex justify-end items-center w-full mb-3 z-10">
                            <div className="flex items-center gap-2">
                                <span className="text-gray-700 text-sm font-medium">
                                    Execution Time
                                </span>
                                <Select>
                                    <SelectTrigger
                                        className="w-[85px] [&>svg]:hidden shadow-none bg-white text-black border-white hover:bg-white 
                                             focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2"
                                    >
                                        <SelectValue placeholder="Time" className="text-white" />
                                        <img src={DownArrowBlack} alt='downArrow' />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="1">06:00</SelectItem>
                                            <SelectItem value="2">07:00</SelectItem>
                                            <SelectItem value="3">08:00</SelectItem>
                                            <SelectItem value="4">09:00</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        {/* Stage Card */}
                        <Card className="border border-blue-500 rounded-md shadow-sm w-full z-10 gap-0 p-0">
                            <div className="flex justify-between items-center bg-blue-600 text-white px-4 py-2 rounded-t-md">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">Stage 1: Auto Email</span>
                                </div>
                                <Select>
                                    <SelectTrigger
                                        className="w-[90px] [&>svg]:hidden shadow-none bg-blue-600 text-white border-blue-600 hover:bg-blue-700 
                   focus:ring-0 focus:outline-none focus:border-blue-600 flex items-center justify-between pr-2 data-[placeholder]:text-white"
                                    >
                                        <SelectValue placeholder="Action" className="text-white" />

                                        <img src={DownArrow} alt='downArrow' />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="moveToTop">Move to top</SelectItem>
                                            <SelectItem value="moveToBottom">Move to mottom</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="p-4 bg-white text-gray-700 rounded-b-md">
                                <p>New Title</p>
                            </div>
                        </Card>

                        {/* Add Button (below card) */}
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 mt-4 hover:bg-gray-200"
                        >
                            <span className="text-lg font-semibold text-gray-600">+</span>
                        </button>

                        {/* Second Example Stage */}
                        <div className="bg-[#eee] border rounded-md px-4 py-3 flex justify-between items-center w-full mt-4 mb-3 z-10">
                            <div className="flex items-center gap-2">
                                <span className="text-gray-700 text-sm font-medium">
                                    Wait for
                                </span>
                                <Select defaultValue="1">
                                    <SelectTrigger
                                        className="w-[auto] [&>svg]:hidden shadow-none bg-white text-black border-white hover:bg-white 
                                            focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2"
                                    >
                                        <SelectValue placeholder="Days" className="text-white" />
                                        <img src={DownArrowBlack} alt='downArrow' />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="1">1</SelectItem>
                                            <SelectItem value="2">2</SelectItem>
                                            <SelectItem value="3">3</SelectItem>
                                            <SelectItem value="4">4</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <Select>
                                    <SelectTrigger
                                        className="w-[auto] [&>svg]:hidden shadow-none bg-white text-black border-white hover:bg-white 
                                            focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2"
                                    >
                                        <SelectValue placeholder="Days" className="text-white" />
                                        <img src={DownArrowBlack} alt='downArrow' />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="days">Days</SelectItem>
                                            <SelectItem value="week">Week</SelectItem>
                                            <SelectItem value="month">Month</SelectItem>
                                            <SelectItem value="year">Year</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="flex items-center gap-2">
                                <span className="text-gray-700 text-sm font-medium">
                                    Execution Time
                                </span>
                                <Select>
                                    <SelectTrigger
                                        className="w-[100px] [&>svg]:hidden shadow-none bg-white text-black border-white hover:bg-white 
                                             focus:ring-0 focus:outline-none focus:border-white flex items-center justify-between pr-2"
                                    >
                                        <SelectValue placeholder="Action" className="text-white" />
                                        <img src={DownArrowBlack} alt='downArrow' />
                                    </SelectTrigger>

                                    <SelectContent>
                                        <SelectGroup>
                                            <SelectItem value="1">1</SelectItem>
                                            <SelectItem value="2">2</SelectItem>
                                            <SelectItem value="3">3</SelectItem>
                                            <SelectItem value="4">4</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>

                        <Card className="border border-blue-500 p-0 rounded-md shadow-sm w-full z-10 gap-0">
                            <div className="flex justify-between items-center bg-blue-600 text-white px-4 py-2 rounded-t-md">
                                <div className="flex items-center gap-2">
                                    <span className="text-sm font-medium">Stage 2: Auto Email</span>
                                </div>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="outline" className="text-white hover:text-white bg-blue-600 outline-0 border-blue-600 shadow-none hover:bg-blue-700 flex items-center gap-1">
                                            Action
                                            <ChevronDown className="w-4 h-4" />
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-56" align="start">
                                        <DropdownMenuLabel>My Account</DropdownMenuLabel>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            </div>

                            <div className="p-4 bg-white text-gray-700 rounded-b-md">
                                <p>New Title</p>
                            </div>
                        </Card>

                        {/* Final Add Button */}
                        <button
                            onClick={() => setDrawerOpen(true)}
                            className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 mt-4 hover:bg-gray-200"
                        >
                            <span className="text-lg font-semibold text-gray-600">+</span>
                        </button>
                    </div>
                </TabsContent>

                <TabsContent value="settings">
                    <div className="flex flex-col gap-10 p-6">
                        {/* CONTACT SECTION */}
                        <section className="flex flex-col gap-6">
                            <h2 className="text-lg font-semibold text-gray-800">Contact</h2>

                            {/* Allow Re-entry */}
                            <div className="flex items-start gap-3">
                                <Switch id="allow-reentry" defaultChecked />
                                <div>
                                    <Label htmlFor="allow-reentry" className="text-sm font-medium text-gray-800">
                                        Allow re-entry
                                    </Label>
                                    <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                                        Allows a Contact to re-enter once it has left this workflow. If the Contact attempts to re-enter while it
                                        is still enrolled, it will be skipped. Also, if this workflow has appointment or invoice-based triggers,
                                        it will allow Contact to re-enter even if the “Allow re-entry” setting is disabled.{" "}
                                        <a href="#" className="text-blue-600 hover:underline">
                                            Learn More
                                        </a>
                                    </p>
                                </div>
                            </div>

                            {/* Allow Multiple Opportunities */}
                            <div className="flex items-start gap-3">
                                <Switch id="allow-multiple" defaultChecked />
                                <div>
                                    <Label htmlFor="allow-multiple" className="text-sm font-medium text-gray-800">
                                        Allow multiple Opportunities
                                    </Label>
                                    <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                                        Allows a Contact with multiple Opportunities to enter the workflow as separate executions. Each Opportunity
                                        will have its own distinct execution. Even if “Allow Re-entry” is disabled, multiple Opportunities will
                                        still enter the workflow.{" "}
                                        <a href="#" className="text-blue-600 hover:underline">
                                            Learn More
                                        </a>
                                    </p>
                                </div>
                            </div>

                            {/* Stop on Response */}
                            <div className="flex items-start gap-3">
                                <Switch id="stop-response" />
                                <div>
                                    <Label htmlFor="stop-response" className="text-sm font-medium text-gray-800">
                                        Stop on response
                                    </Label>
                                    <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                                        Ends workflow for a Contact if the Contact responds to a message that is sent from this workflow.{" "}
                                        <a href="#" className="text-blue-600 hover:underline">
                                            Learn More
                                        </a>
                                    </p>
                                </div>
                            </div>
                        </section>

                        {/* COMMUNICATION SECTION */}
                        <section className="flex flex-col gap-6">
                            <h2 className="text-lg font-semibold text-gray-800">Communication</h2>

                            {/* Timezone */}
                            <div>
                                <Label className="text-sm font-medium text-gray-800 block mb-1">Timezone</Label>
                                <Select defaultValue="account">
                                    <SelectTrigger className="w-[260px] bg-white border-gray-300">
                                        <SelectValue placeholder="Account Timezone" />
                                    </SelectTrigger>
                                    <SelectContent className="z-[2000]">
                                        <SelectGroup>
                                            <SelectItem value="account">Account Timezone</SelectItem>
                                            <SelectItem value="est">Eastern Time (EST)</SelectItem>
                                            <SelectItem value="pst">Pacific Time (PST)</SelectItem>
                                            <SelectItem value="gmt">GMT</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-gray-600 mt-1">
                                    Wait steps and Time window executions will proceed based on this timezone.{" "}
                                    <a href="#" className="text-blue-600 hover:underline">
                                        Learn More
                                    </a>
                                </p>
                            </div>

                            {/* Time Window */}
                            <div>
                                <Label className="text-sm font-medium text-gray-800 block mb-2">Time Window</Label>
                                <div className="flex items-center gap-2">
                                    <Switch id="specific-time" />
                                    <Label htmlFor="specific-time" className="text-sm text-gray-700">
                                        Specific Time
                                    </Label>
                                </div>
                                <p className="text-sm text-gray-600 mt-1">
                                    Restrict actions from being sent outside the window you define.{" "}
                                    <a href="#" className="text-blue-600 hover:underline">
                                        Learn More
                                    </a>
                                </p>
                            </div>

                            {/* Sender Details */}
                            <div>
                                <Label className="text-sm font-medium text-gray-800 block mb-2">Sender Details</Label>
                                <div className="flex items-center gap-3 mb-2">
                                    <Input
                                        placeholder="From Name"
                                        className="w-[240px] border-gray-300 text-sm"
                                    />
                                    <Input
                                        placeholder="From Email"
                                        className="w-[240px] border-gray-300 text-sm"
                                    />
                                </div>
                                <p className="text-sm text-gray-600">
                                    You can set a default “From name” and “From email” for emails. You can also override this within your Email actions.{" "}
                                    <a href="#" className="text-blue-600 hover:underline">
                                        Learn More
                                    </a>
                                </p>
                            </div>

                            {/* From Number */}
                            <div>
                                <Label className="text-sm font-medium text-gray-800 block mb-1">From Number</Label>
                                <Select>
                                    <SelectTrigger className="w-[260px] bg-white border-gray-300">
                                        <SelectValue placeholder="Select From Number" />
                                    </SelectTrigger>
                                    <SelectContent className="z-[2000]">
                                        <SelectGroup>
                                            <SelectItem value="num1">+1 (555) 555-1234</SelectItem>
                                            <SelectItem value="num2">+44 20 7946 0958</SelectItem>
                                        </SelectGroup>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-gray-600 mt-1">
                                    You can set a default “From Number” for SMS by selecting a number from the dropdown.
                                </p>
                            </div>

                            {/* Conversations */}
                            <div className="flex items-start gap-3">
                                <Switch id="mark-read" />
                                <div>
                                    <Label htmlFor="mark-read" className="text-sm font-medium text-gray-800">
                                        Mark as read
                                    </Label>
                                    <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                                        Toggle this on if you want conversations that this workflow will interact with to be marked as read.{" "}
                                        <a href="#" className="text-blue-600 hover:underline">
                                            Learn More
                                        </a>
                                    </p>
                                </div>
                            </div>
                        </section>
                    </div>
                </TabsContent>
            </Tabs>







            {/* Drawer Component */}
            <Dialog.Root open={drawerOpen} onOpenChange={setDrawerOpen}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-111 bg-black/30 backdrop-blur-sm" />
                    <Dialog.Content
                        className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-xl border-l border-gray-200 p-6 animate-slideIn z-100000000"
                    >
                        <div className="flex justify-between items-center mb-4">
                            <div>
                                <Dialog.Title className="text-lg font-semibold leading-none">Email</Dialog.Title>
                                <Dialog.Description className="text-sm text-gray-500 mb-0">
                                    Send an email to the contact
                                </Dialog.Description>
                            </div>
                            <button
                                onClick={() => setDrawerOpen(false)}
                                className="p-1 rounded-full hover:bg-gray-100"
                            >
                                <X className="w-5 h-5 text-gray-500" />
                            </button>
                        </div>

                        <form>
                            <div className="flex-1 flex gap-5 flex-col overflow-y-auto pr-2 max-h-[calc(100vh-170px)]">
                                {/* Action Name */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">
                                        Action Name <span className="text-red-500">*</span>
                                    </Label>
                                    <Input type="text" placeholder="Thank You Email!" className="w-full" />
                                </div>

                                {/* From Name */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">From Name</Label>
                                    <Input type="text" placeholder="From Name" className="w-full" />
                                    <p className="text-xs text-gray-500 mt-1">
                                        If “From Name” and “From Email” fields are empty then Email will be sent using Default Values.
                                    </p>
                                </div>

                                {/* From Email */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">From Email</Label>
                                    <Input type="email" placeholder="From Email" className="w-full" />
                                </div>

                                {/* CC / BCC Buttons */}
                                <div className="flex gap-2">
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            setActiveField(activeField === "cc" ? null : "cc")
                                        }
                                        className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "cc" ? "bg-gray-200" : "bg-white"
                                            }`}
                                    >
                                        Cc
                                    </Button>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        onClick={() =>
                                            setActiveField(activeField === "bcc" ? null : "bcc")
                                        }
                                        className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${activeField === "bcc" ? "bg-gray-200" : "bg-white"
                                            }`}
                                    >
                                        Bcc
                                    </Button>
                                </div>

                                {/* Conditional CC/BCC */}
                                {activeField === "cc" && (
                                    <div className="transition-all">
                                        <Label className="text-sm font-medium mb-1 block">Cc</Label>
                                        <Input
                                            type="email"
                                            placeholder="Enter Cc emails (comma separated)"
                                            className="w-full"
                                        />
                                    </div>
                                )}

                                {activeField === "bcc" && (
                                    <div className="transition-all">
                                        <Label className="text-sm font-medium mb-1 block">Bcc</Label>
                                        <Input
                                            type="email"
                                            placeholder="Enter Bcc emails (comma separated)"
                                            className="w-full"
                                        />
                                    </div>
                                )}

                                {/* Subject */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">
                                        Subject <span className="text-red-500">*</span>
                                    </Label>
                                    <Input type="text" placeholder="Thank You!" className="w-full" />
                                    <p className="text-xs text-gray-500 mt-1">
                                        Subject line is mandatory in email action. If empty, the subject of the template will be used.
                                    </p>
                                </div>

                                {/* Templates */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">Templates</Label>
                                    <Select>
                                        <SelectTrigger className="w-full bg-white border-gray-300 z-111111">
                                            <SelectValue placeholder="Select Template" />
                                        </SelectTrigger>
                                        <SelectContent className="z-111111111">
                                            <SelectGroup>
                                                <SelectItem value="thankyou">Thank You Email</SelectItem>
                                                <SelectItem value="welcome">Welcome Email</SelectItem>
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                </div>

                                {/* Template Preview */}
                                <div className="border rounded-md p-4 bg-gray-50">
                                    <img
                                        src="https://i.ibb.co/fQvJvCJ/email-template-preview.png"
                                        alt="Template Preview"
                                        className="rounded-md border mb-2"
                                    />
                                    <div className="text-xs text-gray-600">
                                        <p>Created On: <span className="font-medium">November 26, 2024 11:09 PM</span></p>
                                        <p>Updated On: <span className="font-medium">November 26, 2024 11:36 PM</span></p>
                                    </div>
                                </div>

                                {/* Sync checkbox */}
                                <div className="flex items-start gap-2">
                                    <input type="checkbox" id="sync-edits" className="mt-1 accent-blue-600" />
                                    <Label htmlFor="sync-edits" className="text-sm text-gray-700 leading-tight">
                                        <span className="font-medium">Sync Edits to Template</span><br />
                                        <span className="text-xs text-gray-500">
                                            Any changes made here will sync with the linked template.
                                        </span>
                                    </Label>
                                </div>

                                {/* Linked Template */}
                                <div>
                                    <Label className="text-sm font-medium mb-1 block">Linked Template</Label>
                                    <div className="bg-blue-50 border border-blue-200 rounded-md p-2 text-sm text-blue-600 cursor-pointer hover:underline">
                                        Thank You Email
                                    </div>
                                </div>

                                {/* Add attachments */}
                                <div className="border-t pt-3">
                                    <Label className="text-sm font-medium mb-2 block">Add Attachments</Label>
                                    <input
                                        type="file"
                                        multiple
                                        className="w-full border border-gray-300 text-sm rounded-md cursor-pointer px-3 py-2 file:mr-3 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-medium file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
                                    />
                                </div>

                                {/* Test Email */}
                                <div className="flex flex-col gap-2">
                                    <Label className="text-sm font-medium mb-1 block">
                                        Test Emails <span className="text-red-500">*</span>
                                    </Label>
                                    <div className="flex gap-2">
                                        <Input type="text" placeholder="Enter test email" className="w-full" />
                                        <Button className="bg-blue-600 text-white hover:bg-blue-700">Send Test Mail</Button>
                                    </div>
                                </div>
                            </div>

                            {/* Footer */}
                            <div className="flex justify-between pt-4 border-t mt-2">
                                <Button variant="destructive" className="bg-red-500 hover:bg-red-600 text-white">
                                    Delete
                                </Button>
                                <div className="flex gap-2">
                                    <Button variant="outline" onClick={() => setDrawerOpen(false)}>
                                        Cancel
                                    </Button>
                                    <Button className="bg-blue-600 text-white hover:bg-blue-700">Save Action</Button>
                                </div>
                            </div>
                        </form>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </div >
    );
}
