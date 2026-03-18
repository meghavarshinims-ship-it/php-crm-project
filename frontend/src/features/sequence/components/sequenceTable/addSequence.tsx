// src/components/AddSequence.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { X, PencilLine, AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next"


import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/SequenceRichTextEditor";
import { createEditedtemplate, fetchTags, getEmailTemplates, getStepTypes, getTempletById, getWhatsupTemplates, updateExistingtemplate } from "@/api/sequenceApi";
import RichTextEditor from "@/components/commonTextEditorToolbar/editTemplateEditor"
import { createEmailFolder, createEmailTemplate, getEmailFolders } from "@/features/email-marketing/api/EmailTemplatesApi";
import { MultiSelect } from "../../sequenceMultiSelect";












export interface SequenceFormData {
  system_type?: string | null;
  content_type?: string | null;
  template_type?: string | null;
  template_id?: number | null;
  sequences_id?: number | null;
  actionName: string;
  fromName: string;
  fromEmail: string;
  cc?: string | null;
  bcc?: string | null;
  subject: string;
  content_tags?: string | null;
  step_type?: string | null;
  wait_for?: string | null;
  wait_for_duration?: string | null;
  execution_time?: string | null;
  template?: string | null;
  customContent?: string | null;
  step_order?: number | null;
  finalText?: string | null;
  id?: number;
  templates: string;
  whatsapp_template_id: number | null
  tag_id: string[]
  sent_limit?: number;
  sms_template_id: number | null;
}


export interface EmailTemplate {


  id?: number;
  name: string;
  subject: string;
  html_content: string;
  email_template_folder_id?: number | null;


  // Optional created/updated audit fields
  created_at?: string;
  updated_at?: string;


  // Folder reference (from API response)
  emailTemplateFolder?: {
    id: number;
    name: string;
  };


  // Updated by user info
  updated_by?: {
    id: number;
    first_name: string;
  };


  // Additional fields needed for POST payload
  text_content?: string;
  variables?: Record<string, any>;
  category?: string;
  is_active?: boolean;


  header_id?: number | null;
  use_default_header?: boolean;
  use_default_footer?: boolean;
  preview_text?: string
}




export interface FullSequenceData extends SequenceFormData {
  action_name: string;
  from_name: string;
  from_email: string;
}
interface WhatsAppTemplate {
  id: number;
  name: string;
  language: string;
  category: string;
  template_id: string;
  status: string;
  preview_text: string;
}




interface AddSequenceProps {
  open: boolean;
  onClose: (open: boolean) => void;
  onSave?: (data: FullSequenceData) => void;
  editData?: Partial<SequenceFormData> | null;
  index?: number;
  selectedTrigger?: any
}


/**
 * Small Edit dialog for editing a template's HTML (demo).
 * Replace saveTemplate with real API call as needed.
 */
const truncate = (text: string, max = 50) =>
  text.length > max ? text.slice(0, max) + "…" : text;


function EditTemplateDialog({
  open,
  onClose,
  templateId,
  fetchTemplates,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  templateId: number | null;
  fetchTemplates: () => Promise<void>;
  onSave?: (updated: EmailTemplate) => void;
}) {
  const [loading, setLoading] = useState(false);
  const [template, setTemplate] = useState<EmailTemplate | null>(null);
  const [html, setHtml] = useState("");






  useEffect(() => {
    let mounted = true;
    async function fetchTpl() {
      if (!templateId) {
        setTemplate(null);
        setHtml("");
        return;
      }
      setLoading(true);
      try {
        const data = await getTempletById(templateId);
        if (mounted) {
          setTemplate(data || null);
          setHtml(data?.html_content ?? "");
        }
      } catch (err) {
        console.error("Error loading template for edit:", err);
        if (mounted) {
          setTemplate(null);
          setHtml("");
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }
    fetchTpl();
    return () => {
      mounted = false;
    };
  }, [templateId]);






  const saveTemplate = async () => {
    if (!template) return;


    const payload: any = {
      id: undefined,
      name: template.name + " edited",
      subject: template.subject,
      html_content: html,
      text_content: template.text_content || "",
      variables: template.variables || {},
      category: template.category || "Email Sequences",
      is_active: template.is_active ?? true,
      header_id: template.header_id || 1,
      email_template_folder_id: template.email_template_folder_id || 1,
      use_default_header: template.use_default_header ?? true,
      use_default_footer: template.use_default_footer ?? true,
      // tag_id:template.tag_id ||[]
    };


    try {
      let updatedTemplate;


      // create or update
      if (!template.category || template.category !== "Email Sequences") {
        updatedTemplate = await createEditedtemplate(payload);
      } else {
        payload.id = template.id;
        payload.name = template.name
        updatedTemplate = await updateExistingtemplate(payload, template.id);
      }


      // refresh parent list
      await fetchTemplates();


      // 🔥 CALL onSave so parent gets updated template
      if (onSave && updatedTemplate) {
        onSave(updatedTemplate);  // <--- THIS REMOVES THE WARNING
      }


      onClose();
    } catch (error) {
      console.error("Error saving template:", error);
    }
  };
  const { t } = useTranslation();




  return (
    <Dialog.Root open={open} onOpenChange={(v) => !v && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/30 z-[999999]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white p-4 w-[720px] rounded shadow-lg z-[999999]">
          <div className="flex justify-between items-center mb-2">
            <Dialog.Title className="text-lg font-semibold">{t("sequence.edit_template")} </Dialog.Title>
            <button onClick={onClose} className="p-1 rounded hover:bg-gray-100">
              <X />
            </button>
          </div>


          <div>
            {loading ? (
              <p>{t("common.loading")} </p>
            ) : template ? (
              <>
                <p className="text-sm text-gray-600 mb-2">
                  {t("sequence.editing")}: <span className="font-medium">{template.name}</span>
                </p>
                <Label className="text-xs"> {t("sequence.html_content")}</Label>
                <div className="h-[400px] overflow-y-auto">
                  <RichTextEditor
                    value={html}
                    onChange={(val) => setHtml(val)}
                    placeholder={t("placeholders.plan_description")}
                    error={false}
                  />
                </div>


                <div className="flex justify-end gap-2 mt-3">
                  <Button variant="outline" onClick={onClose}>{t("common.cancel")}</Button>
                  <Button onClick={saveTemplate}>{t("common.save")}</Button>
                </div>
              </>
            ) : (
              <p>{t("common.no_template_load")}</p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}


export default function AddSequence({
  open,
  onClose,
  onSave,
  editData,
  index,
  selectedTrigger
}: AddSequenceProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const textRef = useRef<HTMLDivElement | null>(null);
  const [attachedFileData, setAttachedFileData] = useState<File[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState<boolean>(true);
  const [showCc, setShowCc] = useState<boolean | null>(null);
  const [showBcc, setShowBcc] = useState<boolean | null>(null);
  const [templateData, setTemplateData] = useState<EmailTemplate | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const { t } = useTranslation();
  const [mode, setMode] = useState<"preview" | "edit" | null>(null);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loadingWhatsappTemplates, setLoadingWhatsappTemplates] = useState(false);
  const [selectedTemplateType, setSelectedTemplateType] = useState<any>('')
  const [tags, setTags] = useState<any[]>([]);
  const [stepTypes, setStepTypes] = useState<any[]>([]);
  const [loadingStepTypes, setLoadingStepTypes] = useState(false);
  const [formData, setFormData] = useState<SequenceFormData>({
    actionName: "",
    fromName: "",
    fromEmail: "",
    subject: "",
    cc: "",
    bcc: "",
    template: "",
    customContent: "",
    wait_for: "",
    wait_for_duration: "",
    execution_time: "",
    step_type: "",
    step_order: 1,
    templates: "",
    whatsapp_template_id: null,
    tag_id: [],
    sent_limit: 0,
    sms_template_id: null
  });
  const isEmailStep = formData.step_type === "sendEmail";
  const isSmsStep = formData.step_type === "sendSMS";




  // Fetch step types from API
  const fetchStepTypes = async () => {
    try {
      setLoadingStepTypes(true);
      const result = await getStepTypes();
      setStepTypes(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error("❌ Error fetching step types:", error);
    } finally {
      setLoadingStepTypes(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const templatesList = await getEmailTemplates();
      setTemplates(templatesList.data ?? []);  // <-- FIX
    } catch (error) {
      console.error("❌ Error fetching templates:", error);
    } finally {
      setLoadingTemplates(false);
    }
  };

  const forbiddenChars = /[!#$%^&*()+={}[\]:;"'<>,?\/\\|]/g;
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;


  // safe handler: accepts event and optional template
  const handleEdit = (e: React.MouseEvent, template?: EmailTemplate | null) => {
    e.stopPropagation();
    setMode("edit");
    setSelectedId(template?.id ?? null);
    // If the template passed is the currently loaded templateData, ensure it's set
    if (template) {
      setTemplateData(template);
      setFormData((prev) => ({ ...prev }));
    }
  };


  // open the small EditTemplateDialog when mode/edit + templateData + selectedId present
  useEffect(() => {
    if (mode !== "edit" || !selectedId) return;
    // ✅ If template already loaded
    if (templateData?.id === selectedId) {
      setOpenEditDialog(true);
      return;
    }


    getTempletById(selectedId)
      .then((d) => {
        setTemplateData(d);
        setOpenEditDialog(true);
      })
      .catch(() => {
        setTemplateData(null);
      });
  }, [mode, selectedId, templateData]);


  const getApprovedWhatsappTemplates = async () => {
    try {

      setLoadingWhatsappTemplates(true);

      const res = await getWhatsupTemplates();
      setWhatsappTemplates(res?.templates)
      // return res?.data?.templates ?? [];


    } catch (error) {
      console.error("❌ Failed to load WhatsApp templates", error);
      return [];
    } finally {
      setLoadingWhatsappTemplates(false);
    }
  };




  useEffect(() => {
    if (formData.step_type === "sendWhatApp" || formData.step_type === "sendSMS") {
      setFormData((prev) => ({
        ...prev,
        fromEmail: "",
        cc: "",
        bcc: "",
        subject: "",
        // template: "",
        // templates: "",
      }));
      setShowCc(false);
      setShowBcc(false);
      // load whatsapp templates
      if (formData.step_type === "sendWhatApp") {
        setLoadingWhatsappTemplates(true);
        getApprovedWhatsappTemplates();
      }
    }


    if (formData.step_type === "sendEmail" || formData.step_type === "sendSMS") {
      fetchTemplates(); // existing email templates
    }
  }, [formData.step_type]);






  const handleEmailChange = (e: any) => {
    let value = e.target.value;
    if (forbiddenChars.test(value)) {
      value = value.replace(forbiddenChars, "");
    }
    handleChange("fromEmail", value);
    if (value && !emailPattern.test(value)) {
      setError(t("sequence.valid_email_address"));
    } else {
      setError("");
    }
  };


  // Fetch templates list on mount
  // 1️⃣ Move this OUTSIDE useEffect so saveTemplate can call it






  // when editData changes (open editor to edit existing step)
  useEffect(() => {
    const controller = new AbortController();

    // 1️⃣ Fetch templates (runs when modal opens)
    if (open) {
      fetchTemplates();
      fetchStepTypes();
    }

    // 2️⃣ Fetch tags (only once or when open)
    fetchTags(1, "", "en").then((response) => {
      const mapped: any[] = response.data.map((tag: any) => ({
        label: tag.name,
        value: String(tag.id),
      }));
      setTags(mapped);
    });

    // 3️⃣ Handle EDIT mode
    if (editData && open) {
      const isWhatsapp = !!editData.whatsapp_template_id;
      const isSms = !!editData.sms_template_id || editData.step_type === "sendSMS" || editData.step_type === "SentSMS";

      const templateValue = isWhatsapp
        ? String(editData.whatsapp_template_id)
        : isSms
          ? String(editData.sms_template_id)
          : editData.template_id
            ? String(editData.template_id)
            : "";

      // ✅ 1. Set step_type FIRST
      setFormData((prev) => ({
        ...prev,
        ...editData,
        step_type: isWhatsapp ? "sendWhatApp" : (isSms ? "sendSMS" : "sendEmail"),
        template: templateValue,
        tag_id: Array.isArray(editData.tag_id)
          ? editData.tag_id.map(String)
          : [],
      }));
    }

    // 4️⃣ Handle ADD mode (reset form)
    if (!editData && open) {
      setFormData({
        actionName: "",
        fromName: "",
        fromEmail: "",
        subject: "",
        cc: "",
        bcc: "",
        template: "",
        customContent: "",
        wait_for: "",
        wait_for_duration: "",
        execution_time: "",
        step_type: "",
        step_order: (index ?? 0) + 1,
        templates: "",
        whatsapp_template_id: null,
        tag_id: [],
        sent_limit: 0,
        sms_template_id: null
      });

      setShowCc(null);
      setShowBcc(null);
      setErrors({});
      setTemplateData(null);
    }

    return () => controller.abort();
  }, [open, editData]);

  // ✅ New Effect: Sync Template Data (Subject, Preview Text, etc.)
  useEffect(() => {
    // 1. Update selectedTemplateType based on step_type
    if (formData.step_type === 'sendEmail') {
      setSelectedTemplateType('email');
    } else if (formData.step_type === 'sendWhatApp') {
      setSelectedTemplateType('whatsApp');
    } else if (formData.step_type === 'sendSMS') {
      setSelectedTemplateType('sms');
    }

    // 2. Handle Template Selection Logic
    if (!formData.template || formData.template === "none") {
      setTemplateData(null);
      // Only clear templates name if we are explicitly setting to none? 
      // Existing logic: setFormData((prev) => ({ ...prev, templates: "" }));
      // But we must be careful not to infinite loop if we update formData in effect
      return;
    }

    const templateId = Number(formData.template);

    // Find the template in the appropriate list
    let selected: any = null;
    if (formData.step_type === "sendWhatApp") {
      // Only try to find if we have templates loaded
      if (whatsappTemplates.length > 0) {
        selected = whatsappTemplates.find(t => t.id === templateId);
      }
    } else {
      if (templates.length > 0) {
        selected = templates.find(t => t.id === templateId);
      }
    }

    if (selected) {
      setTemplateData(selected);

      // Update Subject / Preview Text if needed
      if (formData.step_type === "sendEmail") {
        if (formData.subject !== selected.subject) {
          setFormData(prev => ({ ...prev, subject: selected.subject }));
        }
      } else if (formData.step_type === "sendWhatApp") {
        // For WhatsApp, the "Subject" field acts as Preview Text
        if (formData.subject !== selected.preview_text) {
          setFormData(prev => ({ ...prev, subject: selected.preview_text }));
        }
      }
    }

  }, [formData.template, formData.step_type, whatsappTemplates, templates]);




  const handleEmailListChange = (key: "cc" | "bcc", value: string) => {
    if (forbiddenChars.test(value)) {
      value = value.replace(forbiddenChars, "");
    }
    handleChange(key, value);


    const emails = value
      .split(",")
      .map((email) => email.trim())
      .filter((email) => email.length > 0);


    const invalidEmails = emails.filter((email) => !emailPattern.test(email));


    if (invalidEmails.length > 0) {
      setErrors((prev: any) => ({ ...prev, [key]: t("sequence.invalid_email") }));
    } else {
      setErrors((prev: any) => ({ ...prev, [key]: "" }));
    }
  };


  const handleChange = async (field: keyof SequenceFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));
  };
  const handleLimitChange = (value: string) => {
    // allow empty while typing
    if (value === "") {
      setFormData((prev) => ({ ...prev, sent_limit: undefined }));
      return;
    }

    const num = Number(value);

    // reject invalid numbers
    if (Number.isNaN(num)) return;

    // enforce range
    if (num < 1 || num > 500) return;

    setFormData((prev) => ({
      ...prev,
      sent_limit: num,
    }));

    setErrors((prev) => ({ ...prev, sent_limit: "" }));
  };









  const validate = () => {
    const newErrors: Record<string, string> = {};


    if (!formData.actionName.trim()) {
      newErrors.actionName = t("sequence.action_name_valid");
    }


    if (!formData.wait_for) {
      newErrors.wait_for = t("sequence.wait_unit_valid");
    }


    if (!formData.wait_for_duration) {
      newErrors.wait_for_duration = t("sequence.wait_duration_valid");
    }


    if (!formData.step_type) {
      newErrors.step_type = t("sequence.step_type_valid");
    }


    // ✅ ONLY validate template name for EMAIL
    if (
      isEmailStep &&
      !formData.template &&
      !formData.templates.trim()
    ) {
      newErrors.templates = `${t("sequence.template_name")} is required`;
    }
    if (
      !isEmailStep &&
      !formData.template               // WhatsApp or SMS template not selected
    ) {
      newErrors.template = isSmsStep ? "SMS template is required" : t("sequence.whatsapp_required");
    }

    if (!isEmailStep) {
      if (formData.sent_limit == null) {
        newErrors.sent_limit = t("sequence.limitRequired");
      } else if (formData.sent_limit < 1 || formData.sent_limit > 500) {
        newErrors.sent_limit = t("sequence.sent_limit");
      }
    }


    return newErrors;
  };


  const extractData = <T,>(res: any): T => {
    return res?.data ?? res;
  };




  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();


    // ✅ 1. Validation first
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }


    setSaving(true);


    let templateIdToUse: number | null = null;


    try {
      // ✅ CASE 1: Existing template
      if (formData.template) {
        templateIdToUse = Number(formData.template);
      }


      // ✅ CASE 2: Template = NONE → create folder + template
      if (!formData.template) {
        let sequenceFolder;


        // 🟡 STEP 1: Get or create FOLDER
        try {
          const emailFoldersRes = await getEmailFolders();
          const folders = extractData<any[]>(emailFoldersRes) || [];


          sequenceFolder = folders.find(
            (f) => f?.name?.toLowerCase() === "email sequence"
          );


          if (!sequenceFolder) {
            const createdFolderRes = await createEmailFolder({
              name: "email sequence",
            });
            sequenceFolder = extractData<any>(createdFolderRes);
          }
        } catch (err) {
          console.error("❌ Error creating/fetching email folder:", err);
          throw new Error("Failed to create or fetch email folder");
        }


        // 🟡 STEP 2: Create TEMPLATE
        try {
          const newTemplateRes = await createEmailTemplate({
            name: formData.templates || "HTML Template",
            subject: formData.subject || "HTML Template",
            html_content: formData.customContent || "",
            email_template_folder_id: String(sequenceFolder.id),
          });


          const createdTemplate = extractData<any>(newTemplateRes);
          templateIdToUse = createdTemplate.id;
        } catch (err) {
          console.error("❌ Error creating email template:", err);
          throw new Error("Failed to create email template");
        }
      }


      // ✅ FINAL CONTENT
      const finalContent =
        templateIdToUse && templateData
          ? templateData.html_content
          : formData.customContent;


      // ✅ FINAL PAYLOAD
      const fullData: FullSequenceData = {
        ...formData,
        system_type: "Automated",
        content_type: formData.step_type === "sendSMS" ? "SMS" : (formData.step_type === "sendWhatApp" ? "WhatsApp" : "Email"),
        template_type: templateIdToUse
          ? "Manage Templates"
          : "New from Existing",
        template_id: selectedTemplateType === "email" ? templateIdToUse : null,
        sequences_id: formData.sequences_id ?? null,
        whatsapp_template_id: selectedTemplateType === "whatsApp" ? templateIdToUse : null,
        sms_template_id: selectedTemplateType === "sms" ? templateIdToUse : null,
        action_name: formData.actionName,
        from_name: formData.fromName,
        from_email: formData.fromEmail,
        content_tags: "{first_name}, {company_name}, {email}",
        step_order: formData.step_order ?? 1,
        id: formData.id ?? Date.now(),
        finalText: finalContent,
        customContent: formData.customContent,
        tag_id: formData.tag_id,
        sent_limit: formData.sent_limit
      };

      console.log("finalContent=======", fullData)


      if (onSave) onSave(fullData);
      onClose(false);


    } catch (error: any) {
      console.error("❌ Sequence save failed:", error);


      // ✅ Optional: user-friendly error message
      // toast.error(error.message || "Failed to save sequence");
    } finally {
      setSaving(false); // ✅ ALWAYS executed
    }
  };






  const activeTemplates =
    formData.step_type === "sendWhatApp"
      ? whatsappTemplates
      : templates;




  const filteredTemplates = (Array.isArray(activeTemplates) ? activeTemplates : [])
    .filter((tpl: any) =>
      tpl.name?.toLowerCase().includes(search.trim().toLowerCase())
    );
  console.log("filteredTemplates=======", filteredTemplates)



  useEffect(() => {
    if (!templateData && textRef.current) {
      textRef.current.innerHTML =
        formData.customContent && formData.customContent.trim() !== ""
          ? formData.customContent
          : "&nbsp;";
    }
  }, [templateData]);





  return (
    <>
      <Dialog.Root open={open} onOpenChange={onClose}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
          <Dialog.Content
            className="fixed top-0 right-0 h-full w-full sm:w-[400px] bg-white shadow-xl border-l border-gray-200
                     p-4 animate-slideIn z-[100] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              {/* Step Type */}
              <div>
                <Dialog.Title className="text-lg font-semibold leading-none">
                  {editData ? t("sequence.button_edit_action") : t("sequence.label_action")
                  }
                </Dialog.Title>
                <Dialog.Description className="text-xs text-gray-500 mb-0 mt-2">
                  {editData ? t("sequence.action_desc_update") : t("sequence.action_desc_add")}
                </Dialog.Description>
              </div>
              <button onClick={() => onClose(false)} className="p-1 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>


            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="flex-1 flex gap-5 flex-col overflow-y-auto pr-2 max-h-[calc(100vh-170px)] pl-1">


                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {t("sequence.step_type")} <span className="text-red-500">*</span>
                  </Label>
                  <Select value={formData.step_type || ""} onValueChange={(val) => handleChange("step_type", val)}>
                    <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.step_type ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                      <SelectValue placeholder={t("sequence.placeholder_step_type")} />
                    </SelectTrigger>
                    <SelectContent className="z-111111">
                      <SelectGroup>
                        {loadingStepTypes ? (
                          <SelectItem value="__loading__" disabled>
                            Loading...
                          </SelectItem>
                        ) : stepTypes.length > 0 ? (
                          stepTypes.map((st: any) => (
                            <SelectItem key={st.value ?? st.id ?? st.key} value={st.value ?? st.key ?? st.id}>
                              {st.label ?? st.name ?? st.value}
                            </SelectItem>
                          ))
                        ) : (
                          // Fallback to static options if API returns empty
                          <>
                            <SelectItem value="sendEmail"> {t("sequence.send_email")} </SelectItem>
                            <SelectItem value="sendWhatApp"> {t("sequence.send_whatsapp")} </SelectItem>
                            <SelectItem value="sendSMS"> {t("sequence.send_sms")} </SelectItem>
                          </>
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.step_type &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.step_type}
                    </p>
                  }
                </div>
                {!isEmailStep && (
                  <div>
                    <Label className="text-sm font-medium mb-1 block">
                      {t("sequence.limit")} <span className="text-red-500">*</span>
                    </Label>

                    <Input
                      type="number"
                      min={1}
                      max={500}
                      step={1}
                      placeholder={t("sequence.Limitplaceholder")}
                      value={formData.sent_limit ?? ""}
                      onChange={(e) => handleLimitChange(e.target.value)}
                      className={`w-full ${errors.sent_limit ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    />

                    {errors.sent_limit && (
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.sent_limit}
                      </p>
                    )}
                  </div>
                )}


                {/* Action Name */}
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {t("sequence.label_action_name")} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder={t("sequence.placeholder_action_name")}
                    value={formData.actionName}
                    onChange={(e) => handleChange("actionName", e.target.value)}
                    className={`w-full ${errors.actionName ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                  />
                  {errors.actionName &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.actionName}
                    </p>
                  }
                </div>

                {selectedTrigger?.[0]?.name === "Add Contact Tag" && (
                  <div>
                    {/* show this content only */}
                    <label className="text-sm font-medium mb-1 block">
                      Tags <span className="text-red-500">*</span>
                    </label>

                    <MultiSelect
                      options={tags}
                      value={formData.tag_id}
                      onChange={(values) =>
                        setFormData((prev) => ({
                          ...prev,
                          tag_id: values,
                        }))
                      }
                      placeholder="Select tags"
                    />
                  </div>
                )}






                {/* From Name */}
                <div>
                  <Label className="text-sm font-medium mb-1 block">{t("sequence.label_from_name")}</Label>
                  <Input type="text" placeholder={t("sequence.placeholder_from_name")} value={formData.fromName} onChange={(e) => handleChange("fromName", e.target.value)} className="w-full" />
                </div>


                {/* From Email */}
                {isEmailStep && <div>
                  <Label className="text-sm font-medium mb-1 block">{t("sequence.label_from_email")}</Label>
                  <Input type="text" placeholder={t("sequence.placeholder_from_email")} value={formData.fromEmail} onChange={handleEmailChange} className={`w-full ${error ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`} />
                  {error &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {error}
                    </p>
                  }
                </div>}


                {/* CC / BCC toggles */}
                {isEmailStep && <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowCc((prev) => !prev)} className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showCc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"}`}>
                    {t("sequence.cc")}
                  </Button>
                  <Button type="button" variant="outline" onClick={() => setShowBcc((prev) => !prev)} className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showBcc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"}`}>
                    {t("sequence.bcc")}
                  </Button>
                </div>}


                {showCc && (
                  <div className="transition-all">
                    <Label className="text-sm font-medium mb-1 block"> {t("sequence.cc")}</Label>
                    <Input type="text" placeholder={t("sequence.placeholder_cc")} value={formData.cc ?? ""} onChange={(e) => handleEmailListChange("cc", e.target.value)} className={`w-full ${errors.cc ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`} />
                    {errors.cc &&
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.cc}
                      </p>
                    }
                  </div>
                )}


                {showBcc && (
                  <div className="transition-all">
                    <Label className="text-sm font-medium mb-1 block">{t("sequence.bcc")}</Label>
                    <Input type="text" placeholder={t("sequence.placeholder_bcc")} value={formData.bcc ?? ""} onChange={(e) => handleEmailListChange("bcc", e.target.value)} className={`w-full ${errors.bcc ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`} />
                    {errors.bcc &&
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.bcc}
                      </p>
                    }
                  </div>
                )}

                {/* Wait For & Duration */}
                <div className="flex flex-col gap-4 w-full max-w-md">
                  <div className="flex flex-col">
                    <Label className="text-sm font-medium mb-1 block">{t("sequence.wait_for")} <span className="text-red-500">*</span></Label>
                    <Select value={formData.wait_for || ""} onValueChange={(val) => handleChange("wait_for", val)}>
                      <SelectTrigger className={`w-full shadow-none text-black border hover:bg-gray-200 rounded-md px-2 py-1 [&>svg]:!text-black [&>svg]:opacity-100 ${errors.wait_for ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                        <SelectValue placeholder={t("sequence.placeholder_wait_for")} />
                      </SelectTrigger>
                      <SelectContent className="z-[111111]">
                        <SelectGroup>
                          <SelectItem value="Minutes">{t("sequence.minutes")} </SelectItem>
                          <SelectItem value="Hours">{t("sequence.hours")}</SelectItem>
                          <SelectItem value="Days">{t("sequence.days")}</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                    {errors.wait_for &&
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.wait_for}
                      </p>
                    }
                  </div>


                  <div>
                    <Label className="text-sm font-medium mb-1 block">{t("sequence.wait_duration")} <span className="text-red-500">*</span></Label>
                    <Input
                      type="text"
                      placeholder={t("sequence.placeholder_wait_duration")}
                      inputMode="decimal"
                      value={formData.wait_for_duration ?? ""}
                      onChange={(e) => {
                        let val = e.target.value;
                        if (/^\d*\.?\d*$/.test(val)) {
                          if (val.includes(".")) {
                            val = val.replace(/\.0+$/, "");
                            if (/^\d+\.0*$/.test(val)) val = val.split(".")[0];
                          }
                          handleChange("wait_for_duration", val);
                        }
                      }}
                      className={`w-full ${errors.wait_for_duration ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    />
                    {errors.wait_for_duration &&
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.wait_for_duration}
                      </p>
                    }
                  </div>


                  {(formData.wait_for === "Days" || formData.wait_for === "Scheduled Days") && (
                    <div className="flex flex-col">
                      <label className="text-sm font-medium mb-1">{t("sequence.execution_time")} </label>
                      <Select value={formData.execution_time || ""} onValueChange={(val) => handleChange("execution_time", val)}>
                        <SelectTrigger className={`w-full shadow-none text-black border hover:bg-gray-200 focus:outline-none rounded-md px-2 py-1 [&>svg]:!text-black [&>svg]:opacity-100 ${errors.execution_time ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                          <SelectValue placeholder={t("sequence.placeholder_execution_timer")} />
                        </SelectTrigger>
                        <SelectContent className="z-[111111] max-h-[200px] overflow-y-auto">
                          <SelectGroup>
                            {Array.from({ length: 96 }).map((_, i) => {
                              const totalMinutes = i * 15;
                              const hours = Math.floor(totalMinutes / 60);
                              const minutes = totalMinutes % 60;
                              const time = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;
                              return <SelectItem key={time} value={time}>{time}</SelectItem>;
                            })}
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                      {errors.execution_time &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                          <AlertCircle className='h-4 w-4' />
                          {errors.execution_time}
                        </p>
                      }
                    </div>
                  )}
                </div>


                {/* Template Selection */}
                <div className="flex flex-col">
                  <Label className="text-sm font-medium mb-1 block">{t("sequence.template")} <span className="text-red-500">*</span></Label>


                  <Select
                    onOpenChange={(open) => {
                      if (open) {
                        setTimeout(() => {
                          const inp = document.getElementById("template-search");
                          inp?.focus();
                        }, 20);
                      }
                    }}
                    onValueChange={(val) => handleChange("template", val === "none" ? "" : val)}
                    value={formData.template ? String(formData.template) : "none"}
                  >
                    <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.template ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                      <SelectValue
                        placeholder={
                          formData.step_type === "sendWhatApp"
                            ? loadingWhatsappTemplates
                              ? "Loading WhatsApp templates..."
                              : "Select WhatsApp template"
                            : formData.step_type === "sendSMS"
                              ? "Select SMS template"
                              : loadingTemplates
                                ? t("sequence.loading")
                                : t("sequence.placeholder_template")
                        }
                      />


                    </SelectTrigger>


                    <SelectContent position="popper" className="z-[111111] p-0 w-full" onCloseAutoFocus={(e) => e.preventDefault()}>
                      <div className="p-2 border-b bg-white sticky top-0 z-10" onMouseDown={(e) => e.stopPropagation()}>
                        <Input id="template-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="h-8" onKeyDown={(e) => e.stopPropagation()} />
                      </div>


                      <div className="max-h-[200px] overflow-y-auto">
                        <SelectGroup>
                          <SelectItem value="none">
                            {t("sequence.none")}
                          </SelectItem>


                          {!loadingTemplates &&
                            filteredTemplates.map((tpl: any) => (
                              <SelectItem
                                key={tpl.id}
                                value={String(tpl.id)}
                                title={tpl.name}
                                className="flex flex-col items-start"
                              >
                                {/* Template Name */}
                                <span className="font-medium">
                                  {truncate(tpl.name, 40)}
                                </span>


                                {/* ✅ WhatsApp Preview Text */}
                                {/* {formData.step_type === "sendWhatApp" && tpl.preview_text && (
                                  <span className="block text-xs text-gray-500 mt-1">
                                    {tpl.preview_text.slice(0, 60)}
                                    {tpl.preview_text.length > 60 ? "…" : ""}
                                  </span>
                                )} */}
                              </SelectItem>
                            ))}




                          {!loadingTemplates && filteredTemplates.length === 0 && (
                            <SelectItem value="no-results" disabled>
                              {t("sequence.no_result_found")}
                            </SelectItem>
                          )}
                        </SelectGroup>


                      </div>
                    </SelectContent>
                  </Select>


                  {errors.template &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.template}
                    </p>
                  }
                </div>


                {/* Show Template Name ONLY when template is NONE */}
                {!formData.template && isEmailStep && (
                  <div>
                    <Label className="text-sm font-medium mb-1 block">
                      {t("sequence.template_name")}
                      <span className="text-red-500">*</span>
                    </Label>


                    <Input
                      type="text"
                      placeholder={t("sequence.placeholder_template_name")}
                      value={formData.templates || ""}
                      onChange={(e) => {
                        const value = e.target.value;


                        setFormData((prev) => ({
                          ...prev,
                          templates: value,
                        }));


                        // Only clear error if user is typing AND field has value
                        if (errors.templates && value.trim() !== "") {
                          setErrors((prev) => ({ ...prev, templates: "" }));
                        }
                      }}
                      className={`w-full bg-white ${errors.templates ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                    />


                    {/* ✅ Validation message added here */}
                    {errors.templates && (
                      <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                        <AlertCircle className='h-4 w-4' />
                        {errors.templates}
                      </p>
                    )}
                  </div>
                )}








                {/* Subject */}
                {isEmailStep && <div>
                  <Label className="text-sm font-medium mb-1 block">{t("sequence.subject")}</Label>
                  <Input
                    type="text"
                    placeholder={t("sequence.placeholder_subject")}
                    value={formData.subject ? formData.subject : templateData?.subject ?? ""}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full bg-white"
                  />
                  {errors.subject &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.subject}
                    </p>
                  }
                </div>
                }
                {/* Template Preview / Custom Content */}
                {templateData ? (
                  <div className="border rounded-md p-4 bg-gray-50">
                    <div className="group relative">
                      <div className="border rounded-md bg-white mb-3 min-h-[260px] max-h-[260px] overflow-hidden">
                        <div className="origin-top-left scale-[0.60]" style={{ width: "167%" }} dangerouslySetInnerHTML={{ __html: templateData?.html_content || templateData?.preview_text || "<p>No content available</p>" }} />
                      </div>


                      {isEmailStep && <div className="absolute inset-0 flex items-center justify-center opacity-0 backdrop-blur-[1px] scale-90 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.4,0.0,0.2,1)] group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto">
                        <Button type="button" variant="outline" className="flex items-center gap-2 text-left bg-white hover:bg-[#F3F4F8] py-2 px-4" onClick={(e) => handleEdit(e, templateData)}>
                          <PencilLine className="w-5 h-5 text-muted-foreground" />
                          <span className="text-md text-muted-foreground font-medium">{t("sequence.button_edit")}</span>
                        </Button>
                      </div>}
                    </div>


                    <div className="text-xs text-gray-600">
                      <p>
                        {t("sequence.label_created_on")}:{" "}
                        <span className="font-medium">
                          {templateData?.created_at
                            ? templateData.created_at.split("T")[0]
                            : "N/A"}
                        </span>
                      </p>
                      <p>
                        {t("sequence.label_updated_on")}: <span className="font-medium">{templateData?.updated_at ?? "N/A"}</span>
                      </p>
                    </div>
                  </div>
                ) : (
                  <div  >
                    <Label className="text-sm font-medium mb-1 block">
                      {t("sequence.message")}
                    </Label>
                    <div className="relative z-[111111] p-0">
                      <TextEditorToolbar
                        targetRef={textRef}
                        setFile={setAttachedFileData}
                      />
                    </div>






                    {/* ✅ SHOW SELECTED FILES */}
                    {attachedFileData.length > 0 && (
                      <div className="mt-2 space-y-1">
                        {attachedFileData.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-gray-100 px-3 py-2 rounded text-sm"
                          >
                            <span className="truncate">{file.name}</span>
                            <button
                              type="button"
                              className="text-red-500"
                              onClick={() =>
                                setAttachedFileData((prev) => prev.filter((_, i) => i !== index))
                              }
                            >
                              ✕
                            </button>
                          </div>
                        ))}
                      </div>
                    )}


                    <div
                      ref={textRef}
                      contentEditable
                      dir="ltr"
                      suppressContentEditableWarning
                      onInput={(e) =>
                        handleChange("customContent", e.currentTarget.innerHTML)
                      }
                      style={{
                        border: "1px solid #ccc",
                        padding: "10px",
                        minHeight: "120px",
                        fontSize: "14px",
                      }}
                    />
                  </div>


                )}
              </div>


              {/* Footer */}
              <div className="flex justify-end pt-4 border-t mt-3">
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => onClose(false)}>{t("sequence.button_cancel")}</Button>
                  <Button
                    type="submit"
                    className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white"
                    disabled={saving}
                  >
                    {saving
                      ? editData
                        ? t("sequence.update_action")
                        : t("sequence.save_action")
                      : editData
                        ? t("sequence.update_action")
                        : t("sequence.save_action")
                    }
                  </Button>


                </div>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>


      {/* Edit Template Dialog */}
      <EditTemplateDialog
        open={openEditDialog}
        onClose={() => {
          setOpenEditDialog(false);
          setSelectedId(null);
          setMode(null);
        }}
        templateId={selectedId}
        fetchTemplates={fetchTemplates}   //  <-- ✔ pass it here
        onSave={(updated) => {
          setTemplates((prev) =>
            prev.map((t) => (t.id === updated.id ? updated : t))
          );
          if (templateData?.id === updated.id) setTemplateData(updated);
        }}
      />


    </>
  );
}



