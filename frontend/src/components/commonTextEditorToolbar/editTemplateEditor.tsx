"use client"

import { useRef, useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { 
  Bold, Italic, Underline, Strikethrough, 
  AlignLeft, AlignCenter, AlignRight, AlignJustify, Code 
} from "lucide-react"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandGroup,
  CommandInput,
  CommandItem,
} from "@/components/ui/command"
import { Braces } from "lucide-react"


interface RichTextEditorProps {
  value: string
  onChange: (val: string) => void
  placeholder?: string
  error?: boolean
  className?: string
}

const TEMPLATE_VARIABLES: Record<string, string> = {
  contact_id: "{{Contact.id}}",
  contact_name: "{{Contact Name}}",
  email: "{{Email}}",
  source: "{{Source}}",
  tags: "{{Tags}}",
  project_budget: "{{Project Budget}}",
  job_title: "{{Job Title}}",
  facebook_url: "{{Facebook Url}}",
  instagram_url: "{{Instagram Url}}",
  linkedin_url: "{{LinkedIn Url}}",
  notes: "{{Notes}}",
  task_assigned_to: "{{Task Assigned To}}",
  task_due_date: "{{Task Due Date}}",
  task_start_time: "{{Task Start Time}}",
  task_description: "{{Task Description}}",
  appointment_meeting_link: "{{Appointment Meeting Link}}",
  appointment_title: "{{Appointment Title}}",
  appointment_time: "{{Appointment Time}}",
  appointment_description: "{{Appointment Description}}",
  appointment_location: "{{Appointment Location}}",
  company_name: "{{Company Name}}",
  support_email: "{{Support Email}}",
  year: "{{Year}}",
  opportunity_name: "{{Opportunity Name}}",
  opportunity_value: "{{Opportunity Value}}",
  opportunity_stage: "{{Opportunity Stage}}",
  opportunity_status: "{{Opportunity Status}}",
  opportunity_source: "{{Opportunity Source}}",
  opportunity_business_name: "{{Opportunity Business Name}}",
  opportunity_pipeline: "{{Opportunity Pipeline}}",
  task_status: "{{Task Status}}",
  task_priority: "{{Task Priority}}"
};


const OPTIONS = [
  { label: "Contact ID", value: "contact_id" },
  { label: "Contact Name", value: "contact_name" },
  { label: "Email", value: "email" },
  { label: "Source", value: "source" },
  { label: "Tags", value: "tags" },
  { label: "Project Budget", value: "project_budget" },
  { label: "Job Title", value: "job_title" },
  { label: "Facebook Url", value: "facebook_url" },
  { label: "Instagram Url", value: "instagram_url" },
  { label: "LinkedIn Url", value: "linkedin_url" },
  { label: "Notes", value: "notes" },
  { label: "Task Assigned To", value: "task_assigned_to" },
  { label: "Task Due Date", value: "task_due_date" },
  { label: "Task Start Time", value: "task_start_time" },
  { label: "Task Description", value: "task_description" },
  { label: "Appointment Meeting Link", value: "appointment_meeting_link" },
  { label: "Appointment Title", value: "appointment_title" },
  { label: "Appointment Time", value: "appointment_time" },
  { label: "Appointment Description", value: "appointment_description" },
  { label: "Appointment Location", value: "appointment_location" },
  { label: "Company Name", value: "company_name" },
  { label: "Support Email", value: "support_email" },
  { label: "Year", value: "year" },

 
  { label: "Opportunity Name", value: "opportunity_name" },
  { label: "Opportunity Value", value: "opportunity_value" },
  { label: "Opportunity Stage", value: "opportunity_stage" },
  { label: "Opportunity Status", value: "opportunity_status" },
  { label: "Opportunity Source", value: "opportunity_source" },
  { label: "Opportunity Business Name", value: "opportunity_business_name" },
  { label: "Opportunity Pipeline", value: "opportunity_pipeline" },

  { label: "Task Status", value: "task_status" },
  { label: "Task Priority", value: "task_priority" }
];

export default function RichTextEditor({
  value,
  onChange,
  placeholder,
  error,
}: RichTextEditorProps) {
  const editorRef = useRef<HTMLDivElement | null>(null)
  const [isCodeView, setIsCodeView] = useState(false)
  const [codeContent, setCodeContent] = useState(value)
  const [openVariables, setOpenVariables] = useState(false)

  const savedSelection = useRef<Range | null>(null)

    const saveSelection = () => {
        const sel = window.getSelection()
        if (sel && sel.rangeCount > 0) {
            savedSelection.current = sel.getRangeAt(0).cloneRange()
        }
    }

    const restoreSelection = () => {
        const sel = window.getSelection()
        if (sel && savedSelection.current) {
            sel.removeAllRanges()
            sel.addRange(savedSelection.current)
        }
    }

    const insertAtCursor = (html: string) => {
        const editor = editorRef.current
        if (!editor) return

        editor.focus() // focus editor to ensure selection

        const sel = window.getSelection()
        if (!sel || sel.rangeCount === 0) return

        const range = sel.getRangeAt(0)
        range.deleteContents()

        const el = document.createElement("span")
        el.innerHTML = html
        const frag = document.createDocumentFragment()
        let lastNode: ChildNode | null = null
        while (el.firstChild) {
            lastNode = frag.appendChild(el.firstChild)
        }
        range.deleteContents()
        range.insertNode(frag)

        // move cursor after inserted content
        if (lastNode) {
            range.setStartAfter(lastNode)
            range.collapse(true)
            sel.removeAllRanges()
            sel.addRange(range)
        }

        // Update React state to reflect changes
        onChange(editor.innerHTML)
    }

    useEffect(() => {
        if (editorRef.current && !isCodeView) {
            // Only update HTML when switching to normal view
            editorRef.current.innerHTML = value || ""
            // editorRef.current.style.direction = "ltr"
            // editorRef.current.style.unicodeBidi = "bidi-override" // ✅ key fix
            // editorRef.current.style.textAlign = "left"
        }
    }, [isCodeView]) // ✅ only run when toggling views

    const handleCommand = (command: string, value?: string) => {
        document.execCommand(command, false, value)
        if (editorRef.current) {
            editorRef.current.style.direction = "ltr"
            editorRef.current.style.unicodeBidi = "normal"  // ✅ FIXED
            editorRef.current.style.textAlign = "left"
            editorRef.current.dir = "ltr"
        }
        onChange(editorRef.current?.innerHTML || "")
    }

//   const handleInsertImage = () => {
//     const url = prompt("Enter image URL:")
//     if (url) {
//       document.execCommand("insertImage", false, url)
//       onChange(editorRef.current?.innerHTML || "")
//     }
//   }

//   const handleInsertTable = () => {
//     const rows = parseInt(prompt("Enter number of rows:", "2") || "2")
//     const cols = parseInt(prompt("Enter number of columns:", "2") || "2")
//     if (rows > 0 && cols > 0) {
//       let tableHTML = "<table style='border-collapse:collapse;width:100%;border:1px solid #ccc;'>"
//       for (let i = 0; i < rows; i++) {
//         tableHTML += "<tr>"
//         for (let j = 0; j < cols; j++) {
//           tableHTML += "<td style='border:1px solid #ccc;padding:6px;'>Cell</td>"
//         }
//         tableHTML += "</tr>"
//       }
//       tableHTML += "</table><br/>"
//       document.execCommand("insertHTML", false, tableHTML)
//       onChange(editorRef.current?.innerHTML || "")
//     }
//   }

  const toggleCodeView = () => {
    if (isCodeView) {
      onChange(codeContent)
    } else {
      setCodeContent(editorRef.current?.innerHTML || "")
    }
    setIsCodeView(!isCodeView)
  }

  return (
    <div className="border rounded-md">
        {/* Toolbar */}
        <TooltipProvider delayDuration={200}>
            <div className="flex flex-wrap items-center gap-1 border-b p-2 bg-muted/30">
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("bold")}>
                            <Bold className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent className='z-[999999]'>Bold</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("italic")}>
                            <Italic className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent className='z-[999999]'>Italic</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("underline")}>
                        <Underline className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent className='z-[999999]'>Underline</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("strikeThrough")}>
                        <Strikethrough className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent className='z-[999999]'>Strikethrough</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <input
                        type="color"
                        className="ml-2 w-8 h-6 cursor-pointer"
                        onChange={(e) => handleCommand("foreColor", e.target.value)}
                        />
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Text Color</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyLeft")}>
                        <AlignLeft className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Align Left</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyCenter")}>
                        <AlignCenter className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Align Center</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyRight")}>
                        <AlignRight className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Align Right</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyFull")}>
                        <AlignJustify className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Justify</TooltipContent>
                </Tooltip>
                {/* <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={handleInsertImage}>
                        <ImageIcon className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Insert Image</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={handleInsertTable}>
                        <TableIcon className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Insert Table</TooltipContent>
                </Tooltip> */}
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={toggleCodeView}>
                        <Code className={cn("w-4 h-4", isCodeView && "text-blue-600")} />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent  className='z-[999999]'>Toggle Code View</TooltipContent>
                </Tooltip>
                
                <Popover 
                    open={openVariables}
                    onOpenChange={(open) => {
                        if (open) saveSelection()
                        setOpenVariables(open)
                    }}
                >
                    <PopoverTrigger asChild>
                        <Button size="icon" variant="ghost">
                        <Braces className="w-4 h-4" />
                        </Button>
                    </PopoverTrigger>

                    
                        <PopoverContent className="w-[220px] p-0  z-[999999]" >
                        <Command>
                        <CommandGroup heading="Insert Variable">
                            <hr className="pb-2" />

                              {/* 🔍 Search Input */}
                              <div className="px-2 pb-2">
                                <CommandInput placeholder="Search attributes..." />
                              </div>

                              {/* ✅ Scrollable area (fixed mouse wheel issue) */}
                              <div
                                className="max-h-56 overflow-y-auto custom-scroll"
                                style={{ overscrollBehavior: "contain", pointerEvents: "auto" }}
                                onWheel={(e) => e.stopPropagation()}
                              ></div>
                              <div
                                className="max-h-56 overflow-y-auto custom-scroll"
                                style={{
                                overscrollBehavior: "contain",
                                pointerEvents: "auto",
                                }}
                                onWheel={(e) => e.stopPropagation()}
                            >
                            {OPTIONS.map((option) => (

                            <CommandItem
                                key={option.value}
                                onSelect={() => {
                                    restoreSelection() // ✅ restore cursor
                                    const token = TEMPLATE_VARIABLES[option.value]
                                    insertAtCursor(token)
                                    setOpenVariables(false)
                                }}
                                className="cursor-pointer"
                            >
                                {option.label}
                            </CommandItem>
                            ))}
                            </div>
                        </CommandGroup>
                        </Command>
                    </PopoverContent>
                   
                </Popover>

            </div>
        </TooltipProvider>
        {/* Editor */}
        {!isCodeView ? (
            <div
                ref={editorRef}
                className={cn(
                    "min-h-[250px] p-3 outline-none text-left border border-gray-300",
                    error && "border border-red-500"
                )}
                contentEditable
                suppressContentEditableWarning
                style={{ direction: "ltr", unicodeBidi: "bidi-override", textAlign: "left" }} // ✅ FIXED
                dir="ltr"
                data-placeholder={placeholder}
                onInput={(e) => onChange(e.currentTarget.innerHTML)}
                // dangerouslySetInnerHTML={{ __html: value }}
            />
        ) 
        : 
        (
            <textarea
            className="w-full min-h-[250px] p-3 font-mono text-sm outline-none text-left"
            value={codeContent}
            style={{ direction: "ltr", unicodeBidi: "plaintext", textAlign: "left" }}
            dir="ltr"
            onChange={(e) => setCodeContent(e.target.value)}
            />
        )
        }
    </div>
  )
}