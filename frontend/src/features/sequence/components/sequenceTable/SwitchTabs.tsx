// src/components/SwitchTabs.tsx
import { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AddTrigger from "./AddTrigger";
import AddSequence from "./addSequence";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import './sequence.css'
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { createTemplete, getSequenceById, sendSequence, sequenceSteps, updateEmailSequenceStep, updateEmailTable } from "@/api/sequenceApi";
import { toast } from "@/lib/toast-utils";
import { Switch } from "@/components/ui/switch";
import { Toggle } from "@/components/ui/toggle";
import { Check, ChevronDown, Clock } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import React from "react";

interface SequenceFormData {
    actionName: string;
    subject: string;
}

interface Sequence {
    id: number;
    title: string;
    type?: string;
    subject?: string;
    order: number;
    waitDuration?: string;
    waitUnit?: string;
    executionTime?: string;
    actionName?: string;
    fromName?: string;
    fromEmail?: string;
    cc?: string;
    bcc?: string;
    template?: string;
    customContent?: string;
    testEmail?: string;
    wait_for?: string;
    wait_for_duration?: string | null;
    execution_time?: string | null;
    step_type?: string | null;
    system_type?: string | null;
    content_type?: string | null;
    template_type?: string | null;
    template_id?: number | null;
    sequences_id?: number | null;
    action_name?: string | null;
    from_name?: string | null;
    from_email?: string | null;
    content_tags?: string | null;
    test_email?: string | null;
    step_order?: number;

}

interface Trigger {
    id: number;
    name: string;
    sequences: Sequence[];
}

interface TimePickerProps {
    label?: string;
    value: Date;
    onChange: (value: Date) => void;
}

export function TimePicker({ label, value, onChange }: TimePickerProps) {
    const [selectedTime, setSelectedTime] = React.useState<Date>(value ?? new Date());
    // const [openSequence, setOpenSequence] = useState<{ open: boolean; index: number | null }>({
    //     open: false,
    //     index: null,
    // });

    const handleTimeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const [hours, minutes] = event.target.value.split(":");
        const updatedDate = new Date(selectedTime);
        updatedDate.setHours(Number(hours));
        updatedDate.setMinutes(Number(minutes));
        setSelectedTime(updatedDate);
        onChange(updatedDate);
    };

    return (
        <div className="flex flex-col gap-1">
            {label && (
                <Label className="text-sm font-medium text-gray-700">{label}</Label>
            )}

            <Popover>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="w-[140px] justify-between text-left font-normal"
                    >
                        <span>{format(selectedTime, "hh:mm a")}</span>
                        <Clock className="h-4 w-4 opacity-50" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent className="w-auto p-2" align="start">
                    <input
                        type="time"
                        className="border border-gray-300 rounded-md p-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={format(selectedTime, "HH:mm")}
                        onChange={handleTimeChange}
                    />
                </PopoverContent>
            </Popover>
        </div>
    );
}

export default function SwitchTabs({ sequence }: any) {
    const [activeTab, setActiveTab] = useState("overview");
    const [drawerOpen, setDrawerOpen] = useState(false);
    const [triggerModalOpen, setTriggerModalOpen] = useState(false);
    const [activeTriggerId, setActiveTriggerId] = useState<number | null>(null);
    const [insertPosition, setInsertPosition] = useState<number | null>(null);
    const [editSequence, setEditSequence] = useState<Sequence | null>(null);
    const [triggers, setTriggers] = useState<Trigger[]>([]);
    const [sequenceTitle, setSequenceTitle] = useState<string | null>(null);
    const [allowReentry, setAllowReentry] = useState(true);
    const [allowMultiple, setAllowMultiple] = useState(true);
    const [allowStopResponse, setAllowStopResponse] = useState(true);
    const [allowSpecificTime, setAllowSpecificTime] = useState(true);
    const [allowMarkAsRead, setAllowMarkAsRead] = useState(true);
    const [selectedDays, setSelectedDays] = useState(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
    const [titleError, setTitleError] = useState<string>("");


    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

    const toggleDay = (day: string) => {
        setSelectedDays((prev: string[]) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    };

    const [taskReq, setTaskReq] = useState({
        slot: {
            start_time: new Date(),
            end_time: new Date(),
        },
    });

    useEffect(() => {
        const fetchSequence = async () => {
            if (!sequence?.id) {
                console.warn("⚠️ No sequence ID found, skipping API call...");
                setSequenceTitle(null);
                return;
            }

            try {
                console.log("📡 Fetching sequence from backend...");
                const response = await getSequenceById(sequence.id);
                console.log("✅ Sequence fetched:", response);

                if (response) {
                    // 🧠 Transform backend → frontend structure
                    const mappedTriggers = [
                        {
                            id: response.id,
                            name: response.trigger_event || "Default Trigger",
                            sequences: (response.sequencesstep || []).map((step: any, index: number) => {
                                const formattedExecutionTime = step.execution_time
                                    ? step.execution_time.slice(0, 5)
                                    : "";

                                return {
                                    id: step.id,
                                    order: step.step_order ?? index,
                                    action_name: step.action_name || `Step ${index + 1}`,
                                    type: step.content_type?.toLowerCase() || "email",
                                    fromName: step.from_name || "",
                                    fromEmail: step.from_email || "",
                                    subject: step.subject || "",
                                    cc: step.cc || "",
                                    bcc: step.bcc || "",
                                    template: step.template_type || "",
                                    customContent: step.customContent || null,
                                    testEmail: "",
                                    wait_for: step.wait_for || "",
                                    wait_for_duration: step.wait_for_duration || "",
                                    execution_time: formattedExecutionTime,
                                    step_type: step.step_type || "",
                                    system_type: step.system_type || "",
                                    content_type: step.content_type || "",
                                    template_type: step.template_type || "",
                                    template_id: step.template_id || null,
                                    sequences_id: step.sequences_id || null,
                                    content_tags: step.content_tags || "",
                                    step_order: step.step_order || null,
                                };
                            }),
                        },
                    ];

                    // ✅ Title validation
                    if (!response.name || response.name.trim() === "") {
                        setSequenceTitle("Untitled Workflow");
                        setTitleError("⚠️ Sequence title is missing. Please provide a title.");
                    } else {
                        setSequenceTitle(response.name);
                        setTitleError(""); // clear any previous error
                    }

                    setTriggers(mappedTriggers);
                } else {
                    console.warn("⚠️ Empty API response, using defaults...");
                    setSequenceTitle("Untitled Workflow");
                    setTitleError("⚠️ Sequence title is missing. Please provide a title.");
                }
            } catch (error) {
                console.error("❌ Error fetching sequence:", error);
                setSequenceTitle("Untitled Workflow");
                setTitleError("⚠️ Failed to fetch sequence data.");
            }
        };


        fetchSequence();
    }, [sequence?.id]);









    // ✅ Add Trigger
    const handleAddTrigger = (newTrigger: { name: string }) => {
        setTriggers((prev) => [
            ...prev,
            {
                id: Date.now(),
                name: newTrigger.name,
                sequences: [],
            },
        ]);
    };
    const handleSequenceWaitChange = (
        triggerId: number,
        seqId: number,
        field: "wait_for_duration" | "waitUnit" | "execution_time" | "wait_for",
        value: string
    ) => {

        setTriggers((prev) =>
            prev.map((trigger) => {
                if (trigger.id !== triggerId) return trigger;

                return {
                    ...trigger,
                    sequences: trigger.sequences.map((seq) =>
                        seq.id === seqId ? { ...seq, [field]: value } : seq
                    ),
                };
            })
        );
    };


    // ✅ Open Drawer for Add or Edit
    const handleOpenSequenceDrawer = (
        triggerId: number,
        insertIndex?: number,
        seqToEdit?: Sequence | null
    ) => {
        setActiveTriggerId(triggerId);
        setInsertPosition(typeof insertIndex === "number" ? insertIndex : null);
        setEditSequence(seqToEdit || null);
        setDrawerOpen(true);
    };



    const handleSaveSequence = (
        triggerId: number | null,
        data: SequenceFormData,
        insertIndex?: number,
        editSequenceId?: number | null
    ) => {
        console.log("🔹 handleSaveSequence called with:");
        console.log("triggerId:", triggerId);
        console.log("data:", data);
        console.log("insertIndex:", insertIndex);
        console.log("editSequenceId:", editSequenceId);

        if (!triggerId) return;

        setTriggers((prev): Trigger[] =>
            prev.map((t) => {
                if (t.id !== triggerId) return t;

                // 🛠️ Case 1: Edit existing sequence
                if (editSequenceId) {
                    const updatedSequences = t.sequences.map((seq) =>
                        seq.id === editSequenceId ? { ...seq, ...data } : seq
                    );
                    return { ...t, sequences: updatedSequences };
                }

                // 🆕 Case 2: Add new sequence
                const newSequence: Sequence = {
                    id: 0,
                    order: insertIndex ?? t.sequences.length + 1,
                    step_order: insertIndex ?? t.sequences.length + 1,
                    title: data.actionName || `Stage ${t.sequences.length + 1}`,
                    type: "email", // ✅ default type added
                    ...data,
                };


                const updatedSequences = [...t.sequences];

                if (typeof insertIndex === "number") {
                    // ✅ Insert at a specific index
                    updatedSequences.splice(insertIndex, 0, newSequence);
                } else {
                    // ✅ Add to the end
                    updatedSequences.push(newSequence);
                }

                // 🧩 Optional: Recalculate step_order after insertion
                const resequenced = updatedSequences.map((seq, idx) => ({
                    ...seq,
                    step_order: idx + 1,
                    order: idx + 1,
                }));

                return { ...t, sequences: resequenced };
            })
        );

        // ✅ Reset states
        setDrawerOpen(false);
        setEditSequence(null);
        setInsertPosition(null);
    };




    // ✅ Delete Sequence
    // const handleDeleteSequence = (triggerId: number, seqId: number) => {

    //     setTriggers((prev) =>
    //         prev.map((t) =>
    //             t.id === triggerId
    //                 ? { ...t, sequences: t.sequences.filter((s) => s.id !== seqId) }
    //                 : t
    //         )
    //     );
    // };

    const [actionMenuOpen, setActionMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: any) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                setActionMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);


    return (
        <div className="space-y-6 rounded-md bg-white">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full gap-3">
                <TabsList className="grid w-full h-[49px] grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-12 shadow-none py-0 rounded-none px-0">
                    <TabsTrigger
                        value="overview"
                        className="relative pb-2 h-[40px] text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    >
                        Overview
                    </TabsTrigger>
                    {/* <TabsTrigger
                        value="settings"
                        className="relative pb-2 h-[40px] text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    >
                        Settings
                    </TabsTrigger> */}
                </TabsList>

                {/* -------- OVERVIEW TAB -------- */}
                <TabsContent value="overview" className="bg-image min-h-[calc(100vh-200px)] rounded-xl pt-3">
                    <div>


                        {/* <div className="flex justify-between items-center mb-6">
                            <h2 className="text-sm font-medium">Workflow Builder</h2>
                            <Button
                                onClick={() => setTriggerModalOpen(true)}
                                className="bg-blue-600"
                            >
                                + Add Trigger
                            </Button>
                        </div> */}
                    </div>

                    {/* -------- TRIGGER AND SEQUENCES -------- */}
                    <div className="flex justify-center mt-5 mb-10">
                        <div className="w-2/3 relative flex flex-col items-center">
                            <div className="bg-white z-10 w-full mx-auto mt-3 mb-4">
                                {/* <Label
                                className="block text-sm font-medium mb-1"
                                htmlFor="seqTitle"
                            >
                                Sequence Title<span className="text-red-500">*</span>
                            </Label> */}
                                <Input
                                    type="text"
                                    id="seqTitle"
                                    placeholder="Enter sequence title"
                                    className={`w-full ${titleError ? "border-red-500" : ""}`}
                                    value={sequenceTitle ?? ""}
                                    onChange={(e) => {
                                        setSequenceTitle(e.target.value);
                                        if (titleError && e.target.value.trim()) setTitleError("");
                                    }}
                                />
                                {titleError && (
                                    <p className="text-red-500 text-xs mt-1 absolute">{titleError}</p>
                                )}
                            </div>
                            {triggers.length === 0 ? (
                                <div className="relative w-full">
                                    <div className="text-left w-full text-[#155dfc] z-1 relative border border-dashed border-[#155dfc] bg-[#558aff14] rounded-[10px]">
                                        <Button
                                            onClick={() => setTriggerModalOpen(true)}
                                            className="flex items-center justify-start gap-2 w-full pr-36 bg-[#e7f0ff] text-[#1a73e8] shadow-none hover:bg-[#e4efff] font-medium rounded-lg py-8 transition-all"
                                        >
                                            <span className="text-xl leading-none bg-[#d5e6ff] p-2 rounded-[6px]">＋</span>
                                            Add New Trigger
                                        </Button>
                                        {/* <div className="text-sm mt-3">No triggers added yet.</div> */}
                                    </div>
                                    <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-px bg-gray-300"></div>
                                    <div className="w-full flex justify-center mt-8">
                                        <button className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 hover:bg-gray-200">
                                            <span className="text-sm font-semibold text-gray-600 px-1">End</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                triggers.map((trigger) => (
                                    <div key={trigger.id} className="w-full mb-10">
                                        {/* Trigger header */}
                                        <div className="border rounded-lg px-5 py-4 bg-white shadow-sm">
                                            <h3 className="text-center font-semibold text-blue-600 mb-0 leading-none">
                                                {trigger.name}
                                            </h3>
                                            {/* <p className="text-sm text-gray-600 mb-0">
                                                {trigger.type.replace(/([A-Z])/g, " $1")}
                                            </p> */}
                                        </div>

                                        {/* Sequences under Trigger */}
                                        {/* Sequences under Trigger */}
                                        <div className="relative flex flex-col items-center mx-auto w-full">
                                            {/* Vertical line */}
                                            <div className="absolute top-0 bottom-0 left-1/2 transform -translate-x-1/2 w-px bg-gray-300"></div>

                                            {/* Add button before first sequence */}
                                            {triggers.map((trigger, index) => (
                                                <div key={trigger.id} className="trigger-container">
                                                    {/* Other trigger UI here */}

                                                    <div className="w-full flex justify-center mb-5 mt-5">
                                                        <button
                                                            onClick={() => handleOpenSequenceDrawer(trigger.id, index, null)} // ✅ index is in scope
                                                            className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 hover:bg-gray-200"
                                                        >
                                                            <span className="text-lg font-semibold text-gray-600">+</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}


                                            {trigger.sequences.map((seq, index) => (
                                                <div key={seq.id} className="flex flex-col items-center w-full">
                                                    {/* WAIT STEP (below each sequence) */}
                                                    <div className="bg-[#eee] shadow-sm border rounded-md px-4 py-3 flex justify-between items-center w-full mt-0 mb-3 z-10">
                                                        {/* LEFT SIDE — Wait for X Days/Hours/etc */}
                                                        <div className="flex items-center gap-2">
                                                            <span className="text-gray-700 text-sm font-medium">Wait for</span>

                                                            {/* Wait Duration */}
                                                            <input
                                                                type="text"
                                                                inputMode="numeric" // ✅ shows numeric keypad on mobile
                                                                pattern="[0-9]*"    // ✅ only digits allowed
                                                                value={seq.wait_for_duration ?? "1"}
                                                                onChange={(e) => {
                                                                    const val = e.target.value;
                                                                    if (/^\d*$/.test(val)) { // ✅ only allow numbers 0-9
                                                                        handleSequenceWaitChange(
                                                                            trigger.id,
                                                                            seq.id,
                                                                            "wait_for_duration",
                                                                            val
                                                                        );
                                                                    }
                                                                }}
                                                                placeholder="duration"
                                                                className="w-[100px] bg-white border border-gray-300 rounded-md px-2 py-1 text-black 
    focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                            />


                                                            {/* Wait Unit */}
                                                            <Select
                                                                value={seq.wait_for || "Days"}
                                                                onValueChange={(val) =>
                                                                    handleSequenceWaitChange(trigger.id, seq.id, "wait_for", val)
                                                                }
                                                            >
                                                                <SelectTrigger className="w-[auto] shadow-none bg-white text-black border-gray-300 !h-[35px] hover:bg-white focus:ring-0 focus:outline-none flex items-center justify-between pr-2">
                                                                    <SelectValue placeholder="Days" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectGroup>
                                                                        <SelectItem value="Minutes">Minutes</SelectItem>
                                                                        <SelectItem value="Hours">Hours</SelectItem>
                                                                        <SelectItem value="Days">Days</SelectItem>
                                                                        <SelectItem value="Scheduled Days">Scheduled Days</SelectItem>
                                                                    </SelectGroup>
                                                                </SelectContent>
                                                            </Select>
                                                        </div>

                                                        {/* RIGHT SIDE — Execution Time */}
                                                        {(seq.wait_for === "Days" || seq.wait_for === "Scheduled Days") && (
                                                            <div className="flex items-center gap-2">
                                                                <span className="text-gray-700 text-sm font-medium">Execution Time</span>
                                                                <Select
                                                                    value={seq.execution_time || ""}
                                                                    onValueChange={(val) =>
                                                                        handleSequenceWaitChange(trigger.id, seq.id, "execution_time", val)
                                                                    }
                                                                >
                                                                    <SelectTrigger className="w-[auto] shadow-none bg-white text-black border-white hover:bg-white focus:ring-0 focus:outline-none flex items-center justify-between pr-2">
                                                                        <SelectValue placeholder="Time" />
                                                                    </SelectTrigger>
                                                                    <SelectContent className="max-h-[200px] overflow-y-auto">
                                                                        <SelectGroup>
                                                                            {Array.from({ length: 96 }).map((_, i) => {
                                                                                const totalMinutes = i * 15;
                                                                                const hours = Math.floor(totalMinutes / 60);
                                                                                const minutes = totalMinutes % 60;
                                                                                const time = `${hours.toString().padStart(2, "0")}:${minutes
                                                                                    .toString()
                                                                                    .padStart(2, "0")}`;
                                                                                return (
                                                                                    <SelectItem key={time} value={time}>
                                                                                        {time}
                                                                                    </SelectItem>
                                                                                );
                                                                            })}
                                                                        </SelectGroup>
                                                                    </SelectContent>
                                                                </Select>
                                                            </div>
                                                        )}

                                                    </div>

                                                    {/* SEQUENCE CARD */}
                                                    <Card className="w-full border border-blue-500 mb-2 z-10 gap-0 p-0 rounded-md">
                                                        <div className="flex justify-between items-center bg-blue-600 text-white pl-4 pr-2 py-2 rounded-t-md">
                                                            <span className="text-sm font-medium">
                                                                {seq.action_name}: {seq.type}
                                                            </span>

                                                            {/* Action Select */}
                                                            {/* <Select
                                                                onValueChange={(value) => {
                                                                    if (value === "edit")
                                                                        handleOpenSequenceDrawer(trigger.id, index, seq);
                                                                    else if (value === "delete")
                                                                        handleDeleteSequence(trigger.id, seq.id);
                                                                }}
                                                            >
                                                                <SelectTrigger className="w-[auto] shadow-none bg-blue-600 text-white border-blue-600 hover:bg-blue-700 focus:ring-0 focus:outline-none focus:border-blue-600 flex items-center justify-between pr-2 data-[placeholder]:text-white [&>svg]:stroke-white">
                                                                    <SelectValue placeholder="Action" className="text-white" />
                                                                </SelectTrigger>
                                                                <SelectContent>
                                                                    <SelectGroup>
                                                                        <SelectItem value="edit">Edit</SelectItem>
                                                                        <SelectItem value="delete">Delete</SelectItem>
                                                                    </SelectGroup>
                                                                </SelectContent>
                                                            </Select> */}

                                                            <div className="relative" ref={menuRef}>
                                                                <button
                                                                    onClick={() => setActionMenuOpen((prev) => !prev)}
                                                                    className="flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-md px-2 py-2 text-sm transition-colors shadow-none border border-blue-600"
                                                                >
                                                                    Action
                                                                    <ChevronDown className="w-4 h-4" />
                                                                </button>

                                                                {actionMenuOpen && (
                                                                    <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white rounded-lg border border-gray-200 w-32 py-1">
                                                                        <div
                                                                            className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50 transition"
                                                                            onClick={() => {
                                                                                handleOpenSequenceDrawer(trigger.id, index, seq);
                                                                                setActionMenuOpen(false);
                                                                            }}
                                                                        >
                                                                            Edit
                                                                        </div>
                                                                        {/* <div
                                                                            className="px-4 py-2 text-sm text-red-600 cursor-pointer hover:bg-red-50 transition"
                                                                            onClick={() => {
                                                                                handleDeleteSequence(trigger.id, seq.id);
                                                                                setActionMenuOpen(false);
                                                                            }}
                                                                        >
                                                                            Delete
                                                                        </div> */}
                                                                    </div>
                                                                )}
                                                            </div>

                                                        </div>

                                                        <div className="p-4 bg-white text-gray-700 rounded-b-md">
                                                            <p className="text-sm">
                                                                <strong>Subject:</strong> {seq.subject || "No subject"}
                                                            </p>
                                                        </div>
                                                    </Card>

                                                    {/* Add button between sequences */}
                                                    <div className="w-full flex justify-center mb-5 mt-4">
                                                        <button
                                                            onClick={() => handleOpenSequenceDrawer(trigger.id, index + 1)}
                                                            className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 hover:bg-gray-200"
                                                        >
                                                            <span className="text-lg font-semibold text-gray-600">+</span>
                                                        </button>
                                                    </div>
                                                </div>
                                            ))}

                                            {/* Append End button */}
                                            <div className="w-full flex justify-center mt-4">
                                                <button className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 hover:bg-gray-200">
                                                    <span className="text-sm font-semibold text-gray-600 px-1">End</span>
                                                </button>
                                            </div>
                                        </div>

                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="text-right fixed right-[30px] bottom-[24px]">
                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md ms-auto"
                            onClick={async () => {
                                if (!sequenceTitle || !sequenceTitle.trim()) {
                                    setTitleError("Sequence title is required");
                                    return;
                                } else {
                                    setTitleError("");
                                }
                                try {
                                    const defaultSequenceData = {
                                        name: null,
                                        status: "active",
                                        trigger_event: "lead contacted",
                                        total_enrolled: 0,
                                        active_enrolled: 0,
                                        emails_delivered: 0,
                                        emails_opened: 0,
                                        emails_clicked: 0,
                                        emails_replied: 0,
                                        emails_bounced: 0,

                                        allow_reentry: false,
                                        allow_multiple_opportunities: false,
                                        stop_on_response: false,

                                        timezone_id: 1,
                                        specific_time: false,
                                        start_time: "09:00",
                                        end_time: "18:00",

                                        include_sunday: false,
                                        include_monday: true,
                                        include_tuesday: true,
                                        include_wednesday: true,
                                        include_thursday: true,
                                        include_friday: true,
                                        include_saturday: false,

                                        from_name: null,
                                        from_email: null,
                                        from_number: null,
                                        mark_as_read: false,
                                    };

                                    const finalData = {
                                        ...defaultSequenceData,
                                        name: sequenceTitle,
                                        trigger_event: triggers[0].name,
                                    };

                                    console.log("🧩 Final JSON Payload (Sequence):", finalData);

                                    let response;

                                    // ✅ STEP 1: Update or Create Main Sequence
                                    if (sequence?.id) {
                                        console.log("🛠 Updating existing sequence...");
                                        await updateEmailTable(sequence.id, finalData);
                                        response = { id: sequence.id };
                                    } else {
                                        console.log("🆕 Creating new sequence...");
                                        response = await sendSequence(finalData);
                                    }

                                    // ✅ STEP 2: Prepare all steps
                                    const allSequences = triggers.flatMap((trigger) => trigger.sequences);

                                    const updatedSequences = allSequences.map((seq) => {
                                        const formattedSeq = {
                                            id: seq.id ?? null, // ✅ keep id for update case
                                            system_type: seq.system_type || "Automated",
                                            content_type: seq.content_type || "Email",
                                            template_type: seq.template_type || "New Template",
                                            template_id: seq.template_id ?? null,
                                            sequences_id: response.id,
                                            action_name: seq.action_name || seq.action_name || null,
                                            from_name: seq.fromName || seq.from_name || null,
                                            from_email: seq.fromEmail || seq.from_email || null,
                                            cc: seq.cc || null,
                                            bcc: seq.bcc || null,
                                            subject: seq.subject || null,
                                            content_tags: seq.content_tags || "{first_name}, {company_name}, {email}",
                                            step_type: seq.step_type || null,
                                            wait_for: seq.wait_for || "days",
                                            wait_for_duration: seq.wait_for_duration || 1,
                                            execution_time: seq.execution_time || null,
                                            customContent: seq.customContent || "",
                                            step_order: seq.step_order || null
                                        };

                                        // sanitize empty strings → null
                                        (Object.keys(formattedSeq) as Array<keyof typeof formattedSeq>).forEach((key) => {
                                            const value = formattedSeq[key];
                                            if (value === "") {
                                                (formattedSeq as Record<string, unknown>)[key as string] = null;
                                            }
                                        });

                                        return formattedSeq;
                                    });


                                    // ✅ STEP 3: Ensure templates exist
                                    const enrichedSequences = await Promise.all(
                                        updatedSequences.map(async (seq) => {
                                            if (!seq.template_id) {
                                                try {
                                                    const newTemplatePayload = {
                                                        template_name: seq.action_name,
                                                        subject: seq.subject || "No Subject",
                                                        content: seq.customContent || "",
                                                        folder: "Public Template",
                                                    };

                                                    const newTemplate = await createTemplete(newTemplatePayload);
                                                    console.log("✅ Template created:", newTemplate);
                                                    return { ...seq, template_id: newTemplate.id };
                                                } catch (err) {
                                                    console.error("❌ Failed to create template:", err);
                                                    return seq;
                                                }
                                            }
                                            return seq;
                                        })
                                    );

                                    console.log("🧩 Enriched Sequences:", enrichedSequences);

                                    // ✅ STEP 4: Save or update each sequence step
                                    const results = await Promise.all(
                                        enrichedSequences.map(async (sequenceStep) => {
                                            console.log("sequenceStep======", sequenceStep)
                                            try {
                                                if (sequenceStep?.id && sequenceStep.id !== 0) {
                                                    // update existing step
                                                    return await updateEmailSequenceStep(sequenceStep.id, sequenceStep);
                                                } else {
                                                    // create new step
                                                    return await sequenceSteps(sequenceStep);
                                                }
                                            } catch (err) {
                                                console.error("❌ Failed to save sequence step:", err);
                                                return null;
                                            }
                                        })
                                    );

                                    console.log("✅ All Sequence Step Results:", results);
                                    toast.success(`Workflow ${sequence?.id ? "updated" : "created"} successfully!`);
                                } catch (error) {
                                    console.error("❌ Error saving workflow:", error);
                                    alert("Failed to save workflow!");
                                }
                            }}
                        >
                            {sequence?.id ? "Update Workflow" : "Save Workflow"}
                        </Button>
                    </div>
                </TabsContent>
                <TabsContent value="settings">
                    <div className="flex flex-col gap-10 py-3 px-1">
                        {/* CONTACT SECTION */}
                        <section className="flex flex-col gap-6">
                            <h2 className="text-lg font-semibold text-gray-800">Contact</h2>

                            {/* Allow Re-entry */}
                            <div className="flex items-start gap-3">
                                <Switch id="allow-reentry"
                                    checked={allowReentry}
                                    onCheckedChange={setAllowReentry}
                                    className={`${allowReentry
                                        ? "bg-blue-600 data-[state=checked]:bg-blue-600"
                                        : "!bg-gray-400"
                                        }`} />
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
                                <Switch id="allow-multiple"
                                    checked={allowMultiple}
                                    onCheckedChange={setAllowMultiple}
                                    className={`${allowMultiple
                                        ? "bg-blue-600 data-[state=checked]:bg-blue-600"
                                        : "!bg-gray-400"
                                        }`} />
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
                                <Switch id="stop-response"
                                    checked={allowStopResponse}
                                    onCheckedChange={setAllowStopResponse}
                                    className={`${allowStopResponse
                                        ? "bg-blue-600 data-[state=checked]:bg-blue-600"
                                        : "!bg-gray-400"
                                        }`} />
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
                                <Select defaultValue="accountTime">
                                    <SelectTrigger className="w-[260px] bg-white border-gray-300">
                                        <SelectValue placeholder="Account Timezone" />
                                    </SelectTrigger>
                                    <SelectContent className="z-[2000]">
                                        <SelectGroup>
                                            <SelectItem value="accountTime">Account Timezone</SelectItem>
                                            <SelectItem value="contactTime">Contact Timezone</SelectItem>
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
                                <div className="flex gap-2">
                                    <Switch id="specific-time"
                                        checked={allowSpecificTime}
                                        onCheckedChange={setAllowSpecificTime}
                                        className={`${allowSpecificTime
                                            ? "bg-blue-600 data-[state=checked]:bg-blue-600"
                                            : "!bg-gray-400"
                                            }`} />
                                    <div>
                                        <Label htmlFor="specific-time" className="text-sm text-gray-700">
                                            Specific Time
                                        </Label>
                                        <p className="text-sm text-gray-600 mt-1">
                                            Restrict actions from being sent outside the window you define.{" "}
                                            <a href="#" className="text-blue-600 hover:underline">
                                                Learn More
                                            </a>
                                        </p>
                                    </div>
                                </div>
                            </div>


                            {allowSpecificTime && (
                                <div>
                                    <div className="flex gap-6 mb-3">
                                        <TimePicker
                                            label="Start Time"
                                            value={taskReq.slot.start_time}
                                            onChange={(e) =>
                                                setTaskReq((prev) => ({
                                                    ...prev,
                                                    slot: { start_time: e, end_time: e },
                                                }))
                                            }
                                        />
                                        <TimePicker
                                            label="End Time"
                                            value={taskReq.slot.end_time}
                                            onChange={(e) =>
                                                setTaskReq((prev) => ({
                                                    ...prev,
                                                    slot: { ...prev.slot, end_time: e },
                                                }))
                                            }
                                        />
                                    </div>
                                    <Label className="block text-sm font-medium mb-2 text-gray-800">
                                        Include Days
                                    </Label>
                                    <div className="flex flex-wrap gap-3">
                                        {days.map((day) => {
                                            const isSelected = selectedDays.includes(day);
                                            return (
                                                <Toggle
                                                    key={day}
                                                    pressed={isSelected}
                                                    onPressedChange={() => toggleDay(day)}
                                                    size="sm"
                                                    variant="outline"
                                                    className={`
                                                        flex items-center gap-2 rounded-md px-3 py-2 border text-sm font-medium
                                                        transition-all duration-200
                                                        ${isSelected
                                                            ? "bg-blue-50 border-blue-500 text-blue-700"
                                                            : "bg-white border-gray-300 text-gray-800 hover:bg-gray-50"}
                                                    `}
                                                >
                                                    <span
                                                        className={`flex items-center justify-center h-4 w-4 rounded border ${isSelected
                                                            ? "border-blue-500 bg-blue-100"
                                                            : "border-gray-300 bg-white"
                                                            }`}
                                                    >
                                                        {isSelected && <Check className="h-3 w-3 text-blue-500" />}
                                                    </span>
                                                    {day}
                                                </Toggle>
                                            );
                                        })}
                                    </div>
                                    <p className="text-sm text-gray-600 mt-2">
                                        Execute actions if the current time falls in this window, else wait until the next window to execute the action. Wait steps can schedule for outside of the window, but the
                                        next action will only fire inside of it.{" "}
                                        <a href="#" className="text-blue-600 hover:underline">
                                            Learn More
                                        </a>
                                    </p>
                                </div>
                            )}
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
                                <Switch id="mark-read"
                                    checked={allowMarkAsRead}
                                    onCheckedChange={setAllowMarkAsRead}
                                    className={`${allowMarkAsRead
                                        ? "bg-blue-600 data-[state=checked]:bg-blue-600"
                                        : "!bg-gray-400"
                                        }`} />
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

            {/* Modals */}
            <AddTrigger
                open={triggerModalOpen}
                onClose={setTriggerModalOpen}
                onSave={handleAddTrigger}
            />


            {/* Drawer for Add/Edit */}
            {activeTriggerId && (
                (() => {
                    const activeTrigger = triggers.find(t => t.id === activeTriggerId);
                    const activeIndex = triggers.findIndex(t => t.id === activeTriggerId);

                    if (!activeTrigger) return null;

                    return (
                        <AddSequence
                            key={activeTrigger.id}
                            open={drawerOpen}
                            onClose={setDrawerOpen}
                            index={insertPosition ?? activeIndex}
                            onSave={(data) =>
                                handleSaveSequence(
                                    activeTriggerId,
                                    data,
                                    insertPosition ?? undefined,
                                    editSequence?.id ?? null
                                )
                            }
                            editData={
                                editSequence
                                    ? {
                                        ...editSequence,
                                        system_type: editSequence.system_type ?? "",
                                        content_type: editSequence.content_type ?? "",
                                        template_type: editSequence.template_type ?? "",
                                        template_id: editSequence.template_id ?? null,
                                        sequences_id: editSequence.sequences_id ?? undefined,
                                        actionName: editSequence.action_name ?? "",
                                        fromName: editSequence.fromName ?? "",
                                        fromEmail: editSequence.fromEmail ?? "",
                                        cc: editSequence.cc ?? "",
                                        bcc: editSequence.bcc ?? "",
                                        subject: editSequence.subject ?? "",
                                        content_tags: editSequence.content_tags ?? "",
                                        step_type: editSequence.step_type ?? "",
                                        wait_for: editSequence.wait_for ?? "",
                                        wait_for_duration: editSequence.wait_for_duration ?? "",
                                        execution_time: editSequence.execution_time ?? "",
                                        template: editSequence.template ?? "",
                                        customContent: editSequence.customContent ?? "",
                                    }
                                    : null
                            }
                        />
                    );
                })()
            )}


        </div>
    );
}
