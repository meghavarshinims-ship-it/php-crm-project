import React, { forwardRef } from "react";
import PrinterIcon from "@/assets/Contact/PrinterIcon.svg"
//import ShiftRightIcon from "@/assets/Contact/ShiftRightIcon.svg"
// import DownArrow from "@/assets/Contact/DownArrow.svg" 
import blueReplayIcon from "@/assets/Contact/blueReplayIcon.svg"
import EmailAttachedFile1 from "@/assets/Contact/EmailAttachedFile1.svg"
import EmailAttachedFile from "@/assets/Contact/EmailAttachedFile.svg"
import { Avatar, AvatarFallback, AvatarImage } from "../ui/avatar";
import { Button } from "../ui/button";
import { Dialog, DialogContent, DialogTitle } from "../ui/dialog";
import { AlertDialogHeader } from "../ui/alert-dialog";
import { useTranslation } from "react-i18next";
// import { Popover, PopoverContent, PopoverTrigger } from "../ui/popover";

interface Attachment {
    url: string;
    file_name: string;
    type: string;
    name: string;
}

interface EmailData {
    subject: string;
    avatar?: string;
    author: string;
    email: string;
    content: string;
    attachments: Attachment[];
    emails?: {
        to: string;
        cc?: string;
        bcc?: string;
    };
    replies?: EmailData[];
}

interface EmailCardProps {
    email: EmailData;
    handlePrint: (ref: React.RefObject<HTMLDivElement>) => void;
    downloadFile: (url: string, fileName: string) => void;
    emailCardRef?: React.RefObject<any>;
    open?: boolean;
    setOpen?: React.Dispatch<React.SetStateAction<boolean>>
}

const CommonEmailCard = forwardRef<HTMLDivElement, EmailCardProps>(
    ({ email, handlePrint, downloadFile, emailCardRef, open, setOpen }, ref) => {
        const [openPreview, setOpenPreview] = React.useState(false);
        const { t } = useTranslation();
        return (
            <div
                ref={emailCardRef}
                className="px-4 pb-4 text-sm text-gray-700 min-h-[257px] ml-6 mt-[-20px]"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center justify-between w-full">
                        <div className="flex items-center gap-3 my-5 w-full">
                            <span className="text-lg">{email.subject}</span>
                            {/* <img src={ShiftRightIcon} alt="reply" className="w-4 h-4" /> */}
                        </div>
                        <div className="flex items-center justify-end">
                            {!emailCardRef && (
                                <>
                                    <Button variant={"ghost"} size="icon" aria-label="Replay email" onClick={(e) => {
                                        e.stopPropagation()
                                        setOpen?.(!open)
                                    }}>
                                        <img src={blueReplayIcon} alt="" className="w-4 h-4" />
                                    </Button>
                                </>
                            )
                            }
                        </div>
                    </div>
                    {emailCardRef && (
                        <img
                            src={PrinterIcon}
                            alt="print"
                            className="w-6 h-6 cursor-pointer"
                            onClick={(e) => {
                                e.stopPropagation();
                                if (emailCardRef?.current) handlePrint(emailCardRef?.current);

                            }}
                        />
                    )}
                </div>

                <div className="flex gap-2">
                    <Avatar className="w-6 h-6">
                        <AvatarImage src={email.avatar} />
                        <AvatarFallback className={`font-bold text-xs capitalize`}>
                            {email.author?.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="flex flex-col" ref={ref || emailCardRef}>
                        <div>
                            <span className="font-extrabold pr-3 capitalize">{email.author}</span>
                            <span className="text-gray-500 font-semibold border-l-3 pl-1"> {email.emails?.to}</span>
                        </div>

                        <div className="flex items-center gap-2">
                            {/* <span className="text-gray-500 font-semibold">to me</span> */}

                            {/* <Popover>
                                <PopoverTrigger asChild>
                                    <button
                                        className="p-0 bg-transparent border-none cursor-pointer"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <img src={DownArrow} alt="expand" className="w-3 h-3 mt-1" />
                                    </button>
                                </PopoverTrigger>

                                <PopoverContent
                                    className="w-auto"
                                    onClick={(e) => e.stopPropagation()}
                                    align="start"
                                >
                                    <span className="text-gray-500 font-semibold flex flex-col">
                                        <div className="flex items-center gap-2">
                                            to: <span className="text-black font-normal">{email?.emails?.to}</span>
                                        </div>

                                        {email.emails?.cc && (
                                            <div className="flex items-center gap-2">
                                                cc: <span className="text-black font-normal">{email?.emails?.cc}</span>
                                            </div>
                                        )}
                                        {email.emails?.bcc && (
                                            <div className="flex items-center gap-2">
                                                bcc: <span className="text-black font-normal">{email?.emails?.bcc}</span>
                                            </div>
                                        )}
                                    </span>
                                </PopoverContent>
                            </Popover> */}
                            <span className="text-gray-500 font-semibold flex flex-col">
                                <div className="flex items-center gap-2">
                                    To: <span className="text-black font-normal">{email?.emails?.to}</span>
                                </div>

                                {email.emails?.cc && (
                                    <div className="flex items-center gap-2 mt-3">
                                        cc: <span className="text-black font-normal">{email?.emails?.cc}</span>
                                    </div>
                                )}
                                {email.emails?.bcc && (
                                    <div className="flex items-center gap-2 mt-3">
                                        bcc: <span className="text-black font-normal">{email?.emails?.bcc}</span>
                                    </div>
                                )}
                            </span>
                        </div>

                        <p
                            className="my-5"
                            dangerouslySetInnerHTML={{ __html: email.content?.replace(/\n/g, "<br>") }}
                        />
                    </div>
                </div>

                {email.attachments.length > 0 && (
                    <div className="px-6 py-3">
                        <hr className="border-gray-300 border-b-1 w-full mb-2" />
                        <div className="bg-[#F9F9FF] w-full min-h-32 p-4">
                            <p className="text-sm font-semibold text-black">{t("common.attachments")}</p>
                            <div className="flex gap-2 flex-wrap">
                                {email.attachments.map((attachment, index) => (
                                    <>
                                        <div
                                            key={index}
                                            className="border border-gray-300 rounded-md p-2 h-[56px] bg-white flex flex-col justify-between"
                                            onClick={(e) => {
                                                e.stopPropagation()
                                                setOpenPreview(true)
                                            }}
                                        >
                                            <div className="flex items-center gap-2">
                                                <img
                                                    src={attachment.type === "image/jpeg" ? EmailAttachedFile1 : EmailAttachedFile}
                                                    alt={attachment.name}
                                                    className="w-4 h-4"
                                                />
                                                <span className="text-xs font-semibold">{attachment.file_name}</span>
                                            </div>
                                            <p
                                                className="text-xs text-[var(--crm-btn-color)] text-end cursor-pointer hover:underline hover:text-[var(--crm-btnHover-color)]"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    downloadFile(attachment.url, attachment.file_name);
                                                }}
                                            >
                                                Download
                                            </p>
                                        </div>
                                        <Dialog open={openPreview} onOpenChange={setOpenPreview}>
                                            <DialogContent className="sm:max-w-4xl h-auto">
                                                <AlertDialogHeader>
                                                    <DialogTitle>Preview: {attachment.file_name}</DialogTitle>
                                                </AlertDialogHeader>
                                                <div className="w-full min-h-[500px] flex items-center justify-center">
                                                    {attachment.url ? (
                                                        attachment.file_name.endsWith(".pdf") ? (
                                                            <iframe
                                                                src={attachment.url}
                                                                title="Document Preview"
                                                                className="w-full h-full rounded-md border"
                                                            />
                                                        ) : attachment.file_name.match(/\.(jpg|jpeg|png|gif)$/i) ? (
                                                            <img
                                                                src={attachment.url}
                                                                alt={attachment.file_name}
                                                                className="max-h-full max-w-full rounded-md object-contain"
                                                            />
                                                        ) : (
                                                            <div className="text-sm text-gray-500">
                                                                Preview not available for this file type.
                                                            </div>
                                                        )
                                                    ) : (
                                                        <div className="text-sm text-gray-500">No preview available</div>
                                                    )}
                                                </div>
                                            </DialogContent>
                                        </Dialog>
                                    </>
                                ))}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }
);

CommonEmailCard.displayName = "EmailCard";

export default CommonEmailCard;
