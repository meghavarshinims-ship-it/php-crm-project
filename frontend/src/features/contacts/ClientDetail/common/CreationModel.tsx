import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { useEffect, useRef, useState } from "react";
// import calendar from "@/assets/appointmentSelectCalendar.svg"
// import timer from "@/assets/timer.svg"
// import uploadIcon from "@/assets/cloudUploadDocs.svg"
import uploadIcon from "@/assets/Contact/uploadFolderInFormIcon.svg"
import pdfIcon from "@/assets/PDF.svg"
import jpegIcon from "@/assets/JPEG.svg"
import pngIcon from "@/assets/PNG.svg"
import csvIcon from "@/assets/CSV.svg"
import docIcon from "@/assets/DOC.svg"
import docxIcon from "@/assets/DOCX.svg"
import svgIcon from "@/assets/SVG.svg"
import jpgIcon from "@/assets/JPG.svg"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { addDocument, addNotes, addTask, sendMail } from "@/api/contact";
import { toast } from '@/lib/toast-utils'
import { AlertCircle, CalendarIcon, Clock, Loader2, Trash2 } from "lucide-react";
import { useParams } from "@tanstack/react-router";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
// import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AiAssistanceButton from "@/components/commonAiAssistance/AiAssistanceButton";
import { Command, CommandGroup, CommandItem } from "@/components/ui/command"
import { ChevronDown, ChevronUp } from "lucide-react"
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { cn } from "@/lib/utils";
import { useListTeamMembers } from "@/features/calendar/hooks/useListTeamMember";
import { useDebounce } from "@/features/media-storage/hooks/useDebounce";
// import { getAppointmentAvailability } from "@/features/calendar/api/get-calendar-availability";
import { getEmployeesDefaultCalendar, getUserLocation } from "@/api/Employee";
import { format } from 'date-fns'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import axios from "axios";
import { useQueryClient } from "@tanstack/react-query";
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { useTranslation } from "react-i18next"
import { getConnectedAccounts } from "@/api/emailApi";
import { Skeleton } from "@/components/ui/skeleton";
function resetObj(prev: any) {
    return {
        contact_id: 0,
        to_email: prev?.to_email || "",  // preserve existing email if available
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
    cc: any[] | string,
    bcc: any[] | string,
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

    const { t } = useTranslation();

    return (
        <div className="relative w-full">
            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="w-full flex justify-between text-muted-foreground bg-white"
                    >
                        {selectedEmail || "To"}
                        {open ? <ChevronUp className="h-4 w-4 opacity-100" /> : <ChevronDown className="h-4 w-4 opacity-100" />}
                    </Button>
                </PopoverTrigger>
                <PopoverContent
                    className="p-0 border rounded-md bg-white shadow-lg z-50 overflow-hidden"
                    align="start"
                    style={{ width: 'var(--radix-popover-trigger-width)' }}
                >
                    <Command className="h-auto w-full max-h-[400px] overflow-y-auto">
                        <CommandGroup heading={t("contact.details.email_box.heading")} className="overflow-auto">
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
                </PopoverContent>
            </Popover>
        </div>
    )
}



const EmailModel = ({ contact_id, profileData, onCloseEmail }: { contact_id: number, profileData: any, onCloseEmail: any }) => {
    const [loading, setLoading] = useState(false)
    const [ccToggle, setCcToggle] = useState(false);
    const [bccToggle, setBccToggle] = useState(false);
    const textRef = useRef<HTMLDivElement | null>(null);
    const [fromEmailLoading, setFromEmailLoading] = useState(true)
    const [fromEmail, setFromEmail] = useState<string>("")
    const [fromEmailAccounts, setFromEmailAccounts] = useState<any[]>([])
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
    const queryClient = useQueryClient()
    const { t } = useTranslation();

    // profileData is passed as an array of emails strings from ClientAdditionalInfo
    const hasEmails = Array.isArray(profileData) && profileData.length > 0;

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
            toast.error(t("contact.details.email_box.fill_all_fields"), { duration: 3000 });
            return;
        }

        let cleanedEmailObj = {
            ...requestEmailObj,
            cc: Array.isArray(requestEmailObj.cc)
                && requestEmailObj.cc[0]?.split(','),
            bcc: Array.isArray(requestEmailObj.bcc)
                && requestEmailObj.bcc[0]?.split(','),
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
            const ccList = Array.isArray(cleanedEmailObj.cc)
                ? cleanedEmailObj.cc
                : cleanedEmailObj.cc?.split(',')

            ccList
                .map((item: any) => item.trim()) // remove spaces
                .filter((item: any) => item) // remove empty items
                .forEach((item: any) => {
                    formData.append("cc[]", item.trim())
                })
        }

        if (cleanedEmailObj?.bcc && cleanedEmailObj?.bcc.length) {
            const bccList = Array.isArray(cleanedEmailObj.bcc)
                ? cleanedEmailObj.bcc
                : cleanedEmailObj.bcc?.split(',')

            bccList
                .map((item: any) => item.trim())
                .filter((item: any) => item)
                .forEach((item: any) => {
                    formData.append("bcc[]", item.trim())
                })
        }

        formData.append("subject", cleanedEmailObj.subject);
        formData.append("body", cleanedEmailObj.body);
        formData.append("contact_id", String(cleanedEmailObj.contact_id));
        formData.append("current_body", bodyText);
        formData.append("from_email_address", fromEmail)

        // Append files (attachments[])
        if (cleanedEmailObj.attachments?.length) {
            cleanedEmailObj.attachments.forEach((file: any) => {
                formData.append("attachments[]", file);
            });
        }

        setLoading(true);
        try {
            await sendMail(formData);
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'emailLogs' &&
                    query.queryKey[2] === contact_id
            });

            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'activities' &&
                    query.queryKey[2] === contact_id
            });
            toast.success(t("contact.details.email_box.send_success"), { duration: 3000 });
            setRequestEmailObj(prev => resetObj(prev))
            setAttachedFileData([]);
            onCloseEmail?.();
            if (textRef.current) {
                textRef.current.textContent = "";
            }
        } catch (error) {
            toast.error(t("contact.details.email_box.send_failed"), { duration: 3000 });
            console.log(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (Array.isArray(profileData) && profileData.length > 0 && !requestEmailObj.to_email) {
            setRequestEmailObj(prev => ({ ...prev, to_email: profileData[0] }));
        }
    }, [profileData, requestEmailObj.to_email])

    useEffect(() => {
        const loadFromEmail = async () => {
            try {
                setFromEmailLoading(true)

                const accounts = await getConnectedAccounts()
                if (!accounts || accounts.length === 0) return

                setFromEmailAccounts(accounts)

                // 🔥 Active account first, fallback to first
                const activeAccount =
                    accounts.find((acc: any) => acc.isActive === 1) ?? accounts[0]

                setFromEmail(activeAccount.connected_account)
            } catch (err) {
                console.error("Failed to load connected accounts:", err)
            } finally {
                setFromEmailLoading(false)
            }
        }

        loadFromEmail()
    }, [])

    return (
        <div className="flex flex-col gap-4 px-1">
            <p className="font-semibold text-sm bg-gray-100 p-2 rounded-md">{t("contact.details.email_box.new_message")}</p>
            <div className="flex items-center gap-3">
                <span className="text-sm text-gray-500 whitespace-nowrap">
                    From:
                </span>

                {fromEmailLoading ? (
                    <Skeleton className="h-[32px] w-[240px] rounded-md" />
                ) : (
                    <Select
                        value={fromEmail}
                        onValueChange={(value) => setFromEmail(value)}
                    >
                        <SelectTrigger className="w-full !h-[32px] border-[#e2e8f0] text-sm [&>svg]:!text-black [&>svg]:opacity-100">
                            <SelectValue className="text-[#62748e]" placeholder={t('contact.details.sms.select_from_email')} />
                        </SelectTrigger>

                        <SelectContent>
                            {fromEmailAccounts && fromEmailAccounts.length > 0 ? (
                                fromEmailAccounts.map((acc: any) => (
                                    <SelectItem className="cursor-pointer"
                                        key={acc.id}
                                        value={acc.connected_account}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="text-[#62748e]">{acc.connected_account}</span>

                                            {/* {acc.isActive === 1 && (
                                                <span className="text-xs text-[#444CE7] font-medium leading-[normal] mt-[2px]">
                                                    (Active)
                                                </span>
                                            )} */}
                                        </div>
                                    </SelectItem>
                                )
                                )) : (
                                <div className="px-4 py-2 text-sm text-gray-500">
                                    {t("contact.details.sms.emails_not_configured")}
                                </div>
                            )}
                        </SelectContent>
                    </Select>
                )}
            </div>
            <div className="flex items-center gap-3 border-b-2 pb-2">
                {/* <Input type="email" placeholder="To" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none text-semibold" value={requestEmailObj.to_email} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, to_email: e.target.value })} disabled /> */}
                <div className="flex items-center gap-3 w-full">
                    <span className="text-sm text-gray-500 whitespace-nowrap mr-4">
                        To:
                    </span>
                    {hasEmails ? (
                        <SingleEmailSelect emails={profileData} requestEmailObj={requestEmailObj} setRequestEmailObj={setRequestEmailObj} />
                    ) : (
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled
                            className="w-full flex justify-start text-gray-500 bg-gray-50 cursor-not-allowed opacity-100"
                        >
                            {t("contact.details.email_box.no_email")}
                        </Button>
                    )}
                    <div className="w-1/6 flex items-start gap-5">
                        <p
                            className={`text-muted-foreground ${!hasEmails ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-gray-800'}`}
                            onClick={() => hasEmails && setCcToggle(!ccToggle)}
                        >
                            Cc
                        </p>
                        <p
                            className={`text-muted-foreground ${!hasEmails ? 'cursor-not-allowed opacity-50' : 'cursor-pointer hover:text-gray-800'}`}
                            onClick={() => hasEmails && setBccToggle(!bccToggle)}
                        >
                            Bcc
                        </p>
                    </div>
                </div>
            </div>
            {ccToggle && <Input type="email" placeholder="Cc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.cc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, cc: [e.target.value] })} />}
            {bccToggle && <Input type="email" placeholder="Bcc" className="border-2 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.bcc} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, bcc: [e.target.value] })} />}
            <Input placeholder={t("contact.details.email_box.subject")} className="border-2 pl-1 rounded-none border-t-0 border-l-0 border-r-0 shadow-none focus:shadow-none focus:rounded-md focus:border-none" value={requestEmailObj.subject} onChange={(e) => setRequestEmailObj({ ...requestEmailObj, subject: e.target.value })} />
            <div>
                <div
                    ref={textRef}
                    contentEditable
                    onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        setBodyText(e.currentTarget.innerHTML) // ✅ use innerHTML instead of textContent
                    }
                    //onInput={(e) => setBodyText((e.currentTarget as HTMLDivElement).innerText)}
                    className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[160px] sm:min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words border rounded-md p-2"
                    suppressContentEditableWarning
                    data-placeholder={t("contact.details.email_box.body_text")}
                // onPaste={(e) => {
                //     e.preventDefault();
                //     const text = e.clipboardData.getData("text/plain"); // get only plain text
                //     document.execCommand("insertText", false, text);
                // }}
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
            <div className="flex justify-end gap-3 relative">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} className="" textRef={textRef} label={t("contact.details.email_box.smart_assist")} />
                <Button className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8" onClick={() => handleSentEmail()} disabled={loading || !fromEmailAccounts || fromEmailAccounts.length === 0}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {t("contact.details.email_box.sending")}
                        </>
                    ) : (
                        t("contact.details.email_box.send")
                    )
                    }
                </Button>
            </div>
        </div>
    )

}

const NotesModel = ({ contact_id, noteId, onClose }: { contact_id: number, noteId?: number, onClose?: () => void }) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [loading, setLoading] = useState(false);
    const queryClient = useQueryClient();
    const [bodyText, setBodyText] = useState("");
    const [attachedFileData, setAttachedFileData] = useState([]);
    const [removedFileData, setRemovedFileData] = useState<any>([]);

    const [fetching, setFetching] = useState(false);
    const initializedRef = useRef<number | null>(null);
    const fetchedIdRef = useRef<number | null>(null);

    // 🔹 Load note data when editing
    useEffect(() => {
        if (noteId) {
            if (fetchedIdRef.current === noteId) return;

            const loadNote = async () => {
                fetchedIdRef.current = noteId;
                setFetching(true);
                try {
                    const res = await axios.get(`/notes/${noteId}`);
                    const noteData = res.data.data;
                    setBodyText(noteData.note);
                    setAttachedFileData(noteData.attachments);
                } catch (err) {
                    toast.error("Failed to load note", { duration: 3000 });
                    console.log(err);
                    setBodyText("");
                    setAttachedFileData([]);
                    fetchedIdRef.current = null;
                } finally {
                    setFetching(false);
                }
            };
            loadNote();
        } else {
            clearForm();
            initializedRef.current = null;
            fetchedIdRef.current = null;
        }
    }, [noteId]);

    // 🔹 Set innerHTML once fetching is done and ref is available
    useEffect(() => {
        if (!fetching && noteId && textRef.current && bodyText && initializedRef.current !== noteId) {
            textRef.current.innerHTML = bodyText;
            initializedRef.current = noteId;
        }
    }, [fetching, bodyText, noteId]);



    const clearForm = () => {
        if (textRef.current) {
            textRef.current.innerHTML = "";
        }
        setBodyText("");
        setAttachedFileData([]);
    };

    // 🔹 Add
    const handleAddNote = async () => {
        const note = textRef.current?.innerHTML || "";
        setLoading(true);

        try {
            const normalizedContactId = Number(contact_id);
            if (!Number.isFinite(normalizedContactId)) {
                toast.error("Invalid contact ID", { duration: 3000 });
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append("note", note);
            formData.append("contact_id", normalizedContactId.toString());

            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    formData.append("attachments[]", file);
                });
            }

            if (note.length < 1) {
                toast.error(t('common.please_enter_your_note'), { duration: 3000 });
            } else {
                await addNotes(formData);
                await queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'notes' &&
                        query.queryKey[2] === normalizedContactId
                });

                await queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'activities' &&
                        query.queryKey[2] === normalizedContactId
                });
                toast.success(t('common.note_added_successfully'), { duration: 3000 });
                clearForm();
                onClose?.();
            }
        } catch (error) {
            toast.error("Failed to add note", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    // 🔹 Update
    const handleUpdateNote = async () => {
        const note = textRef.current?.innerHTML || "";
        setLoading(true);

        try {
            const normalizedContactId = Number(contact_id);
            if (!Number.isFinite(normalizedContactId)) {
                toast.error("Invalid contact ID", { duration: 3000 });
                setLoading(false);
                return;
            }

            const formData = new FormData();
            formData.append("note", note);
            formData.append("contact_id", normalizedContactId.toString());

            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    // Only append if it's actually a File or Blob
                    if (file instanceof File || file instanceof Blob) {
                        formData.append("attachments[]", file);
                    }
                });
            }

            if (removedFileData?.length > 0) {
                removedFileData.forEach((file: any) => {
                    formData.append("attachments_to_delete[]", file);
                });
            }

            if (note.length < 1) {
                toast.error(t('common.please_enter_your_note'), { duration: 3000 });
            } else {
                await axios.post(`/notes/${noteId}`, formData);
                await queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'notes' &&
                        query.queryKey[2] === normalizedContactId
                });

                await queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'activities' &&
                        query.queryKey[2] === normalizedContactId
                });
                toast.success(t('common.note_updated_successfully'), { duration: 3000 });

                clearForm();
                onClose?.();
            }
        } catch (error) {
            toast.error("Failed to update note", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };


    const { t } = useTranslation();
    return (
        <div className="flex flex-col gap-4">
            <p className="font-semibold text-sm rounded-lg">{t("contact.details.client_notes_tab.notes_title")}</p>
            {fetching ? (
                <div className="border border-[#CBD5E1] rounded-md p-2 animate-pulse">
                    <div className="h-[300px] bg-gray-200 rounded-md mb-3"></div>

                    <div className="flex gap-2">
                        <div className="h-8 w-20 bg-gray-200 rounded-md"></div>
                        <div className="h-8 w-20 bg-gray-200 rounded-md"></div>
                    </div>
                </div>
            ) : (
                <div className="border border-[#CBD5E1] rounded-md py-2 px-1">
                    <div
                        ref={textRef}
                        contentEditable
                        // onInput={(e) => setBodyText(e.currentTarget.innerHTML || "")}
                        onInput={(e) => {
                            const el = e.currentTarget;
                            const html = el.innerHTML;

                            // remove invisible content
                            const cleaned = html
                                .replace(/<br>/g, "")
                                .replace(/&nbsp;/g, "")
                                .replace(/<div><\/div>/g, "")
                                .trim();

                            if (!cleaned) {
                                el.innerHTML = "";
                                setBodyText("");
                            } else {
                                setBodyText(html);
                            }
                        }}
                        className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[160px] sm:min-h-[300px] max-h-[400px] overflow-y-auto whitespace-pre-wrap break-words rounded-md p-2"
                        suppressContentEditableWarning
                        data-placeholder={t("contact.details.client_notes_tab.enter_notes_placeholder")}
                    />
                    <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />

                    {attachedFileData.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-2">
                            {attachedFileData.map((file: any, index: any) => (
                                <div key={index} className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm">
                                    <span className="truncate max-w-[150px]">{file.name}</span>
                                    <button
                                        onClick={() => {
                                            setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                            setRemovedFileData((prev: any) => [...prev, file.id])
                                        }}
                                        className="ml-1 text-gray-500 hover:text-red-500"
                                    >
                                        ✕
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
            <div className="flex justify-end gap-3 flex-wrap">
                <AiAssistanceButton body={bodyText} setBodyText={setBodyText} textRef={textRef} label={t("contact.details.email_box.smart_assist")} />

                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    //disabled={loading || !bodyText}
                    onClick={noteId ? handleUpdateNote : handleAddNote}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {noteId ? t('contact.details.task_tab.updating') : t('contact.details.task_tab.adding')}
                        </>
                    ) : (
                        noteId ? t("contact.details.client_notes_tab.update_notes_title") : t("contact.details.client_notes_tab.add_notes_title")
                    )}
                </Button>
            </div>
        </div>
    );
};

type TaskModelProps = {
    contact_id: number
    taskData?: any
    editMode?: boolean
    setEditMode: (v: boolean) => void
    setSelectedTask: (v: any) => void
    setShowCreationModel: (v: boolean) => void
    profileData?: any;
}

export const fetchDefaultCalendar = async (assignedTo: string) => {
    try {
        return await getEmployeesDefaultCalendar(assignedTo)
    }
    catch (error: any) {
        toast.error(error.response?.data?.message, { duration: 3000 })
        return null
    }
}
// export function TaskDatePicker({ taskReq, setTaskReq }: any) {
export function TaskDatePicker({
    taskReq,
    setTaskReq,
    error,
    onValid,
    setPopOpen
}: {
    taskReq: any
    setTaskReq: any
    error?: string
    onValid?: () => void
    setPopOpen?: (open: boolean) => void
}) {
    const today = new Date()
    const [open, setOpen] = useState(false)

    useEffect(() => {
        setPopOpen?.(open)
    }, [open])

    const initialDate = taskReq.start_date ? new Date(taskReq.start_date) : undefined

    const [date, setDate] = useState<Date | undefined>(initialDate)
    const [currentMonth, setCurrentMonth] = useState<Date>(
        initialDate ? new Date(initialDate) : new Date(today.getFullYear(), today.getMonth(), 1)
    )
    useEffect(() => {
        if (taskReq.start_date) {
            const parsed = new Date(taskReq.start_date);
            if (!isNaN(parsed.getTime())) {
                setDate(parsed);
                setCurrentMonth(parsed);
            }
        }
    }, [taskReq.start_date]);

    const { t } = useTranslation()

    const formattedDate = date
        ? format(date, "MM/dd/yyyy")
        : t("contact.details.task_tab.start_date")

    //const years = Array.from({ length: today.getFullYear() - 1900 + 1 }, (_, i) => 1900 + i)
    const years = Array.from({ length: 11 }, (_, i) => today.getFullYear() + i)
    const months = [
        "january", "february", "march", "april", "may", "june",
        "july", "august", "september", "october", "november", "december"
    ].map(month => t(`common.months.${month}`))

    // Handle selecting date
    const handleSelect = (selected: Date | undefined) => {
        setDate(selected)

        if (selected) {
            const formatted = format(selected, "MM/dd/yyyy")

            setTaskReq((prev: any) => ({
                ...prev,
                start_date: formatted,
                due_date: formatted,
            }))

            onValid?.()
            setCurrentMonth(selected)
        }

        setOpen(false)
    }

    // const handleYearChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //     const newYear = parseInt(e.target.value)
    //     const newDate = new Date(newYear, currentMonth.getMonth(), 1)
    //     setCurrentMonth(newDate)
    // }

    // const handleMonthChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    //     const newMonth = parseInt(e.target.value)
    //     const newDate = new Date(currentMonth.getFullYear(), newMonth, 1)
    //     setCurrentMonth(newDate)
    // }

    const handleMonthChangeFromCalendar = (newDate: Date) => {
        setCurrentMonth(newDate)
    }

    return (
        <div className="w-full flex-1">
            <p className="mb-2 font-medium text-sm">
                {t("contact.details.task_tab.date")}
                <span className="text-red-500">*</span>
            </p>

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger asChild>
                    <div className="relative w-full">
                        <Input
                            value={formattedDate}
                            readOnly
                            onClick={() => setOpen(true)}
                            className={`w-full cursor-pointer pr-10 text-xs text-gray-600
                                ${error ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                            `}
                        />
                        <CalendarIcon
                            className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 cursor-pointer"
                            onClick={() => setOpen(true)}
                        />
                    </div>
                </PopoverTrigger>

                <PopoverContent className="w-auto p-2" align="start">
                    {/* YEAR & MONTH DROPDOWN */}
                    <div className="flex justify-center items-center gap-1 mb-1 mt-0 w-[285px]">
                        {/* Year Select */}
                        <Select
                            value={currentMonth.getFullYear().toString()}
                            onValueChange={(value) => {
                                const newYear = parseInt(value)
                                const newDate = new Date(newYear, currentMonth.getMonth(), 1)
                                setCurrentMonth(newDate)
                            }}
                        >
                            <SelectTrigger className="h-[28px] text-sm min-h-[28px] max-h-[28px]">
                                <SelectValue />
                            </SelectTrigger>

                            {/* Removed scroll arrows */}
                            <SelectContent
                                className="z-[1051] max-h-[360px]"
                            >
                                {years.map((year) => (
                                    <SelectItem key={year} value={year.toString()}>
                                        {year}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Month Select */}
                        <Select
                            value={currentMonth.getMonth().toString()}
                            onValueChange={(value) => {
                                const newMonth = parseInt(value)
                                const newDate = new Date(currentMonth.getFullYear(), newMonth, 1)
                                setCurrentMonth(newDate)
                            }}
                        >
                            <SelectTrigger className="h-[28px] w-[130px] text-sm min-h-[28px] max-h-[28px]">
                                <SelectValue />
                            </SelectTrigger>

                            <SelectContent className="z-[1051]">
                                {months.map((month, index) => (
                                    <SelectItem key={month} value={index.toString()}>
                                        {month}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>

                    <Calendar
                        mode="single"
                        selected={date}
                        onSelect={handleSelect}
                        disabled={(d) => d.setHours(0, 0, 0, 0) < today.setHours(0, 0, 0, 0)}
                        month={currentMonth}
                        onMonthChange={handleMonthChangeFromCalendar}
                        modifiersClassNames={{
                            today: "bg-[#444ce7] text-white rounded-md hover:!bg-blue-600"
                        }}
                    />
                </PopoverContent>
            </Popover>
            {error && (
                <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                    <AlertCircle className="h-4 w-4" />
                    {error}
                </p>
            )}
        </div>
    )
}
type TimePickerProps = {
    label?: string
    value?: string
    onChange?: (time: string) => void
    disabled?: boolean
    startTimeForValidation?: string
    error?: string
    setPopOpen?: (open: boolean) => void
}

export function TimePicker({
    label = "Time",
    value,
    onChange,
    disabled,
    startTimeForValidation,
    error,
    setPopOpen,
}: TimePickerProps) {
    const [open, setOpen] = useState(false)

    useEffect(() => {
        setPopOpen?.(open)
    }, [open])
    const [selectedHour, setSelectedHour] = useState("00")
    const [selectedMinute, setSelectedMinute] = useState("00")
    const popoverRef = useRef<HTMLDivElement>(null)
    const buttonRef = useRef<HTMLButtonElement>(null)
    const isInitialMount = useRef<string | null>(null);
    const { t } = useTranslation()
    // Close popover when clicking outside
    useEffect(() => {
        //function handleClickOutside(event: MouseEvent) {
        function handleClickOutside(event: PointerEvent) {
            if (
                popoverRef.current &&
                buttonRef.current &&
                !popoverRef.current.contains(event.target as Node) &&
                !buttonRef.current.contains(event.target as Node)
            ) {
                setOpen(false)
            }
        }

        if (open) {
            //document.addEventListener('mousedown', handleClickOutside)
            //return () => document.removeEventListener('mousedown', handleClickOutside)
            document.addEventListener('pointerdown', handleClickOutside, true)
            return () => document.removeEventListener('pointerdown', handleClickOutside, true)
        }
    }, [open])

    useEffect(() => {
        if (value) {
            const [hh, mm] = value.split(":");
            setSelectedHour(hh);
            setSelectedMinute(mm);
        }
    }, [value]);

    // Only notify parent when user makes a selection (not on initial mount)
    useEffect(() => {
        const timeString = `${selectedHour}:${selectedMinute}`;

        if (isInitialMount.current !== null && isInitialMount.current !== timeString) {
            onChange?.(timeString);
        }

        isInitialMount.current = timeString;
    }, [selectedHour, selectedMinute]);



    const hours = Array.from({ length: 24 }, (_, i) => i.toString().padStart(2, '0'))
    const minutes = Array.from({ length: 60 }, (_, i) => i.toString().padStart(2, '0'))

    const displayTime = `${selectedHour}:${selectedMinute}`

    const hourRef = useRef<HTMLDivElement>(null)
    const minuteRef = useRef<HTMLDivElement>(null)

    useEffect(() => {
        if (open) {
            const itemHeight = 36; // accurate height of 1 button

            // Scroll Hour
            if (hourRef.current) {
                const hourIndex = hours.indexOf(selectedHour);
                hourRef.current.scrollTo({
                    top: hourIndex * itemHeight - 60, // centers better
                    // behavior: "smooth",
                });
            }

            // Scroll Minute
            if (minuteRef.current) {
                const minuteIndex = minutes.indexOf(selectedMinute);
                minuteRef.current.scrollTo({
                    top: minuteIndex * itemHeight - 60,
                    // behavior: "smooth",
                });
            }
        }
    }, [open]);

    useEffect(() => {
        if (!startTimeForValidation) return;

        const [sh, sm] = startTimeForValidation.split(":");

        // If selected hour < start hour → jump to start hour
        if (Number(selectedHour) < Number(sh)) {
            setSelectedHour(sh);
            setSelectedMinute(sm);
        }

        // If same hour but minute < start minute → jump to start minute
        if (Number(selectedHour) === Number(sh) && Number(selectedMinute) < Number(sm)) {
            setSelectedMinute(sm);
        }
    }, [startTimeForValidation]);


    return (
        <div className="w-full flex-1 relative">
            <p className="mb-2 font-medium text-sm rounded-lg">
                {label}<span className="text-red-500">*</span>
            </p>

            <button
                ref={buttonRef}
                disabled={disabled}
                onClick={() => !disabled && setOpen(!open)}
                className={`w-full flex items-center justify-between px-3 py-2 text-sm rounded-md border
                    ${error ? "border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : "border-gray-300"}
                    ${disabled ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}
                `}
            >

                <div className="flex items-center gap-2 text-gray-600">
                    <Clock className="h-4 w-4" />
                    <span>{displayTime}</span>
                </div>
                <ChevronDown className="h-4 w-4 text-black" />
            </button>
            {error && (
                <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                    <AlertCircle className="h-4 w-4" />
                    {error}
                </p>
            )}

            {open && (
                <div
                    ref={popoverRef}
                    className="absolute z-50 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg"
                >
                    <div className="p-4">
                        <div className="text-sm font-semibold mb-3 text-gray-700">{t('common.select_time')}</div>

                        <div className="flex gap-3 mb-4">
                            {/* Hour Selector */}
                            <div className="flex-1">
                                <div className="text-xs font-medium text-gray-600 mb-2 text-center">{t('common.hour')}</div>
                                <div ref={hourRef} className="border border-gray-200 rounded-md h-48 overflow-y-auto">
                                    {hours.map((hour) => {
                                        const isDisabledHour =
                                            !!startTimeForValidation &&
                                            Number(hour) < Number(startTimeForValidation.split(":")[0]);

                                        return (
                                            <button
                                                key={hour}
                                                disabled={isDisabledHour}
                                                onClick={() => !isDisabledHour && setSelectedHour(hour)}
                                                className={`w-full px-3 py-2 text-sm text-center transition-colors
        ${isDisabledHour
                                                        ? "cursor-not-allowed bg-gray-100 text-gray-300"
                                                        : selectedHour === hour
                                                            ? "bg-blue-500 text-white font-semibold hover:bg-blue-600"
                                                            : "text-gray-700 hover:bg-blue-50"
                                                    }`}
                                            >
                                                {hour}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Minute Selector */}
                            <div className="flex-1">
                                <div className="text-xs font-medium text-gray-600 mb-2 text-center">{t('common.minute')}</div>
                                <div ref={minuteRef} className="border border-gray-200 rounded-md h-48 overflow-y-auto">
                                    {minutes.map((minute) => {
                                        let isDisabledMinute = false;

                                        if (startTimeForValidation) {
                                            const [startHour, startMinute] = startTimeForValidation.split(":").map(Number);
                                            const currentHour = Number(selectedHour);

                                            if (currentHour === startHour && Number(minute) < startMinute) {
                                                isDisabledMinute = true;
                                            }
                                        }

                                        return (
                                            <button
                                                key={minute}
                                                disabled={isDisabledMinute}
                                                onClick={() => {
                                                    if (!isDisabledMinute) {
                                                        setSelectedMinute(minute);
                                                        setOpen(false);
                                                    }
                                                }}
                                                className={`w-full px-3 py-2 text-sm text-center transition-colors
        ${isDisabledMinute
                                                        ? "cursor-not-allowed bg-gray-100 text-gray-300"
                                                        : selectedMinute === minute
                                                            ? "bg-blue-500 text-white font-semibold hover:bg-blue-600"
                                                            : "text-gray-700 hover:bg-blue-50"
                                                    }`}
                                            >
                                                {minute}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

export const extractTime = (datetime?: string) => {
    if (!datetime) return "";
    return datetime.slice(0, 5); // takes "HH:mm"
};

const TaskModel = ({
    contact_id,
    taskData,
    editMode,
    setEditMode,
    setSelectedTask,
    setShowCreationModel
}: TaskModelProps) => {
    const textRef = useRef<HTMLDivElement | null>(null);
    const [taskReq, setTaskReq] = useState({
        title: '',
        description: '',
        start_date: '',
        due_date: '',
        assigned_to: '',
        calendarId: '',
        slot: { start_time: '', end_time: '' },
        timezone: '',
        status: 'todo',
        priority: 'low'
    })
    const [loading, setLoading] = useState(false)
    const [bodyText, setBodyText] = useState("")
    const [popOpen, setPopOpen] = useState(false)
    const [assignedToOpen, setAssignedToOpen] = useState(false)
    const [attachedFileData, setAttachedFileData] = useState([])
    const [teamMemberSearch, setTeamMemberSearch] = useState('')
    const queryClient = useQueryClient()
    const [removedFileData, setRemovedFileData] = useState<any>([]);
    const fetching = useOpportunitiesStore((state) => state.fetchingUpdatedTask)
    const filledEditDefaults = useRef(false);

    const debouncedSearchValue = useDebounce(teamMemberSearch, 500)
    const { data: teamMembersResponse, isLoading: teamMemberLoading } =
        useListTeamMembers({
            q: debouncedSearchValue,
            limit: 10,
        })

    // useEffect(() => {
    //     if (editMode) {
    //         setFetching(true);

    //         // Simulate async load (your API already loads externally)
    //         setTimeout(() => {
    //             if (taskData) {
    //                 // existing code that sets taskReq...
    //             }
    //             setFetching(false);
    //         }, 0);
    //     }
    // }, [editMode, taskData]);


    useEffect(() => {
        if (editMode && taskData && !filledEditDefaults.current) {
            filledEditDefaults.current = true;
            // Convert backend ISO → MM/dd/yyyy
            const formattedStart = taskData.start_date
                ? format(new Date(taskData.start_date), "MM/dd/yyyy")
                : "";

            const formattedDue = taskData.due_date
                ? format(new Date(taskData.due_date), "MM/dd/yyyy")
                : "";

            // Convert time if backend returns HH:mm:ss or HH:mm
            // const extractTime = (datetime?: string) => {
            //     if (!datetime) return "";
            //     return datetime.slice(11, 16); // takes "HH:mm"
            // };

            setTaskReq({
                title: taskData.title ?? "",
                description: taskData.description ?? "",
                start_date: formattedStart,
                due_date: formattedDue,   // TaskDatePicker reads this
                assigned_to: taskData.agent?.id ? String(taskData.agent.id) : "",
                calendarId: taskData.calendar_id ?? "",

                slot: {
                    start_time: taskData.start_time || '',
                    end_time: taskData.end_time || '',
                },
                // slot: {
                //     start_time: extractTime(taskData.appointment_start_time),
                //     end_time: extractTime(taskData.appointment_end_time),
                // },

                timezone: taskData.timezone ?? "",
                status: taskData.status ?? "",
                priority: taskData.priority?.toLowerCase() ?? "",
            });

            if (textRef.current) {
                textRef.current.innerHTML = taskData.description ?? "";
            }
            if (taskData.attachments.length > 0) {
                setAttachedFileData(taskData.attachments);
            }
        }
    }, [editMode, taskData]);

    type TaskErrors = {
        assigned_to?: string
        start_date?: string
        title?: string
        description?: string
        start_time?: string
        end_time?: string
    }
    const [errors, setErrors] = useState<TaskErrors>({})

    const setFieldError = (field: keyof TaskErrors, message?: string) => {
        setErrors(prev => ({
            ...prev,
            [field]: message
        }))
    }

    const handleAddTask = async () => {
        const newErrors: TaskErrors = {}

        // if (!taskReq.assigned_to) return toast.error("Please assign to an employee", { duration: 3000 })
        // if (!taskReq.start_date) return toast.error("Please select date", { duration: 3000 })
        // if (!taskReq.title || taskReq.title.trim() === '') return toast.error('Please enter title', { duration: 3000 })
        // if (!textRef.current || textRef.current.textContent?.trim() === '') return toast.error('Please enter description', { duration: 3000 })
        if (!taskReq.assigned_to) newErrors.assigned_to = 'Please assign to an employee'
        if (!taskReq.start_date) newErrors.start_date = 'Please select date'
        if (!taskReq.title.trim()) newErrors.title = 'Please enter title'
        if (!textRef.current?.textContent?.trim()) newErrors.description = 'Please enter description'
        if (!taskReq.slot.start_time) newErrors.start_time = 'Please select start time'
        if (!taskReq.slot.end_time) newErrors.end_time = 'Please select end time'

        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors)
            return
        }

        const startTime = extractTime(taskReq.slot.start_time);
        const endTime = extractTime(taskReq.slot.end_time);
        if (startTime && endTime) {
            const [sh, sm] = startTime.split(":").map(Number);
            const [eh, em] = endTime.split(":").map(Number);
            const startTotal = sh * 60 + sm;
            const endTotal = eh * 60 + em;
            if (endTotal <= startTotal) {
                return toast.error("End time must be greater than start time", { duration: 3000 });
            }
        }
        setLoading(true)
        try {
            const note = textRef.current?.innerHTML || ''
            const [month, day, year] = taskReq.start_date.split('/')
            const formattedDate = `${year}-${month}-${day}`

            const payload = {
                title: taskReq.title,
                description: note,
                contact_id,
                assigned_to: Number(taskReq.assigned_to),
                status: taskReq.status,
                priority: taskReq.priority,
                start_date: formattedDate,
                due_date: formattedDate,
                // appointment_start_time: `${formattedDate} ${taskReq.slot.start_time || '00:00'}`,
                // appointment_end_time: `${formattedDate} ${taskReq.slot.end_time || '00:00'}`,
                start_time: extractTime(taskReq.slot.start_time),
                end_time: extractTime(taskReq.slot.end_time),
                timezone: taskReq.timezone,
            };

            const formData = new FormData();

            Object.entries(payload).forEach(([key, value]) => {
                formData.append(key, value != null ? value.toString() : "");
            });

            if (attachedFileData?.length > 0) {
                attachedFileData.forEach((file: any) => {
                    // Only append if it's actually a File or Blob
                    if (file instanceof File || file instanceof Blob) {
                        formData.append("attachments[]", file);
                    }
                });
            }
            if (removedFileData?.length > 0) {
                removedFileData.forEach((file: any) => {
                    formData.append("attachments_to_delete[]", file);
                });
            }

            if (editMode) {
                await axios.post(`/tasks/${taskData.id}`, formData)
                toast.success(t('common.task_updated_succesfully'), { duration: 3000 })

                setEditMode(false)
                setSelectedTask(null)
                setShowCreationModel(false)

                queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'tasks' &&
                        query.queryKey[2] === contact_id
                });

                queryClient.invalidateQueries({
                    predicate: (query) =>
                        query.queryKey[0] === 'contacts' &&
                        query.queryKey[1] === 'activities' &&
                        query.queryKey[2] === contact_id
                });
                return
            }
            else {
                // 🆕 CREATE (POST)
                await addTask(formData)
                toast.success(t('common.task_added_succesfully'), { duration: 3000 })

                setTaskReq({
                    title: '',
                    description: '',
                    start_date: '',
                    due_date: '',
                    assigned_to: '',
                    calendarId: '',
                    slot: { start_time: '', end_time: '' },
                    timezone: '',
                    status: 'todo',
                    priority: 'low'
                });
                if (textRef.current) textRef.current.innerHTML = '';
                setAttachedFileData([]);
                setBodyText('');
                setSelectedTask(null);

                // UI close last
                setEditMode(false);
                setShowCreationModel(false);
            }

            // Fetch tasks
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'tasks' &&
                    query.queryKey[2] === contact_id
            });

            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'activities' &&
                    query.queryKey[2] === contact_id
            });

            // Reset only after create (not required after edit)
            if (!editMode) {
                setEditMode(true)
                setEditMode(false)
                setSelectedTask(null)
                setShowCreationModel(false)
            }

        } catch (error) {
            toast.error(t('common.failed_to_save_task'), { duration: 3000 })
            console.log(error)
        } finally {
            setLoading(false)
        }
    }

    // Fetch calendar when employee is assigned
    useEffect(() => {
        let isMounted = true

        const fetchCalendar = async () => {
            if (taskReq.assigned_to && taskReq.assigned_to !== 'unassigned') {
                const calendar = await fetchDefaultCalendar(taskReq.assigned_to)
                if (isMounted && calendar?.id) {
                    setTaskReq((prev) => ({ ...prev, calendarId: calendar.id }))
                }
            } else {
                if (isMounted) {
                    setTaskReq((prev) => ({ ...prev, calendarId: '', timezone: '' }))
                    // setSlots([])
                }
            }
        }

        fetchCalendar()

        return () => {
            isMounted = false
        }
    }, [taskReq.assigned_to])

    // Fetch timezone when calendar is selected
    useEffect(() => {
        let isMounted = true

        if (taskReq.calendarId) {
            getUserLocation().then((res) => {
                if (isMounted) {
                    setTaskReq((prev) => ({
                        ...prev,
                        timezone: res?.timezone?.name || '',
                    }))
                }
            }).catch(err => console.error('Failed to get timezone:', err))
        }

        return () => {
            isMounted = false
        }
    }, [taskReq.calendarId])

    useEffect(() => {
        if (!editMode) {
            setTaskReq({
                title: '',
                description: '',
                start_date: '',
                due_date: '',
                assigned_to: '',
                calendarId: '',
                slot: { start_time: '', end_time: '' },
                timezone: '',
                status: 'todo',
                priority: 'low'
            });
            if (textRef.current) textRef.current.innerHTML = '';
            setAttachedFileData([]);
            setBodyText('');
        }
    }, [editMode]);
    const { t } = useTranslation();
    if (fetching) {
        return (
            <div className="animate-pulse flex flex-col gap-4">
                <div className="h-6 w-40 bg-gray-200 rounded"></div>
                <div className="h-10 w-full bg-gray-200 rounded"></div>

                <div className="h-6 w-40 bg-gray-200 rounded"></div>
                <div className="h-10 w-full bg-gray-200 rounded"></div>

                <div className="flex gap-2">
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                    <div className="h-10 w-full bg-gray-200 rounded"></div>
                </div>

                <div className="h-[200px] w-full bg-gray-200 rounded"></div>

                <div className="flex justify-end">
                    <div className="h-10 w-32 bg-gray-200 rounded"></div>
                </div>
            </div>
        );
    }

    return (
        <div className={`pt-0 pb-0 flex flex-col gap-4 ${popOpen ? "overflow-hidden" : "overflow-y-auto"} max-h-[65vh] mb-0 px-1 pt-1`}>
            <div>
                <p className="font-semibold text-sm rounded-lg mb-1">{t("contact.details.task_tab.title")} <span className="text-red-500">*</span></p>
                <Input
                    placeholder={t("contact.details.task_tab.enter_title")}
                    value={taskReq.title}
                    onChange={(e) => {
                        const value = e.target.value
                        setTaskReq(prev => ({ ...prev, title: value }))
                        setFieldError('title', value.trim() ? undefined : 'Please enter title')
                    }}
                    className={`w-full ${errors.title ? "border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                />
                {errors.title && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.title}
                    </p>
                )}
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg mb-1">{t("contact.details.task_tab.assigned_to")} <span className="text-red-500">*</span></p>
                <SearchableSelect
                    value={taskReq.assigned_to}
                    onValueChange={(value) => {
                        setTaskReq(prev => ({
                            ...prev,
                            assigned_to: value
                        }))
                        setFieldError('assigned_to', value ? undefined : 'Please assign to an employee')
                    }}
                    placeholder={t("contact.details.task_tab.select_employee")}
                    searchPlaceholder={t("contact.details.task_tab.search_employee")}
                    emptyMessage={t("contact.details.task_tab.no_employees_found")}
                    className={cn(`w-full ${errors.assigned_to ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`)}
                    onSearch={async (value) => {
                        setTeamMemberSearch(value)
                        return []
                    }}
                    open={assignedToOpen}
                    onOpenChange={(val) => {
                        setAssignedToOpen(val)
                        setPopOpen(val)
                    }}
                    searchResults={
                        teamMembersResponse?.data?.map((el) => ({
                            label: `${el.first_name ?? ""} ${el.last_name ?? ""}`.trim(),
                            value: el.id?.toString(),
                        })) ?? []
                    }
                    isLoading={teamMemberLoading}
                    debounceMs={300}
                />
                {errors.assigned_to && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.assigned_to}
                    </p>
                )}
            </div>
            <div className="flex flex-col w-full gap-2 sm:flex-row sm:items-start">
                <TaskDatePicker taskReq={taskReq} setTaskReq={setTaskReq} error={errors.start_date} onValid={() => setFieldError('start_date')} setPopOpen={setPopOpen} />
                <TimePicker
                    label={t("contact.details.task_tab.start_time")}
                    value={taskReq.slot.start_time}
                    error={errors.start_time}
                    setPopOpen={setPopOpen}
                    onChange={(time) => {
                        const [h, m] = time.split(":").map(Number);
                        const start = new Date();
                        start.setHours(h, m);
                        const end = new Date(start.getTime() + 30 * 60000);
                        const endTime = `${end.getHours().toString().padStart(2, "0")}:${end.getMinutes().toString().padStart(2, "0")}`;
                        setTaskReq(prev => ({
                            ...prev,
                            slot: { start_time: time, end_time: endTime }
                        }));
                        // setFieldError('start_time', time ? undefined : 'Please select start time')
                        setFieldError('start_time')
                        setFieldError('end_time')
                    }}


                />

                <TimePicker
                    label={t("contact.details.task_tab.end_time")}
                    value={taskReq.slot.end_time}
                    error={errors.end_time}
                    setPopOpen={setPopOpen}
                    // onChange={(time) =>
                    //     setTaskReq(prev => ({
                    //         ...prev,
                    //         slot: {
                    //             ...prev.slot,
                    //             end_time: time,
                    //         }
                    //     }))
                    // }
                    disabled={true}
                // startTimeForValidation={taskReq.slot.start_time}
                />
            </div>
            <div className="flex items-center w-full gap-2">
                {/* STATUS */}
                <div className="w-full">
                    <p className="font-semibold text-sm rounded-lg mb-1">{t('common.status')}</p>
                    <div className="w-full [&>button]:w-full [&_[data-slot=select-item]]:cursor-pointer">
                        <Select
                            value={taskReq.status}
                            onValueChange={(value) =>
                                setTaskReq((prev) => ({ ...prev, status: value }))
                            }
                        >
                            <SelectTrigger className="[&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t('common.select_status')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todo">{t('common.to_do')}</SelectItem>
                                <SelectItem value="in_progress">{t('common.inprogress')}</SelectItem>
                                <SelectItem value="done">{t('common.done')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>

                {/* PRIORITY */}
                <div className="w-full">
                    <p className="font-semibold text-sm rounded-lg mb-1">{t('common.priority')}</p>
                    <div className="w-full [&>button]:w-full [&_[data-slot=select-item]]:cursor-pointer">
                        <Select
                            value={taskReq.priority}
                            onValueChange={(value) =>
                                setTaskReq((prev) => ({ ...prev, priority: value }))
                            }
                        >
                            <SelectTrigger className="[&>svg]:!text-black [&>svg]:opacity-100">
                                <SelectValue placeholder={t('common.select_priority')} />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="low">{t('common.low')}</SelectItem>
                                <SelectItem value="medium">{t('common.medium')}</SelectItem>
                                <SelectItem value="high">{t('common.high')}</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>
            <div>
                <p className="font-semibold text-sm rounded-lg mb-1">{t("contact.details.task_tab.description")} <span className="text-red-500">*</span></p>
                <div className={`border border-[#CBD5E1] rounded-md p-2 ${errors.description ? "border-destructive border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}>
                    <div
                        ref={textRef}
                        // onInput={(e: React.FormEvent<HTMLDivElement>) =>
                        //     setBodyText(e.currentTarget.textContent || "")
                        // }
                        onInput={(e: React.FormEvent<HTMLDivElement>) => {
                            const el = e.currentTarget;
                            const html = el.innerHTML;

                            // Normalize invisible content produced by contentEditable
                            const cleaned = html
                                .replace(/<br>/g, "")
                                .replace(/&nbsp;/g, "")
                                .replace(/<div><\/div>/g, "")
                                .trim();

                            if (!cleaned) {
                                el.innerHTML = "";
                                setBodyText("");
                                setFieldError('description', 'Please enter description')
                            } else {
                                setBodyText(html);
                                setFieldError('description')
                            }
                        }}
                        contentEditable
                        className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[160px] sm:min-h-[300px] max-h-[400px] overflow-y-auto overflow-x-auto whitespace-pre-wrap break-words rounded-md p-2"
                        suppressContentEditableWarning
                        data-placeholder={t("contact.details.task_tab.enter_description")}
                    />

                    <div className="mt-2 flex flex-wrap gap-2">
                        {attachedFileData.map((file: any, index: any) => (
                            <div
                                key={index}
                                className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
                            >
                                <span className="truncate max-w-[150px]">{file.name}</span>
                                {/* <span className="text-gray-500 text-xs">
                                    ({Math.round(file.size / 1024)} KB)
                                </span> */}
                                <button
                                    onClick={() => {
                                        setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                                        setRemovedFileData((prev: any) => [...prev, file.id])
                                    }}
                                    className="ml-1 text-gray-500 hover:text-red-500"
                                >
                                    ✕
                                </button>
                            </div>
                        ))}
                    </div>

                    <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
                </div>
                {errors.description && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.description}
                    </p>
                )}
            </div>

            <div className="flex justify-end gap-3 mb-4">
                <AiAssistanceButton
                    body={bodyText}
                    setBodyText={setBodyText}
                    className=""
                    textRef={textRef}
                    label={t("contact.details.email_box.smart_assist")}
                />
                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    disabled={loading}
                    onClick={handleAddTask}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {editMode ? t("contact.details.task_tab.updating") : t("contact.details.task_tab.adding")}
                        </>
                    ) : (
                        editMode ? t("contact.details.task_tab.update_task_button") : t("contact.details.task_tab.add_task_button")
                    )}
                </Button>
            </div>
        </div>
    )
}

export const getFileIcons = (file: string) => {
    if (file.endsWith('.pdf') || file.includes("application/pdf")) {
        return pdfIcon
    } else if (file.endsWith('.png') || file.includes("image/png")) {
        return pngIcon
    } else if (file.endsWith('.jpg') || file.includes("image/jpg")) {
        return jpgIcon
    } else if (file.endsWith('.csv') || file.includes("text/plain")) {
        return csvIcon
    } else if (file.endsWith('.doc') || file.includes("application/msword")) {
        return docIcon
    } else if (file.endsWith('.docx') || file.includes("application/vnd.openxmlformats-officedocument.wordprocessingml.document")) {
        return docxIcon
    } else if (file.endsWith('.svg') || file.includes("image/svg+xml")) {
        return svgIcon
    } else if (file.endsWith('.jpeg') || file.includes("image/jpeg")) {
        return jpegIcon
    }
}

const DocumentModel = ({ contact_id, onCloseDocument }: { contact_id: number, onCloseDocument: () => void }) => {
    const fileRef = useRef<HTMLInputElement | null>(null)
    const [files, setFiles] = useState<File[]>([])
    const [isDragging, setIsDragging] = useState(false)
    const [loading, setLoading] = useState(false)
    const [showUploadSection, setShowUploadSection] = useState(true);

    // local progress simulation
    const [progress, setProgress] = useState<number>(0)
    const [timeRemaining, setTimeRemaining] = useState<string>("")
    const [isSimulating, setIsSimulating] = useState(false)
    const [disabled, setDisabled] = useState(false)
    const queryClient = useQueryClient()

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

    // const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    //     const selectedFiles = e.target.files ? Array.from(e.target.files) : []
    //     if (!selectedFiles.length) return
    //     if (selectedFiles.length >= 10) toast.error("You can upload a maximum of 10 files", {duration: 3000 })
    //     setFiles((prev) => {
    //         if (prev.length >= 10) {
    //             toast.error("You can upload a maximum of 10 files", {duration: 3000 })
    //             return prev
    //         }

    //         const remainingSlots = 10 - prev.length
    //         const allowedFiles = selectedFiles.slice(0, remainingSlots)
    //         return [...prev, ...allowedFiles]
    //     })

    //     simulateProgress()
    // }
    const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.svg', '.pdf', '.doc', '.docx', '.zip', '.csv'];
    const MAX_FILE_SIZE_MB = 250;
    const MAX_FILES = 10;

    // Helper function to check file extension
    const isAllowedFileType = (fileName: string): boolean => {
        const extension = fileName.toLowerCase().slice(fileName.lastIndexOf('.'));
        return ALLOWED_EXTENSIONS.includes(extension);
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const selectedFiles = e.target.files ? Array.from(e.target.files) : [];
        if (!selectedFiles.length) return;

        if (selectedFiles.length >= MAX_FILES) {
            toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 });
        }

        setFiles((prev) => {
            if (prev.length >= MAX_FILES) {
                toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 });
                return prev;
            }

            const remainingSlots = MAX_FILES - prev.length;
            const allowedFiles = selectedFiles.slice(0, remainingSlots).map((file) => {
                // Check file type
                if (!isAllowedFileType(file.name)) {
                    toast.error(
                        `"${file.name}" is not supported. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
                        { duration: 3000 }
                    );
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                // Check file size
                const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB;
                if (isTooLarge) {
                    toast.error(`"${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB limit`, { duration: 3000 });
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                return file;
            });

            return [...prev, ...allowedFiles];
        });

        simulateProgress();
    };

    const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
        e.preventDefault();
        setIsDragging(false);
        const droppedFiles = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];

        if (!droppedFiles.length) return;

        setFiles((prev) => {
            if (prev.length >= MAX_FILES) {
                toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 });
                return prev;
            }

            const remainingSlots = MAX_FILES - prev.length;
            const allowedFiles = droppedFiles.slice(0, remainingSlots).map((file) => {
                // Check file type
                if (!isAllowedFileType(file.name)) {
                    toast.error(
                        `"${file.name}" is not supported. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
                        { duration: 3000 }
                    );
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                // Check file size
                const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB;
                if (isTooLarge) {
                    toast.error(`"${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB limit`, { duration: 3000 });
                    setDisabled(true);
                    return Object.assign(file, { invalid: true });
                }

                return file;
            });

            return [...prev, ...allowedFiles];
        });

        simulateProgress();
    };

    const handleRemoveFile = (fileToRemove: File & { invalid?: boolean }) => {
        setFiles((prev) => {
            const updatedFiles = prev.filter((f) => f !== fileToRemove)

            // if any remaining file is invalid, keep disabled true
            const hasInvalid = updatedFiles.some((f: any) => f.invalid)
            setDisabled(hasInvalid)

            return updatedFiles
        })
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

            // refresh the document list in UI
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[1] === 'detail' &&
                    query.queryKey[2] === contact_id
            });

            toast.success("Documents added successfully", { duration: 3000 })

            if (fileRef.current) fileRef.current.value = ""
            setFiles([])
            setProgress(0)

            // finally close the upload section
            setShowUploadSection(false)
            // CLOSE Upload modal in parent
            onCloseDocument?.()
        } catch (error) {
            toast.error("Failed to add documents", { duration: 3000 })
            console.error(error)
        } finally {
            setLoading(false)
        }
    }
    const { t } = useTranslation();
    return (
        <div className="flex flex-col gap-4">
            {/* Upload Box */}
            {showUploadSection && (
                <div className="rounded-md p-2">
                    <p className="font-semibold text-sm pb-2"> {t("contact.details.docs_tab.media_upload")}</p>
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
                        <p className="text-black font-semibold">{t("contact.details.docs_tab.drag_your_file")}</p>
                        <p className="text-muted-foreground font-semibold text-xs">({t("contact.details.docs_tab.max_files")})</p>
                        <div className="flex items-center gap-2">
                            <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                            <p className="text-gray-500 text-sm">{t("contact.details.docs_tab.or")}</p>
                            <div className="flex-1 border-1 w-[80px] border-t border-gray-100"></div>
                        </div>

                        <Button
                            type="button"
                            variant="outline"
                            className="border border-gray-300"
                            onClick={() => fileRef.current?.click()}
                        >
                            {t("contact.details.docs_tab.browse_files")}
                        </Button>
                        <p className="text-[var(--crm-btn-color)] text-sm font-semibold">
                            {t("contact.details.docs_tab.only_support")}
                        </p>
                        <input
                            id="fileInput"
                            type="file"
                            accept=".jpg,.png,.svg,.zip,.pdf,.doc,.docx"
                            className="hidden"
                            onChange={handleFileChange}
                            ref={fileRef}
                            multiple
                        />
                    </label>

                    {/* File Upload Progress or Preview */}
                    {files.length > 0 && (
                        <div className="mt-4 space-y-2 max-h-[300px] overflow-y-auto">
                            {isSimulating ? (
                                <div className="p-3 border rounded-lg bg-white shadow-sm">
                                    <p className="text-sm text-gray-600 mb-1">
                                        {t("contact.details.docs_tab.uploading")}... {progress}% • {timeRemaining}
                                    </p>
                                    <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
                                        <div
                                            className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] h-2 rounded-full transition-all"
                                            style={{ width: `${progress}%` }}
                                        />
                                    </div>
                                </div>
                            ) : (
                                files.map((file: any) => (
                                    <div
                                        key={file.name + file.size}
                                        className={`flex items-center justify-between p-3 border rounded-lg shadow-sm ${file.invalid ? 'bg-red-50 border-red-400' : 'bg-white'
                                            }`}
                                    >
                                        <div className="flex items-center gap-3">
                                            <img src={getFileIcons(file.name)} alt="" className="w-8 h-8" />
                                            <div>
                                                <p
                                                    className={`font-medium text-sm ${file.invalid ? 'text-red-600' : ''
                                                        }`}
                                                >
                                                    {file.name}
                                                </p>
                                                <p
                                                    className={`text-xs ${file.invalid ? 'text-red-500' : 'text-gray-500'
                                                        }`}
                                                >
                                                    {(file.size / 1024 / 1024).toFixed(2)} MB
                                                    {file.invalid && (file.size / 1024 / 1024) > 250 && ' — exceeds 250 MB limit'}
                                                    {file.invalid && ' — file formate is not supported'}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => {
                                                handleRemoveFile(file)
                                            }}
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
            )}

            <div className="flex justify-end">
                <Button
                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white flex items-center gap-2 px-8"
                    disabled={loading || files.length === 0 || disabled}
                    onClick={handleAddDocuments}
                >
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {t("contact.details.docs_tab.uploading")}...
                        </>
                    ) : (
                        t("contact.details.docs_tab.add_document")
                    )}
                </Button>
            </div>
        </div>
    )
}

const CreationModel = ({ mode,
    profileData,
    taskData,
    editMode,
    setEditMode,
    setSelectedTask,
    setShowCreationModel,
    selectedNoteId,
    onClose,
    onCloseDocument,
    onCloseEmail
}: any) => {
    const { id }: any = useParams({ from: "/$identifier/_authenticated/contacts/edit/$id" })
    const normalizedContactId = Number(id);
    const handleClose = () => {
        onClose?.(); // triggers parent handler
    };
    const handleCloseEmail = () => {
        onCloseEmail?.()
    }

    return (
        <Card className="border-none shadow-none pt-0">
            {mode === "email" && <EmailModel contact_id={normalizedContactId} profileData={profileData} onCloseEmail={handleCloseEmail} />}
            {mode === "notes" && <NotesModel contact_id={normalizedContactId} noteId={selectedNoteId} onClose={handleClose} />}
            {mode === "task" && (
                <TaskModel
                    contact_id={normalizedContactId}
                    profileData={profileData}
                    taskData={taskData}
                    editMode={editMode}
                    setEditMode={setEditMode}
                    setSelectedTask={setSelectedTask}
                    setShowCreationModel={setShowCreationModel}
                />
            )}
            {mode === "document" && <DocumentModel contact_id={normalizedContactId} onCloseDocument={onCloseDocument} />}
        </Card>
    )
}

export default CreationModel