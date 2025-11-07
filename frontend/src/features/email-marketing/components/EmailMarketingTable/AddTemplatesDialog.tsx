"use client"

import { useState, useEffect, useRef } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SelectGroup,
} from "@/components/ui/select"
import { Separator } from "@radix-ui/react-separator"
import { Braces } from "lucide-react"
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
import { cn } from "@/lib/utils"
// import FroalaEditorWrapper from "./FroalaEditorComponent"
import RichTextEditor from "@/components/commonTextEditorToolbar/EmailMarketingRichTextEditor"
import { useCreateEmailTemplate } from "../../hooks/useEmailTemplates"
import { useEmailFolders } from "../../hooks/useEmailTemplates"

// ✅ Variable token mapping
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
];


export default function TemplateSelect() {
  const [openNew, setOpenNew] = useState(false)
  const [openPreview, setOpenPreview] = useState(false)
  const [selected, setSelected] = useState("")
  const [templateName, setTemplateName] = useState("")
  const [subject, setSubject] = useState("")
  const [folder, setFolder] = useState("")
  const [htmlCode, setHtmlCode] = useState("<p>Hello, world!</p>")
  const [openVariables, setOpenVariables] = useState(false)
  const textRef = useRef<HTMLDivElement | null>(null)
  const subjectRef = useRef<HTMLInputElement | null>(null) // ✅ Added for cursor tracking
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const createTemplate = useCreateEmailTemplate()
  const { data: foldersData, isLoading: foldersLoading } = useEmailFolders(1, "")

  // ✅ Core Validation Function
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    if (!templateName.trim()) newErrors.templateName = "Template Name is required"
    if (!subject.trim()) newErrors.subject = "Subject is required"
    if (!folder.trim()) newErrors.folder = "Folder selection is required"
    if (!htmlCode.trim() || htmlCode === "<p><br></p>") newErrors.htmlCode = "Main content is required"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ✅ Field-specific live validation
  const handleFieldChange = (field: string, value: string) => {
    if (field === "templateName") setTemplateName(value)
    if (field === "subject") setSubject(value)
    if (field === "htmlCode") setHtmlCode(value)
    if (field === "folder") setFolder(value)

    setErrors((prev) => {
      const newErrors = { ...prev }
      // Remove error if value now valid
      if (value.trim()) delete newErrors[field]
      // Add error if empty
      else {
        if (field === "templateName") newErrors.templateName = "Template Name is required"
        if (field === "folder") newErrors.folder = "Folder selection is required"
        if (field === "subject") newErrors.subject = "Subject is required"
        if (field === "htmlCode") newErrors.htmlCode = "Main content is required"
      }
      return newErrors
    })
  }

  const handleSave = async () => {
    if (!validateForm()) return

    // Build payload for API
    const payload = {
      name: templateName,
      subject: subject,
      html_content: htmlCode,
      email_template_folder_id: folder,
    }

    // ✅ Call POST API
    try {
      await createTemplate.mutateAsync(payload)
      // alert("✅ Template saved successfully!")
      setOpenNew(false)
    } catch (error) {
      console.error("❌ Failed to create template:", error)
      alert("Failed to save template. Please try again.")
    }
  }

  // const handleSavePreview = () => {
  //   if (!validateForm()) return
  //   setOpenNew(false)
  //   setOpenPreview(true)
  // }

  const resetForm = () => {
    setTemplateName("")
    setSubject("")
    setHtmlCode("")
    setFolder("")
    setErrors({})
    if (textRef.current) textRef.current.innerHTML = ""
  }

  useEffect(() => {
    if (!openNew && !openPreview) {
      setSelected("")
      resetForm()
    }
  }, [openNew, openPreview])

  return (
    <div className="w-[210px]">
      {/* ===== Select Dropdown ===== */}
      <Select
        value={selected}
        onValueChange={(value) => {
          setSelected(value)
          if (value === "new") setOpenNew(true)
          if (value === "choose") alert("Choose Template clicked!")
        }}
      >
        <SelectTrigger
          className="w-full bg-blue-600 hover:bg-blue-700 focus:outline-none
                     text-white data-[placeholder]:text-white
                     [&>svg]:stroke-white"
        >
          <SelectValue placeholder="Select Template Option" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="new">New Template</SelectItem>
          <SelectItem value="choose">Choose a Template</SelectItem>
        </SelectContent>
      </Select>

      {/* ===== New Template Dialog ===== */}
      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[70%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden">
            <div className="grid h-[95vh] md:h-[560px] lg:h-[560px] xl:h-[75vh] 2xl:h-[70vh] grid-rows-[auto,1fr,auto]">
                <div className="px-6 pt-6 pb-2">
                    <DialogHeader className="mb-4 text-left">
                        <DialogTitle>New Email Template</DialogTitle>
                    </DialogHeader>
                </div>
                <Separator className="bg-gray-300 h-[1px]" />
                <div className="pt-4 pb-0 overflow-y-auto px-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 w-full gap-0 md:gap-2">
                      {/* Template Name */}
                      <div className="pb-3">
                          <Label htmlFor="templateName" className="pb-2">
                              Template Name<span className="text-red-500">*</span>
                          </Label>
                          <Input
                              id="templateName"
                              placeholder="Enter template name"
                              value={templateName}
                              onChange={(e) =>
                                handleFieldChange("templateName", e.target.value)
                              }
                              className={cn(errors.templateName && "border-red-500")}
                          />
                          {errors.templateName && (
                            <p className="text-xs text-red-500 mt-1">{errors.templateName}</p>
                          )}
                      </div>
                          
                      <div className="pb-3">
                          <Label htmlFor="folder" className="pb-2">
                              Folder<span className="text-red-500">*</span>
                          </Label>
                          <Select
                            value={folder}
                            onValueChange={(value) =>
                              handleFieldChange("folder", value)
                            }
                          >
                            <SelectTrigger id="folder" className={cn("w-full", errors.folder && "border-red-500")}>
                              <SelectValue placeholder="Select a folder" />
                            </SelectTrigger>
                            <SelectContent> 
                              <SelectGroup>
                                {foldersLoading ? (
                                  <SelectItem value="loading" disabled>
                                    Loading folders...
                                  </SelectItem>
                                ) : foldersData?.data?.length ? (
                                  foldersData.data.map((folder) => (
                                    <SelectItem key={folder.id} value={String(folder.id)}>
                                      {folder.name}
                                    </SelectItem>
                                  ))
                                ) : (
                                  <SelectItem value="empty" disabled>
                                    No folders found
                                  </SelectItem>
                                )}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                          {errors.folder && (
                            <p className="text-xs text-red-500 mt-1">{errors.folder}</p>
                          )}
                      </div>

                    </div>

                    {/* Subject */}
                    <div className="flex justify-between gap-2 pb-3 items-center">
                        <div className="w-full">
                            <Label htmlFor="subject" className="pb-2">
                            Subject<span className="text-red-500">*</span>
                            </Label>
                            <Input
                              id="subject"
                              ref={subjectRef} // ✅ Added ref
                              placeholder="Enter email subject"
                              value={subject}
                              onChange={(e) =>
                                handleFieldChange("subject", e.target.value)
                              }
                              className={cn(errors.subject && "border-red-500")}
                            />
                            {errors.subject && (
                              <p className="text-xs text-red-500 mt-1">{errors.subject}</p>
                            )}
                        </div>

                        {/* Variable Selector Trigger */}
                        <div>
                            <Label className="pb-2">&nbsp;</Label>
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
                                        <hr className="pb-2"></hr>
                                    {OPTIONS.map((option) => (
                                        <CommandItem
                                            key={option.value}
                                            onSelect={() => {
                                            // just append token when clicked
                                            const token = TEMPLATE_VARIABLES[option.value]
                                            if (token) {
                                                handleFieldChange(
                                                  "subject",
                                                  subject
                                                    ? subject + " " + token
                                                    : token
                                                )
                                            }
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

                    {/* Editor */}
                    <div>
                        <Label htmlFor="editor" className="pb-2">
                            Main Content<span className="text-red-500">*</span>
                        </Label>
                        {/* <FroalaEditorWrapper
                          value={htmlCode}
                          onChange={(val) => handleFieldChange("htmlCode", val)}
                          placeholder="Enter Description"
                          error={!!errors.htmlCode}
                        /> */}
                        <RichTextEditor
                          value={htmlCode}
                          onChange={(val) => handleFieldChange("htmlCode", val)}
                          placeholder="Enter Description"
                          error={!!errors.htmlCode}
                        />

                        {errors.htmlCode && (
                          <p className="text-xs text-red-500 mt-1">{errors.htmlCode}</p>
                        )}
                    </div>
                </div>

                {/* Buttons */}
                <div className="bg-background flex w-full flex-col justify-end gap-2 px-6 py-2 sm:flex-row">
                    <DialogFooter className="flex  justify-end gap-2 pt-2">
                        
                        {/* <Button
                            variant="outline"
                            onClick={handleSavePreview}
                        >
                        Save & Preview
                        </Button> */}
                        <Button variant="outline" onClick={() => setOpenNew(false)}>
                        Cancel
                        </Button>
                        <Button variant="default" onClick={handleSave}>
                        Save
                        </Button>
                    </DialogFooter>
                </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== Preview Dialog ===== */}
      <Dialog open={openPreview} onOpenChange={setOpenPreview}>
        <DialogContent className="w-[95vw] overflow-hidden rounded-2xl p-0 md:max-w-[70%] lg:max-w-[900px] xl:max-w-[1024px]">
          <div className="grid grid-rows-[auto,1fr,auto]">
            <div className="px-6 pt-6 pb-2">
              <DialogHeader>
                <DialogTitle className="mb-2">Preview</DialogTitle>
              </DialogHeader>
              <div className="border border-gray-300 rounded-md p-3">
                <h2 className="text-lg font-semibold mb-3 ">
                  {templateName || "Untitled Template"}
                </h2>
                <div
                  ref={textRef}
                  contentEditable
                  suppressContentEditableWarning
                  className="w-full min-h-[16rem] font-mono outline-none"
                  dangerouslySetInnerHTML={{ __html: htmlCode }}
                  onInput={(e) =>
                    handleFieldChange("htmlCode", e.currentTarget.innerHTML)
                  }
                />
              </div>
              <DialogFooter className="mt-4">
                <Button variant="outline" onClick={() => setOpenPreview(false)}>
                  Close
                </Button>
              </DialogFooter>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
