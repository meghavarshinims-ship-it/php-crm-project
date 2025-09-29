import { useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor"
import blackReplayIcon from "@/assets/Contact/blackReplayIcon.svg"
import { sendMail } from "@/api/contact"
import { toast } from "sonner"
import { useContactStore } from "@/stores/contactStore"
import { Loader2 } from "lucide-react"
// export function ReplyEditor({
//   open,
//   setOpen,
// }: {
//   open: boolean
//   setOpen: (value: boolean) => void
// }) {
//   const textRef = useRef<HTMLDivElement>(null)
//   const [attachedFileData, setAttachedFileData] = useState<any[]>([])

//   if (!open) return null // don't render until triggered

//   return (
//     <div className="mt-4 border-t pt-4 absolute bottom-0 left-0 right-0 bg-white">
//       {/* Editable area */}
//       <div
//         ref={textRef}
//         contentEditable
//         suppressContentEditableWarning
//         data-placeholder="Body Text"
//         className="empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none min-h-[200px] max-h-[400px] overflow-y-auto whitespace-pre-wrap break-words border rounded-md p-2"
//         onPaste={(e) => {
//           e.preventDefault()
//           const text = e.clipboardData.getData("text/plain")
//           document.execCommand("insertText", false, text)
//         }}
//       ></div>

//       {/* Attachments Preview */}
//       <div className="mt-2 flex flex-wrap gap-2">
//         {attachedFileData.map((file, index) => (
//           <div
//             key={index}
//             className="flex items-center gap-2 bg-gray-100 border rounded-md px-3 py-1 text-sm shadow-sm"
//           >
//             <span className="truncate max-w-[150px]">{file.name}</span>
//             <span className="text-gray-500 text-xs">
//               ({Math.round(file.size / 1024)} KB)
//             </span>
//             <button
//               onClick={() =>
//                 setAttachedFileData((prev) =>
//                   prev.filter((_, i) => i !== index)
//                 )
//               }
//               className="ml-1 text-gray-500 hover:text-red-500"
//             >
//               ✕
//             </button>
//           </div>
//         ))}
//       </div>

//       {/* Toolbar */}
//       <div className="mt-3">
//         <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
//       </div>

//       {/* Actions */}
//       <div className="flex justify-end gap-2 mt-4">
//         <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
//           Cancel
//         </Button>
//         <Button size="sm" onClick={() => setOpen(false)}>
//           Send
//         </Button>
//       </div>
//     </div>
//   )
// }
export function ReplyEditor({
  open,
  setOpen,
  mailId,
  email
}: {
  open: boolean
  setOpen: (value: boolean) => void
  mailId: string,
  email: any
}) {
  const textRef = useRef<HTMLDivElement>(null)
  const [attachedFileData, setAttachedFileData] = useState<any[]>([])
  const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
  const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)
  // const [requestEmailObj, setRequestEmailObj] = useState<any>({
  //   to_email: "",
  //   cc: [],
  //   bcc: [],
  //   subject: "",
  //   body: "",
  //   attachments: [],
  //   contact_id: 0,
  //   employee_id: 0
  // })
  const [loading, setLoading] = useState<boolean>(false)
  if (!open) return null // don't render until triggered

  // const handleReplaySent = async () => {
  //   try {
  //     const response = await sendMail({
  //       subject: "Re: " + mailId,
  //       body: textRef.current?.innerHTML,
  //     })
  //   } catch (error) {

  //   }
  //   setAttachedFileData
  //   setOpen(false)
  // }
  // function isRequestEmailObjEmpty(obj: any) {
  //   return (
  //     (!obj.contact_id || obj.contact_id === 0) &&
  //     (!obj.to_email || obj.to_email.trim() === "") &&
  //     (!obj.subject || obj.subject.trim() === "") &&
  //     (!obj.body || obj.body.trim() === "")
  //   )
  // }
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
  // function resetObj(prev: any) {
  //   return {
  //     contact_id: 0,
  //     to_email: prev?.to_email || "",  // preserve existing email if available
  //     cc: [],
  //     bcc: [],
  //     subject: "",
  //     body: "",
  //     attachments: [],
  //     employee_id: 0
  //   }
  // }
  const handleSentEmail = async () => {
    // const isEmpty = isRequestEmailObjEmpty(requestEmailObj);
    // if (isEmpty) {
    //   toast.error("Please fill all the fields", { duration: 3000 });
    //   return;
    // }
    if(textRef.current?.textContent?.trim() === '') {
      toast.error('Please enter body of the email', { duration: 3000 })
      return
    }
    const user = JSON.parse(localStorage.getItem('user_data') || '{}');
    let cleanedEmailObj = {
      to_email: email.email,
      cc: email.cc,
      bcc: email.bcc,
      subject: email.subject,
      contact_id: email.contactId,
      employee_id: user.id,
      body: textRef.current?.innerHTML + "<br><br>" + `<span style='color: gray;'>${email.content}</span>` || "", // use innerHTML if you want rich text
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
    formData.append("employee_id", String(cleanedEmailObj.employee_id));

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
      // setRequestEmailObj((prev: any) => resetObj(prev))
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

  return (
    <div className="mt-4 border-t pt-4 bg-white rounded-b-xl shadow-xl p-5">
      {/* Editable area */}
      <div className="flex items-center gap-2 mb-3">
        <img src={blackReplayIcon} alt="" />
        <span className="font-semibold text-muted-foreground">{mailId}</span>
      </div>
      <div
        ref={textRef}
        contentEditable
        suppressContentEditableWarning
        data-placeholder="Body Text"
        className="empty:before:content-[attr(data-placeholder)] 
                   empty:before:text-muted-foreground 
                   empty:before:pointer-events-none 
                   min-h-[200px] max-h-[400px] 
                   overflow-y-auto whitespace-pre-wrap 
                   break-words border rounded-md p-2"
        onPaste={(e) => {
          e.preventDefault()
          e.stopPropagation()
          const text = e.clipboardData.getData("text/plain")
          document.execCommand("insertText", false, text)
        }}
        onClick={(e) => {
          e.stopPropagation()
        }}
      ></div>

      {/* Attachments Preview */}
      <div className="mt-2 flex flex-wrap gap-2">
        {attachedFileData.map((file, index) => (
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
                setAttachedFileData((prev) =>
                  prev.filter((_, i) => i !== index)
                )
              }
              className="ml-1 text-gray-500 hover:text-red-500"
            >
              ✕
            </button>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="mt-3">
        <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button size="sm" onClick={(e) =>{ 
          e.stopPropagation()
          handleSentEmail()
          }} disabled={loading}>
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
