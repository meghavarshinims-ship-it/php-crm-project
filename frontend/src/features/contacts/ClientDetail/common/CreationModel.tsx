import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea";
import { useState } from "react";
import profileIcon from "@/assets/CreationProfileIcon.svg"
import calendar from "@/assets/appointmentSelectCalendar.svg"
import timer from "@/assets/timer.svg"

const EmailModel = () => {
    const [ccToggle, setCcToggle] = useState(false);
    const [bccToggle, setBccToggle] = useState(false);
    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm bg-gray-100 p-2 rounded-lg">New Message</p>
            <div className="relative">
                <Input type="email" placeholder="To" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" />
                <p className="absolute top-2 right-12 text-muted-foreground cursor-pointer hover:text-gray-200" onClick={() => setCcToggle(!ccToggle)}>Cc</p>
                <p className="absolute top-2 right-2 text-muted-foreground cursor-pointer hover:text-gray-200" onClick={() => setBccToggle(!bccToggle)}>Bcc</p>
            </div>
            {ccToggle && <Input type="email" placeholder="Cc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" />}
            {bccToggle && <Input type="email" placeholder="Bcc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" />}
            <Input placeholder="Subject" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" />
            <Textarea
                placeholder="Body Text"
                className="resize-none border-none shadow-none h-32"
            />

            {/* Here add the toolbar section for editing text. */}
            <div className="flex justify-end">
                <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-10">Send</Button>
            </div>
        </div>
    )
}

const NotesModel = () => {
    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm rounded-lg">Note</p>
            <Textarea
                placeholder="Enter Description"
                className="resize-none h-32"
            />
            {/* Here add the toolbar section for editing text. */}
            <div className="flex justify-end">
                <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-10">Add Note</Button>
            </div>
        </div>
    )
}

const TaskModel = () => {
    return (
        <div className="p-4 flex flex-col gap-4">
            <div>
                <p className="font-semibold text-sm rounded-lg">Title</p>
                <Input placeholder="Enter Title..." />
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Description</p>
                <Textarea
                    placeholder="Enter Description"
                    className="resize-none h-32"
                />
            </div>
            {/* Here add the toolbar section for editing text. */}
            <div className="flex justify-between items-center">
                <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                        <img src={profileIcon} alt="" className="h-4 w-4" />
                        <p className="font-semibold">Jerry Helfer</p>
                    </div>
                    <div className="border-x-2 border-y-0 px-3 h-6 flex items-center">
                        <img src={calendar} alt="" className="h-4 w-4" />
                    </div>
                    <img src={timer} alt="" className="h-4 w-4" />
                </div>
                <Button className="bg-[#5D5BD4] text-white flex items-center gap-2 px-10">Add Task</Button>
            </div>
        </div>
    )
}

const CreationModel = ({ mode }: any) => {
    return (
        <Card>
            {mode === "email" && <EmailModel />}
            {mode === "notes" && <NotesModel />}
            {mode === "task" && <TaskModel />}
        </Card>
    )
}

export default CreationModel