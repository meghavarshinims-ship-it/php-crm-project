// src/components/SwitchTabs.tsx
import { useEffect, useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import AddTrigger from "./AddTrigger";
import AddSequence from "./addSequence";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { useTranslation } from "react-i18next"

// import { Route as SequenceListRoute } from "@/routes/$identifier/_authenticated/sequence/";


// import { format, isValid } from "date-fns";
// import { TimePicker } from "@/components/ui/timepicker";
import './sequence.css'
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { getSequenceById, gettimezones, PushToLive, sendSequence, sequenceSteps, updateEmailSequenceStep, updateEmailTable, updateSetting } from "@/api/sequenceApi";
import { toast } from "@/lib/toast-utils";
import { Switch } from "@/components/ui/switch";
import { Toggle } from "@/components/ui/toggle";
import { AlertCircle, Check, ChevronDown, Clock, Edit, PencilLine } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import React from "react";
import { useNavigate, useParams, useSearch, useBlocker } from "@tanstack/react-router";
import { createEmailFolder, createEmailTemplate, getEmailFolders } from "@/features/email-marketing/api/EmailTemplatesApi";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

// import SequenceTableList from "../../sequenceTableList";

interface SequenceFormData {
    actionName: string;
    subject: string;
    fromName?: string | null;
    fromEmail?: string | null;
    cc?: string | null;
    bcc?: string | null;
    template?: string | null;
    customContent?: string | null;
    wait_for?: string | null;
    wait_for_duration?: string | null;
    execution_time?: string | null;
    step_type?: string | null;
    template_id?: number | null;
    whatsapp_template_id?: number | null;
    tag_id?: string[];
    sent_limit?: number;
    sms_template_id?: number | null;
    content_type?: string | null;
    email_settings?: { email: string; limit: number }[];
    match_type?: string | null;
    trigger_keyword?: string | null;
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
    fromName?: string | null;
    fromEmail?: string | null;
    cc?: string | null;
    bcc?: string | null;
    template?: string | null;
    customContent?: string | null;
    testEmail?: string | null;
    wait_for?: string | null;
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
    whatsapp_template_id?: any
    tag_id?: string[]
    sent_limit?: number
    sms_template_id?: number | null
    content?: string | null
    finalText?: string | null;
    email_settings?: any;
    match_type?: string | null;
    trigger_keyword?: string | null;
    validated_contacts?: any[];
}

interface Trigger {
    id: number;
    name: string;
    sequences: Sequence[];
    trigger_model: string;
    audience?: any;
}

interface TrigarListProps {
    trigarId: number;
    handleOpenSequenceDrawer: (triggerId: number, index?: number, sequence?: Sequence | null) => void;
    index: number;
    sequenceData: any;
}

interface AddTrigarProps {
    setTriggerModalOpen: (open: boolean) => void;
}

interface SequenceCardProps {
    seq: Sequence;
    handleOpenSequenceDrawer: (triggerId: number, index?: number, sequence?: Sequence | null) => void;
    triggerId: number;
    index: number;
    isLive?: boolean;
}

interface SequenceTitleComponentProps {
    titleError: string;
    sequenceTitle: string | null;
    setSequenceTitle: (title: string | null) => void;
    setTitleError: (error: string) => void;
    isLive?: boolean;
}

interface WaitDurationSelectorProps {
    triggerId: number;
    seq: Sequence;
    handleSequenceWaitChange: (triggerId: number, seqId: number, field: "wait_for_duration" | "waitUnit" | "execution_time" | "wait_for", value: any) => void;
    isLive?: boolean;
}

interface WorkflowSettingsProps {
    allowReentry: boolean;
    setAllowReentry: (v: boolean) => void;
    allowMultiple: boolean;
    setAllowMultiple: (v: boolean) => void;
    allowStopResponse: boolean;
    setAllowStopResponse: (v: boolean) => void;
    allowSpecificTime: boolean;
    setAllowSpecificTime: (v: boolean) => void;
    allowMarkAsRead: boolean;
    setAllowMarkAsRead: (v: boolean) => void;
    selectedDays: string[];
    toggleDay: (day: string) => void;
    days: string[];
    taskReq: any;
    setTaskReq: (v: any) => void;
    sequenceId: number | null;
    sequenceData: any;
    setSelectedDays: (days: string[]) => void;
    setActiveTab: (tab: string) => void;
    setSequenceData: (data: any) => void;
    timezone: any[];
}

interface TimePickerProps {
    label?: string;
    value: any;
    onChange: (value: Date) => void;
}

export function TimePicker({ label, value, onChange }: TimePickerProps) {
    const [selectedTime, setSelectedTime] = React.useState<Date>(
        value instanceof Date ? new Date(1970, 0, 1, value.getHours(), value.getMinutes()) : new Date(1970, 0, 1, 0, 0)
    );
    const [open, setOpen] = React.useState(false);


    // Sync with prop changes
    React.useEffect(() => {
        if (value instanceof Date) {
            setSelectedTime(new Date(1970, 0, 1, value.getHours(), value.getMinutes()));
        }
    }, [value]);

    const hours = Array.from({ length: 24 }, (_, i) => i);
    const minutes = Array.from({ length: 60 }, (_, i) => i);

    const handleSelect = (hour: number, minute: number) => {
        const updated = new Date(1970, 0, 1, hour, minute);
        setSelectedTime(updated);
        onChange(updated);
        setOpen(false);
    };

    const selectedHour = selectedTime.getHours();
    const selectedMinute = selectedTime.getMinutes();

    const { t } = useTranslation();

    return (
        <div className="flex flex-col gap-1">
            {label && <Label className="text-sm font-medium text-gray-700">{label}</Label>}

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className="w-[140px] justify-between text-left font-normal"
                    >
                        <span>{format(selectedTime, "HH:mm")}</span>
                        <Clock className="h-4 w-4 opacity-50" />
                    </Button>
                </PopoverTrigger>

                <PopoverContent className="w-[280px] p-3" align="start">
                    <div className="flex gap-4">
                        {/* Hours */}
                        <div className="flex-1">
                            <p className="text-xs font-semibold mb-2 text-gray-600 text-center">{t("sequence.hours")} </p>
                            <div className="h-[150px] border rounded-md overflow-auto">
                                <div className="flex flex-col">
                                    {hours.map((h) => (
                                        <Button
                                            key={h}
                                            variant={selectedHour === h ? "default" : "ghost"}
                                            className="w-full justify-center text-sm"
                                            onClick={() => handleSelect(h, selectedMinute)}
                                        >
                                            {h.toString().padStart(2, "0")}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Minutes */}
                        <div className="flex-1">
                            <p className="text-xs font-semibold mb-2 text-gray-600 text-center">{t("sequence.minutes")}</p>
                            <div className="h-[150px] border rounded-md overflow-auto">
                                <div className="flex flex-col">
                                    {minutes.map((m) => (
                                        <Button
                                            key={m}
                                            variant={selectedMinute === m ? "default" : "ghost"}
                                            className="w-full justify-center text-sm"
                                            onClick={() => handleSelect(selectedHour, m)}
                                        >
                                            {m.toString().padStart(2, "0")}
                                        </Button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </PopoverContent>
            </Popover>
        </div>
    );
}

const TrigarList = ({ trigarId, handleOpenSequenceDrawer, index, sequenceData }: TrigarListProps) => {
    return (
        <div className="trigger-container">
            {/* Other trigger UI here */}

            <div className="w-full flex justify-center mb-5 mt-5">
                <button
                    onClick={() => {
                        if (!sequenceData?.publish_at) {
                            handleOpenSequenceDrawer(trigarId, index, null);
                        }
                    }}
                    disabled={!!sequenceData?.publish_at}
                    className={`relative z-10 border rounded-full px-2 
            ${!!sequenceData?.publish_at
                            ? "bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed"
                            : "bg-gray-100 border-gray-300 hover:bg-gray-200 text-gray-600"}`}
                >
                    <span className="text-lg font-semibold">+</span>
                </button>
            </div>
        </div>
    );
};

const AddTrigar = ({ setTriggerModalOpen }: AddTrigarProps) => {
    const { t } = useTranslation();

    return (
        <div className="text-left w-full text-[#155dfc] z-1 relative border border-dashed border-[#155dfc] bg-[#558aff14] rounded-[10px]">
            <Button
                onClick={() => setTriggerModalOpen(true)}
                className="flex items-center justify-start gap-2 w-full pr-12 sm:pr-36 bg-[#e7f0ff] text-[#1a73e8] shadow-none hover:bg-[#e4efff] font-medium rounded-lg py-8 transition-all"
            >
                <span className="text-xl leading-none bg-[#d5e6ff] p-2 rounded-[6px]">＋</span>
                {t("sequence.add_new_trigger")}
            </Button>
            {/* <div className="text-sm mt-3">No triggers added yet.</div> */}
        </div>
    )
}

const stripHtmlTags = (str: string) => {
    if (!str) return "";
    return str.replace(/<[^>]*>?/gm, '').replace(/&nbsp;/g, ' ');
};

const SequenceCard = ({ seq, handleOpenSequenceDrawer, triggerId, index, isLive }: SequenceCardProps) => {
    const [actionMenuOpen, setActionMenuOpen] = useState(false);
    const menuRef = useRef(null)
    const { t } = useTranslation();

    // Derive a clean display label from content_type or step_type
    const rawType = seq.content_type || seq.type || "";
    const typeLower = rawType.toLowerCase().trim();
    let typeLabel = "Email";
    if (typeLower === "sms") typeLabel = "SMS";
    else if (typeLower.includes("whatsapp")) typeLabel = "WhatsApp";
    else typeLabel = "Email";

    return (
        <Card className="w-full border border-blue-500 mb-2 z-10 gap-0 p-0 rounded-md">
            <div className="flex justify-between items-center bg-blue-600 text-white pl-4 pr-2 py-2 rounded-t-md">
                <span className="text-sm font-medium">
                    {seq.action_name}: {typeLabel}
                </span>
                <div className="relative" ref={menuRef}>
                    <button
                        onClick={() => !isLive && setActionMenuOpen((prev) => !prev)}
                        disabled={isLive}
                        className={`flex items-center gap-2 bg-blue-600 text-white hover:bg-blue-700 font-medium rounded-md px-2 py-2 text-sm transition-colors shadow-none border border-blue-600 ${isLive ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                        {t("common.action")}
                        {!isLive && <ChevronDown className="w-4 h-4" />}
                    </button>

                    {actionMenuOpen && (
                        <div className="absolute right-0 top-[calc(100%+6px)] z-20 bg-white rounded-lg border border-gray-200 w-32 py-1">
                            <div
                                className="px-4 py-2 text-sm text-gray-800 cursor-pointer hover:bg-gray-50 transition flex gap-2 items-center"
                                onClick={() => {
                                    // console.log("index=====", index);
                                    handleOpenSequenceDrawer(triggerId, index, seq);
                                    setActionMenuOpen(false); // ✅ use null, not false
                                }}
                            >
                                <PencilLine className="w-4 h-4 text-gray-800" />
                                {t("common.edit")}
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
                <p className="text-sm mb-1">
                    <strong>{t("sequence.subject")}:</strong> {stripHtmlTags(seq.subject || "No subject")}
                </p>
                {seq.customContent && (
                    <p className="text-xs text-gray-500 line-clamp-2 mt-1">
                        {stripHtmlTags(seq.customContent)}
                    </p>
                )}
            </div>
        </Card>
    )
}

const SequenceTitleComponent = ({
    titleError,
    sequenceTitle,
    setSequenceTitle,
    setTitleError,
    isLive
}: SequenceTitleComponentProps) => {
    const { t } = useTranslation();
    return (
        <div className="z-10 w-full mx-auto mt-3 mb-6 relative">
            {/* Label (optional) */}
            <Label
                className="block text-sm font-medium mb-1"
                htmlFor="seqTitle"
            >
                {t("sequence.sequence_title")}<span className="text-red-500">*</span>
            </Label>

            <Input
                type="text"
                id="seqTitle"
                disabled={isLive}
                placeholder={t("sequence.placeholder_sequence_title")}
                className={`w-full bg-white ${titleError ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""} ${isLive ? "opacity-75 cursor-not-allowed" : ""}`}
                value={sequenceTitle ?? ""}
                onChange={(e) => {
                    setSequenceTitle(e.target.value);
                    if (titleError && e.target.value.trim()) setTitleError("");
                }}
            />

            {titleError && (
                <p className='text-destructive mt-1 flex items-start gap-1 text-xs absolute'>
                    <AlertCircle className='h-4 w-4' />
                    {titleError}
                </p>
            )}
        </div>
    );
};


const WaitDurationSelector = ({
    triggerId,
    seq,
    handleSequenceWaitChange,
    isLive
}: WaitDurationSelectorProps) => {
    const { t } = useTranslation();

    return (
        <div className="flex items-center gap-2">
            <span className="text-gray-700 text-sm font-medium">{t("sequence.wait_for")}</span>

            {/* Wait Duration */}
            <input
                type="text"
                disabled={isLive}
                inputMode="decimal" // ✅ allows numeric keypad with decimal support
                pattern="^\d*\.?\d*$" // ✅ optional decimal
                value={seq.wait_for_duration ?? "1"}
                onChange={(e) => {
                    let val = e.target.value;

                    // ✅ Allow only numbers with optional decimal
                    if (/^\d*\.?\d*$/.test(val)) {
                        // ✅ Remove unnecessary ".00" or ".0" endings
                        if (val.includes(".")) {
                            val = val.replace(/\.0+$/, ""); // removes .0, .00, etc.
                            if (/^\d+\.0*$/.test(val)) val = val.split(".")[0]; // trims to integer if only zeros
                        }

                        handleSequenceWaitChange(triggerId, seq.id, "wait_for_duration", val);
                    }
                }}
                placeholder="duration"
                className={`w-[100px] bg-white border border-gray-300 rounded-md px-2 py-1 text-black
                              focus:outline-none focus:ring-2 focus:ring-blue-500 ${isLive ? "opacity-75 cursor-not-allowed" : ""}`}
            />


            {/* Wait Unit */}
            <Select
                disabled={isLive}
                value={seq.wait_for || "Days"}
                onValueChange={(val) =>
                    handleSequenceWaitChange(triggerId, seq.id, "wait_for", val)
                }
            >
                <SelectTrigger className={`w-[auto] shadow-none bg-white text-black border-gray-300 !h-[35px] hover:bg-white focus:ring-0 focus:outline-none flex items-center justify-between pr-2 ${isLive ? "opacity-75 cursor-not-allowed" : ""}`}>
                    <SelectValue placeholder="Days" />
                </SelectTrigger>
                <SelectContent>
                    <SelectGroup>
                        <SelectItem value="Minutes">{t("sequence.minutes")}</SelectItem>
                        <SelectItem value="Hours">{t("sequence.hours")}</SelectItem>
                        <SelectItem value="Days">{t("sequence.days")}</SelectItem>
                        {/* <SelectItem value="Scheduled Days">Scheduled Days</SelectItem> */}
                    </SelectGroup>
                </SelectContent>
            </Select>
        </div>
    );
};

const WorkflowSettings = ({
    allowReentry,
    setAllowReentry,
    allowMultiple,
    setAllowMultiple,
    allowStopResponse,
    setAllowStopResponse,
    allowSpecificTime,
    setAllowSpecificTime,
    allowMarkAsRead,
    setAllowMarkAsRead,
    selectedDays,
    toggleDay,
    days,
    taskReq,
    setTaskReq,
    sequenceId,
    sequenceData,
    setSelectedDays,
    setActiveTab,
    setSequenceData,
    timezone
}: WorkflowSettingsProps) => {
    console.log("sequenceData===", sequenceData)

    const validateTimes = (start: Date, end: Date) => {
        if (start && end && end < start) {
            const resetTime = new Date();
            resetTime.setHours(0, 0, 0, 0);

            setTaskReq((prev: any) => ({
                ...prev,
                slot: {
                    ...prev.slot,
                    end_time: resetTime,
                },
            }));

            setErrorMsg("End time cannot be earlier than start time.");
        } else {
            setErrorMsg("");
        }
    };

    // ✅ Initialize state from sequenceData if available
    React.useEffect(() => {
        if (sequenceData) {
            setAllowReentry(sequenceData.allow_reentry);
            setAllowMultiple(sequenceData.allow_multiple_opportunities);
            setAllowStopResponse(sequenceData.stop_on_response);
            setAllowSpecificTime(sequenceData.specific_time);
            setAllowMarkAsRead(sequenceData.mark_as_read);

            setSelectedDays([
                ...(sequenceData.include_sunday ? ["Sunday"] : []),
                ...(sequenceData.include_monday ? ["Monday"] : []),
                ...(sequenceData.include_tuesday ? ["Tuesday"] : []),
                ...(sequenceData.include_wednesday ? ["Wednesday"] : []),
                ...(sequenceData.include_thursday ? ["Thursday"] : []),
                ...(sequenceData.include_friday ? ["Friday"] : []),
                ...(sequenceData.include_saturday ? ["Saturday"] : []),
            ]);

            setTaskReq((prev: any) => ({
                ...prev,
                timezone_id: String(sequenceData.timezone_id),
                from_name: sequenceData.from_name,
                from_email: sequenceData.from_email,
                from_number: sequenceData.from_number,
                slot: {
                    start_time: new Date(`1970-01-01T${sequenceData.start_time}`),
                    end_time: new Date(`1970-01-01T${sequenceData.end_time}`),
                },
            }));
        }
    }, [sequenceData]);
    const { t } = useTranslation();
    // ✅ Function to apply changes
    const handleApply
        = async () => {
            const payload = {
                emails_delivered: 100,   // example static values (replace if dynamic)
                emails_opened: 100,
                emails_clicked: 40,
                emails_replied: 10,
                emails_bounced: 5,

                allow_reentry: allowReentry,
                allow_multiple_opportunities: allowMultiple,
                stop_on_response: allowStopResponse,
                timezone_id: taskReq?.timezone_id ? Number(taskReq.timezone_id) : null,
                specific_time: allowSpecificTime,
                start_time: taskReq?.slot?.start_time.toTimeString().slice(0, 5), // HH:mm
                end_time: taskReq?.slot?.end_time.toTimeString().slice(0, 5),     // HH:mm

                include_sunday: selectedDays.includes("Sunday"),
                include_monday: selectedDays.includes("Monday"),
                include_tuesday: selectedDays.includes("Tuesday"),
                include_wednesday: selectedDays.includes("Wednesday"),
                include_thursday: selectedDays.includes("Thursday"),
                include_friday: selectedDays.includes("Friday"),
                include_saturday: selectedDays.includes("Saturday"),

                from_name: taskReq?.from_name || "Marketing Team",
                from_email: taskReq?.from_email || "marketing@example.com",
                from_number: taskReq?.from_number || "+15551234567",
                mark_as_read: allowMarkAsRead,
            };

            console.log("✅ Final Workflow Settings Payload:", payload);
            try {
                if (sequenceId) {
                    const res = await updateSetting(sequenceId, payload);
                    setSequenceData(res)
                    toast.success(t("sequence.workflow_sucess"), { duration: 3000 });
                }
            } catch (err) {
                toast.error(t("sequence.workflow_failed"), { duration: 3000 });
                console.error(err);
            }
        };
    const [errorMsg, setErrorMsg] = useState("");

    return (
        <div className="flex flex-col gap-10 py-3 px-1">
            {/* CONTACT SECTION */}
            <section className="flex flex-col gap-6">
                <h2 className="text-lg font-semibold text-gray-800">{t("sequence.contact")}   </h2>

                {/* Allow Re-entry */}
                <div className="flex items-start gap-3">
                    <Switch
                        id="allow-reentry"
                        checked={allowReentry}
                        onCheckedChange={setAllowReentry}
                        className={`${allowReentry ? "bg-blue-600 data-[state=checked]:bg-blue-600" : "!bg-gray-400"}`}
                    />
                    <div>
                        <Label htmlFor="allow-reentry" className="text-sm font-medium text-gray-800">
                            {t("sequence.allow_reentry")}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                            {t("sequence.allow_reentry_description")}{" "}
                            <a href="#" className="text-blue-600 hover:underline">
                                {t("sequence.learn_more")}
                            </a>
                        </p>
                    </div>
                </div>

                {/* Allow Multiple Opportunities */}
                <div className="flex items-start gap-3">
                    <Switch
                        id="allow-multiple"
                        checked={allowMultiple}
                        onCheckedChange={setAllowMultiple}
                        className={`${allowMultiple ? "bg-blue-600 data-[state=checked]:bg-blue-600" : "!bg-gray-400"}`}
                    />
                    <div>
                        <Label htmlFor="allow-multiple" className="text-sm font-medium text-gray-800">
                            {t("sequence.label_multiple_opportunities")}                        </Label>
                        <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                            {t("sequence.multiple_opportunities_description")}                              <a href="#" className="text-blue-600 hover:underline">
                                {t("sequence.learn_more")}
                            </a>
                        </p>
                    </div>
                </div>

                {/* Stop on Response */}
                <div className="flex items-start gap-3">
                    <Switch
                        id="stop-response"
                        checked={allowStopResponse}
                        onCheckedChange={setAllowStopResponse}
                        className={`${allowStopResponse ? "bg-blue-600 data-[state=checked]:bg-blue-600" : "!bg-gray-400"}`}
                    />
                    <div>
                        <Label htmlFor="stop-response" className="text-sm font-medium text-gray-800">
                            {t("sequence.label_stop_on_response")}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                            {t("sequence.stop_on_response_description")}                            <a href="#" className="text-blue-600 hover:underline">
                                {t("sequence.learn_more")}
                            </a>
                        </p>
                    </div>
                </div>
            </section>

            {/* COMMUNICATION SECTION */}
            <section className="flex flex-col gap-6">
                <h2 className="text-lg font-semibold text-gray-800"> {t("sequence.label_communication")}</h2>

                {/* Timezone */}
                <div>
                    <Label className="text-sm font-medium text-gray-800 block mb-1"> {t("sequence.label_timezone")}</Label>

                    <Select
                        value={taskReq?.timezone_id || ""}           // selected value
                        onValueChange={(val) =>
                            setTaskReq((prev: any) => ({
                                ...prev,
                                timezone_id: val,                   // update selected timezone
                            }))
                        }
                    >
                        <SelectTrigger className="w-[260px] bg-white border-gray-300">
                            <SelectValue placeholder={t("sequence.placeholder_timezone")} />
                        </SelectTrigger>

                        <SelectContent className="z-[3000] max-h-[300px] overflow-y-auto">
                            <SelectGroup>
                                {timezone?.map((tz: any) => (
                                    <SelectItem key={tz.id} value={String(tz.id)}>
                                        {tz.name}
                                    </SelectItem>
                                ))}
                            </SelectGroup>
                        </SelectContent>
                    </Select>

                    <p className="text-sm text-gray-600 mt-1">
                        {t("sequence.timezone_description")}{" "}
                        <a className="text-blue-600 hover:underline">  {t("sequence.learn_more")}</a>
                    </p>
                </div>


                {/* Time Window */}
                <div>
                    <Label className="text-sm font-medium text-gray-800 block mb-2">{t("sequence.label_time_window")}</Label>
                    <div className="flex gap-2">
                        <Switch
                            id="specific-time"
                            checked={allowSpecificTime}
                            onCheckedChange={setAllowSpecificTime}
                            className={`${allowSpecificTime ? "bg-blue-600 data-[state=checked]:bg-blue-600" : "!bg-gray-400"}`}
                        />
                        <div>
                            <Label htmlFor="specific-time" className="text-sm text-gray-700">
                                {t("sequence.label_specific_time")}
                            </Label>
                            <p className="text-sm text-gray-600 mt-1">
                                {t("sequence.specific_time_description")}                                <a href="#" className="text-blue-600 hover:underline">
                                    {t("sequence.learn_more")}
                                </a>
                            </p>
                        </div>
                    </div>
                </div>

                {allowSpecificTime && (
                    <div>
                        <div className="flex flex-col gap-2 mb-3">
                            <div className="flex gap-6">
                                {/* Start Time */}
                                <div className="flex flex-col gap-2 mb-3">
                                    <div className="flex gap-6">
                                        {/* Start Time */}
                                        <div className="flex flex-col">
                                            <Label className="mb-1">   {t("sequence.start_time")}    </Label>
                                            <TimePicker
                                                value={taskReq.slot.start_time}
                                                onChange={(val: Date) => {
                                                    setTaskReq((prev: any) => ({
                                                        ...prev,
                                                        slot: {
                                                            ...prev.slot,
                                                            start_time: val,
                                                        },
                                                    }));
                                                    // re-validate both times
                                                    validateTimes(val, taskReq.slot.end_time);
                                                }}
                                            />
                                        </div>

                                        {/* End Time */}
                                        <div className="flex flex-col">
                                            <Label className="mb-1"> {t("sequence.end_time")} </Label>
                                            <TimePicker
                                                value={taskReq.slot.end_time}
                                                onChange={(val: Date) => {
                                                    setTaskReq((prev: any) => ({
                                                        ...prev,
                                                        slot: { ...prev.slot, end_time: val },
                                                    }));
                                                    // validate when end time changes
                                                    validateTimes(taskReq.slot.start_time, val);
                                                }}
                                            />
                                        </div>
                                    </div>

                                    {/* Validation message */}
                                    {errorMsg && (
                                        <p className="text-red-500 text-sm mt-1 font-medium">{errorMsg}</p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <Label className="block text-sm font-medium mb-2 text-gray-800"> {t("sequence.include_days")}</Label>
                        <div className="flex flex-wrap gap-3">
                            {days.map((day: any) => {
                                const isSelected = selectedDays.includes(day);
                                return (
                                    <Toggle
                                        key={day}
                                        pressed={isSelected}
                                        onPressedChange={() => toggleDay(day)}
                                        size="sm"
                                        variant="outline"
                                        className={`flex items-center gap-2 rounded-md px-3 py-2 border text-sm font-medium transition-all duration-200 ${isSelected
                                            ? "bg-blue-50 border-blue-500 text-blue-700"
                                            : "bg-white border-gray-300 text-gray-800 hover:bg-gray-50"
                                            }`}
                                    >
                                        <span
                                            className={`flex items-center justify-center h-4 w-4 rounded border ${isSelected ? "border-blue-500 bg-blue-100" : "border-gray-300 bg-white"
                                                }`}
                                        >
                                            {isSelected && <Check className="h-3 w-3 text-blue-500" />}
                                        </span>
                                        {/*day*/}
                                        {t(`sequence.queue.${day.toLowerCase()}`)}

                                    </Toggle>
                                );
                            })}
                        </div>
                    </div>
                )}

                {/* Sender Details */}
                <div>
                    <Label className="text-sm font-medium text-gray-800 block mb-2">{t("sequence.sender_details")}</Label>
                    <div className="flex items-center gap-3 mb-2">
                        <Input
                            placeholder={t("sequence.placeholder_from_name")}
                            className="w-[240px] border-gray-300 text-sm"
                            value={taskReq?.from_name || ""}
                            onChange={(e) =>
                                setTaskReq((prev: any) => ({
                                    ...prev,
                                    from_name: e.target.value,
                                }))
                            }
                        />
                        <Input
                            placeholder={t("sequence.placeholder_from_email")}
                            className="w-[240px] border-gray-300 text-sm"
                            value={taskReq?.from_email || ""}
                            onChange={(e) =>
                                setTaskReq((prev: any) => ({
                                    ...prev,
                                    from_email: e.target.value,
                                }))
                            }
                        />
                    </div>
                </div>

                {/* From Number */}
                {/* <div>
                    <Label className="text-sm font-medium text-gray-800 block mb-1">From Number</Label>
                    <Select
                        value={taskReq?.from_number || ""}
                        onValueChange={(val) =>
                            setTaskReq((prev: any) => ({
                                ...prev,
                                from_number: val,
                            }))
                        }
                    >
                        <SelectTrigger className="w-[260px] bg-white border-gray-300">
                            <SelectValue placeholder="Select From Number" />
                        </SelectTrigger>
                        <SelectContent className="z-[2000]">
                            <SelectGroup>
                                <SelectItem value="+15551234567">+1 (555) 555-1234</SelectItem>
                                <SelectItem value="+442079460958">+44 20 7946 0958</SelectItem>
                            </SelectGroup>
                        </SelectContent>
                    </Select>
                </div> */}

                {/* Conversations */}
                <div className="flex items-start gap-3">
                    <Switch
                        id="mark-read"
                        checked={allowMarkAsRead}
                        onCheckedChange={setAllowMarkAsRead}
                        className={`${allowMarkAsRead ? "bg-blue-600 data-[state=checked]:bg-blue-600" : "!bg-gray-400"}`}
                    />
                    <div>
                        <Label htmlFor="mark-read" className="text-sm font-medium text-gray-800">
                            {t("sequence.label_mark_as_read")}
                        </Label>
                        <p className="text-sm text-gray-600 mt-1 max-w-3xl">
                            {t("sequence.mark_as_read_description")}{" "}
                            <a href="#" className="text-blue-600 hover:underline">
                                {t("sequence.learn_more")}
                            </a>
                        </p>
                    </div>
                </div>

                {/* Apply Button */}
                <div className="flex justify-end items-center mb-6 mr-10">
                    <div className="flex items-center justify-between gap-3">

                        {/* Cancel Button */}
                        <Button
                            onClick={() => setActiveTab("overview")}
                            className="bg-gray-200 text-gray-800 hover:bg-gray-300 border border-gray-300 px-5 py-2 rounded-md"
                        >
                            {t("common.cancel")}
                        </Button>

                        {/* Apply Button */}
                        <Button
                            onClick={handleApply}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-md"
                        >
                            {t("common.apply")}
                        </Button>

                    </div>
                </div>

            </section>
        </div>
    );
};

interface ExecutionTimeSelectorProps {
    value?: string;
    onChange: (value: string) => void;
    isLive?: boolean;
}

const ExecutionTimeSelector = ({ value = "", onChange, isLive }: ExecutionTimeSelectorProps) => {
    const { t } = useTranslation();

    return (
        <div className="flex items-center gap-2">
            <span className="text-gray-700 text-sm font-medium">{t("sequence.execution_time")}</span>

            <Select disabled={isLive} value={value} onValueChange={onChange}>
                <SelectTrigger className={`w-auto shadow-none bg-white text-black border-white hover:bg-white focus:ring-0 focus:outline-none flex items-center justify-between pr-2 ${isLive ? "opacity-75 cursor-not-allowed" : ""}`}>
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
    );
};

const reconstructAudience = (contentSetting: any) => {
    if (!contentSetting || !contentSetting.model || contentSetting.model === "null") return null;

    const sourceMap: Record<string, string> = {
        "CRM Contacts": "crm_contacts",
        "Pipeline and Opportunities": "pipelines",
        "Import CSV": "csv",
        "Contact": "csv",
        "Manual Entry": "manual"
    };

    const source = sourceMap[contentSetting.model] || "crm_contacts";
    const contacts = Array.isArray(contentSetting.content_id) ? contentSetting.content_id : [];

    const audience: any = {
        source,
        contacts,
    };

    if (source === "pipelines" && contentSetting.submodel) {
        try {
            // submodel format: "{pipeline_id, stage_id}"
            const match = contentSetting.submodel.match(/\{([^,]+),\s*([^}]+)\}/);
            if (match) {
                audience.pipeline_id = match[1].trim();
                const stageId = match[2].trim();
                audience.opportunity_stage_id = stageId === "null" ? null : stageId;
            }
        } catch (e) {
            console.error("Failed to parse submodel", contentSetting.submodel);
        }
    }

    return audience;
};

export default function SwitchTabs() {

    const { t, i18n } = useTranslation();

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
    const [isSaving, setIsSaving] = useState(false);
    const [sequenceData, setSequenceData] = useState<any>(null);
    const [sequenceId, setSequenceId] = useState<number | null>(null);
    const [isPushingLive, setIsPushingLive] = useState(false);
    const [timezones, settimezones] = useState([])

    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false } as any) as any;

    const isEmailCampaign = triggers.some(t => t.name === "Email Campaign");
    const noSequences = triggers.every(t => !t.sequences || t.sequences.length === 0);

    const blocker = useBlocker({
        shouldBlockFn: () => {
            return isEmailCampaign && noSequences && !isSaving && !sequenceData?.publish_at;
        },
        withResolver: true,
    });

    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (isEmailCampaign && noSequences && !isSaving && !sequenceData?.publish_at) {
                e.preventDefault();
                const msg = "Can you please finish your sequence flow, otherwise your email campaign step flow was not saved. If you want to proceed to click confirm button and If click back button, the rest of the sequence need to do that";
                e.returnValue = msg;
                return msg;
            }
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }, [isEmailCampaign, noSequences, isSaving, sequenceData]);

    const handleCancel = () => {
        navigate({
            to: `/${identifier}/sequence/`, // ✅ explicitly go to sequence list page
            replace: true, // optional: prevents going back to this page
        });

    };

    const searchParams = useSearch<any>({ strict: false } as any);
    //const isFromList = !!searchParams?.id;
    useEffect(() => {
        if (searchParams?.id) {
            setSequenceId(searchParams.id);
        }
    }, [searchParams?.id]);

    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const [selectedTrigger, setSelectedTrigger] = useState<any>(null);
    const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

    // ✅ Add or Update Trigger
    const handleAddTrigger = (triggerData: { trigger_model: string; name: string; audience?: any }) => {
        let nextTriggers;
        let nextIndex = selectedIndex;

        if (selectedIndex !== null) {
            // Update existing trigger
            nextTriggers = triggers.map((t, i) =>
                i === selectedIndex
                    ? { ...t, name: triggerData.name, trigger_model: triggerData.trigger_model, audience: triggerData.audience }
                    : t
            );
        } else {
            // Add new trigger
            const newTrigger = {
                id: Date.now(),
                name: triggerData.name,
                trigger_model: triggerData.trigger_model,
                audience: triggerData.audience,
                sequences: [],
            };
            nextTriggers = [...triggers, newTrigger];
            nextIndex = triggers.length; // current triggers.length is the index for the new element
        }

        setTriggers(nextTriggers);
        setTriggerModalOpen(false);

        // If it's an intermediate save for Email Campaign (no audience yet),
        // we keep the selection so the next save (with audience) updates it.
        if (triggerData.name === "Email Campaign" && !triggerData.audience) {
            setSelectedIndex(nextIndex);
            // We don't clear selectedTrigger/selectedIndex here
        } else {
            setSelectedTrigger(null);
            setSelectedIndex(null);
        }
    };

    const handlePushLive = async () => {
        try {
            setIsPushingLive(true);

            let idToUse = sequenceId;

            if (!idToUse) {
                // Create workflow first
                idToUse = await handleSaveWorkflow(1, 1);
                // setSequenceId(idToUse);
            }

            if (idToUse) {
                const res = await PushToLive({ publish_at: 1, record_status: 1 }, idToUse);
                console.log("✅ Workflow pushed live:", res);

                // ✅ RE-FETCH to ensure the live status is consistent everywhere
                const freshData = await getSequenceById(idToUse, i18n.language);
                setSequenceData(freshData);

                toast.success(t("sequence.workflow_push_sucess"), { duration: 3000 });
                // handleCancel() // ❌ Removed so user can see disabled buttons as requested
            } else {
                toast.error(t("sequence.sequence_title_valid"), { duration: 3000 });
            }

        } catch (error: any) {
            console.error(t("sequence.workflow_push_live_fail"), error);
            toast.error(t("sequence.workflow_push_fail"), { duration: 3000 });
        } finally {
            setIsPushingLive(false);
        }
    };
    const handleSaveWorkflow = async (publish_at: any, record_status: any): Promise<number | null> => {
        if (isSaving) return null;
        setIsSaving(true);

        // Validation
        if (!sequenceTitle?.trim()) {
            setTitleError(t("sequence.sequence_title_valid"));
            setIsSaving(false);
            return null;
        } else {
            setTitleError("");
        }

        if (!triggers?.length) {
            toast.error(t("sequence.trigger_require"), { duration: 3000 });
            setIsSaving(false);
            return null;
        }

        const allSequences = triggers.flatMap((t) => t.sequences || []);
        if (!allSequences.length) {
            if (triggers.some(t => t.name === "Email Campaign")) {
                toast.error(t("sequence.sequence_require"), { duration: 3000 });
            } else {
                toast.error(t("sequence.sequence_require"), { duration: 3000 });
            }
            setIsSaving(false);
            return null;
        }

        try {
            const defaultSequenceData = {
                name: null,
                status: sequenceData?.status ?? "Deactive",
                trigger_event: "lead contacted",
                total_enrolled: sequenceData?.totalEnrolled ?? 0,
                active_enrolled: sequenceData?.activeEnrolled ?? 0,
                emails_delivered: sequenceData?.emails_delivered ?? 0,
                emails_opened: sequenceData?.Opened ?? 0,
                emails_clicked: sequenceData?.Clicked ?? 0,
                emails_replied: sequenceData?.Replied ?? 0,
                emails_bounced: sequenceData?.bounced ?? 0,
                allow_reentry: sequenceData?.allow_reentry ?? false,
                allow_multiple_opportunities: sequenceData?.allow_multiple_opportunities ?? false,
                stop_on_response: sequenceData?.stop_on_response ?? false,
                timezone_id: sequenceData?.timezone_id ?? 1,
                specific_time: sequenceData?.specific_time ?? false,
                start_time: sequenceData?.start_time?.slice(0, 5) ?? "09:00",
                end_time: sequenceData?.end_time?.slice(0, 5) ?? "18:00",
                include_sunday: sequenceData?.include_sunday ?? false,
                include_monday: sequenceData?.include_monday ?? true,
                include_tuesday: sequenceData?.include_tuesday ?? true,
                include_wednesday: sequenceData?.include_wednesday ?? true,
                include_thursday: sequenceData?.include_thursday ?? true,
                include_friday: sequenceData?.include_friday ?? true,
                include_saturday: sequenceData?.include_saturday ?? false,
                from_name: sequenceData?.from_name ?? null,
                from_email: sequenceData?.from_email ?? null,
                from_number: sequenceData?.from_number ?? null,
                mark_as_read: sequenceData?.mark_as_read ?? false,
                publish_at: sequenceData?.publish_at ?? publish_at,
                record_status: sequenceData?.record_status ?? record_status,
                trigger_model: sequenceData?.trigger_model ?? "Contacts",

            };

            const finalData = {
                ...defaultSequenceData,
                name: sequenceTitle,
                trigger_event: triggers[0].name,
                trigger_model: triggers[0]?.trigger_model,
                audience: triggers[0]?.audience
            };

            let newSequenceId = sequenceId;

            // ✅ Create or update workflow
            if (sequenceId) {
                await updateEmailTable(sequenceId, finalData);
            } else {
                const response = await sendSequence(finalData);
                newSequenceId = response.id; // Capture the new workflow ID
                setSequenceId(newSequenceId);
            }

            // ✅ Extra Payload Logic for Email Campaign trigger
            let contentSetting: any = null;
            const trigger = triggers[0];
            if (trigger?.name === "Email Campaign" && trigger?.trigger_model === "Contacts" && trigger?.audience) {
                const aud = trigger.audience;
                let modelName = "";
                let submodel = "null";

                if (aud.source === "crm_contacts") {
                    modelName = "CRM Contacts";
                }
                else if (aud.source === "pipelines") {
                    modelName = "Pipeline and Opportunities";
                    submodel = `{${aud.pipeline_id}, ${aud.opportunity_stage_id || "null"}}`;
                }
                else if (aud.source === "csv") {
                    modelName = "Import CSV";
                    //submodel = "Sales Promotion";
                }
                else if (aud.source === "manual") {
                    modelName = "Manual Entry";
                }

                if (modelName) {
                    const step1 = allSequences.find((s: any) => (s as any).step_order === 1);
                    const finalContacts = step1?.validated_contacts !== undefined
                        ? step1.validated_contacts
                        : aud.contacts ? aud.contacts.map((id: any) => Number(id)) : [];

                    contentSetting = {
                        content_id: finalContacts,
                        value: sequenceTitle || "null",
                        model: modelName,
                        submodel: submodel
                    };
                }
            }

            // ✅ Find the parent step ID (step_order: 1) for Email Campaign automation rules
            const parentStep = allSequences.find((s: any) => (s as any).step_order === 1);
            const parentId = parentStep?.id && (typeof parentStep.id === 'number' && parentStep.id < 9999999999) ? parentStep.id : null;

            // ✅ Map sequences with valid sequence_id
            const updatedSequences = allSequences.map((seq) => {
                // Normalize content_type to exact backend enum values
                const rawCT = (seq.content_type ?? "").toLowerCase().trim();
                let contentType: string;
                if (rawCT === "sms") contentType = "SMS";
                else if (rawCT.includes("whatsapp")) contentType = "Whatsapp";
                else contentType = "Email";

                // Normalize step_type to exact backend enum values
                const rawST = (seq.step_type ?? "").toLowerCase().trim();
                let stepType: string;
                if (rawST === "sentsms" || rawST === "send sms" || rawST === "sendsms") stepType = "SentSMS";
                else if (rawST.includes("whatsapp") || rawST === "sendwhatapp") stepType = "Send Whatsapp";
                else stepType = "Send Email";

                const isAutomationRule = trigger?.name === "Email Campaign" && trigger?.trigger_model === "Contacts" && (seq as any).step_order !== 1;
                const replyObj = isAutomationRule ? {
                    type: (seq as any).match_type || "Contains Keyword",
                    value: (seq as any).trigger_keyword ? (seq as any).trigger_keyword.split(",").map((s: string) => s.trim()).filter((s: string) => s !== "") : []
                } : null;

                const basePayload = {
                    id: seq.id ?? null,
                    system_type: seq.system_type || "Automated",
                    content_type: contentType,
                    template_type: seq.template_type || "New Template",
                    template_id: contentType === "Email" ? (seq.template_id ?? null) : null,
                    sequences_id: newSequenceId,
                    action_name: seq.action_name || null,
                    subject: seq.subject || null,
                    step_type: stepType,
                    reply: replyObj,
                    // Keep these for enrichment logic below
                    templates: seq?.template || null,
                    customContent: seq.customContent || "",
                    step_order: seq.step_order || null,
                    ...(isAutomationRule ? { EmailSequencesStep_id: parentId } : {})
                };

                if (isAutomationRule) {
                    return basePayload;
                }

                return {
                    ...basePayload,
                    whatsapp_template_id: contentType === "Whatsapp" ? (seq.whatsapp_template_id ?? null) : null,
                    sms_template_id: null,
                    from_name: seq.fromName || seq.from_name || null,
                    from_email: contentType === "Email" ? (seq.fromEmail || seq.from_email || null) : null,
                    cc: contentType === "Email" ? (seq.cc || null) : null,
                    bcc: contentType === "Email" ? (seq.bcc || null) : null,
                    content_tags: seq.content_tags || "{first_name}, {company_name}, {email}",
                    wait_for: seq.wait_for || "Days",
                    wait_for_duration: seq.wait_for_duration || 1,
                    execution_time: seq.execution_time || null,
                    content: contentType === "SMS" ? (seq.content || seq.customContent || "") : null,
                    tag_id: seq?.tag_id,
                    sent_limit: seq?.sent_limit,
                    email_settings: seq?.email_settings || [],
                    content_setting: contentSetting,
                };
            });

            // ✅ Enrich Email sequences with templates (Email only — SMS/WhatsApp skip entirely)
            const enrichedSequences = await Promise.all(
                updatedSequences.map(async (seq) => {
                    // Skip template creation for non-email steps
                    if (seq.content_type !== "Email") return seq;
                    // Email already has a template selected
                    if (seq.template_id) return seq;

                    try {
                        // 1️⃣ Fetch email folders
                        const emailFoldersRes = await getEmailFolders();
                        const folders = emailFoldersRes?.data || [];

                        // 2️⃣ Find or create "email sequence" folder
                        let sequenceFolder = folders.find(
                            (f: any) => f.name?.toLowerCase() === "email sequence"
                        );
                        if (!sequenceFolder) {
                            sequenceFolder = await createEmailFolder({ name: "email sequence" });
                        }

                        // 3️⃣ Create email template
                        const newTemplate = await createEmailTemplate({
                            name: (seq as any).templates || "HTML Template",
                            subject: seq.subject || "HTML Template",
                            html_content: (seq as any).customContent || "",
                            email_template_folder_id: String(sequenceFolder.id),
                        });

                        console.log("✅ newTemplate =", newTemplate);
                        const newTemplateRes = newTemplate as any;
                        return { ...seq, template_id: newTemplateRes.data.id };
                    } catch (err) {
                        console.error("❌ Failed to create template:", err);
                        return seq;
                    }
                })
            );

            // ✅ Final Filtering for Automation Rules before API calls
            const finalSequences = enrichedSequences.map((seq: any) => {
                const isAuto = trigger?.name === "Email Campaign" && trigger?.trigger_model === "Contacts" && seq.step_order !== 1;

                if (!isAuto) return seq;

                // For ALL automation rules, strictly follow the requested payload
                return {
                    system_type: seq.system_type || "Automated",
                    content_type: seq.content_type,
                    template_type: seq.template_type,
                    template_id: seq.template_id,
                    sequences_id: seq.sequences_id,
                    action_name: seq.action_name,
                    subject: seq.subject,
                    step_type: seq.step_type,
                    EmailSequencesStep_id: seq.EmailSequencesStep_id,
                    reply: seq.reply,
                    // We still keep 'id' internally for the update/create filtering logic below
                    id: seq.id
                };
            });

            // ✅ Use finalSequences for bulk-store calls
            if (trigger?.name === "Email Campaign" && trigger?.trigger_model === "Contacts") {
                const step1 = finalSequences.find((s: any) => s.step_order === 1);
                const automationRules = finalSequences.filter((s: any) => s.step_order !== 1);

                let realParentId = step1?.id && step1.id < 9999999999 ? step1.id : null;

                // 1. Save or Update Step 1
                if (step1) {
                    if (!realParentId) {
                        // Create Step 1
                        const { id, ...rest } = step1;
                        const res = await sequenceSteps([rest]);
                        const createdStep = Array.isArray(res) ? res[0] : res;
                        realParentId = createdStep?.id;

                        // Wait as requested
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    } else {
                        // Update Step 1
                        await updateEmailSequenceStep([step1]);

                        // Wait as requested
                        await new Promise(resolve => setTimeout(resolve, 2000));
                    }
                }

                // 2. Save Automation Rules with realParentId
                if (realParentId) {
                    const rulesWithParentId = automationRules.map((rule: any) => ({
                        ...rule,
                        EmailSequencesStep_id: realParentId
                    }));

                    const rulesToUpdate = rulesWithParentId.filter((seq: any) => seq.id && seq.id < 9999999999);
                    const rulesToCreate = rulesWithParentId.filter((seq: any) => !seq.id || seq.id > 9999999999).map(({ id, ...rest }: any) => rest);

                    if (rulesToUpdate.length) await updateEmailSequenceStep(rulesToUpdate);
                    if (rulesToCreate.length) await sequenceSteps(rulesToCreate);
                }
            } else {
                // Original bulk save for other triggers
                const updateArray = finalSequences.filter(seq => seq.id && !(seq.id > 9999999999));
                const createArray = finalSequences.filter(seq => !seq.id || seq.id > 9999999999).map(({ id, ...rest }) => rest);

                if (updateArray.length) await updateEmailSequenceStep(updateArray);
                if (createArray.length) await sequenceSteps(createArray);
            }

            toast.success(
                `${t("sequence.workflow")} ${sequenceId ? t("sequence.updated") : t("sequence.created")} ${t("sequence.sucessfullly")}`,
                { duration: 3000 }
            );

            // ✅ RE-FETCH and re-map triggers so cards stay visible with real IDs
            if (newSequenceId) {
                const freshData = await getSequenceById(newSequenceId, i18n.language);
                setSequenceData(freshData);

                if (freshData?.sequences?.length) {
                    const mappedTriggers = [
                        {
                            id: freshData.id,
                            name: freshData.title || "Default Trigger",
                            trigger_model: freshData.trigger_model,
                            audience: freshData.audience ?? (freshData.sequences?.[0]?.content_setting ? reconstructAudience(freshData.sequences[0].content_setting) : null),
                            sequences: (freshData.sequences || []).map((step: any, idx: number) => ({
                                id: step.id,
                                order: step.step_order ?? idx,
                                action_name: step.action_name || `Step ${idx + 1}`,
                                type: step.content_type?.toLowerCase() || "email",
                                content_type: step.content_type || "",
                                fromName: step.from_name || "",
                                fromEmail: step.from_email || "",
                                subject: step.subject || "",
                                cc: step.cc || "",
                                bcc: step.bcc || "",
                                template: step.template_type || "",
                                customContent: step.customContent || null,
                                //wait_for: step.wait_for || "",
                                //wait_for_duration: step.wait_for_duration || "",
                                //execution_time: step.execution_time ? step.execution_time.slice(0, 5) : "",
                                wait_for: step.wait_for || "Minutes",
                                wait_for_duration: step.wait_for_duration || 1,
                                //execution_time: step.execution_time || null,
                                execution_time: step.execution_time ? step.execution_time.slice(0, 5) : "",
                                step_type: step.step_type || "",
                                system_type: step.system_type || "",
                                template_type: step.template_type || "",
                                template_id: step.template_id || null,
                                sequences_id: step.sequences_id || null,
                                content_tags: step.content_tags || "",
                                step_order: step.step_order || null,
                                whatsapp_template_id: step.whatsapp_template_id || null,
                                tag_id: Array.isArray(step.tags) ? step.tags.map((tag: any) => String(tag.id)) : [],
                                sent_limit: step.sent_limit,
                                email_settings: step.email_settings || [],
                                templates: step.templates || "",
                                match_type: step.reply?.type || "Contains Keyword",
                                trigger_keyword: Array.isArray(step.reply?.value)
                                    ? step.reply.value.join(", ")
                                    : (step.reply?.value || ""),
                            })),
                        },
                    ];
                    setTriggers(mappedTriggers);
                }
            }

            return newSequenceId; // ✅ return the correct sequenceId for Push Live

        } catch (error) {
            console.error("❌ Error saving workflow:", error);
            toast.error(t("sequence.save_workflow_fail"), { duration: 3000 });
            return null;
        } finally {
            setIsSaving(false);
        }
    };

    // ✅ Open Add Modal
    // const handleAddNewTrigger = () => {
    //   setSelectedTrigger(null);
    //   setSelectedIndex(null);
    //   setTriggerModalOpen(true);
    // };

    // ✅ Open Edit Modal (based on index)
    const handleEditTrigger = (trigger: any, index: number) => {

        setSelectedTrigger(trigger);
        setSelectedIndex(index);
        setTriggerModalOpen(true);
    };

    const toggleDay = (day: string) => {
        setSelectedDays((prev: string[]) =>
            prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
        );
    };

    const [taskReq, setTaskReq] = useState({
        slot: {
            start_time: "00:00",
            end_time: "00:00",
        },
    });

    useEffect(() => {
        const fetchSequence = async () => {
            if (!sequenceId) {
                console.warn("⚠️ No sequence ID found, skipping API call...");
                setSequenceTitle(null);
                return;
            }

            try {
                console.log("📡 Fetching sequence from backend...");
                const response = await getSequenceById(sequenceId, i18n.language);
                const timezonedata = await gettimezones();
                settimezones(timezonedata)
                //  console.log("🌍 Timezones:", timezonedata);
                // console.log("✅ Sequence fetched:", response);
                setSequenceData(response);
                if (response) {
                    // 🧠 Transform backend → frontend structure
                    const mappedTriggers = [
                        {
                            id: response.id,
                            name: response.title || "Default Trigger",
                            trigger_model: response.trigger_model,
                            audience: response.audience ?? (response.sequences?.[0]?.content_setting ? reconstructAudience(response.sequences[0].content_setting) : null),
                            sequences: (response.sequences || []).map((step: any, index: number) => {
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
                                    //wait_for: step.wait_for || "",
                                    //wait_for_duration: step.wait_for_duration || "",
                                    execution_time: formattedExecutionTime,
                                    step_type: step.step_type || "",
                                    system_type: step.system_type || "",
                                    content_type: step.content_type || "",
                                    template_type: step.template_type || "",
                                    template_id: step.template_id || null,
                                    sequences_id: step.sequences_id || null,
                                    content_tags: step.content_tags || "",
                                    step_order: step.step_order || null,
                                    publish_at: step.publish_at || false,
                                    whatsapp_template_id: step.whatsapp_template_id || null,
                                    tag_id: Array.isArray(step.tags)
                                        ? step.tags.map((tag: any) => String(tag.id))
                                        : [],
                                    sent_limit: step.sent_limit,
                                    email_settings: step.email_settings || [],
                                    templates: step.templates || "",
                                    wait_for: step.wait_for || "Minutes",
                                    wait_for_duration: step.wait_for_duration || 1,
                                    match_type: step.reply?.type || "Contains Keyword",
                                    trigger_keyword: Array.isArray(step.reply?.value)
                                        ? step.reply.value.join(", ")
                                        : (step.reply?.value || ""),
                                    //execution_time: step.execution_time || null,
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
    }, [sequenceId, i18n.language]);


    // ✅ Add Trigger
    // const handleAddTrigger = (newTrigger: { name: string }) => {
    //     setTriggers((prev) => [
    //         ...prev,
    //         {
    //             id: Date.now(),
    //             name: newTrigger.name,
    //             sequences: [],
    //         },
    //     ]);
    // };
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
    // ✅ Open Drawer for Add or Edit
    const handleOpenSequenceDrawer = (
        triggerId: number,
        insertIndex?: number,
        seqToEdit?: Sequence | null
    ) => {
        console.log("🧩 Opening Drawer:", { triggerId, insertIndex, seqToEdit });

        setActiveTriggerId(triggerId);
        setInsertPosition(typeof insertIndex === "number" ? insertIndex : null);
        setEditSequence(seqToEdit ?? null); // ✅ this holds your edit data
        setDrawerOpen(true);
    };

    const handleSaveSequence = (
        triggerId: number | null,
        data: SequenceFormData,
        insertIndex?: number,
        editSequenceId?: number | null
    ) => {
        // console.log("🔹 handleSaveSequence called with:");
        // console.log("triggerId:", triggerId);
        console.log("data:", data);
        // console.log("insertIndex:", insertIndex);
        // console.log("editSequenceId:", editSequenceId);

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
                    id: Date.now(),
                    order: insertIndex ?? t.sequences.length + 1,
                    step_order: insertIndex ?? t.sequences.length + 1,
                    title: data.actionName || `Stage ${t.sequences.length + 1}`,
                    type: data?.content_type?.toLowerCase() || "email",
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

    // const [actionMenuOpen, setActionMenuOpen] = useState(false);
    const menuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleClickOutside = (event: any) => {
            if (menuRef.current && !menuRef.current.contains(event.target)) {
                // setActionMenuOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    return (

        <div className="space-y-3 rounded-md bg-white">
            <div className='px-0 pb-0 block sm:hidden'>
                <h1 className="text-lg md:text-lg lg:text-xl font-bold">{t("sequence.sequence_header")} </h1>
            </div>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full gap-3">
                <TabsList className="grid w-full h-[49px] grid-cols-2 border-b bg-white sm:grid-cols-3 lg:grid-cols-5 shadow-none py-0 rounded-none px-0">
                    <TabsTrigger
                        value="overview"
                        className="relative pb-2 h-[40px] text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    >
                        {t("sequence.overview")}
                    </TabsTrigger>
                    <TabsTrigger
                        value="settings"
                        disabled={!sequenceId}
                        className="relative pb-2 h-[40px] text-base font-medium data-[state=active]:text-[var(--crm-btn-color)] px-4 text-gray-600 after:absolute after:bottom-0 after:left-0 after:h-[2px] after:w-full after:bg-[#5D5BD4] after:scale-x-0 data-[state=active]:after:scale-x-100 after:transition-transform data-[state=active]:shadow-none data-[state=active]:bg-[#F9F9FF] py-6"
                    >
                        {t("sequence.settings")}
                    </TabsTrigger>
                </TabsList>

                {/* -------- OVERVIEW TAB -------- */}
                <TabsContent value="overview" className="bg-image min-h-[calc(100vh-200px)] rounded-xl pt-3 p-3 sm:p-5">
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
                        <div className="w-full sm:w-[575px] relative flex flex-col items-center">
                            <SequenceTitleComponent
                                titleError={titleError}
                                sequenceTitle={sequenceTitle}
                                setSequenceTitle={setSequenceTitle}
                                setTitleError={setTitleError}
                                isLive={!!sequenceData?.publish_at}
                            />
                            {triggers.length === 0 ? (
                                <AddTrigar setTriggerModalOpen={setTriggerModalOpen} />
                            ) : (
                                triggers.map((trigger, index) => (
                                    <div key={trigger.id} className="w-full mb-10">
                                        {/* Trigger header */}
                                        <div className="border rounded-lg px-3 sm:px-5 py-4 bg-white shadow-sm flex justify-between">
                                            <h3 className="w-[90%] flex items-center justify-center text-center font-semibold text-blue-600 mb-0 leading-none">
                                                {trigger.name}
                                            </h3>
                                            {!sequenceData?.publish_at && (
                                                <span>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        onClick={() => handleEditTrigger(trigger, index)} // ✅ index-based
                                                        disabled={!!sequenceData?.publish_at}
                                                        className={(!!sequenceData?.publish_at) ? "opacity-50 cursor-not-allowed" : ""}
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </Button>
                                                </span>
                                            )}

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
                                            <TrigarList
                                                trigarId={trigger.id}
                                                index={index}
                                                handleOpenSequenceDrawer={handleOpenSequenceDrawer}
                                                sequenceData={sequenceData}
                                            />


                                            {trigger.sequences.map((seq, index) => {
                                                const isAuto = trigger?.name === "Email Campaign" && trigger?.trigger_model === "Contacts" && (seq.step_order !== 1 && index !== 0);

                                                return (
                                                    <div key={seq.id} className="flex flex-col items-center w-full">
                                                        {/* WAIT STEP (below each sequence) */}
                                                        {!isAuto && (
                                                            <div className="bg-[#eee] shadow-sm border rounded-md px-2 sm:px-4 py-3 flex justify-between items-center w-full mt-0 mb-3 z-10 gap-4">
                                                                {/* LEFT SIDE — Wait for X Days/Hours/etc */}
                                                                <WaitDurationSelector
                                                                    triggerId={trigger.id}
                                                                    seq={seq}
                                                                    handleSequenceWaitChange={handleSequenceWaitChange}

                                                                />

                                                                {/* RIGHT SIDE — Execution Time */}
                                                                {(seq.wait_for === "Days" || seq.wait_for === "Scheduled Days") && (
                                                                    <ExecutionTimeSelector
                                                                        value={seq.execution_time || ""}
                                                                        isLive={!!sequenceData?.publish_at}
                                                                        onChange={(val: any) =>
                                                                            handleSequenceWaitChange(trigger.id, seq.id, "execution_time", val)
                                                                        }
                                                                    />
                                                                )}

                                                            </div>
                                                        )}

                                                        {/* SEQUENCE CARD */}
                                                        <SequenceCard
                                                            seq={seq}
                                                            handleOpenSequenceDrawer={handleOpenSequenceDrawer}
                                                            triggerId={trigger.id}
                                                            index={index}
                                                            isLive={!!sequenceData?.publish_at}
                                                        />

                                                        {/* Add button between sequences */}
                                                        <div className="w-full flex justify-center mb-5 mt-4">
                                                            <button
                                                                onClick={() => {
                                                                    console.log("sequence 👉", sequenceData);

                                                                    if (!sequenceData?.publish_at) {
                                                                        handleOpenSequenceDrawer(trigger.id, index + 1);
                                                                    }
                                                                }}
                                                                disabled={!!sequenceData?.publish_at}
                                                                className={`relative z-10 border rounded-full px-2 
                                                                     ${sequenceData?.publish_at
                                                                        ? "bg-gray-200 border-gray-300 text-gray-400 cursor-not-allowed"
                                                                        : "bg-gray-100 border-gray-300 hover:bg-gray-200 text-gray-600"}`}
                                                            >
                                                                <span className="text-lg font-semibold">+</span>
                                                            </button>


                                                        </div>
                                                    </div>
                                                );
                                            })}

                                            {/* Append End button */}
                                            <div className="w-full flex justify-center mt-4">
                                                <button className="relative z-10 bg-gray-100 border border-gray-300 rounded-full px-2 hover:bg-gray-200">
                                                    <span className="text-sm font-semibold text-gray-600 px-1">{t("sequence.end")}</span>
                                                </button>
                                            </div>
                                        </div>

                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                    <div className="fixed bottom-4 left-0 right-0 flex justify-center sm:justify-end gap-2 flex-wrap px-3 sm:px-6 z-50">
                        <Button
                            className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-5 py-2 rounded-md"
                            variant="outline"
                            onClick={handleCancel}
                        >
                            {t("sequence.button_cancel")}
                        </Button>

                        <Button
                            className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isSaving || !!sequenceData?.publish_at}
                            onClick={() => handleSaveWorkflow(0, 0)}
                        >
                            {isSaving ? t("sequence.processing") : sequenceId ? t("sequence.update_workflow") : t("sequence.save_workflow")}
                        </Button>

                        <Button
                            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2 rounded-md disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={isPushingLive || !!sequenceData?.publish_at}
                            onClick={handlePushLive}
                        >
                            {isPushingLive ? t("sequence.processing") : t("sequence.push_live")}
                        </Button>
                    </div>

                </TabsContent>
                <TabsContent value="settings">
                    <WorkflowSettings
                        allowReentry={allowReentry}
                        setAllowReentry={setAllowReentry}
                        allowMultiple={allowMultiple}
                        setAllowMultiple={setAllowMultiple}
                        allowStopResponse={allowStopResponse}
                        setAllowStopResponse={setAllowStopResponse}
                        allowSpecificTime={allowSpecificTime}
                        setAllowSpecificTime={setAllowSpecificTime}
                        allowMarkAsRead={allowMarkAsRead}
                        setAllowMarkAsRead={setAllowMarkAsRead}
                        selectedDays={selectedDays}
                        toggleDay={toggleDay}
                        days={days}
                        setSelectedDays={setSelectedDays}
                        taskReq={taskReq}
                        setTaskReq={setTaskReq}
                        sequenceId={sequenceId}
                        sequenceData={sequenceData}
                        setActiveTab={setActiveTab}
                        setSequenceData={setSequenceData}
                        timezone={timezones}
                    />
                </TabsContent>
            </Tabs>

            {/* Modals */}
            <AddTrigger
                open={triggerModalOpen}
                onClose={setTriggerModalOpen}
                onSave={handleAddTrigger}
                existingTrigger={selectedTrigger}

            />

            {/* Drawer for Add/Edit */}
            {activeTriggerId && (
                (() => {
                    const activeTrigger = triggers.find(t => t.id === activeTriggerId);
                    const activeIndex = triggers.findIndex(t => t.id === activeTriggerId);

                    if (!activeTrigger) return null;
                    console.log("🧩 editSequence:", editSequence);

                    return (
                        <AddSequence
                            key={activeTrigger.id}
                            open={drawerOpen}
                            onClose={setDrawerOpen}
                            index={insertPosition ?? activeIndex}
                            selectedTrigger={triggers}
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
                                        actionName: editSequence.action_name ?? "",
                                        system_type: editSequence.system_type ?? "",
                                        content_type: editSequence.content_type ?? "",
                                        template_type: editSequence.template_type ?? "",
                                        template_id: editSequence.template_id ?? undefined,
                                        sequences_id: editSequence.sequences_id ?? undefined,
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
                                        email_settings: editSequence.email_settings || [],
                                        templates: editSequence.template || "",
                                        match_type: editSequence.match_type || "Contains Keyword",
                                        trigger_keyword: editSequence.trigger_keyword || "",
                                    }
                                    : null
                            }
                        />

                    );
                })()
            )}

            {/* Blocker Confirmation Dialog */}
            <AlertDialog open={blocker?.status === 'blocked'}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>{t("common.confirm")}</AlertDialogTitle>
                        <AlertDialogDescription>
                            Can you please finish your sequence flow, otherwise your email campaign step flow was not saved. If you want to proceed to click confirm button and If click back button, the rest of the sequence need to do that
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => blocker?.reset?.()}>Back</AlertDialogCancel>
                        <AlertDialogAction onClick={() => blocker?.proceed?.()}>Confirm</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}