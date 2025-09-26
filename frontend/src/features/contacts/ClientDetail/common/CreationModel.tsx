import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useEffect, useRef, useState } from "react";
import calendar from "@/assets/appointmentSelectCalendar.svg"
import timer from "@/assets/timer.svg"
// import uploadIcon from "@/assets/cloudUploadDocs.svg"
import uploadIcon from "@/assets/Contact/uploadFolderInFormIcon.svg"
import pdfIcon from "@/assets/PDF.svg"
import jpgIcon from "@/assets/JPEG.svg"
import pngIcon from "@/assets/PNG.svg"
import csvIcon from "@/assets/CSV.svg"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { addDocument, addNotes, addTask, sendMail } from "@/api/contact";
import { useContactStore } from "@/stores/contactStore";
import { toast } from 'sonner'
import { Loader2, Trash2 } from "lucide-react";
import { useSearch } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { Command, CommandGroup, CommandItem } from "@/components/ui/command"
import { ChevronDown, ChevronUp } from "lucide-react"

function resetObj() {
    return {
        contact_id: 0,
        to_email: "",
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: []
    }
}
type RequestMailPayload = {
    contact_id: number,
    to_email: string,
    cc: any[],
    bcc: any[],
    subject: string,
    body: string,
    attachments: string[]
}

export function SingleEmailSelect({ emails, requestEmailObj, setRequestEmailObj }: any) {
    const [selectedEmail, setSelectedEmail] = useState<string>(requestEmailObj.to_email || "")
    const [open, setOpen] = useState(false)

    const selectEmail = (email: string) => {
        setSelectedEmail(email)
        setRequestEmailObj({ ...requestEmailObj, to_email: email })
        setOpen(false)
    }

    useEffect(() => {
        if (emails.length === 1) {
            selectEmail(emails[0])
        }
    }, [])

    return (
        <div className="relative w-full">
            {/* Button to toggle dropdown */}
            <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full flex justify-between text-muted-foreground"
                onClick={() => setOpen(!open)}
            >
                {selectedEmail || "To"}
                {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
            </Button>

            {/* Dropdown overlay */}
            {open && (
                <Command className="absolute top-full left-0 z-50 h-auto mt-1 w-full max-h-[400px] overflow-y-auto border rounded-md bg-white shadow-lg">
                    <CommandGroup heading="Available Emails" className="overflow-auto">
                        {emails.map((email: string) => (
                            <CommandItem
                                key={email}
                                value={email}
                                onSelect={() => selectEmail(email)}
                                className="cursor-pointer"
                            >
                                <span className={selectedEmail === email ? "font-bold" : ""}>
                                    {email}
                                </span>
                            </CommandItem>
                        ))}
                    </CommandGroup>
                </Command>
            )}
        </div>
    )
}


const EmailModel = ({ contact_id, profileData }: { contact_id: number, profileData: any }) => {
    const [loading, setLoading] = useState(false)
    const [ccToggle, setCcToggle] = useState(false);
    const [bccToggle, setBccToggle] = useState(false);
    const textRef = useRef<HTMLDivElement | null>(null);
    const [requestEmailObj, setRequestEmailObj] = useState<RequestMailPayload>({
        contact_id: 0,
        to_email: "",
        cc: [],
        bcc: [],
        subject: "",
        body: "",
        attachments: []
    });
    const [attachedFileData, setAttachedFileData] = useState([])
    const [bodyText, setBodyText] = useState("")
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    function isRequestEmailObjEmpty(obj: any) {
        return (
            (!obj.contact_id || obj.contact_id === 0) &&
            (!obj.to_email || obj.to_email.trim() === "") &&
            (!obj.subject || obj.subject.trim() === "") &&
            (!obj.body || obj.body.trim() === "")
        )
    }
    const cleanEmailObj = (obj: any) => {
        const cleaned = { ...obj }
        if (Array.isArray(cleaned.cc) && cleaned.cc.length === 0) {
            delete cleaned.cc
        }
        if (Array.isArray(cleaned.bcc) && cleaned.bcc.length === 0) {
            delete cleaned.bcc
        }
        if (Array.isArray(cleaned.attachments) && cleaned.attachments.length === 0) {
            delete cleaned.attachments
        }
        return cleaned
    }

    const handleSentEmail = async () => {
        const isEmpty = isRequestEmailObjEmpty(requestEmailObj);
        if (isEmpty) {
            toast.error("Please fill all the fields", { duration: 3000 });
            return;
        }

        let cleanedEmailObj = {
            ...requestEmailObj,
            contact_id,
            body: textRef.current?.innerHTML || "", // use innerHTML if you want rich text
            attachments: [...attachedFileData], // this is an array of File objects
        };

        // remove empty cc, bcc, etc.
        cleanedEmailObj = cleanEmailObj(cleanedEmailObj);

        // Prepare FormData
        const formData = new FormData();

        // Append normal fields
        formData.append("to_email", cleanedEmailObj.to_email);
        if (cleanedEmailObj?.cc && cleanedEmailObj?.cc.length) {
            cleanedEmailObj?.cc.forEach((item: any) => {
                formData.append("cc[]", item);
            });
        }
        if (cleanedEmailObj?.bcc && cleanedEmailObj?.bcc.length) {
            cleanedEmailObj?.bcc.forEach((item: any) => {
                formData.append("bcc[]", item);
            });
        }
        // if (cleanedEmailObj.cc) formData.append("cc[]", cleanedEmailObj?.cc);
        // if (cleanedEmailObj.bcc) formData.append("bcc[]", cleanedEmailObj?.bcc);
        formData.append("subject", cleanedEmailObj.subject);
        formData.append("body", cleanedEmailObj.body);
        formData.append("contact_id", String(cleanedEmailObj.contact_id));

        // Append files (attachments[])
        if (cleanedEmailObj.attachments?.length) {
            cleanedEmailObj.attachments.forEach((file: any) => {
                formData.append("attachments[]", file);
            });
        }

        setLoading(true);
        try {
            await sendMail(formData);
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);
            toast.success("Email sent successfully", { duration: 3000 });
            setRequestEmailObj(resetObj());
            setAttachedFileData([]);
            if (textRef.current) {
                textRef.current.textContent = "";
            }
        } catch (error) {
            toast.error("Failed to send email", { duration: 3000 });
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (profileData?.toEmail) {
            setRequestEmailObj({ ...requestEmailObj, to_email: profileData.toEmail })
        }
        if (profileData?.emails) {

        }
    }, [profileData.emails])


    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm bg-gray-100 p-2 rounded-lg">New Message</p>
            <div className="flex items-center gap-3 border-b-2 py-2">
                {/* <Input type="email" placeholder="To" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none text-semibold" value={requestEmailObj.to_email} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, to_email: e.target.value })} disabled /> */}
                <SingleEmailSelect emails={profileData} requestEmailObj={requestEmailObj} setRequestEmailObj={setRequestEmailObj} />
                <div className="w-1/6 flex items-start justify-between">
                    <p className="text-muted-foreground cursor-pointer hover:text-gray-200" onClick={() => setCcToggle(!ccToggle)}>Cc</p>
                    <p className="text-muted-foreground cursor-pointer hover:text-gray-200" onClick={() => setBccToggle(!bccToggle)}>Bcc</p>
                </div>
            </div>
            {ccToggle && <Input type="email" placeholder="Cc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.cc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, cc: [e.target.value] })} />}
            {bccToggle && <Input type="email" placeholder="Bcc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.bcc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, bcc: [e.target.value] })} />}
            <Input placeholder="Subject" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.subject} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, subject: e.target.value })} />
            <div>
                {/* <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
        setBodyText(e.currentTarget.textContent || "")
      }

      contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Body Text"
                    
                    
                >
               
                </div> */}
                <div
                    ref={textRef}
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Body Text"
                    onPaste={(e) => {
                        e.preventDefault();
                        const text = e.clipboardData.getData("text/plain"); // get only plain text
                        document.execCommand("insertText", false, text);
                    }}
                ></div>

                <div className="mt-2 flex flex-wrap gap-2">
                    {attachedFileData.map((file: any, index: any) => (
                        <div
                            key={index}
                            className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
                        >
                            <span className="truncate max-w-[150px]">{file.name}</span>
                            <span className="text-gray-500 text-xs">
                                ({Math.round(file.size / 1024)} KB)
                            </span>
                            <button
                                onClick={() =>
                                    setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                }
                                className="ml-1 text-gray-500 hover:text-red-500"
                            >
                                ✕
                            </button>
                        </div>
                    ))}
                </div>

                <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
            </div>
            <div className="flex justify-end gap-3">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" onClick={() => handleSentEmail()} disabled={loading}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Sending...
                        </>
                    ) : (
                        'Send'
                    )}
                </Button>
            </div>
        </div>
    )

}

const NotesModel = ({ contact_id }: { contact_id: number }) => {
    const textRef = useRef<HTMLDivElement | null>(null)
    const [loading, setLoading] = useState(false)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const [bodyText, setBodyText] = useState("")
    const handleAddNote = async () => {
        const note = textRef.current?.textContent || ''
        setLoading(true)
        try {
            await addNotes({ contact_id, note })
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success('Note added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
            }
        } catch (error) {
            toast.error('Failed to add note', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm rounded-lg">Note</p>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    contentEditable
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.textContent || "")
                    }
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter Description"
                >
                </div>

                <TextEditorToolbar targetRef={textRef} />
            </div>
            <div className="flex justify-end gap-3">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" disabled={loading} onClick={handleAddNote}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Adding...
                        </>
                    ) : (
                        'Add Note'
                    )}
                </Button>
            </div>
        </div>
    )
}

type TaskModelProps = {
    contact_id: number;
    profileData: any;
};

const TaskModel = ({ contact_id, profileData }: TaskModelProps) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [taskReq, setTaskReq] = useState({ title: '', description: '', start_date: '', due_date: '' })
    const [loading, setLoading] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const [dueCalendarOpen, dueCalendarSetOpen] = useState(false)
    const [startCalendarOpen, startCalendarSetOpen] = useState(false)

    const handleAddTask = async () => {
        if (!taskReq.title || taskReq.title.trim() === '') {
            toast.error('Please enter title', { duration: 3000 })
            return
        }
        if (!textRef.current) {
            toast.error('Please enter description', { duration: 3000 })
            return

        }
        const note = textRef.current?.textContent || ''
        setLoading(true)
        if (taskReq.start_date && taskReq.due_date) {
            if (new Date(taskReq.start_date) > new Date(taskReq.due_date)) {
                toast.error("Start date cannot be later than Due date", { duration: 3000 })
                setLoading(false)
                return
            }
            if (new Date(taskReq.start_date) < new Date()) {
                toast.error("Start date cannot be earlier than current date", { duration: 3000 })
                setLoading(false)
                return
            }
        } else if (taskReq.start_date.length === 0 || taskReq.due_date.length === 0) {
            toast.error("Please select start date and due date", { duration: 3000 })
            setLoading(false)
            return
        }
        try {
            await addTask({
                title: taskReq.title,
                contact_id,
                description: note,
                start_date: taskReq.start_date,
                due_date: taskReq.due_date
            })
            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success('Task added successfully', { duration: 3000 })
            if (textRef.current) {
                textRef.current.textContent = "";
                taskReq.title = ''
                taskReq.description = ''
                taskReq.start_date = ''
                taskReq.due_date = ''
            }
        } catch (error) {
            toast.error('Failed to add task', { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return (
        <div className="p-4 flex flex-col gap-4">
            <div className="flex items-center gap-4">
                {/* <div className="flex items-center gap-2">
                        <img src={profileIcon} alt="" className="h-4 w-4" />
                        <p className="font-semibold">Jerry Helfer</p>
                    </div> */}
                <div className="flex items-center gap-2">
                    <Avatar className='h-6 w-6'>
                        <AvatarImage src={profileData.profile_image} alt={profileData.name || 'User'} />
                        <AvatarFallback>
                            {profileData.name ? profileData.name.charAt(0).toUpperCase() : 'U'}
                        </AvatarFallback>
                    </Avatar>
                    <p className="font-semibold">{profileData.name || 'Jerry Helfer'}</p>
                </div>
                <div className="border-x-2 border-y-0 px-3 h-6 flex items-center">
                    <Popover open={startCalendarOpen} onOpenChange={startCalendarSetOpen}>
                        <PopoverTrigger asChild>
                            <div className="flex items-center gap-2">
                                <p className="text-xs text-gray-500 hover:text-black cursor-pointer">{taskReq.start_date ? taskReq.start_date : 'Start Date'}</p>
                                <img src={calendar} alt="" className="h-4 w-4 cursor-pointer" />
                            </div>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={taskReq.start_date ? new Date(taskReq.start_date) : undefined}
                                captionLayout="label"
                                onSelect={(date) => {
                                    if (!date) return
                                    startCalendarSetOpen(false)

                                    const month = String(date.getMonth() + 1).padStart(2, "0")
                                    const day = String(date.getDate()).padStart(2, "0")
                                    const year = date.getFullYear()

                                    setTaskReq({ ...taskReq, start_date: `${month}/${day}/${year}` })
                                }}

                            />
                        </PopoverContent>
                    </Popover>
                </div>
                <Popover open={dueCalendarOpen} onOpenChange={dueCalendarSetOpen}>
                    <PopoverTrigger asChild>
                        <div className="flex items-center gap-2">
                            <p className="text-xs text-gray-500 hover:text-black cursor-pointer">{taskReq.due_date ? taskReq.due_date : 'Due Date'}</p>
                            <img src={timer} alt="" className="h-4 w-4 cursor-pointer" />
                        </div>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto overflow-hidden p-0" align="start">
                        <Calendar
                            mode="single"
                            selected={
                                taskReq.due_date
                                    ? new Date(taskReq.due_date + "T00:00") // treat as local midnight
                                    : undefined
                            }
                            captionLayout="label"
                            onSelect={(date) => {
                                dueCalendarSetOpen(false)
                                // if (date) {
                                //     // format as YYYY-MM-DD using local date
                                //     const year = date.getFullYear()
                                //     const month = String(date.getMonth() + 1).padStart(2, "0")
                                //     const day = String(date.getDate()).padStart(2, "0")
                                //     setTaskReq({ ...taskReq, due_date: `${year}-${month}-${day}` })
                                // }
                                if (date) {
                                    const month = String(date.getMonth() + 1).padStart(2, "0")
                                    const day = String(date.getDate()).padStart(2, "0")
                                    const year = date.getFullYear()
                                    setTaskReq({ ...taskReq, due_date: `${month}/${day}/${year}` })
                                }

                            }}
                            disabled={(date) => date < today}
                        />

                    </PopoverContent>
                </Popover>
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Title</p>
                <Input placeholder="Enter Title..." value={taskReq.title} onChange={(e) => setTaskReq({ ...taskReq, title: e.target.value })} />
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg">Description</p>
            </div>
            <div className="border border-[#CBD5E1] rounded-md p-2">
                <div
                    ref={textRef}
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.textContent || "")
                    }
                    contentEditable
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder="Enter Description"
                >
                </div>

                <TextEditorToolbar targetRef={textRef} />
            </div>

            {/* Here add the toolbar section for editing text. */}
            <div className="">



                <div className="flex justify-end gap-3 mb-4">
                    <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} />
                    <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" disabled={loading} onClick={handleAddTask}>
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                Adding...
                            </>
                        ) : (
                            'Add Task'
                        )}
                    </Button>
                </div>

            </div>
        </div>
    )
}

export const getFileIcons = (file: string) => {
    if (file.endsWith('.pdf')) {
        return pdfIcon
    } else if (file.endsWith('.png')) {
        return pngIcon
    } else if (file.endsWith('.jpg')) {
        return jpgIcon
    } else if (file.endsWith('.csv')) {
        return csvIcon
    }
}
// const DocumentModel = ({ contact_id }: { contact_id: number }) => {
//     const fileRef = useRef<HTMLInputElement | null>(null)
//     const [file, setFile] = useState<File | null>(null)
//     const [isDragging, setIsDragging] = useState(false)
//     const [loading, setLoading] = useState(false)
//     const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
//     const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

//     const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//         const selected = e.target.files?.[0]
//         if (selected) {
//             setFile(selected)
//         }
//     }

//     const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
//         e.preventDefault()
//         setIsDragging(false)
//         const droppedFile = e.dataTransfer.files?.[0]
//         if (droppedFile) {
//             setFile(droppedFile)
//         }
//     }

//     const handleAddDocument = async () => {
//         const formData = new FormData();
//         if (!file) {
//             return toast.error('Please select a file', { duration: 3000 })
//         }
//         setLoading(true)
//         try {
//             formData.append("documents[]", file);
//             await addDocument(formData, contact_id)
//             setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
//             toast.success('Document added successfully', { duration: 3000 })
//             if (fileRef.current) {
//                 fileRef.current.value = ''
//             }
//             setFile(null)
//         } catch (error) {
//             toast.error('Failed to add document', { duration: 3000 })
//             console.log(error)
//         } finally {
//             setLoading(false)
//         }
//     }
//     return (
//         <div className="p-4 flex flex-col gap-4">
//             <p className="font-semibold text-sm rounded-lg">Add Attachment</p>
//             <div className="rounded-md p-2">
//                 {/* Upload Box with Drag-and-Drop */}
//                 <label
//                     htmlFor="fileInput"
//                     onDragOver={(e) => {
//                         e.preventDefault()
//                         setIsDragging(true)
//                     }}
//                     onDragLeave={() => setIsDragging(false)}
//                     onDrop={handleDrop}
//                     className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer bg-[#f7f7fd] text-center text-sm space-y-1 transition ${isDragging ? 'border-indego-500 bg-blue-200' : 'border-black'
//                         }`}
//                 >
//                     <div className="p-1.5 bg-white rounded-lg border-[1.5px] border-[#5D5BD4] mb-2">
//                         {/* <UploadCloud className="w-6 h-6 text-[#5D5BD4]" /> */}
//                         <img src={uploadIcon} alt="upload" className="w-4 h-4" />
//                     </div>
//                     <div className="flex items-center gap-1">
//                         <p className="font-medium">Click to upload</p>
//                         <p className="text-gray-500">or drag and drop</p>
//                     </div>
//                     <p className="text-gray-400 text-xs">PNG, JPG (max. 800x400px) Or PDF</p>
//                     <input
//                         id="fileInput"
//                         type="file"
//                         accept=".csv,.pdf,.png,.jpg"
//                         className="hidden"
//                         onChange={handleFileChange}
//                         ref={fileRef}
//                     />
//                 </label>

//                 {/* File Preview */}
//                 {file && (
//                     <div className="flex items-center justify-between mt-4 p-3 bg-white border rounded-lg shadow-sm">
//                         <div className="flex items-center gap-3">
//                             <div className="text-sm flex items-center gap-2">
//                                 {/* <FileIcon className="w-6 h-6 text-gray-400" /> */}
//                                 <img src={getFileIcons(file.name)} alt="" />
//                                 <div className="">
//                                     <p className="font-medium">{file.name}</p>
//                                     <p className="text-xs text-gray-500">
//                                         {(file.size / 1024).toFixed(0)} KB – 100% uploaded
//                                     </p>
//                                 </div>
//                             </div>
//                         </div>
//                         <button onClick={() => {
//                             if (fileRef.current) {
//                                 fileRef.current.value = ''
//                             }
//                             setFile(null)
//                         }} className="text-sm text-gray-400 hover:underline">
//                             <Trash2 className="w-4 h-4 hover:text-red-500" />
//                         </button>
//                     </div>
//                 )}
//             </div>
//             <div className="flex justify-end">
//                 <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" disabled={loading} onClick={handleAddDocument}>
//                     {loading ? (
//                         <>
//                             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                             Adding...
//                         </>
//                     ) : (
//                         'Add Document'
//                     )}
//                 </Button>
//             </div>
//         </div>
//     )
// }



// const DocumentModel = ({ contact_id }: { contact_id: number }) => {
//     const fileRef = useRef<HTMLInputElement | null>(null)
//     const [file, setFile] = useState<File | null>(null)
//     const [isDragging, setIsDragging] = useState(false)
//     const [loading, setLoading] = useState(false)

//     // local progress simulation
//     const [progress, setProgress] = useState<number>(0)
//     const [timeRemaining, setTimeRemaining] = useState<string>("")
//     const [isSimulating, setIsSimulating] = useState(false)

//     const setIsAnyThingChangedInContactDetails = useContactStore(
//         (state) => state.setIsAnyThingChangedInContactDetails
//     )
//     const isAnyThingChangedInContactDetails = useContactStore(
//         (state) => state.isAnyThingChangedInContactDetails
//     )

//     const simulateProgress = () => {
//         setProgress(0)
//         setIsSimulating(true)
//         let current = 0
//         const totalTime = 3000 // 3 seconds simulation
//         const interval = 200
//         const steps = totalTime / interval
//         const increment = 100 / steps
//         let elapsed = 0

//         const timer = setInterval(() => {
//             current += increment
//             elapsed += interval
//             setProgress(Math.min(100, Math.round(current)))
//             const remaining = Math.max(0, Math.ceil((totalTime - elapsed) / 1000))
//             setTimeRemaining(`${remaining} seconds remaining`)

//             if (current >= 100) {
//                 clearInterval(timer)
//                 setIsSimulating(false)
//                 setTimeRemaining("")
//             }
//         }, interval)
//     }

//     const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
//         const selected = e.target.files?.[0]
//         if (selected) {
//             setFile(selected)
//             simulateProgress()
//         }
//     }

//     const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
//         e.preventDefault()
//         setIsDragging(false)
//         const droppedFile = e.dataTransfer.files?.[0]
//         if (droppedFile) {
//             setFile(droppedFile)
//             simulateProgress()
//         }
//     }

//     const handleAddDocument = async () => {
//         if (!file) {
//             return toast.error("Please select a file", { duration: 3000 })
//         }
//         setLoading(true)

//         try {
//             const formData = new FormData()
//             formData.append("documents[]", file)
//             await addDocument(formData, contact_id)

//             setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
//             toast.success("Document added successfully", { duration: 3000 })

//             if (fileRef.current) fileRef.current.value = ""
//             setFile(null)
//             setProgress(0)
//         } catch (error) {
//             toast.error("Failed to add document", { duration: 3000 })
//             console.log(error)
//         } finally {
//             setLoading(false)
//         }
//     }

//     return (
//         <div className="p-4 flex flex-col gap-4">
//             <p className="font-semibold text-sm">Media Upload</p>

//             {/* Upload Box */}
//             <div className="rounded-md p-2">
//                 <label
//                     htmlFor="fileInput"
//                     onDragOver={(e) => {
//                         e.preventDefault()
//                         setIsDragging(true)
//                     }}
//                     onDragLeave={() => setIsDragging(false)}
//                     onDrop={handleDrop}
//                     className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer text-center text-sm space-y-2 transition ${isDragging
//                         ? "border-indigo-500 bg-blue-100"
//                         : "border-[var(--crm-btn-color)] bg-white"
//                         }`}
//                 >
//                     <div className="p-2 bg-white rounded-lg mb-2">
//                         <img src={uploadIcon} alt="upload" className="w-16 h-16" />
//                     </div>
//                     <p className="text-black font-semibold">Drag your file(s) to start uploading</p>
//                     <div className="flex items-center gap-2">
//                         <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
//                         <p className="text-gray-500 text-sm">OR</p>
//                         <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
//                     </div>

//                     <Button
//                         type="button"
//                         variant="outline"
//                         className="border border-gray-300"
//                         onClick={() => fileRef.current?.click()}
//                     >
//                         Browse files
//                     </Button>
//                     <p className="text-[var(--crm-btn-color)] text-sm font-semibold">
//                         Only support .jpg, .png, .svg and .zip files
//                     </p>
//                     <input
//                         id="fileInput"
//                         type="file"
//                         accept=".jpg,.png,.svg,.zip"
//                         className="hidden"
//                         onChange={handleFileChange}
//                         ref={fileRef}
//                     />
//                 </label>

//                 {/* File Upload Progress or Preview */}
//                 {file && (
//                     <div className="mt-4 space-y-2">
//                         {isSimulating ? (
//                             <div className="p-3 border rounded-lg bg-white shadow-sm">
//                                 <p className="text-sm text-gray-600 mb-1">
//                                     Uploading... {progress}% • {timeRemaining}
//                                 </p>
//                                 <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
//                                     <div
//                                         className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] h-2 rounded-full transition-all"
//                                         style={{ width: `${progress}%` }}
//                                     />
//                                 </div>
//                             </div>
//                         ) : (
//                             <div className="flex items-center justify-between p-3 border rounded-lg bg-white shadow-sm">
//                                 <div className="flex items-center gap-3">
//                                     <img src={getFileIcons(file.name)} alt="" className="w-8 h-8" />
//                                     <div>
//                                         <p className="font-medium text-sm">{file.name}</p>
//                                         <p className="text-xs text-gray-500">
//                                             {(file.size / 1024 / 1024).toFixed(2)} MB
//                                         </p>
//                                     </div>
//                                 </div>
//                                 <button
//                                     onClick={() => {
//                                         if (fileRef.current) fileRef.current.value = ""
//                                         setFile(null)
//                                         setProgress(0)
//                                     }}
//                                     className="text-gray-400 hover:text-red-500"
//                                 >
//                                     <Trash2 className="w-4 h-4" />
//                                 </button>
//                             </div>
//                         )}
//                     </div>
//                 )}
//             </div>

//             <div className="flex justify-end">
//                 <Button
//                     className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
//                     disabled={loading}
//                     onClick={handleAddDocument}
//                 >
//                     {loading ? (
//                         <>
//                             <Loader2 className="mr-2 h-4 w-4 animate-spin" />
//                             Uploading...
//                         </>
//                     ) : (
//                         "Add Document"
//                     )}
//                 </Button>
//             </div>
//         </div>
//     )
// }
const DocumentModel = ({ contact_id }: { contact_id: number }) => {
    const fileRef = useRef<HTMLInputElement | null>(null)
    const [files, setFiles] = useState<File[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [loading, setLoading] = useState(false)

    // local progress simulation
    const [progress, setProgress] = useState<number>(0)
    const [timeRemaining, setTimeRemaining] = useState<string>("")
    const [isSimulating, setIsSimulating] = useState(false)

    const setIsAnyThingChangedInContactDetails = useContactStore(
        (state) => state.setIsAnyThingChangedInContactDetails
    )
    const isAnyThingChangedInContactDetails = useContactStore(
        (state) => state.isAnyThingChangedInContactDetails
    )

    const simulateProgress = () => {
        setProgress(0)
        setIsSimulating(true)
        let current = 0
        const totalTime = 3000
        const interval = 200
        const steps = totalTime / interval
        const increment = 100 / steps
        let elapsed = 0

        const timer = setInterval(() => {
            current += increment
            elapsed += interval
            setProgress(Math.min(100, Math.round(current)))
            const remaining = Math.max(0, Math.ceil((totalTime - elapsed) / 1000))
            setTimeRemaining(`${remaining} seconds remaining`)

            if (current >= 100) {
                clearInterval(timer)
                setIsSimulating(false)
                setTimeRemaining("")
            }
        }, interval)
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = e.target.files ? Array.from(e.target.files) : []
        if (selectedFiles.length) {
            setFiles((prev) => [...prev, ...selectedFiles])
            simulateProgress()
        }
    }

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault()
        setIsDragging(false)
        const droppedFiles = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : []
        if (droppedFiles.length) {
            setFiles((prev) => [...prev, ...droppedFiles])
            simulateProgress()
        }
    }

    const handleRemoveFile = (fileToRemove: File) => {
        setFiles((prev) => prev.filter((f) => f !== fileToRemove))
    }

    const handleAddDocuments = async () => {
        if (files.length === 0) {
            return toast.error("Please select at least one file", { duration: 3000 })
        }

        setLoading(true)

        try {
            const formData = new FormData()
            files.forEach((file) => formData.append("documents[]", file))

            await addDocument(formData, contact_id)

            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
            toast.success("Documents added successfully", { duration: 3000 })

            if (fileRef.current) fileRef.current.value = ""
            setFiles([])
            setProgress(0)
        } catch (error) {
            toast.error("Failed to add documents", { duration: 3000 })
            console.error(error)
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="p-4 flex flex-col gap-4">
            <p className="font-semibold text-sm">Media Upload</p>

            {/* Upload Box */}
            <div className="rounded-md p-2">
                <label
                    htmlFor="fileInput"
                    onDragOver={(e) => {
                        e.preventDefault()
                        setIsDragging(true)
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-lg cursor-pointer text-center text-sm space-y-2 transition ${isDragging ? "border-indigo-500 bg-blue-100" : "border-[var(--crm-btn-color)] bg-white"
                        }`}
                >
                    <div className="p-2 bg-white rounded-lg mb-2">
                        <img src={uploadIcon} alt="upload" className="w-16 h-16" />
                    </div>
                    <p className="text-black font-semibold">Drag your file(s) to start uploading</p>
                    <div className="flex items-center gap-2">
                        <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                        <p className="text-gray-500 text-sm">OR</p>
                        <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                    </div>

                    <Button
                        type="button"
                        variant="outline"
                        className="border border-gray-300"
                        onClick={() => fileRef.current?.click()}
                    >
                        Browse files
                    </Button>
                    <p className="text-[var(--crm-btn-color)] text-sm font-semibold">
                        Only support .jpg, .png, .svg, .pdf and .zip files
                    </p>
                    <input
                        id="fileInput"
                        type="file"
                        accept=".jpg,.png,.svg,.zip,.pdf"
                        className="hidden"
                        onChange={handleFileChange}
                        ref={fileRef}
                        multiple
                    />
                </label>

                {/* File Upload Progress or Preview */}
                {files.length > 0 && (
                    <div className="mt-4 space-y-2">
                        {isSimulating ? (
                            <div className="p-3 border rounded-lg bg-white shadow-sm">
                                <p className="text-sm text-gray-600 mb-1">
                                    Uploading... {progress}% • {timeRemaining}
                                </p>
                                <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                    <div
                                        className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] h-2 rounded-full transition-all"
                                        style={{ width: `${progress}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            files.map((file) => (
                                <div
                                    key={file.name + file.size}
                                    className="flex items-center justify-between p-3 border rounded-lg bg-white shadow-sm"
                                >
                                    <div className="flex items-center gap-3">
                                        <img src={getFileIcons(file.name)} alt="" className="w-8 h-8" />
                                        <div>
                                            <p className="font-medium text-sm">{file.name}</p>
                                            <p className="text-xs text-gray-500">
                                                {(file.size / 1024 / 1024).toFixed(2)} MB
                                            </p>
                                        </div>
                                    </div>
                                    <button
                                        onClick={() => handleRemoveFile(file)}
                                        className="text-gray-400 hover:text-red-500"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                )}
            </div>

            <div className="flex justify-end">
                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    disabled={loading}
                    onClick={handleAddDocuments}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Uploading...
                        </>
                    ) : (
                        "Add Document(s)"
                    )}
                </Button>
            </div>
        </div>
    )
}

const CreationModel = ({ mode, profileData }: any) => {
    const { id }: any = useSearch({ from: '/$identifier/_authenticated/contacts/clientDetail' })
    return (
        <Card>
            {mode === "email" && <EmailModel contact_id={id} profileData={profileData} />}
            {mode === "notes" && <NotesModel contact_id={id} />}
            {mode === "task" && <TaskModel contact_id={id} profileData={profileData} />}
            {mode === "document" && <DocumentModel contact_id={id} />}
        </Card>
    )
}

export default CreationModel