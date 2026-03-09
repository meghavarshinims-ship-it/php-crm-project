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
import { AlertCircle, Braces } from "lucide-react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandInput
} from "@/components/ui/command"
import { cn } from "@/lib/utils"
// import FroalaEditorWrapper from "./FroalaEditorComponent"
import RichTextEditor from "@/components/commonTextEditorToolbar/EmailMarketingRichTextEditor"
import { useCreateEmailTemplate } from "../../hooks/useEmailTemplates"
import { useEmailFolders } from "../../hooks/useEmailTemplates"
import EmailTemplateCard from "./EmailTemplateCard"
import { DefaultEmailTemplate, getDefaultEmailTemplates } from "@/api/defaultEmailTemplatesApi"
import { useTranslation } from "react-i18next";

import { toast } from "@/lib/toast-utils"

interface AddTemplatesDialogProps {
  folderId?: number;
  foldersData?: any; // your folders data
  foldersLoading?: boolean;
}

// =========================
// Template Name Validator
// =========================
export const validateTemplateName = (
  label: string,
  value: string,
  minLength: number,
  maxLength: number,
): string | null => {

  if (!value || !value.trim()) {
    return `${label} is required`;
  }

  if (value.length < minLength) {
    return `${label} must be at least ${minLength} characters`;
  }

  if (value.length > maxLength) {
    return `${label} cannot exceed ${maxLength} characters`;
  }

  // 50 char strict rule
  if (value.length > 50) {
    return `${label} cannot be more than 50 characters`;
  }

  // No special characters except space, - and _
  const nameRegex = /^[A-Za-z0-9 _-]+$/;
  if (!nameRegex.test(value)) {
    return `${label} cannot contain special characters`;
  }

  return null;
};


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


interface AddTemplatesDialogProps {
  folderId?: number;
}

interface Errors {
  templateName?: string;
  subject?: string;
  folder?: string;
  htmlCode?: string;
}

//export default function AddTemplatesDialog({ folderId }: AddTemplatesDialogProps) {
// export default function TemplateSelect() {
export default function AddTemplatesDialog({ folderId }: AddTemplatesDialogProps) {
  const [openNew, setOpenNew] = useState(false)
  const [openTemplate, setOpenTemplate] = useState(false)
  const [openPreview, setOpenPreview] = useState(false)
  const [selected, setSelected] = useState("")
  const [templateName, setTemplateName] = useState("")
  const [subject, setSubject] = useState("")
  //const [folder, setFolder] = useState("")
  const [folder, setFolder] = useState<string>(""); // selected folder
  const [htmlCode, setHtmlCode] = useState("<p>Hello, world!</p>")
  const [openVariables, setOpenVariables] = useState(false)
  const textRef = useRef<HTMLDivElement | null>(null)
  const subjectRef = useRef<HTMLInputElement | null>(null) // ✅ Added for cursor tracking
  //const [errors, setErrors] = useState<{ [key: string]: string }>({})
  //const [errors, setErrors] = useState<{ folder?: string }>({});
  const [errors, setErrors] = useState<Errors>({});
  const { t, i18n } = useTranslation();

  //const createTemplate = useCreateEmailTemplate()
  const createTemplate = useCreateEmailTemplate(folderId); // ✅ Pass folderId here
  const { data: foldersData, isLoading: foldersLoading } = useEmailFolders(1, "", i18n.language)

  // ✅ Core Validation Function
  const validateForm = () => {
    const newErrors: { [key: string]: string } = {}
    const templateNameError = validateTemplateName(t("email_template.template_required"), templateName, 3, 50);
    if (templateNameError) newErrors.templateName = templateNameError;
    if (!subject.trim()) newErrors.subject = t("email_template.email_subject_required")
    if (!folder.trim()) newErrors.folder = t("email_template.folder_select")
    if (!htmlCode.trim() || htmlCode === "<p><br></p>") newErrors.htmlCode = t("email_template.main_required")

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ✅ Field-specific live validation
  const handleFieldChange = (field: keyof Errors, value: string) => {
    if (field === "templateName") {
      setTemplateName(value);

      // live validation for template name
      const err = validateTemplateName("Template Name", value, 3, 50);
      setErrors(prev => ({
        ...prev,
        templateName: err || undefined,
      }));
      return;
    }

    // other fields...
    if (field === "subject") {
      setSubject(value);
      setErrors(prev => ({
        ...prev,
        subject: value.trim() ? undefined : "Email Subject is required",
      }));
    }

    if (field === "folder") {
      setFolder(value);
      setErrors(prev => ({
        ...prev,
        folder: value.trim() ? undefined : "Folder selection is required",
      }));
    }

    if (field === "htmlCode") {
      setHtmlCode(value);
      setErrors(prev => ({
        ...prev,
        htmlCode:
          value.trim() && value !== "<p><br></p>"
            ? undefined
            : "Main content is required",
      }));
    }
  };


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
      //alert("Failed to save template. Please try again.")
      toast.error("Template already exists. Failed to save. Please try again.", {
        duration: 4000, // 4 seconds
      })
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
    // Only clear folder if no folderId is provided
    if (!folderId) {
      setFolder("");
    } else {
      setFolder(String(folderId)); // keep folder selected from URL
    }
    setErrors({})
    if (textRef.current) textRef.current.innerHTML = ""
  }

  useEffect(() => {
    if (!openNew && !openPreview) {
      setSelected("")
      resetForm()
    }
  }, [openNew, openPreview, folderId]);

  useEffect(() => {
    if (folderId) {
      setFolder(String(folderId));
    }
  }, [folderId]);

  useEffect(() => {
    if (openNew) {
      // Clear template name error when dialog opens
      setErrors(prev => ({ ...prev, templateName: undefined }));
    }
  }, [openNew]);


  useEffect(() => {
    if (openTemplate) {
      setSelected("")
      resetForm();                    // 🔹 reset your form
      fetchTemplates();               // 🔹 trigger API only when dialog opens
    }
  }, [openTemplate, i18n.language]);

  const [templates, setTemplates] = useState<DefaultEmailTemplate[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchTemplates = async () => {
    setLoading(true);                 // 🔹 moved here for clarity
    try {
      const response = await getDefaultEmailTemplates(i18n.language);
      setTemplates(response);
    } catch (error) {
      console.error("❌ Failed to fetch templates", error);
    } finally {
      setLoading(false);
    }
  };

  // ✅ When user chooses a template, open the new template dialog pre-filled
  const handleUseTemplate = (template: DefaultEmailTemplate) => {
    // Close the template chooser
    setOpenTemplate(false);

    // Pre-fill new template dialog fields
    setTemplateName(template.template_name || "");
    setHtmlCode(template.content || "");

    // Open the "New Template" dialog
    setOpenNew(true);
  };

  // if (loading) {
  //   return <div className="text-center py-6 text-gray-500">Loading templates...</div>;
  // }

  return (
    <div className="w-[210px]">
      {/* ===== Select Dropdown ===== */}
      <Select
        value={selected}
        onValueChange={(value) => {
          setSelected(value)
          if (value === "new") setOpenNew(true)
          if (value === "choose") setOpenTemplate(true)
        }}
      >
        <SelectTrigger
          className="w-full bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white focus:outline-none
                      data-[placeholder]:text-white
                     [&>svg]:!text-black [&>svg]:opacity-100"
        >
          <SelectValue placeholder={t("email_template.placeholder_template")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            value="new"
            className="cursor-pointer data-[highlighted]:bg-[#F3F4F8] data-[highlighted]:text-black"
          >
            {t("email_template.new_template")}
          </SelectItem>
          <SelectItem
            value="choose"
            className="cursor-pointer data-[highlighted]:bg-[#F3F4F8] data-[highlighted]:text-black"
          >
            {t("email_template.choose_a_template")}
          </SelectItem>
        </SelectContent>
      </Select>

      {/* ===== New Template Dialog ===== */}
      <Dialog open={openNew} onOpenChange={setOpenNew}>
        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[85%] lg:max-w-[900px] xl:max-w-[1024px] overflow-hidden bg-white">
          <div className="grid h-[95vh] md:h-[560px] lg:h-[560px] xl:h-[75vh] 2xl:h-[70vh] grid-rows-[auto,1fr,auto]">
            <div className="px-2 md:px-6 pt-6 pb-2">
              <DialogHeader className="mb-2 md:mb-4 text-left">
                <DialogTitle>  {t("email_template.new_email_template")}</DialogTitle>
              </DialogHeader>
            </div>
            <Separator className="bg-gray-300 h-[1px]" />
            <div className="pt-4 pb-0 overflow-y-auto px-2 md:px-6">
              <div className="grid grid-cols-1 md:grid-cols-2 w-full gap-0 md:gap-2">
                {/* Template Name */}
                <div className="pb-3">
                  <Label htmlFor="templateName" className="pb-2">
                    {t("email_template.template_name")}<span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="templateName"
                    placeholder={t("email_template.placeholder_template_name")}
                    value={templateName}
                    onChange={(e) =>
                      handleFieldChange("templateName", e.target.value)
                    }
                    className={cn(errors.templateName && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                  />
                  {errors.templateName && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.templateName}
                    </p>
                  )}
                </div>

                <div className="pb-3">
                  <Label htmlFor="folder" className="pb-2">
                    {t("email_template.folder")}<span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={folder}
                    onValueChange={(value) =>
                      handleFieldChange("folder", value)
                    }
                  >
                    <SelectTrigger id="folder" className={cn("w-full", errors.folder && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}>
                      <SelectValue placeholder={t("email_template.placeholder_folder_select")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {foldersLoading ? (
                          <SelectItem value="loading" disabled>
                            {t("email_template.loading_folders")}
                          </SelectItem>
                        ) : foldersData?.data?.length ? (
                          foldersData.data.map((f: any) => (
                            <SelectItem key={f.id} value={String(f.id)}>
                              {f.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="empty" disabled>
                            {t("email_template.no_folders_found")}
                          </SelectItem>
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.folder && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.folder}
                    </p>
                  )}
                </div>

              </div>

              {/* Subject */}
              <div className="flex justify-between gap-2 pb-3 items-center">
                <div className="w-full">
                  <Label htmlFor="subject" className="pb-2">
                    {t("email_template.subject")}<span className="text-red-500">*</span>
                  </Label>
                  <div className="flex gap-2">
                    <Input
                      id="subject"
                      ref={subjectRef} // ✅ Added ref
                      placeholder={t("email_template.placeholder_email")}
                      value={subject}
                      onChange={(e) =>
                        handleFieldChange("subject", e.target.value)
                      }
                      className={cn(errors.subject && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                    />
                    {/* Variable Selector Trigger */}
                    <div>
                      {/* <Label className="pb-2">&nbsp;</Label> */}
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

                        <PopoverContent className="w-[250px] p-0">
                          <Command>
                            <CommandGroup heading="Basic Attributes">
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
                              >
                                {OPTIONS.map((option) => (
                                  <CommandItem
                                    key={option.value}
                                    onSelect={() => {
                                      const token = TEMPLATE_VARIABLES[option.value]
                                      if (token) {
                                        handleFieldChange(
                                          "subject",
                                          subject ? subject + " " + token : token
                                        )
                                      }
                                    }}
                                    className="cursor-pointer"
                                  >
                                    <span>{option.label}</span>
                                  </CommandItem>
                                ))}
                              </div>
                            </CommandGroup>
                          </Command>

                          {/* Inline scrollbar styling */}
                          <style>
                            {`
                              .custom-scroll::-webkit-scrollbar {
                                width: 6px;
                              }
                              .custom-scroll::-webkit-scrollbar-thumb {
                                background-color: rgba(0, 0, 0, 0.2);
                                border-radius: 3px;
                              }
                              .custom-scroll {
                                scrollbar-width: thin;
                                scrollbar-color: rgba(0, 0, 0, 0.2) transparent;
                              }
                            `}
                          </style>
                        </PopoverContent>
                      </Popover>
                    </div>
                  </div>
                  {errors.subject && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.subject}
                    </p>
                  )}
                </div>
              </div>

              {/* Editor */}
              <div>
                <Label htmlFor="editor" className="pb-2">
                  {t("email_template.main_content")}<span className="text-red-500">*</span>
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
                  placeholder={t("email_template.placeholder_email_desc")}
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

            {/* Buttons */}
            <div className=" flex w-full flex-col justify-end gap-2 px-2 md:px-6 py-2 sm:flex-row">
              <DialogFooter className="flex  justify-end gap-2 pt-2">

                {/* <Button
                            variant="outline"
                            onClick={handleSavePreview}
                        >
                        Save & Preview
                        </Button> */}
                <Button variant="outline" onClick={() => setOpenNew(false)}>
                  {t("email_template.button_cancel")}
                </Button>
                <Button variant="default" onClick={handleSave}>
                  {t("email_template.button_save")}
                </Button>
              </DialogFooter>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* ===== View Template Dialog ===== */}
      <Dialog open={openTemplate} onOpenChange={setOpenTemplate}>
        <DialogContent className="w-[95vw] rounded-2xl p-0 md:max-w-[90vw] lg:max-w-[90vw] xl:max-w-[90vw] overflow-hidden">
          <div className="flex flex-col max-h-[95vh]">
            {/* Header */}
            <div className="px-6 pt-6 pb-5 flex-shrink-0">
              <DialogHeader className="mb-0 text-left">
                <DialogTitle> {t("email_template.choose_a_template")}</DialogTitle>
              </DialogHeader>
            </div>

            <Separator className="bg-gray-300 h-[1px] flex-shrink-0" />

            {/* Scrollable Template Section */}
            <div className="flex-1 overflow-y-auto min-h-0">
              <div className="flex-1 overflow-y-auto px-3 sm:px-6 py-5 min-h-0">
                {loading ? (
                  <div className="text-center py-10 text-gray-500"> {t("email_template.loading_templates")}</div>
                ) : templates.length === 0 ? (
                  <div className="text-center py-10 text-gray-400">{t("email_template.loading_templates_available")}</div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {templates.map((template) => (
                      <EmailTemplateCard
                        key={template.id}
                        template={{
                          id: template.id,
                          title: template.template_name,
                          htmlCode: template.content,
                          footerTitle: template.template_name,
                          buttonText: "Use Template",
                          gradientFrom: "from-indigo-900",
                          gradientTo: "to-indigo-700",
                        }}
                        onUseTemplate={() => handleUseTemplate(template)}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>

            <Separator className="bg-gray-300 h-[1px] flex-shrink-0" />

            {/* Footer Buttons */}
            <div className="bg-background flex-shrink-0 w-full px-6 py-3 border-t border-gray-200">
              <DialogFooter className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setOpenTemplate(false)}>
                  {t("email_template.button_cancel")}
                </Button>
                {/* <Button variant="default" onClick={handleSave}>
                  Save
                </Button> */}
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
                <DialogTitle className="mb-2">{t("email_template.preview")}</DialogTitle>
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
                  {t("email_template.close")}
                </Button>
              </DialogFooter>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
