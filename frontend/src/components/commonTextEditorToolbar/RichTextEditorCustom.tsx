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
  contact_name: "{{Contact.name}}",
  email: "{{Contact.email}}",
  phone_number: "{{Contact.phone}}",
}

const OPTIONS = [
  { label: "Contact ID", value: "contact_id" },
  { label: "Contact Name", value: "contact_name" },
  { label: "Email", value: "email" },
  { label: "Phone Number", value: "phone_number" },
]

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

  const insertAtCursor = (html: string) => {
    const sel = window.getSelection()
    if (!sel || sel.rangeCount === 0) return

    const range = sel.getRangeAt(0)
    range.deleteContents()

    const el = document.createElement("span")
    el.innerHTML = html
    const frag = document.createDocumentFragment()
    let node, lastNode
    while ((node = el.firstChild)) {
        lastNode = frag.appendChild(node)
    }
    range.insertNode(frag)

    // move cursor after inserted content
    if (lastNode) {
        range.setStartAfter(lastNode)
        range.collapse(true)
        sel.removeAllRanges()
        sel.addRange(range)
    }

    onChange(editorRef.current?.innerHTML || "")
    }

    useEffect(() => {
    if (editorRef.current && !isCodeView) {
        // Only update HTML when switching to normal view
        editorRef.current.innerHTML = value || ""
        editorRef.current.style.direction = "ltr"
        editorRef.current.style.unicodeBidi = "bidi-override" // ✅ key fix
        editorRef.current.style.textAlign = "left"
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
                    <TooltipContent>Bold</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("italic")}>
                            <Italic className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Italic</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("underline")}>
                        <Underline className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Underline</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("strikeThrough")}>
                        <Strikethrough className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Strikethrough</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <input
                        type="color"
                        className="ml-2 w-8 h-6 cursor-pointer"
                        onChange={(e) => handleCommand("foreColor", e.target.value)}
                        />
                    </TooltipTrigger>
                    <TooltipContent>Text Color</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyLeft")}>
                        <AlignLeft className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Align Left</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyCenter")}>
                        <AlignCenter className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Align Center</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyRight")}>
                        <AlignRight className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Align Right</TooltipContent>
                </Tooltip>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button size="icon" variant="ghost" onClick={() => handleCommand("justifyFull")}>
                        <AlignJustify className="w-4 h-4" />
                        </Button>
                    </TooltipTrigger>
                    <TooltipContent>Justify</TooltipContent>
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
                    <TooltipContent>Toggle Code View</TooltipContent>
                </Tooltip>
                
                <Popover open={openVariables} onOpenChange={setOpenVariables}>
                    <PopoverTrigger asChild>
                        <Button size="icon" variant="ghost">
                        <Braces className="w-4 h-4" />
                        </Button>
                    </PopoverTrigger>

                    <PopoverContent className="w-[220px] p-0">
                        <Command>
                        <CommandGroup heading="Insert Variable">
                            {OPTIONS.map((option) => (
                            <CommandItem
                                key={option.value}
                                onSelect={() => {
                                const token = TEMPLATE_VARIABLES[option.value]
                                insertAtCursor(token)
                                setOpenVariables(false)
                                }}
                                className="cursor-pointer"
                            >
                                {option.label}
                            </CommandItem>
                            ))}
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
                    "min-h-[250px] p-3 outline-none text-left border border-[#155dfc]",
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
        ) : (
            <textarea
            className="w-full min-h-[250px] p-3 font-mono text-sm outline-none text-left"
            value={codeContent}
            style={{ direction: "ltr", unicodeBidi: "plaintext", textAlign: "left" }}
            dir="ltr"
            onChange={(e) => setCodeContent(e.target.value)}
            />
        )}
    </div>
  )
}