"use client"

import { useRef, useState } from "react"
import FroalaEditorComponent from "react-froala-wysiwyg"
import { Braces } from "lucide-react"
import { Button } from "@/components/ui/button"
import "./froalaSetup"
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

interface FroalaEditorWrapperProps {
  value: string
  onChange: (content: string) => void
  placeholder?: string
  error?: boolean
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


export default function FroalaEditorWrapper({
    value,
    onChange,
    placeholder = "Enter text...",
    error = false,
}: FroalaEditorWrapperProps) {
  const [openVariables, setOpenVariables] = useState(false)
  const editorRef = useRef<any>(null)

  const handleInit = (editor: any) => {
    editorRef.current = editor
  }

  const handleInsertToken = (token: string) => {
    if (editorRef.current) {
      // Insert at cursor position
      editorRef.current.html.insert(token)
      editorRef.current.events.focus()
    } else {
      // fallback: append if editor not ready
      onChange(value + " " + token)
    }
  }

  return (
    <div
      className={`border rounded-md overflow-visible bg-white position-relative ${
        error ? "border-red-500" : "border-gray-300"
      } focus-within:ring-1 focus-within:ring-blue-500 focus-within:border-blue-500`}
    >
        <FroalaEditorComponent
            tag="textarea"
            model={value}
            onModelChange={onChange}
            // 👇 cast to any to silence TS error
            {...({ onInit: (_: any, editor: any) => handleInit(editor) } as any)}
            config={{
                placeholderText: placeholder,
                heightMin: 240,
                toolbarSticky: false,
                charCounterCount: false,
                quickInsertEnabled: false,
                attribution: false,
                toolbarBottom: true,
                toolbarButtons: [
                "bold",
                "italic",
                "underline",
                "strikeThrough",
                "textColor",
                "alignLeft",
                "alignCenter",
                "alignRight",
                "alignJustify",
                "insertImage",
                "insertTable",
                "html",
                "undo",
                "redo",
                ],
                pluginsEnabled: [
                "align",
                "colors",
                "image",
                "table",
                "codeView",
                "paragraphFormat",
                ],
                toolbarInline: false,
                theme: "gray",
            }}
            />

        <div className="absolute right-[10px] z-[9] flex h-[92%] bottom-0 mb-[5px]">
            <Popover open={openVariables} onOpenChange={setOpenVariables}>
                <PopoverTrigger asChild>
                <Button
                    size="icon"
                    variant="outline"
                    className="mt-auto mb-[2px]"
                >
                    <Braces className="h-4 w-4" />
                </Button>
                </PopoverTrigger>

                <PopoverContent className="w-[220px] p-0">
                <Command>
                    <CommandGroup heading="Basic Attributes">
                    <hr className="pb-2" />
                    {OPTIONS.map((option) => (
                        <CommandItem
                        key={option.value}
                        onSelect={() => {
                            const token = TEMPLATE_VARIABLES[option.value]
                            handleInsertToken(token)
                            setOpenVariables(false)
                        }}
                        className="cursor-pointer"
                        >
                        <span>{option.label}</span>
                        </CommandItem>
                    ))}
                    </CommandGroup>
                </Command>
                </PopoverContent>
            </Popover>
        </div>
    </div>
  )
}