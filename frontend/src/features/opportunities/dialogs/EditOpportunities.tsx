import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectLabel,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { useEffect, useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import gMeetIcon from "@/assets/GMeet.svg"
import zoomIcon from "@/assets/zoomIcon.svg"
import inPersonIcon from "@/assets/inPersonIcon.svg"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import CreationModel from "../common/CreationModel";
import ConfirmDeleteTask from "./ConfirmDeleteTask";
import { ChevronDown, Search, Trash2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { getNotes, getTasks } from "@/api/contact";
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import ConfirmDeleteNotes from "./ConfirmDeleteNotes";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { FormControl, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Controller, FormProvider, useForm } from "react-hook-form";
import { getOpportunityById, updateOpportunity, getContact, getEmployees, getIndustryTypes, getOpportunityStages, getPipelines, getStatuses, getFollowUps, getInterested, getIndustries } from "@/api/Opportunity";
import { toast } from "sonner";
import { AxiosError } from "axios";
import { getTags } from "@/api/contact";


type Pipeline = {
    id: number
    name: string
    stages?: Stage[]
}

type Stage = {
    id: number
    name: string
}

type Status = {
    id: number
    status: string
}

type Tag = {
    id: number
    name: string
}

type Employee = {
    id: number
    username: string
    employee_id: string
    first_name?: string
    last_name?: string
}

type IndustryType = {
    id: number
    name: string
}

interface Contact {
    id: number;
    first_name: string;
    last_name: string;
}
type TabKey = "opportunity details" | "manage appointment" | "tasks" | "notes";
const tabs: { value: TabKey; label: string }[] = [
    { value: "opportunity details", label: "Opportunity Details" },
    { value: "manage appointment", label: "Manage Appointment" },
    { value: "tasks", label: "Tasks" },
    { value: "notes", label: "Notes" }
];
type Props = {
    open: boolean;
    setOpen: (open: boolean) => void;
}

type TaskCardProps = {
    title: string
    user: string
    date: string
    status: "Overdue" | "Completed" | "Upcoming"
    onDelete?: () => void
}

function transformTasks(rawTasks: any[]) {
    // Step 1: sort by start_date
    const sorted = [...rawTasks].sort(
        (a, b) => new Date(a.start_date).getTime() - new Date(b.start_date).getTime()
    );

    // Step 2: reduce into grouped structure
    return sorted.reduce((acc, task) => {
        const dateObj = new Date(task.start_date);

        // Month-Year header (e.g. "Aug, 2025")
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Simplified task
        const formattedTask = {
            id: task.id,
            title: task.title,
            user: `${task.contact?.first_name || ""} ${task.contact?.last_name || ""}`.trim(),
            date: task.formatted_start_date, // already "dd/mm/yyyy"
            status: task.status || "Upcoming", // fallback if null
        };

        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(formattedTask);

        return acc;
    }, {} as Record<string, { title: string; user: string; date: string; status: string }[]>);
}

function TaskCard({ title, user, date, status, onDelete }: TaskCardProps) {
    const statusColor = {
        Overdue: "bg-red-100 text-red-600",
        Completed: "bg-green-100 text-green-600",
        Upcoming: "bg-purple-100 text-purple-600",
    }[status];

    return (
        <div className="border rounded-xl p-3 flex flex-col gap-2 shadow-sm mb-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                        <div className="flex flex-col gap-2">
                            <h5 className="font-semibold text-sm text-black">{title}</h5>

                            <div className="flex items-center gap-2">
                                <img
                                    src="/images/ClientInfoIcons/avatarTest.svg"
                                    alt="avatar"
                                    className="rounded-full w-5 h-5"
                                />
                                <p className="text-sm text-[#535862]">{user}</p>
                            </div>

                            <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/calender.svg"
                                    alt="calendar"
                                    className="w-4 h-4"
                                />
                                <span>Start Date:</span>
                                <span className="text-black font-medium">{date}</span>
                            </div>
                        </div>

                        <div className="flex flex-col sm:items-end items-start gap-2">
                            <span
                                className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}
                            >
                                {status}
                            </span>

                            {user && <div className="items-center gap-2 hidden sm:invisible sm:flex">
                                <img
                                    src="/images/ClientInfoIcons/avatarTest.svg"
                                    alt="avatar"
                                    className="rounded-full w-5 h-5"
                                />
                                <p className="text-sm text-[#535862]">{user}</p>
                            </div>}

                            <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
                                <img
                                    src="/images/ClientInfoIcons/duedate.svg"
                                    alt="due date"
                                    className="w-4 h-4"
                                />
                                <span>Due Date:</span>
                                <span className="text-black font-medium">{date}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <button className="text-gray-400 hover:text-red-500 self-end sm:self-auto" onClick={onDelete}>
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}

type Note = {
    id: string;
    author: string;
    avatar: string;
    content: string;
    date: string;
}

function transformNotes(rawData: any[]) {
    return rawData.reduce((acc, item) => {
        // Format month & year key ("Aug, 2025")
        const dateObj = new Date(item.date);
        const monthYear = dateObj.toLocaleString("en-US", {
            month: "short",
            year: "numeric",
        });

        // Format readable date ("Aug 17, 2025")
        const formattedDate = dateObj.toLocaleString("en-US", {
            month: "short",
            day: "2-digit",
            year: "numeric",
        });

        // Construct transformed note
        const note = {
            id: String(item.id),
            author: `${item.contact?.first_name || ""} ${item.contact?.last_name || ""}`.trim(),
            avatar: item.contact?.profile || "",
            content: item.note,
            date: formattedDate,
        };

        // Push into grouped object
        if (!acc[monthYear]) {
            acc[monthYear] = [];
        }
        acc[monthYear].push(note);

        return acc;
    }, {} as Record<string, any[]>);
}


type NoteCardProps = Note & {
    onDelete?: () => void;
}

function NoteCard({ author, avatar, content, date, onDelete }: NoteCardProps) {
    const [expanded, setExpanded] = useState(false);

    const toggleExpanded = () => setExpanded((prev) => !prev);

    return (
        <div className="border rounded-xl p-4 flex flex-col gap-2 shadow-sm bg-white">
            <div className="flex flex-col sm:flex-row justify-between gap-4 w-full">
                <div className="flex flex-col gap-2 w-full">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap min-w-0">
                            {content.length > 100 && (
                                <button onClick={toggleExpanded} className="text-xs underline w-fit shrink-0">
                                    {expanded ? (
                                        <img
                                            src="/images/clientdetail/Uparrow.svg"
                                            alt="Collapse content"
                                            className="text-[#64748B]"
                                        />
                                    ) : (
                                        <img
                                            src="/images/clientdetail/Downarrow.svg"
                                            alt="Expand content"
                                            className=""
                                        />
                                    )}
                                </button>
                            )}
                            {/* <img
                                src={avatar}
                                alt={author || "Author"}
                                className="w-6 h-6 rounded-full shrink-0"
                            /> */}
                            <Avatar className='h-8 w-8'>
                                <AvatarImage src='/avatars/01.png' alt={avatar || 'User'} />
                                <AvatarFallback>
                                    {author ? author.charAt(0).toUpperCase() : 'U'}
                                </AvatarFallback>
                            </Avatar>
                            <p className="font-semibold text-sm text-black truncate">{author || "User"}</p>
                        </div>

                        <p className="text-xs text-[#535862] whitespace-nowrap">{date}</p>
                    </div>

                    <p className={`text-sm text-gray-700 ${!expanded ? "line-clamp-2" : ""}`}>
                        {content}
                    </p>
                </div>

                <div className="flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0">
                    <button onClick={onDelete} className="text-gray-400 hover:text-red-500">
                        <Trash2 className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
}

const DatePickerInput = ({
    control,
    name,
    label,
    placeholder = "Pick a date",
}: {
    control: any;
    name: string;
    label?: string;
    placeholder?: string;
}) => {
    return (
        <Controller
            control={control}
            name={name}
            render={({ field }) => {
                const dateValue: Date | undefined =
                    field.value instanceof Date
                        ? field.value
                        : typeof field.value === "string" && field.value !== ""
                            ? new Date(field.value)
                            : undefined;

                return (
                    <FormItem className="flex flex-col">
                        {label && <FormLabel>{label}</FormLabel>}
                        <Popover>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            "w-full pl-3 text-left font-normal",
                                            !dateValue && "text-muted-foreground"
                                        )}
                                    >
                                        {dateValue ? format(dateValue, "PPP") : <span>{placeholder}</span>}
                                        <img
                                            src="/images/clientdetail/calenderIcon.svg"
                                            alt="calendar icon"
                                            className="ml-auto h-4 w-4 "
                                        />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar mode="single" selected={dateValue} onSelect={field.onChange} initialFocus />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
};

// type FormValues = {
//     expectedClosingDate?: Date;
//     estimatedMoveInDate?: Date;
//     intendedClosingDay?: Date;
//     notesModifiedDate?: Date;
//     tags: number[];
//     attachment?: string
// };

type FormValues = {
    primaryContactName: string;
    primaryEmail: string;
    primaryPhoneNo: string;
    additionalContacts: number[];
    opportunityName: string;
    pipelineId: number | null;
    stageId: number | null;
    statusId: number | null;
    opportunityValue: string;
    ownerId: number | null;
    followerId: number | null;
    businessName: string;
    opportunitySource: string;
    tags: number[];
    industryTypeId: number | null;
    followUpId: number | null;
    expectedClosingDate: string | null;
    estimatedMoveInDate: string | null;
    industry: string | null;
    priority: string | null;
    interestedId: number | null;
    intendedClosingDay: string | null;
    notesModifiedDate: string | null;
    attachment?: File | null;
};

type OpportunityDetailProps = {
    data: any;
};

function normalizeOpportunityData(apiData: any): FormValues {
    if (!apiData) {
        return {
            primaryContactName: "",
            primaryEmail: "",
            primaryPhoneNo: "",
            additionalContacts: [],
            opportunityName: "",
            pipelineId: null,
            stageId: null,
            statusId: null,
            opportunityValue: "",
            ownerId: null,
            followerId: null,
            businessName: "",
            opportunitySource: "",
            tags: [],
            industryTypeId: null,
            followUpId: null,
            expectedClosingDate: null,
            estimatedMoveInDate: null,
            industry: null,
            priority: null,
            interestedId: null,
            intendedClosingDay: null,
            notesModifiedDate: null,
            attachment: null,
        };
    }

    return {
        primaryContactName: apiData?.contact
            ? `${apiData.contact.first_name} ${apiData.contact.last_name}`
            : "",
        primaryEmail: apiData?.email ?? "",
        primaryPhoneNo: apiData?.phone_no ?? "",
        additionalContacts: [],

        opportunityName: apiData?.opportunity_name ?? "",
        pipelineId: apiData?.pipline_id ?? null,
        stageId: apiData?.opportunity_stage_id ?? null,
        statusId: apiData?.opportunity_status_id ?? null,
        opportunityValue: apiData?.opportunity_value ?? "",
        ownerId: apiData?.owner?.id ?? null,
        followerId: apiData?.follower?.id ?? null,
        businessName: apiData?.business_name ?? "",
        opportunitySource: apiData?.opportunity_source ?? "",

        tags: apiData?.tags?.map((t: any) => t.id) ?? [],

        industryTypeId: apiData?.industryType?.id ?? null,
        followUpId: apiData?.followUp?.id ?? null,
        expectedClosingDate: apiData?.expected_closing_date ?? null,
        estimatedMoveInDate: apiData?.contact?.estimated_move_in ?? null,
        industry: apiData?.industry?.name ?? null,
        priority: apiData?.priority ?? null,
        interestedId: apiData?.interested?.id ?? null,
        intendedClosingDay: apiData?.intended_closing_day ?? null,
        notesModifiedDate: apiData?.notes_modified_date ?? null,
        attachment: null,
    };
}


export function OpportunityDetail({ data }: OpportunityDetailProps) {
    const [loading, setLoading] = useState(false);
    const [pipelines, setPipelines] = useState<Pipeline[]>([]);
    const [stages, setStages] = useState<Stage[]>([]);
    const [statuses, setStatuses] = useState<Status[]>([]);
    const [employees, setEmployees] = useState<Employee[]>([]);
    const [contacts, setContacts] = useState<Contact[]>([]);
    const [tags, setTags] = useState<Tag[]>([]);
    const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([]);
    const [followUps, setFollowUps] = useState<any[]>([]);
    const [industries, setIndustries] = useState<any[]>([]);
    const [interestedList, setInterestedList] = useState<any[]>([]);


    const fetchSelectData = async () => {
        try {
            const [pipelinesRes, statusesRes, employeesRes, contactsRes, tagsRes, industryTypesRes, followUpsRes, industriesRes, interestedRes] = await Promise.all([
                getPipelines(),
                getStatuses(),
                getEmployees(),// here we should take onwer and follower
                getContact(),
                getTags(),
                getIndustryTypes(),
                getFollowUps(),
                getIndustries(),
                getInterested(),
            ]);
            setPipelines(pipelinesRes);
            setStatuses(statusesRes);
            setEmployees(employeesRes);
            setContacts(contactsRes);
            setTags(tagsRes);
            setIndustryTypes(industryTypesRes);
            setFollowUps(followUpsRes);
            setIndustries(industriesRes);
            setInterestedList(interestedRes);
        } catch (err) {
            console.error("Failed fetching select data: ", err);
        }
    };


    // 3. useEffect to fetch select options on dialog open
    useEffect(() => {
        fetchSelectData();
    }, [open]);


    const form = useForm<FormValues>({
        // defaultValues: {
        //     tags: [],
        //     ...data,
        // },
        defaultValues: normalizeOpportunityData(data),
    });
    // console.log("oppp", data);

    const { control, watch, setValue, reset, handleSubmit } = form;

    const pipelineId = watch("pipelineId");
    useEffect(() => {
        if (pipelineId) {
            getOpportunityStages(pipelineId)
                .then((res) => setStages(res))
                .catch(() => setStages([]));
        } else {
            setStages([]);
        }
    }, [pipelineId]);

    const selectedTags = watch("tags");
    const additionalContactsSelected = watch("additionalContacts");

    useEffect(() => {
        // if (data) reset(normalizeOpportunityData(data));
        if (data) {
            setLoading(true);
            const normalizedData = normalizeOpportunityData(data);
            reset(normalizedData);
            setLoading(false);
        }
    }, [data, reset]);

    const toggleTag = (tagId: number) => {
        const newTags = selectedTags.includes(tagId)
            ? selectedTags.filter((id) => id !== tagId)
            : [...selectedTags, tagId];
        setValue("tags", newTags);
    };
    const toggleAdditionalContact = (contactId: number) => {
        let newContacts = additionalContactsSelected ?? [];
        if (newContacts.includes(contactId)) {
            newContacts = newContacts.filter((id) => id !== contactId);
        } else {
            if (newContacts.length < 10) newContacts.push(contactId);
        }
        setValue("additionalContacts", newContacts);
    };

    function mapFormToPayload(values: FormValues) {
        const payload: any = {
            opportunity_name: values.opportunityName,
            opportunity_value: values.opportunityValue,
            pipline_id: values.pipelineId,
            opportunity_stage_id: values.stageId,
            opportunity_status_id: values.statusId,
            owner_id: values.ownerId,
            follower_id: values.followerId,
            business_name: values.businessName,
            opportunity_source: values.opportunitySource,
            tag_ids: values.tags,
            industry_type_id: values.industryTypeId,
            follow_up_id: values.followUpId,
            expected_closing_date: values.expectedClosingDate,
            industry: values.industry,
            priority: values.priority,
            interested_id: values.interestedId,
            intended_closing_day: values.intendedClosingDay,
            notes_modified_date: values.notesModifiedDate,
            _method: "PUT",
            contact_id: data?.contact?.id,
            additional_contact_ids: values.additionalContacts,
        };

        if (values.attachment) {
            const formData = new FormData();
            Object.entries(payload).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    if (Array.isArray(value)) {
                        value.forEach(v => formData.append(`${key}[]`, v));
                    } else {
                        formData.append(key, value as any);
                    }
                }
            });
            formData.append("attachment", values.attachment);
            return formData;
        }

        return payload;
    }
    // console.log(data.id, 'data.id');

    const onSubmit = async (values: FormValues) => {
        try {
            setLoading(true);
            const payload = mapFormToPayload(values);
            await updateOpportunity(data.id, payload);
            // alert("Opportunity updated successfully ✅");
            console.log("Opportunity updated successfully ");
            toast.success("Opportunity updated successfully", { duration: 3000 });

        } catch (error) {
            const err = error as AxiosError<any>;
            console.error("Update failed:", err);

            const responseMessage =
                err.response?.data?.message ||
                "Something went wrong while updating the opportunity.";

            const fieldErrors = err.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <FormProvider {...form}>
            <form onSubmit={handleSubmit(onSubmit)}>
                <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">
                    Contact Details
                </h3>
                {loading && (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        <p className="mt-2 text-gray-600 text-sm">Submitting contact data...</p>
                    </div>
                )}
                <div className="grid grid-cols-2 gap-4 p-2">
                    <div>
                        <Controller
                            control={control}
                            name="primaryContactName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">
                                        Primary Contact Name<span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        {...field}
                                        placeholder="Enter Primary Contact Name"
                                        className="border-2"
                                    />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="primaryEmail"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Primary Email</Label>
                                    <Input
                                        {...field}
                                        placeholder="Enter Primary Email"
                                        className="border-1"
                                    />
                                </div>
                            )}
                        />
                    </div>

                    <div className="space-y-2">
                        <Controller
                            control={control}
                            name="primaryPhoneNo"
                            render={({ field }) => (
                                <div className="space-y-2">
                                    <Label>Primary Phone No</Label>
                                    <div className="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300">
                                        <div className="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                            <img
                                                src="/images/clientdetail/flagIcon.svg"
                                                alt="US Flag"
                                                className="w-5 h-5 object-contain"
                                            />
                                            <ChevronDown className="w-3 h-3 text-gray-500" />
                                        </div>
                                        <input
                                            {...field}
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder="Enter Primary Phone No"
                                            className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                        />
                                    </div>
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Additional Contacts (Max:10)</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                    type="button"
                                    variant="outline"
                                    className="w-full justify-between"
                                >
                                    {additionalContactsSelected && additionalContactsSelected.length > 0
                                        ? `${additionalContactsSelected.length} selected`
                                        : "Add Additional Contacts"}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                sideOffset={4}
                                style={{ width: "var(--radix-popover-trigger-width)" }}
                                className="p-2 max-h-[200px] overflow-y-auto"
                            >
                                <div className="flex flex-col gap-2">
                                    {contacts.length > 0 ? (
                                        contacts.map((contact) => (
                                            <label
                                                key={contact.id}
                                                className="flex items-center space-x-2 cursor-pointer"
                                            >
                                                <Checkbox
                                                    checked={additionalContactsSelected?.includes(contact.id) || false}
                                                    onCheckedChange={() => toggleAdditionalContact(contact.id)}
                                                    className="h-5 w-5 border border-gray-300"
                                                />
                                                <span className="text-sm">
                                                    {contact.first_name} {contact.last_name}
                                                </span>
                                            </label>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No Data Found</p>
                                    )}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
                <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1 mt-6">
                    Opportunity Details
                </h3>
                <div className="grid grid-cols-2 gap-4 p-2">

                    <div>
                        <Controller
                            control={control}
                            name="opportunityName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Name</Label>
                                    <Input {...field} placeholder="Enter Opportunity Name" />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Pipeline</Label>
                        <Controller
                            control={control}
                            name="pipelineId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Pipeline" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {pipelines.length > 0 ? (
                                            pipelines.map((p) => (
                                                <SelectItem key={p.id} value={String(p.id)}>
                                                    {p.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Stage</Label>
                        <Controller
                            control={control}
                            name="stageId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Stage" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {stages.length > 0 ? (
                                            stages.map((s) => (
                                                <SelectItem key={s.id} value={String(s.id)}>
                                                    {s.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Status</Label>
                        <Controller
                            control={control}
                            name="statusId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Status" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {statuses.length > 0 ? (
                                            statuses.map((st) => (
                                                <SelectItem key={st.id} value={String(st.id)}>
                                                    {st.status}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="opportunityValue"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Value</Label>
                                    <Input {...field} type="number" step="0.01" />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Owner</Label>
                        <Controller
                            control={control}
                            name="ownerId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Owner" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {employees.length > 0 ? (
                                            employees.map((emp) => (
                                                <SelectItem key={emp.id} value={String(emp.id)}>
                                                    {emp.first_name} {emp.last_name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Followers</Label>
                        <Controller
                            control={control}
                            name="followerId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Follower" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {employees.length > 0 ? (
                                            employees.map((emp) => (
                                                <SelectItem key={emp.id} value={String(emp.id)}>
                                                    {emp.first_name} {emp.last_name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="businessName"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Business Name</Label>
                                    <Input {...field} />
                                </div>
                            )}
                        />
                    </div>

                    <div>
                        <Controller
                            control={control}
                            name="opportunitySource"
                            render={({ field }) => (
                                <div>
                                    <Label className="text-sm mb-2">Opportunity Source</Label>
                                    <Input {...field} />
                                </div>
                            )}
                        />
                    </div>

                    <div className="space-y-2">
                        <Label>Tags</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button type="button" variant="outline" className="w-full justify-between">
                                    {selectedTags.length === 0 ? (
                                        <span className="text-slate-500">Select Tags</span>
                                    ) : selectedTags.length === 1 ? (
                                        tags.find((tag) => tag.id === selectedTags[0])?.name
                                    ) : (
                                        `${selectedTags.length} selected`
                                    )}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent
                                align="start"
                                sideOffset={4}
                                style={{ width: "var(--radix-popover-trigger-width)" }}
                                className="p-2 max-h-[200px] overflow-y-auto"
                            >
                                <div className="flex flex-col gap-2">
                                    {tags.length > 0 ? (
                                        tags.map((tag) => (
                                            <label key={tag.id} className="flex items-center space-x-2 cursor-pointer">
                                                <Checkbox
                                                    checked={selectedTags.includes(tag.id)}
                                                    onCheckedChange={() => toggleTag(tag.id)}
                                                    className="h-5 w-5 border border-gray-300"
                                                />
                                                <span className="text-sm">{tag.name}</span>
                                            </label>
                                        ))
                                    ) : (
                                        <p className="text-sm text-gray-500">No Data Found</p>
                                    )}
                                </div>
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Industry Type</Label>
                        <Controller
                            control={control}
                            name="industryTypeId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Industry Type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {industryTypes.length > 0 ? (
                                            industryTypes.map((ind) => (
                                                <SelectItem key={ind.id} value={String(ind.id)}>
                                                    {ind.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Follow Up</Label>
                        <Controller
                            control={control}
                            name="followUpId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Follow Up" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {followUps.length > 0 ? (
                                            followUps.map((fu) => (
                                                <SelectItem key={fu.id} value={String(fu.id)}>
                                                    {fu.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Expected Closing Date</Label>
                        <DatePickerInput control={control} name="expectedClosingDate" />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Estimated Move In Date</Label>
                        <DatePickerInput control={control} name="estimatedMoveInDate" />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Industry</Label>
                        <Controller
                            control={control}
                            name="industry"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(val)} value={field.value ?? ""}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Industry" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {industries.length > 0 ? (
                                            industries.map((ind: any) => (
                                                <SelectItem key={ind.id} value={ind.name}>
                                                    {ind.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Priority</Label>
                        <Select>
                            <SelectTrigger className="w-full border-1">
                                <SelectValue placeholder={data?.priority ? "Select Priority" : "No Data Found"} />
                            </SelectTrigger>
                            <SelectContent>
                                {data?.priority ? (
                                    <SelectItem value={String(data.priority)}>{data.priority}</SelectItem>
                                ) : (
                                    <SelectItem value="no-data" disabled>No Data Found</SelectItem>
                                )}
                            </SelectContent>
                        </Select>
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Interested</Label>
                        <Controller
                            control={control}
                            name="interestedId"
                            render={({ field }) => (
                                <Select onValueChange={(val) => field.onChange(Number(val))} value={String(field.value ?? "")}>
                                    <SelectTrigger className="w-full border-1">
                                        <SelectValue placeholder="Select Interested" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {interestedList.length > 0 ? (
                                            interestedList.map((i) => (
                                                <SelectItem key={i.id} value={String(i.id)}>
                                                    {i.name}
                                                </SelectItem>
                                            ))
                                        ) : (
                                            <SelectItem value="no-data" disabled>
                                                No Data Found
                                            </SelectItem>
                                        )}
                                    </SelectContent>
                                </Select>
                            )}
                        />
                    </div>
                    <div>
                        <Label className="text-sm mb-2">Intended Day of Closing</Label>
                        <DatePickerInput control={control} name="intendedClosingDay" />
                    </div>

                    <div>
                        <Label className="text-sm mb-2">Notes Modified Date</Label>
                        <DatePickerInput control={control} name="notesModifiedDate" />
                    </div>
                </div>

                <div className="col-span-2">
                    <Label className="text-sm mb-2">Add Attachment</Label>
                    <Controller
                        control={control}
                        name="attachment"
                        render={({ field }) => (
                            <div
                                className="border-2 border-dashed border-black rounded-lg p-6 text-center items-center text-sm text-gray-500 cursor-pointer bg-white hover:bg-gray-50"
                                onClick={() => document.getElementById("fileInput")?.click()}
                            >
                                <input
                                    id="fileInput"
                                    type="file"
                                    accept=".png,.jpg,.jpeg,.pdf"
                                    className="hidden"
                                    onChange={(e) => {
                                        if (e.target.files && e.target.files[0]) {
                                            field.onChange(e.target.files[0]); // store in react-hook-form
                                        }
                                    }}
                                />
                                <img src="/images/Opportunity/upload.svg" alt="upload" className="mx-auto mb-2" />
                                <p>
                                    {field.value
                                        ? field.value.name
                                        : "Click to upload or drag and drop"}
                                </p>
                                <p className="text-xs">PNG, JPG (max. 800x400px) or PDF</p>
                            </div>
                        )}
                    />
                </div>


                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mt-6">
                    <div className="flex flex-col gap-1 text-sm text-muted-foreground">
                        <p>
                            Created By: <span className="text-[#455DE4]">Brandon Aminoff</span>
                        </p>
                        <p>
                            Created On: <span className="text-black">Jul 15 2025, 05:34pm (GMT +04)</span>
                        </p>
                    </div>
                    <div className="flex gap-4 mt-4 sm:mt-0">
                        <Button className="px-10 py-5" variant="outline">
                            Cancel
                        </Button>
                        <Button className="px-10 py-5" type="submit" disabled={loading}>
                            {loading ? "Updating..." : "Update"}
                        </Button>
                    </div>
                </div>
            </form>
        </FormProvider>
    );
}
const EditOpportunities = ({ open, setOpen }: Props) => {
    const { id }: any = useSearch({ from: '/$identifier/_authenticated/opportunities/' })
    const [loading, setLoading] = useState(false)
    const [showCreationModel, setShowCreationModel] = useState(false)
    const [notesData, setNotesData] = useState<any[]>([])
    const [taskData, setTaskData] = useState<any[]>([])
    const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false)
    const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false)
    const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0)
    const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0)
    const [activeTab, setActiveTab] = useState<TabKey>("tasks")
    const [searchTasks, setSearchTasks] = useState("")
    const [searchNotes, setSearchNotes] = useState("")
    const [opportunityData, setOpportunityData] = useState<any>(null);

    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline)

    const fetchAllNotes = async () => {
        try {
            const response = await getNotes(id, "opportunity_id")
            const formattedData = transformNotes(response)
            setNotesData(formattedData)
        } catch (error) {

        }
    }

    const fetchAllTasks = async () => {
        try {
            const response = await getTasks(id, "opportunity_id")
            const formattedData = transformTasks(response)
            const filteredTasks = formattedData.filter((task: any) => {
                const search = searchTasks.toLowerCase();
                setTaskData(filteredTasks)
                return (
                    task.title.toLowerCase().includes(search) ||
                    task.user.toLowerCase().includes(search) ||
                    task.date.toLowerCase().includes(search) ||
                    task.status.toLowerCase().includes(search)
                );
            });
        } catch (error) {

        }
    }

    useEffect(() => {
        fetchAllNotes()
        fetchAllTasks()
    }, [open])
    useMemo(() => {
        fetchAllNotes()
        fetchAllTasks()
    }, [isAnyThingChangedInOpportunities])

    useEffect(() => {
        if (id && open) {
            getOpportunityById(id).then(setOpportunityData).catch(console.error);
        }
    }, [id, open]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogContent className="sm:max-w-[925px] border-none h-auto rounded-3xl">
                <DialogHeader>
                    <DialogTitle>{'Edit' + selectedPipeline}</DialogTitle>
                </DialogHeader>
                <div className="rounded-xl p-2 h-full min-h-[365px] flex flex-col">
                    <Tabs onValueChange={(value) => {
                        setShowCreationModel(false);
                        setActiveTab(value.toLocaleLowerCase() as TabKey);
                    }}>
                        <TabsList className="grid grid-cols-8 gap-2 w-full">
                            {tabs.map(({ value, label }) => (
                                <TabsTrigger
                                    key={value}
                                    value={value}
                                    className="group flex flex-row items-center justify-center gap-2 text-sm text-gray-600 bg-white 
                                     data-[state=active]:bg-[#64748B] data-[state=active]:text-white 
                                     data-[state=active]:border-2 data-[state=active]:border-[#cbd5e1] 
                                     rounded-md p-2 transition-all col-span-2"
                                >

                                    <span>{label}</span>
                                </TabsTrigger>
                            ))}
                        </TabsList>
                        <div className="overflow-y-auto pr-1 space-y-4 max-h-[500px]" style={{
                            scrollbarWidth: 'none',
                            msOverflowStyle: 'none',
                        }}>
                            <TabsContent value="opportunity details" className="flex flex-col gap-4 h-full w-full">
                                <OpportunityDetail data={opportunityData} />
                            </TabsContent>
                            <TabsContent value="manage appointment" className="flex flex-col gap-4 w-full">
                                <div className="grid grid-cols-2 gap-4">
                                    <div>
                                        <Label className="text-sm mb-2">Calendar</Label>
                                        <Select>
                                            <SelectTrigger className="w-full border-[#64748B] border-1">
                                                <SelectValue placeholder="Select a fruit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>Select Calendar</SelectLabel>
                                                    <SelectItem value="Madelyn Torff">
                                                        <Avatar className="mr-2">
                                                            <AvatarImage src="https://github.com/shadcn.png" />
                                                            <AvatarFallback>M</AvatarFallback>
                                                        </Avatar>
                                                        Madelyn Torff
                                                    </SelectItem>
                                                    <SelectItem value="Shadcn">
                                                        <Avatar className="mr-2">
                                                            <AvatarImage src={""} />
                                                            <AvatarFallback>S</AvatarFallback>
                                                        </Avatar>
                                                        Surendra
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Meeting Platform</Label>
                                        <Select>
                                            <SelectTrigger className="w-full border-[#64748B]  border-1">
                                                <SelectValue placeholder="Select a fruit" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectGroup>
                                                    <SelectLabel>Select Meeting Platform</SelectLabel>
                                                    <SelectItem value="google meet">
                                                        <img src={gMeetIcon} alt="" srcSet="" />
                                                        Google Meet
                                                    </SelectItem>
                                                    <SelectItem value="zoom">
                                                        <img src={zoomIcon} alt="" srcSet="" />
                                                        Zoom
                                                    </SelectItem>
                                                    <SelectItem value="in person">
                                                        <img src={inPersonIcon} alt="" srcSet="" />
                                                        In Person
                                                    </SelectItem>
                                                </SelectGroup>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Meeting Location</Label>
                                        <Input placeholder="Meeting Location" className="border-[#64748B]  border-1" />
                                    </div>
                                    <div>
                                        <Label className="text-sm mb-2">Title</Label>
                                        <Input placeholder="Enter Title" className="border-[#64748B]  border-1" />
                                    </div>
                                    <div className="flex flex-col justify-start items-start gap-1 mt-4">
                                        <p className="text-muted-foreground text-sm">Created By: <span className="text-[#455DE4]">{"Brandon Aminoff"}</span></p>
                                        <p className="text-muted-foreground text-sm">Created On: <span className="text-black">{"Jul 15 2025, 05:34pm (GMT +04)"}</span></p>
                                    </div>
                                    <div className="flex items-center justify-end gap-5 mt-4">
                                        <Button className="px-10 py-5" variant={"outline"} disabled={loading} onClick={() => setLoading(true)}>Cancel</Button>
                                        <Button className="px-10 py-5" disabled={loading} onClick={() => setLoading(true)}>Update</Button>
                                    </div>
                                </div>
                            </TabsContent>
                            <TabsContent value="tasks" className="flex flex-col gap-4 h-full w-full">
                                <div className="flex items-center justify-between m-2">
                                    <div className="relative">
                                        <Input type="text" className="w-full placeholder:pl-6" placeholder="Search" value={searchTasks} onChange={(e) => setSearchTasks(e.target.value)} />
                                        {searchTasks.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div>
                                    {!showCreationModel ? (<Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                        <img
                                            src={"/images/ClientInfoIcons/task.svg"}
                                            alt={"Add Task"}
                                            className="w-4 h-4 invert brightness-0 contrast-200"
                                        />
                                        Add Task
                                    </Button>) : (
                                        <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                            Discard
                                        </Button>)}
                                </div>
                                <div className="flex-1  pr-1" >
                                    <div className="flex flex-col gap-4">

                                        {showCreationModel && <CreationModel mode={activeTab} profileData={{ name: '', profileUrl: '' }} />}

                                        <div className="space-y-6">
                                            {Object.keys(taskData).length === 0 ? (
                                                <div className="text-center text-sm text-gray-500 py-6">
                                                    No tasks available
                                                </div>
                                            ) : (Object.entries(taskData).map(([monthYear, tasks]) => (
                                                <div key={monthYear}>
                                                    <h4 className="text-sm font-medium text-gray-500 mb-2">{monthYear}</h4>
                                                    {tasks.map((task: any, idx: number) => (
                                                        <TaskCard
                                                            key={idx}
                                                            title={task.title}
                                                            user={task.user}
                                                            date={task.date}
                                                            status={task.status}
                                                            onDelete={() => {
                                                                setDeleteTaskId(task.id);
                                                                setOpenConfirmDeleteTask(true);
                                                            }}
                                                        />
                                                    ))}
                                                </div>
                                            )))}
                                        </div>
                                    </div>
                                </div>
                                <ConfirmDeleteTask open={openConfirmDeleteTask} setOpen={setOpenConfirmDeleteTask} deleteTaskId={deleteTaskId} />
                            </TabsContent>
                            <TabsContent value="notes" className="flex flex-col gap-4 h-full w-full">
                                <div className="flex items-center justify-between m-2">
                                    <div className="relative">
                                        <Input type="text" className="w-full placeholder:pl-6" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                        {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div>
                                    {!showCreationModel ? (<Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                        <img
                                            src={"/images/ClientInfoIcons/notes.svg"}
                                            alt={"Add Notes"}
                                            className="w-4 h-4 invert brightness-0 contrast-200"
                                        />
                                        Add Notes
                                    </Button>) : (
                                        <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                            Discard
                                        </Button>)}
                                </div>
                                <div className="flex-1  pr-1" >
                                    <div className="flex flex-col gap-4">
                                        {showCreationModel && <CreationModel mode={activeTab} />}
                                        <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                            {Object.keys(notesData).length === 0 ? (
                                                <div className="text-center text-sm text-gray-500 py-6">
                                                    No notes available
                                                </div>
                                            ) : (
                                                Object.entries(notesData).map(([month, notes]) => (
                                                    <div key={month} className="space-y-3">
                                                        <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                                        {notes.length > 0 ? (
                                                            notes.map((note: any) => (
                                                                <NoteCard
                                                                    key={note.id}
                                                                    {...note}
                                                                    onDelete={() => {
                                                                        setDeleteNotesId(note.id);
                                                                        setOpenConfirmDeleteNotes(true);
                                                                    }}
                                                                />
                                                            ))
                                                        ) : (
                                                            <div className="text-center text-sm text-gray-500">
                                                                No notes for this month
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} />
                            </TabsContent>
                            <TabsContent value="calls" className="flex flex-col gap-4 h-full w-full">
                                <div className="flex items-center justify-between m-2">
                                    <div className="relative">
                                        <Input type="text" className="w-full placeholder:pl-6" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                        {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div>
                                    {!showCreationModel ? (<Button className="bg-[#5d5bd4] text-white flex items-center gap-2" onClick={() => setShowCreationModel(true)}>
                                        <img
                                            src={"/images/ClientInfoIcons/notes.svg"}
                                            alt={"Add Notes"}
                                            className="w-4 h-4 invert brightness-0 contrast-200"
                                        />
                                        Add Notes
                                    </Button>) : (
                                        <Button className="border-[1.5px] px-6 border-gray-400" variant="outline" onClick={() => setShowCreationModel(false)}>
                                            Discard
                                        </Button>)}
                                </div>
                                <div className="flex-1  pr-1" >
                                    <div className="flex flex-col gap-4">
                                        {showCreationModel && <CreationModel mode={activeTab} />}
                                        <div className="rounded-xl px-1 space-y-6 max-h-full mt-3">
                                            {Object.keys(notesData).length === 0 ? (
                                                <div className="text-center text-sm text-gray-500 py-6">
                                                    No notes available
                                                </div>
                                            ) : (
                                                Object.entries(notesData).map(([month, notes]) => (
                                                    <div key={month} className="space-y-3">
                                                        <h4 className="text-sm font-medium text-gray-500">{month}</h4>
                                                        {notes.length > 0 ? (
                                                            notes.map((note: any) => (
                                                                <NoteCard
                                                                    key={note.id}
                                                                    {...note}
                                                                    onDelete={() => {
                                                                        setDeleteNotesId(note.id);
                                                                        setOpenConfirmDeleteNotes(true);
                                                                    }}
                                                                />
                                                            ))
                                                        ) : (
                                                            <div className="text-center text-sm text-gray-500">
                                                                No notes for this month
                                                            </div>
                                                        )}
                                                    </div>
                                                ))
                                            )}
                                        </div>
                                    </div>
                                </div>
                                <ConfirmDeleteNotes open={openConfirmDeleteNotes} setOpen={setOpenConfirmDeleteNotes} deleteNotesId={deleteNotesId} />
                            </TabsContent>
                        </div>
                    </Tabs>
                </div >
            </DialogContent >
        </Dialog >
    )
}

export default EditOpportunities