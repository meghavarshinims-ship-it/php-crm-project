"use client"

import { useEffect, useRef, useState } from "react"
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
import { AlertCircle, Braces } from "lucide-react"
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
import { cn } from "@/lib/utils"
// import FroalaEditorWrapper from "./FroalaEditorComponent"
import RichTextEditor from "@/components/commonTextEditorToolbar/EmailMarketingRichTextEditor"
import { useUpdateEmailTemplate, useEmailTemplateById, useEmailFolders } from "../../hooks/useEmailTemplates"
import { useTranslation } from "react-i18next"

// ✅ Template Name validation regex
const templateNameRegex = /^[A-Za-z0-9\s'-]+$/
const validateTemplateName = (value: string, label = "Template name", min = 3, max = 50): string | undefined => {
  if (!value.trim()) return `${label} is required`
  if (value.length < min) return `${label} must be at least ${min} characters`
  if (value.length > max) return `${label} cannot exceed ${max} characters`
  if (!templateNameRegex.test(value)) return `${label} cannot contain special characters`
  return undefined
}

interface EditTemplateDialogProps {
  open: boolean
  onClose: () => void
  templateId: number | null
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

export default function EditTemplateDialog({
  open,
  onClose,
  templateId,
}: EditTemplateDialogProps) {
  const { data: templateData, isLoading } = useEmailTemplateById(templateId ?? undefined, !!templateId)
  const { i18n } = useTranslation();
  const updateTemplate = useUpdateEmailTemplate()
  const { data: foldersData, isLoading: foldersLoading } = useEmailFolders(1, "", i18n.language)

  const [templateName, setTemplateName] = useState("")
  const [subject, setSubject] = useState("")
  const [folder, setFolder] = useState("")
  const [htmlCode, setHtmlCode] = useState("")
  const [errors, setErrors] = useState<{ [key: string]: string }>({})
  const [openVariables, setOpenVariables] = useState(false)
  const subjectRef = useRef<HTMLInputElement | null>(null)

  // ✅ Prefill data when fetched
  useEffect(() => {
    if (templateData) {
      setTemplateName(templateData.name || "")
      setSubject(templateData.subject || "")
      setHtmlCode(templateData.html_content || "")
      setFolder(templateData.email_template_folder_id?.toString() || "")
      setErrors({})
    }
  }, [templateData, i18n.language])

  // ✅ Form validation
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    const templateNameError = validateTemplateName(templateName)
    if (templateNameError) newErrors.templateName = templateNameError
    if (!templateName.trim()) newErrors.templateName = "Template name is required"
    if (!subject.trim()) newErrors.subject = "Subject is required"
    if (!folder.trim()) newErrors.folder = "Folder is required"
    if (!htmlCode.trim() || htmlCode === "<p><br></p>") newErrors.htmlCode = "Main content is required"

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ✅ Field update
  const handleFieldChange = (field: string, value: string) => {
    if (field === "templateName") {
      setTemplateName(value)
      const err = validateTemplateName(value)
      setErrors((prev) => ({ ...prev, templateName: err || "" }))
    }
    if (field === "subject") setSubject(value)
    if (field === "htmlCode") setHtmlCode(value)
    if (field === "folder") setFolder(value)

    // Clear other field errors when valid
    if (value.trim() && field !== "templateName") {
      setErrors((prev) => {
        const updated = { ...prev }
        delete updated[field]
        return updated
      })
    }
  }

  // ✅ Update handler
  const handleUpdate = async () => {
    if (!validateForm() || !templateId) return

    const payload = {
      name: templateName,
      subject,
      html_content: htmlCode,
      email_template_folder_id: folder,
    }

    try {
      await updateTemplate.mutateAsync({ id: templateId, payload })
      onClose()
    } catch (error) {
      console.error("❌ Update failed:", error)
      alert("Failed to update template.")
    }
  }
 const { t } = useTranslation();
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[80%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden">
        <div className="grid h-[95vh] md:h-[560px] xl:h-[75vh] grid-rows-[auto,1fr,auto]">
          <div className="px-2 md:px-6 pt-6 pb-2">
            <DialogHeader className="mb-2 md:mb-4 text-left">
              <DialogTitle>{t("email_template.edit_email_template")}</DialogTitle>
            </DialogHeader>
          </div>

          <Separator className="bg-gray-300 h-[1px]" />

          {isLoading ? (
            <div className="p-6">{t("email_template.loading_template_data")}</div>
          ) : (
            <div className="pt-4 pb-0 overflow-y-auto px-2 md:px-6">
              <div className="grid grid-cols-1 md:grid-cols-2 w-full gap-0 md:gap-2">
                <div className="pb-3">
                  <Label htmlFor="templateName" className="pb-2">{t("email_template.template_name")}<span className="text-red-500">*</span></Label>
                  <Input
                    id="templateName"
                    placeholder={t("email_template.placeholder_template_name")}
                    value={templateName}
                    onChange={(e) => handleFieldChange("templateName", e.target.value)}
                    className={cn(errors.templateName && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                    autoComplete="off"
                  />
                  {errors.templateName && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.templateName}
                    </p>
                  )}
                </div>

                <div className="pb-3">
                  <Label htmlFor="folder" className="pb-2">{t("email_template.folder")}<span className="text-red-500">*</span></Label>
                  <Select
                    value={folder}
                    onValueChange={(value) => handleFieldChange("folder", value)}
                  >
                    <SelectTrigger id="folder" className={cn("w-full", errors.folder && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}>
                      <SelectValue placeholder="Select Folder" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {foldersLoading ? (
                          <SelectItem value="loading" disabled>{t("email_template.loading_template_data")}</SelectItem>
                        ) : foldersData?.data?.length ? (
                          foldersData.data.map((f) => (
                            <SelectItem key={f.id} value={String(f.id)}>
                              {f.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="empty" disabled>{t("email_template.no_folders")}</SelectItem>
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.folder && 
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.folder}
                    </p>
                  }
                </div>
              </div>

              <div className="flex justify-between gap-2 pb-3 items-center">
                <div className="w-full">
                  <Label htmlFor="subject" className="pb-2">{t("email_template.subject")}<span className="text-red-500">*</span></Label>
                  <Input
                    id="subject"
                    ref={subjectRef}
                    placeholder={t("email_template.placeholder_subject")}
                    value={subject}
                    autoComplete="off"
                    onChange={(e) => handleFieldChange("subject", e.target.value)}
                    className={cn(errors.subject && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                  />
                  {errors.subject && 
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.subject}
                    </p>
                  }
                </div>

                {/* Variable selector */}
                <div>
                  <Label>&nbsp;</Label>
                  <Popover open={openVariables} onOpenChange={setOpenVariables}>
                    <PopoverTrigger asChild>
                      <Button size="icon" variant="outline" className="mt-auto mb-[2px]">
                        <Braces className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[220px] p-0"
                    >
                      <Command>
                        <CommandGroup heading="Basic Attributes">

                          <hr className="pb-2" />

                          {/* Search input */}
                          <div className="px-2 pb-2">
                            <CommandInput placeholder="Search attributes..." />
                          </div>

                          {/* ✅ Scrollable list container */}
                          <div
                            className="max-h-56 overflow-y-auto custom-scroll"
                            style={{ overscrollBehavior: "contain", pointerEvents: "auto" }}
                            onWheel={(e) => e.stopPropagation()}
                          >
                            {OPTIONS.map((opt) => (
                              <CommandItem
                                key={opt.value}
                                onSelect={() => {
                                  const token = TEMPLATE_VARIABLES[opt.value];
                                  if (token) {
                                    handleFieldChange(
                                      "subject",
                                      subject ? subject + " " + token : token
                                    );
                                  }
                                }}
                                className="cursor-pointer"
                              >
                                <span>{opt.label}</span>
                              </CommandItem>
                            ))}
                          </div>

                        </CommandGroup>
                      </Command>
                    </PopoverContent>

                  </Popover>
                </div>
              </div>

              <div>
                <Label htmlFor="editor" className="pb-2">{t("email_template.main_content")}<span className="text-red-500">*</span></Label>
                {/* <FroalaEditorWrapper
                  value={htmlCode}
                  onChange={(val) => handleFieldChange("htmlCode", val)}
                  placeholder="Enter description"
                  error={!!errors.htmlCode}
                /> */}
                <RichTextEditor
                  key={`${templateId}-${isLoading ? "loading" : "ready"}`}
                  value={htmlCode}
                  onChange={(val) => handleFieldChange("htmlCode", val)}
                  placeholder={t("email_template.enter_description")}
                  error={!!errors.htmlCode}
                />
                {errors.htmlCode && (
                  <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                    <AlertCircle className='h-4 w-4' />
                    {errors.htmlCode}
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="bg-background flex w-full justify-end gap-2 px-2 md:px-6 py-2">
            <DialogFooter className="flex justify-end gap-2 pt-2">
              <Button variant="default" onClick={handleUpdate}>
              {t("common.update")}
              </Button>
              <Button variant="outline" onClick={onClose}>
            {t("common.cancel")}
              </Button>
            </DialogFooter>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
