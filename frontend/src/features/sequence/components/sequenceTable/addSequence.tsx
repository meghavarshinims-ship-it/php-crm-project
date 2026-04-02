// src/components/AddSequence.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { X, PencilLine, AlertCircle, Braces } from "lucide-react";
import { useTranslation } from "react-i18next"
import { useNavigate, useParams } from "@tanstack/react-router";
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
import { getConnectedAccounts, createEditedtemplate, fetchTags, getEmailTemplates, getStepTypes, getTempletById, updateExistingtemplate, checkContactSequence } from "@/api/sequenceApi";
import { getApprovedWhatsAppTemplates } from "@/api/contact";
import RichTextEditor from "@/components/commonTextEditorToolbar/editTemplateEditor"
import { createEmailFolder, createEmailTemplate, getEmailFolders } from "@/features/email-marketing/api/EmailTemplatesApi";
import { MultiSelect as SequenceMultiSelect } from "../../sequenceMultiSelect";
import MultiSelect from "@/components/multi-select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Command, CommandGroup, CommandInput, CommandItem } from "@/components/ui/command"
import { getTemplateTags } from "@/api/sequenceApi";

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
  content?: string | null;
  whatsapp_template_id: number | null
  tag_id: string[]
  sent_limit?: number;
  sms_template_id: number | null;
  email_settings?: { email: string; limit: number }[];
  match_type?: string | null;
  trigger_keyword?: string | null;
  EmailSequencesStep_id?: number | null;
  validated_contacts?: number[] | null;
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
  from_name?: string | null;
  from_email?: string | null;
  content?: string | null;  // SMS bulk-store field
  email_settings?: { email: string; limit: number }[];
  EmailSequencesStep_id?: number | null;
  type?: string | null;
  value?: string[];
  reply?: {
    type: string | null;
    value: string[];
  } | null;
  validated_contacts?: number[] | null;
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
  const navigate = useNavigate();
  const { identifier } = useParams({ strict: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const textRef = useRef<HTMLDivElement | null>(null);
  const [attachedFileData, setAttachedFileData] = useState<File[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState<boolean>(false);
  const [showCc, setShowCc] = useState<boolean | null>(null);
  const [showBcc, setShowBcc] = useState<boolean | null>(null);
  const [templateData, setTemplateData] = useState<EmailTemplate | null>(null);
  //const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const { t } = useTranslation();
  const [mode, setMode] = useState<"preview" | "edit" | null>(null);
  const [openEditDialog, setOpenEditDialog] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [whatsappTemplates, setWhatsappTemplates] = useState<WhatsAppTemplate[]>([]);
  const [loadingWhatsappTemplates, setLoadingWhatsappTemplates] = useState(false);
  const [tags, setTags] = useState<any[]>([]);
  const [stepTypes, setStepTypes] = useState<any[]>([]);
  const [loadingStepTypes, setLoadingStepTypes] = useState(false);
  const [templateTags, setTemplateTags] = useState<any>(null);
  const [loadingTags, setLoadingTags] = useState(false);
  const [openVariables, setOpenVariables] = useState<string | null>(null); // To track which field's popover is open
  const lastSelection = useRef<Range | null>(null);
  const subjectInputRef = useRef<HTMLInputElement | null>(null);
  const [connectedAccounts, setConnectedAccounts] = useState<any[]>([]);
  const [loadingConnectedAccounts, setLoadingConnectedAccounts] = useState(false);
  const [rejectedContactsError, setRejectedContactsError] = useState<string | null>(null);
  const [validatedContacts, setValidatedContacts] = useState<number[] | null>(null);

  const fetchConnectedAccounts = async () => {
    try {
      setLoadingConnectedAccounts(true);
      const res = await getConnectedAccounts();
      const list = Array.isArray(res?.data) ? res.data : [];
      setConnectedAccounts(list.map((item: any) => ({
        id: item.connected_account,
        name: item.connected_account,
      })));
    } catch (error) {
      console.error("❌ Error fetching connected accounts:", error);
    } finally {
      setLoadingConnectedAccounts(false);
    }
  };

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
    sms_template_id: null,
    email_settings: [],
    match_type: "Contains Keyword",
    trigger_keyword: ""
  });
  const isEmailCampaign = selectedTrigger?.[0]?.trigger_model === "Contacts" && selectedTrigger?.[0]?.name === "Email Campaign";
  const isAutomationRuleUI = isEmailCampaign && (index !== 0);
  const stepTypeLower = (formData.step_type ?? "").toLowerCase().trim();
  const isEmailStep = stepTypeLower === "send email" || stepTypeLower === "sendemail";
  const isWhatsAppStep = stepTypeLower === "send whatsapp" || stepTypeLower === "sendwhatsapp" || stepTypeLower === "sendwhatapp";
  const isSMSStep = stepTypeLower === "send sms" || stepTypeLower === "sendsms";

  useEffect(() => {
    if (isEmailStep && open) {
      fetchConnectedAccounts();
    }
  }, [isEmailStep, open]);

  useEffect(() => {
    if (!open || !isEmailCampaign || isAutomationRuleUI || !selectedTrigger?.[0]?.audience?.contacts?.length || !formData.step_type) {
      setRejectedContactsError(null);
      return;
    }

    let isMounted = true;
    const validateContacts = async () => {
      try {
        const payload = {
          Contact_id: selectedTrigger[0].audience.contacts.map((id: any) => Number(id)),
          sent_type: formData.step_type
        };
        const res = await checkContactSequence(payload);
        if (isMounted && res?.data) {
          setValidatedContacts(res.data.select || []);
          const rejectedCount = (res.data.rejecd?.length || 0) + (res.data.missing?.length || 0);
          if (rejectedCount > 0) {
            const valueLower = (formData.step_type ?? "").toLowerCase().trim();
            const isEmailType = valueLower === "send email" || valueLower === "sendemail";
            const reqField = isEmailType ? "an email" : "a phone number";
            setRejectedContactsError(`${rejectedCount} ${t('contacts_rejected_please_add')} ${reqField} ${t('to_proceed')}. `);
          } else {
            setRejectedContactsError(null);
          }
        }
      } catch (err) {
        if (isMounted) setRejectedContactsError(null);
        console.error("Failed to validate contacts:", err);
      }
    };

    validateContacts();

    return () => {
      isMounted = false;
    };
  }, [formData.step_type, open, isEmailCampaign, isAutomationRuleUI, selectedTrigger]);

  // Fetch step types from API
  const fetchStepTypes = async () => {
    try {
      setLoadingStepTypes(true);
      const result = await getStepTypes();
      if (result && result.status === false) {
        setStepTypes([{ label: "No data was found.", value: "no_data", disabled: true }]);
        setErrors((prev) => ({ ...prev, step_type: "Can you integrate the Email or Twilio account configuration" }));
      } else {
        const list = result?.data ?? result ?? [];
        setStepTypes(Array.isArray(list) ? list : []);
        setErrors((prev) => {
          const newErrs = { ...prev };
          if (newErrs.step_type === "Can you integrate the Email or Twilio account configuration") {
            delete newErrs.step_type;
          }
          return newErrs;
        });
      }
    } catch (error) {
      console.error("❌ Error fetching step types:", error);
    } finally {
      setLoadingStepTypes(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      setLoadingTemplates(true);
      const res = await getEmailTemplates();
      // Defensively extract array from various response shapes:
      // { data: [...] } OR { data: { data: [...] } } OR [...] directly
      const list = Array.isArray(res)
        ? res
        : Array.isArray(res?.data)
          ? res.data
          : Array.isArray(res?.data?.data)
            ? res.data.data
            : [];
      console.log("✅ Email templates loaded:", list.length, "items");
      setTemplates(list);
    } catch (error) {
      console.error("❌ Error fetching templates:", error);
      setTemplates([]);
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
      // Use the same API + extraction as WhatsAppTemplatePopup.tsx:
      // getApprovedWhatsAppTemplates returns data.data = { templates: [...] }
      const response = await getApprovedWhatsAppTemplates();
      const list = Array.isArray(response?.templates) ? response.templates : [];
      console.log("✅ WhatsApp templates loaded:", list.length, "items", list);
      setWhatsappTemplates(list);
    } catch (error) {
      console.error("❌ Failed to load WhatsApp templates", error);
      setWhatsappTemplates([]);
    } finally {
      setLoadingWhatsappTemplates(false);
    }
  };

  // const handleEmailChange = (e: any) => {
  //   let value = e.target.value;
  //   if (forbiddenChars.test(value)) {
  //     value = value.replace(forbiddenChars, "");
  //   }
  //   handleChange("fromEmail", value);
  //   if (value && !emailPattern.test(value)) {
  //     setError(t("sequence.valid_email_address"));
  //   } else {
  //     setError("");
  //   }
  // };

  // Fetch templates list on mount
  // 1️⃣ Move this OUTSIDE useEffect so saveTemplate can call it

  // when editData changes (open editor to edit existing step)
  useEffect(() => {
    const controller = new AbortController();

    // Fetch step types on open
    if (open) {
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
      const editStepLower = (editData.step_type ?? "").toLowerCase().trim();
      const editContentTypeLower = ((editData as any).content_type ?? "").toLowerCase().trim();
      const editTypeLower = ((editData as any).type ?? "").toLowerCase().trim();

      const isWhatsapp = !!editData.whatsapp_template_id ||
        editStepLower.includes("whatsapp") ||
        editContentTypeLower.includes("whatsapp") ||
        editTypeLower.includes("whatsapp");

      const isSms = !!editData.sms_template_id ||
        editStepLower.includes("sms") ||
        editContentTypeLower.includes("sms") ||
        editTypeLower.includes("sms");

      const templateValue = isWhatsapp
        ? String(editData.whatsapp_template_id)
        : isSms
          ? String(editData.sms_template_id)
          : editData.template_id
            ? String(editData.template_id)
            : "";

      // Extract and safely parse email_settings
      let emailSettingsRaw = editData.email_settings;
      if (typeof emailSettingsRaw === "string") {
        try {
          emailSettingsRaw = JSON.parse(emailSettingsRaw);
        } catch (e) {
          console.error("❌ Failed to parse email_settings string:", e);
          emailSettingsRaw = [];
        }
      }

      setFormData((prev) => ({
        ...prev,
        ...editData,
        actionName: editData.actionName || (editData as any).action_name || "",
        fromName: editData.fromName || (editData as any).from_name || "",
        fromEmail: editData.fromEmail || (editData as any).from_email || "",
        customContent: editData.customContent || (editData as any).custom_content || editData.content || (editData as any).content || "",
        step_type: isWhatsapp ? "Send Whatsapp" : (isSms ? "Send SMS" : "Send Email"),
        template: templateValue,
        tag_id: Array.isArray(editData.tag_id)
          ? editData.tag_id.map(String)
          : [],
        email_settings: Array.isArray(emailSettingsRaw) ? emailSettingsRaw : [],
        wait_for: editData.wait_for || (editData as any).wait_for || "",
        wait_for_duration: editData.wait_for_duration || (editData as any).wait_for_duration || "",
        match_type: (editData as any).match_type || "Contains Keyword",
        trigger_keyword: (editData as any).trigger_keyword || "",
        subject: editData.subject || (editData as any).subject || "",
      }));

      // ✅ 2. Load the right templates for edit mode — called once here only
      if (isWhatsapp) {
        getApprovedWhatsappTemplates();
      } else if (!isSms) {
        fetchTemplates(); // email only
      }
      // SMS: no template fetch needed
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
        step_type: isAutomationRuleUI ? "Send Email" : "", // Default for automation rule
        step_order: (index ?? 0) + 1,
        templates: "",
        whatsapp_template_id: null,
        tag_id: [],
        sent_limit: 0,
        sms_template_id: null,
        email_settings: [],
        match_type: "Contains Keyword",
        trigger_keyword: ""
      });

      if (isAutomationRuleUI) {
        fetchTemplates();
      }

      setShowCc(null);
      setShowBcc(null);
      setErrors({});
      setTemplateData(null);
    }

    // Auto-select step type if it's an automation rule and there's a first step
    if (isAutomationRuleUI && open && !editData) {
      const firstStep = selectedTrigger?.[0]?.sequences?.[0];
      if (firstStep?.step_type) {
        setFormData(prev => ({ ...prev, step_type: firstStep.step_type }));

        // Ensure templates are fetched for the auto-selected type
        const typeL = (firstStep.step_type || "").toLowerCase().trim();
        if (typeL === "send email" || typeL === "sendemail") {
          fetchTemplates();
        } else if (typeL.includes("whatsapp")) {
          getApprovedWhatsappTemplates();
        }
      }
    }

    return () => controller.abort();
  }, [open, editData]);

  // ✅ New Effect: Sync Template Data (Subject, Preview Text, etc.)
  useEffect(() => {
    const fetchTagsData = async () => {
      try {
        setLoadingTags(true);
        const tags = await getTemplateTags();
        setTemplateTags(tags.data || tags); // handle both {data: ...} and direct
      } catch (err) {
        console.error("❌ Failed to fetch template tags:", err);
      } finally {
        setLoadingTags(false);
      }
    };
    fetchTagsData();
  }, []);

  const saveSelection = () => {
    const selection = window.getSelection();
    if (selection && selection.rangeCount > 0) {
      const range = selection.getRangeAt(0);
      if (textRef.current?.contains(range.commonAncestorContainer)) {
        lastSelection.current = range.cloneRange();
      }
    }
  };

  const insertVariable = (tag: any, field: string) => {
    const token = typeof tag === "string" ? tag : tag.value;

    if (field === "subject") {
      const input = subjectInputRef.current;
      if (input) {
        const start = input.selectionStart || 0;
        const end = input.selectionEnd || 0;
        const val = formData.subject || "";
        const newVal = val.substring(0, start) + token + val.substring(end);
        setFormData((prev) => ({ ...prev, subject: newVal }));
        // Set objective cursor position after state update (optional, but good)
      } else {
        setFormData((prev) => ({
          ...prev,
          subject: prev.subject ? prev.subject + " " + token : token
        }));
      }
    } else if (field === "customContent" && textRef.current) {
      const selection = window.getSelection();
      if (lastSelection.current) {
        selection?.removeAllRanges();
        selection?.addRange(lastSelection.current);
      }
      textRef.current.focus();
      document.execCommand("insertText", false, " " + token + " ");
      saveSelection(); // Update for next insertion
    }
    setOpenVariables(null);
  };

  const VariableSelector = ({ field }: { field: string }) => (
    <Popover open={openVariables === field} onOpenChange={(open) => {
      if (open) saveSelection();
      setOpenVariables(open ? field : null);
    }}>
      <PopoverTrigger asChild>
        <Button size="icon" variant="outline" type="button" className="flex-shrink-0 h-9 w-9">
          <Braces className="h-4 w-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[220px] p-0 z-[111112]">
        <Command>
          <div className="px-2 pt-2">
            <CommandInput placeholder="Search attributes..." />
          </div>
          <div className="max-h-56 overflow-y-auto">
            {loadingTags ? (
              <div className="p-4 text-center text-sm text-gray-500">Loading...</div>
            ) : templateTags?.grouped ? (
              Object.entries(templateTags.grouped).map(([group, tags]) => (
                <CommandGroup key={group} heading={group}>
                  {(tags as any[]).map((tag) => (
                    <CommandItem
                      key={typeof tag === "string" ? tag : tag.value}
                      onSelect={() => insertVariable(tag, field)}
                      className="cursor-pointer"
                    >
                      <span>{typeof tag === "string" ? tag : tag.label}</span>
                    </CommandItem>
                  ))}
                </CommandGroup>
              ))
            ) : (
              <div className="p-4 text-center text-sm text-gray-500">No attributes found</div>
            )}
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );

  useEffect(() => {
    const st = (formData.step_type ?? "").toLowerCase().trim();

    // 2. Handle Template Selection Logic
    if (!formData.template || formData.template === "none") {
      setTemplateData(null);
      return;
    }

    const templateId = Number(formData.template);

    // Find the template in the appropriate list
    let selected: any = null;
    if (st === "send whatsapp" || st === "sendwhatsapp" || st === "sendwhatapp") {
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
      if (st === "send email" || st === "sendemail") {
        if (formData.subject !== selected.subject) {
          setFormData(prev => ({ ...prev, subject: selected.subject }));
        }
      } else if (st === "send whatsapp" || st === "sendwhatsapp" || st === "sendwhatapp") {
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
    // When the user manually changes step_type, reset all template-related state
    if (field === "step_type") {
      setFormData((prev) => ({
        ...prev,
        step_type: value,
        template: "",
        templates: "",
        customContent: "",
        whatsapp_template_id: null,
        sms_template_id: null,
        subject: "",
      }));
      setTemplateData(null);
      setSearch("");
      setTemplates([]);
      setWhatsappTemplates([]);
      setErrors((prev) => ({ ...prev, step_type: "", template: "", templates: "" }));

      // Load templates based on new step type
      const valueLower = value.toLowerCase().trim();
      if (valueLower === "send email" || valueLower === "sendemail") {
        fetchTemplates();
      } else if (valueLower === "send whatsapp" || valueLower === "sendwhatsapp" || valueLower === "sendwhatapp") {
        getApprovedWhatsappTemplates();
      }
      // Send SMS: no templates needed
      return;
    }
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

    if (!formData.wait_for && !isAutomationRuleUI) {
      newErrors.wait_for = t("sequence.wait_unit_valid");
    }

    if (!formData.wait_for_duration && !isAutomationRuleUI) {
      newErrors.wait_for_duration = t("sequence.wait_duration_valid");
    }

    if (isAutomationRuleUI && !formData.trigger_keyword?.trim()) {
      newErrors.trigger_keyword = t("sequence.trigger_keyword_is_required");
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

    // ✅ WhatsApp requires a template (no "none" option)
    if (isWhatsAppStep && !formData.template) {
      newErrors.template = t("sequence.whatsapp_required");
    }

    // ✅ SMS has no template — no template validation needed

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

    // 1. Validation
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    setSaving(true);

    // Recompute step type inside submit to guarantee latest formData value
    const submitStepLower = (formData.step_type ?? "").toLowerCase().trim();
    const submitIsEmail = submitStepLower === "send email" || submitStepLower === "sendemail";
    const submitIsWhatsApp = submitStepLower === "send whatsapp" || submitStepLower === "sendwhatsapp" || submitStepLower === "sendwhatapp";
    const submitIsSMS = submitStepLower === "send sms" || submitStepLower === "sendsms";

    try {
      let templateIdToUse: number | null = null;

      // 1️⃣ Logic for template creation (needed for all types now)
      if (formData.template) {
        // Existing template selected
        templateIdToUse = isWhatsAppStep ? null : Number(formData.template);
      } else {
        // "None" selected → create folder + new template
        let sequenceFolder;
        try {
          const emailFoldersRes = await getEmailFolders();
          const folders = extractData<any[]>(emailFoldersRes) || [];
          sequenceFolder = folders.find(
            (f) => f?.name?.toLowerCase() === "email sequence"
          );
          if (!sequenceFolder) {
            const createdFolderRes = await createEmailFolder({ name: "email sequence" });
            sequenceFolder = extractData<any>(createdFolderRes);
          }
        } catch (err) {
          console.error("❌ Error creating/fetching email folder:", err);
          throw new Error("Failed to create or fetch email folder");
        }

        try {
          const newTemplateRes = await createEmailTemplate({
            name: formData.templates || "Sequence Template" + String(Math.ceil(Math.random() * 1000)),
            subject: formData.subject || "Sequence Template",
            html_content: formData.customContent || "",
            email_template_folder_id: String(sequenceFolder.id),
          });
          const createdTemplate = extractData<any>(newTemplateRes);
          templateIdToUse = createdTemplate.id;
        } catch (err: any) {
          console.error("❌ Error creating email template:", err);
          const apiError = err.response?.data?.errors?.name?.[0] || err.response?.data?.message || t("sequence.failed_to_create_email_template");
          setErrors((prev) => ({ ...prev, templates: apiError }));
          setSaving(false);
          return; // Stop execution to let user fix the error
        }
      }

      const finalContent = templateIdToUse && templateData
        ? templateData.html_content
        : formData.customContent;

      const fullData: FullSequenceData = {
        ...formData,
        system_type: "Automated",
        content_type: submitIsSMS ? "SMS" : submitIsWhatsApp ? "Whatsapp" : "Email",
        step_type: submitIsSMS ? "SentSMS" : submitIsWhatsApp ? "Send Whatsapp" : "Send Email",
        template_type: formData.template ? "Manage Templates" : "New Template",
        template_id: submitIsSMS ? null : templateIdToUse,
        whatsapp_template_id: submitIsWhatsApp ? (formData.template ? Number(formData.template) : null) : null,
        sms_template_id: null,
        sequences_id: formData.sequences_id ?? null,
        action_name: formData.actionName,
        from_name: submitIsEmail ? null : formData.fromName,
        from_email: submitIsEmail ? null : formData.fromEmail,
        content_tags: "{first_name}, {company_name}, {email}",
        step_order: formData.step_order ?? 1,
        id: formData.id ?? Date.now(),
        finalText: finalContent,
        customContent: formData.customContent,
        content: submitIsSMS ? (formData.customContent ?? "") : null,
        tag_id: formData.tag_id,
        sent_limit: formData.sent_limit,
        email_settings: submitIsEmail ? (formData.email_settings || []) : [],
        match_type: isAutomationRuleUI ? formData.match_type : null,
        trigger_keyword: isAutomationRuleUI ? formData.trigger_keyword : null,
        EmailSequencesStep_id: isAutomationRuleUI ? (selectedTrigger?.[0]?.sequences?.[0]?.id && selectedTrigger?.[0]?.sequences?.[0]?.id < 9999999999 ? selectedTrigger?.[0]?.sequences?.[0]?.id : null) : null,
        validated_contacts: validatedContacts,
      };

      // ✅ RESTRICTED PAYLOAD for automation rules
      if (isEmailCampaign && isAutomationRuleUI) {
        const restrictedData: FullSequenceData = {
          system_type: "Automated",
          content_type: submitIsSMS ? "SMS" : submitIsWhatsApp ? "Whatsapp" : "Email",
          template_type: formData.template ? "Manage Templates" : "New Template",
          template_id: submitIsSMS ? null : templateIdToUse,
          sequences_id: formData.sequences_id ?? null,
          action_name: formData.actionName,
          subject: formData.subject,
          step_type: submitIsSMS ? "SentSMS" : submitIsWhatsApp ? "Send Whatsapp" : "Send Email",
          EmailSequencesStep_id: fullData.EmailSequencesStep_id,
          reply: {
            type: formData.match_type,
            value: formData.trigger_keyword ? formData.trigger_keyword.split(",").map((v) => v.trim()) : [],
          },
          match_type: formData.match_type,
          trigger_keyword: formData.trigger_keyword,
          type: formData.match_type,
          value: formData.trigger_keyword ? formData.trigger_keyword.split(",").map((v) => v.trim()) : [],
          actionName: formData.actionName,
          fromName: formData.fromName,
          fromEmail: formData.fromEmail,
          from_name: formData.fromName || null,
          from_email: formData.fromEmail || null,
          templates: formData.templates,
          whatsapp_template_id: formData.whatsapp_template_id,
          tag_id: formData.tag_id,
          sms_template_id: formData.sms_template_id,
          id: formData.id ?? Date.now(),
        } as any;

        console.log("✅ Restricted Sequence payload:", restrictedData);
        if (onSave) onSave(restrictedData);
        onClose(false);
        return;
      }

      console.log("✅ Sequence payload:", fullData);
      if (onSave) onSave(fullData);
      onClose(false);


    } catch (error: any) {
      console.error("❌ Sequence save failed:", error);
    } finally {
      setSaving(false);
    }
  };

  // SMS has no template dropdown — only Email and WhatsApp use templates
  const activeTemplates = isWhatsAppStep ? whatsappTemplates : isEmailStep ? templates : [];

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
            className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white shadow-xl border-l border-gray-200
                     p-4 animate-slideIn z-[100] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex justify-between items-center mb-4 border-b pb-3">
              {/* Step Type */}
              <div>
                <Dialog.Title className="text-lg font-semibold leading-none">
                  {isAutomationRuleUI ? t("sequence.add_automation_rule") : (editData ? t("sequence.button_edit_action") : t("sequence.label_action"))}
                </Dialog.Title>
                {!isAutomationRuleUI && (
                  <Dialog.Description className="text-xs text-gray-500 mb-0 mt-2">
                    {editData ? t("sequence.action_desc_update") : t("sequence.action_desc_add")}
                  </Dialog.Description>
                )}
              </div>
              <button onClick={() => onClose(false)} className="p-1 rounded-full hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSubmit}>
              <div className="flex-1 flex gap-5 flex-col overflow-y-auto pr-2 max-h-[calc(100vh-10px)] pl-1">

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
                          stepTypes
                            .filter((st: any) => {
                              if (st.value === "no_data") return true;
                              if (isAutomationRuleUI) {
                                const firstStepType = selectedTrigger?.[0]?.sequences?.[0]?.step_type;
                                if (firstStepType) {
                                  // Map back to the display value or key used in stepTypes
                                  // assuming st.value matches backend step_type
                                  return st.value === firstStepType || st.label === firstStepType || st.key === firstStepType;
                                }
                              }
                              return true;
                            })
                            .map((st: any) => (
                              <SelectItem key={st.value ?? st.id ?? st.key} value={st.value ?? st.key ?? st.id} disabled={st.disabled}>
                                {st.label ?? st.name ?? st.value}
                              </SelectItem>
                            ))
                        ) : (
                          // Fallback to static options if API returns empty
                          <>
                            <SelectItem value="Send Email"> {t("sequence.send_email")} </SelectItem>
                            <SelectItem value="Send Whatsapp"> {t("sequence.send_whatsapp")} </SelectItem>
                            <SelectItem value="Send SMS"> {t("sequence.send_sms")} </SelectItem>
                          </>
                        )}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.step_type &&
                    <div className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4 shrink-0 mt-0.5' />
                      {errors.step_type === "Can you integrate the Email or Twilio account configuration" ? (
                        <span className="leading-relaxed">
                          {t("sequence.can_you_integrate_the_email_or_twilio_or_whatsapp_account_configuration")}{" "}
                          <span
                            className="underline cursor-pointer hover:text-red-700 font-semibold"
                            onClick={(e) => {
                              e.preventDefault();
                              const id = (identifier as string) || window.location.pathname.split("/")[1] || "";
                              navigate({ to: `/${id}/integrations` });
                            }}
                          >
                            {t("common.learn_more")}
                          </span>
                        </span>
                      ) : (
                        <span>{errors.step_type}</span>
                      )}
                    </div>
                  }
                  {rejectedContactsError && (
                    <div className='text-gray-500 mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4 shrink-0 mt-0.5' />
                      <span className="leading-relaxed">
                        {rejectedContactsError}
                        <span
                          className="underline cursor-pointer hover:text-red-700 font-semibold text-blue-500"
                          onClick={(e) => {
                            e.preventDefault();
                            const id = window.location.pathname.split("/")[1] || "";
                            navigate({ to: `/${id}/contact` });
                          }}
                        >
                          {t("common.learn_more")}
                        </span>
                      </span>
                    </div>
                  )}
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

                {isEmailStep && !isAutomationRuleUI && (
                  <div className="space-y-4">
                    <div>
                      <Label className="text-sm font-medium mb-1 flex items-center gap-2">
                        {t("software_integration.gmail_outlook.connected_accounts")}<span className="text-red-500">*</span>
                        {loadingConnectedAccounts && (
                          <span className="text-xs text-muted-foreground animate-pulse italic">
                            Loading...
                          </span>
                        )}
                      </Label>
                      <MultiSelect
                        label=""
                        options={connectedAccounts}
                        value={formData.email_settings?.map(s => String(s.email)) || []}
                        onChange={(selectedEmails) => {
                          const newSettings = selectedEmails.map(email => {
                            const existing = formData.email_settings?.find(s => s.email === email);
                            return existing || { email, limit: 1 };
                          });
                          setFormData(prev => ({ ...prev, email_settings: newSettings }));
                        }}
                        placeholder="accounts"
                        width="w-full"
                      />
                    </div>
                    {formData.email_settings && formData.email_settings.length > 0 && (
                      <div className="space-y-3 max-h-[200px] overflow-y-auto">
                        {formData.email_settings.map((setting, idx) => (
                          <div key={idx} className="flex items-center gap-3">
                            <div className="flex-1">
                              <Input
                                readOnly
                                value={setting.email}
                                className="bg-gray-50 border-gray-200"
                              />
                            </div>
                            <div className="w-24">
                              <Input
                                type="number"
                                min={1}
                                max={500}
                                step={1}
                                placeholder={t("sequence.Limitplaceholder")}
                                value={setting.limit ?? ""}
                                onChange={(e) => {
                                  const value = e.target.value;
                                  if (value === "") {
                                    const updated = [...(formData.email_settings || [])];
                                    updated[idx] = { ...updated[idx], limit: 1 };
                                    setFormData(prev => ({ ...prev, email_settings: updated }));
                                    return;
                                  }
                                  const num = Number(value);
                                  if (Number.isNaN(num)) return;
                                  if (num < 1 || num > 500) return;

                                  const updated = [...(formData.email_settings || [])];
                                  updated[idx] = { ...updated[idx], limit: num };
                                  setFormData(prev => ({ ...prev, email_settings: updated }));
                                }}
                                className={`text-center`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* Action Name */}
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {isAutomationRuleUI ? t("sequence.rule_name_label") : t("sequence.label_action_name")} <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder={isAutomationRuleUI ? t("sequence.rule_name_placeholder") : t("sequence.placeholder_action_name")}
                    value={formData.actionName}
                    onChange={(e) => handleChange("actionName", e.target.value)}
                    className={`w-full ${errors.actionName ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                  />
                  {errors.actionName && (
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {errors.actionName}
                    </p>
                  )}
                </div>

                {isAutomationRuleUI && (
                  <>
                    <div>
                      <Label className="text-sm font-medium mb-1 block">
                        {t("sequence.match_type_label")} <span className="text-red-500">*</span>
                      </Label>
                      <Select value={formData.match_type || "Contains Keyword"} onValueChange={(val) => handleChange("match_type", val)}>
                        <SelectTrigger className="w-full bg-white border border-gray-300 rounded-md px-2 py-1">
                          <SelectValue placeholder={t("sequence.match_type_placeholder")} />
                        </SelectTrigger>
                        <SelectContent className="z-[111111]">
                          <SelectGroup>
                            <SelectItem value="Contains Keyword">{t("sequence.contains_keyword")}</SelectItem>
                            <SelectItem value="Exact Match">{t("sequence.exact_match")}</SelectItem>
                            <SelectItem value="Regex Pattern">{t("sequence.regex_pattern")}</SelectItem>
                          </SelectGroup>
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-sm font-medium mb-1 block">
                        {t("sequence.trigger_keyword_label")} <span className="text-red-500">*</span>
                      </Label>
                      <Input
                        type="text"
                        placeholder={t("sequence.trigger_keyword_placeholder")}
                        value={formData.trigger_keyword || ""}
                        onChange={(e) => handleChange("trigger_keyword", e.target.value)}
                        className={`w-full ${errors.trigger_keyword ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                      />
                      {errors.trigger_keyword && (
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                          <AlertCircle className='h-4 w-4' />
                          {errors.trigger_keyword}
                        </p>
                      )}
                    </div>
                  </>
                )}

                {selectedTrigger?.[0]?.name === "Add Contact Tag" && (
                  <div>
                    {/* show this content only */}
                    <label className="text-sm font-medium mb-1 block">
                      Tags <span className="text-red-500">*</span>
                    </label>

                    <SequenceMultiSelect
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
                {!isEmailStep && (
                  <div>
                    <Label className="text-sm font-medium mb-1 block">{t("sequence.label_from_name")}</Label>
                    <Input type="text" placeholder={t("sequence.placeholder_from_name")} value={formData.fromName} onChange={(e) => handleChange("fromName", e.target.value)} className="w-full" />
                  </div>
                )}

                {/* From Email */}
                {/* {!isEmailStep && <div>
                  <Label className="text-sm font-medium mb-1 block">{t("sequence.label_from_email")}</Label>
                  <Input type="text" placeholder={t("sequence.placeholder_from_email")} value={formData.fromEmail} onChange={handleEmailChange} className={`w-full ${error ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`} />
                  {error &&
                    <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                      <AlertCircle className='h-4 w-4' />
                      {error}
                    </p>
                  }
                </div>} */}

                {/* CC / BCC toggles */}
                {isEmailStep && !isAutomationRuleUI && <div className="flex gap-2">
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
                {!isAutomationRuleUI && (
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
                )}

                {/* ─── EMAIL: Template dropdown (with "None") + conditional name/subject/editor ─── */}
                <div className="flex flex-col gap-4 w-full max-w-md">
                  {isEmailStep && (
                    <>
                      {/* Template dropdown */}
                      <div className="flex flex-col">
                        <Label className="text-sm font-medium mb-1 block">
                          {t("sequence.template")} <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          onOpenChange={(open) => {
                            if (open) {
                              setTimeout(() => {
                                document.getElementById("template-search-email")?.focus();
                              }, 20);
                            }
                          }}
                          onValueChange={(val) => handleChange("template", val === "none" ? "" : val)}
                          value={formData.template ? String(formData.template) : "none"}
                        >
                          <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.template ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                            <SelectValue placeholder={loadingTemplates ? t("sequence.loading") : t("sequence.placeholder_template")} />
                          </SelectTrigger>
                          <SelectContent position="popper" className="z-[111111] p-0 w-full" onCloseAutoFocus={(e) => e.preventDefault()}>
                            <div className="p-2 border-b bg-white sticky top-0 z-10" onMouseDown={(e) => e.stopPropagation()}>
                              <Input id="template-search-email" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="h-8" onKeyDown={(e) => e.stopPropagation()} />
                            </div>
                            <div className="max-h-[200px] overflow-y-auto">
                              <SelectGroup>
                                {/* "None" = custom message — only for email */}
                                <SelectItem value="none">{t("sequence.none")}</SelectItem>
                                {loadingTemplates && (
                                  <SelectItem value="__loading_email__" disabled>Loading templates...</SelectItem>
                                )}
                                {!loadingTemplates && filteredTemplates.map((tpl: any) => (
                                  <SelectItem key={tpl.id} value={String(tpl.id)} title={tpl.name} className="flex flex-col items-start">
                                    <span className="font-medium">{truncate(tpl.name, 40)}</span>
                                  </SelectItem>
                                ))}
                                {!loadingTemplates && filteredTemplates.length === 0 && (
                                  <SelectItem value="no-results" disabled>{t("sequence.no_result_found")}</SelectItem>
                                )}
                              </SelectGroup>
                            </div>
                          </SelectContent>
                        </Select>
                        {errors.template && (
                          <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                            <AlertCircle className="h-4 w-4" />
                            {errors.template}
                          </p>
                        )}
                      </div>

                      {/* When "None" selected: show custom template name input */}
                      {!formData.template && (
                        <div>
                          <Label className="text-sm font-medium mb-1 block">
                            {t("sequence.template_name")} <span className="text-red-500">*</span>
                          </Label>
                          <Input
                            type="text"
                            placeholder={t("sequence.placeholder_template_name")}
                            value={formData.templates || ""}
                            onChange={(e) => {
                              const value = e.target.value;
                              setFormData((prev) => ({ ...prev, templates: value }));
                              if (errors.templates && value.trim() !== "") {
                                setErrors((prev) => ({ ...prev, templates: "" }));
                              }
                            }}
                            className={`w-full bg-white ${errors.templates ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}
                          />
                          {errors.templates && (
                            <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                              <AlertCircle className="h-4 w-4" />
                              {errors.templates}
                            </p>
                          )}
                        </div>
                      )}

                      {/* Subject — always shown for email */}
                      <div>
                        <Label className="text-sm font-medium mb-1 block">{t("sequence.subject")}</Label>
                        <div className="flex gap-2 items-center">
                          <Input
                            type="text"
                            ref={subjectInputRef}
                            placeholder={t("sequence.placeholder_subject")}
                            value={formData.subject ? formData.subject : templateData?.subject ?? ""}
                            onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                            className="w-full bg-white"
                          />
                          <VariableSelector field="subject" />
                        </div>
                        {errors.subject && (
                          <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                            <AlertCircle className="h-4 w-4" />
                            {errors.subject}
                          </p>
                        )}
                      </div>

                      {/* Template preview (existing template selected) OR rich-text editor (None) */}
                      {templateData ? (
                        <div className="border rounded-md p-4 bg-gray-50">
                          <div className="group relative">
                            <div className="border rounded-md bg-white mb-3 min-h-[260px] max-h-[260px] overflow-hidden">
                              <div className="origin-top-left scale-[0.60]" style={{ width: "167%" }} dangerouslySetInnerHTML={{ __html: templateData?.html_content || templateData?.preview_text || "<p>No content available</p>" }} />
                            </div>
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 backdrop-blur-[1px] scale-90 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.4,0.0,0.2,1)] group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto">
                              <Button type="button" variant="outline" className="flex items-center gap-2 text-left bg-white hover:bg-[#F3F4F8] py-2 px-4" onClick={(e) => handleEdit(e, templateData)}>
                                <PencilLine className="w-5 h-5 text-muted-foreground" />
                                <span className="text-md text-muted-foreground font-medium">{t("sequence.button_edit")}</span>
                              </Button>
                            </div>
                          </div>
                          <div className="text-xs text-gray-600">
                            <p>{t("sequence.label_created_on")}: <span className="font-medium">{templateData?.created_at ? templateData.created_at.split("T")[0] : "N/A"}</span></p>
                            <p>{t("sequence.label_updated_on")}: <span className="font-medium">{templateData?.updated_at ?? "N/A"}</span></p>
                          </div>
                        </div>
                      ) : (
                        /* Custom message editor — shown when "None" is selected */
                        <div>
                          <Label className="text-sm font-medium mb-1 block">{t("sequence.message")}</Label>
                          <div className="flex items-center gap-2 mb-1">
                            <div className="relative z-[111111] p-0 flex-1">
                              <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
                            </div>
                            <VariableSelector field="customContent" />
                          </div>
                          {attachedFileData.length > 0 && (
                            <div className="mt-2 space-y-1">
                              {attachedFileData.map((file, index) => (
                                <div key={index} className="flex items-center justify-between bg-gray-100 px-3 py-2 rounded text-sm">
                                  <span className="truncate">{file.name}</span>
                                  <button type="button" className="text-red-500" onClick={() => setAttachedFileData((prev) => prev.filter((_, i) => i !== index))}>✕</button>
                                </div>
                              ))}
                            </div>
                          )}
                          <div
                            ref={textRef}
                            contentEditable
                            dir="ltr"
                            suppressContentEditableWarning
                            onInput={(e) => handleChange("customContent", e.currentTarget.innerHTML)}
                            onMouseUp={saveSelection}
                            onKeyUp={saveSelection}
                            onBlur={saveSelection}
                            style={{ border: "1px solid #ccc", padding: "10px", minHeight: "120px", fontSize: "14px" }}
                          />
                        </div>
                      )}
                    </>
                  )}

                  {/* ─── WHATSAPP: Approved template dropdown only — no "None", no custom editor ─── */}
                  {isWhatsAppStep && (
                    <div className="flex flex-col gap-3">
                      <div>
                        <Label className="text-sm font-medium mb-1 block">
                          {t("sequence.template")} <span className="text-red-500">*</span>
                        </Label>
                        <Select
                          onOpenChange={(open) => {
                            if (open) {
                              setTimeout(() => {
                                document.getElementById("template-search-wa")?.focus();
                              }, 20);
                            }
                          }}
                          onValueChange={(val) => handleChange("template", val)}
                          value={formData.template ? String(formData.template) : ""}
                        >
                          <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.template ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                            <SelectValue placeholder={loadingWhatsappTemplates ? "Loading WhatsApp templates..." : "Select WhatsApp template"} />
                          </SelectTrigger>
                          <SelectContent position="popper" className="z-[111111] p-0 w-full" onCloseAutoFocus={(e) => e.preventDefault()}>
                            <div className="p-2 border-b bg-white sticky top-0 z-10" onMouseDown={(e) => e.stopPropagation()}>
                              <Input id="template-search-wa" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search..." className="h-8" onKeyDown={(e) => e.stopPropagation()} />
                            </div>
                            <div className="max-h-[200px] overflow-y-auto">
                              <SelectGroup>
                                {/* No "None" option for WhatsApp — a template must be selected */}
                                {loadingWhatsappTemplates && (
                                  <SelectItem value="__loading_wa__" disabled>Loading WhatsApp templates...</SelectItem>
                                )}
                                {!loadingWhatsappTemplates && filteredTemplates.map((tpl: any) => (
                                  <SelectItem key={tpl.id} value={String(tpl.id)} title={tpl.name}>
                                    <div className="flex items-center justify-between w-full gap-2">
                                      <span className="font-medium truncate">{truncate(tpl.name, 40)}</span>
                                      {tpl.category === "UTILITY" && (
                                        <span className="bg-blue-100 text-blue-800 text-[10px] px-2 py-0.5 rounded-full uppercase whitespace-nowrap font-medium border border-blue-200">
                                          {tpl.category}
                                        </span>
                                      )}
                                    </div>
                                  </SelectItem>
                                ))}
                                {!loadingWhatsappTemplates && filteredTemplates.length === 0 && (
                                  <SelectItem value="no-results" disabled>{t("sequence.no_result_found")}</SelectItem>
                                )}
                              </SelectGroup>
                            </div>
                          </SelectContent>
                        </Select>
                        {errors.template && (
                          <p className="text-destructive mt-1 flex items-start gap-1 text-xs">
                            <AlertCircle className="h-4 w-4" />
                            {errors.template}
                          </p>
                        )}
                      </div>

                      {/* WhatsApp template preview — shown once a template is selected */}
                      {templateData && (
                        <div className="border rounded-md p-4 bg-gray-50">
                          <div className="border rounded-md bg-white mb-3 min-h-[260px] max-h-[260px] overflow-hidden">
                            <div className="origin-top-left scale-[0.60]" style={{ width: "167%" }} dangerouslySetInnerHTML={{ __html: templateData?.html_content || templateData?.preview_text || "<p>No content available</p>" }} />
                          </div>
                          <div className="text-xs text-gray-600">
                            <p>{t("sequence.label_created_on")}: <span className="font-medium">{templateData?.created_at ? templateData.created_at.split("T")[0] : "N/A"}</span></p>
                            <p>{t("sequence.label_updated_on")}: <span className="font-medium">{templateData?.updated_at ?? "N/A"}</span></p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* ─── SMS: No template dropdown — plain message editor only ─── */}
                  {isSMSStep && (
                    <div>
                      <Label className="text-sm font-medium mb-1 block">{t("sequence.message")}</Label>
                      <div className="flex items-center gap-2 mb-1">
                        <div className="relative z-[111111] p-0 flex-1">
                          <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
                        </div>
                        <VariableSelector field="customContent" />
                      </div>
                      {attachedFileData.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {attachedFileData.map((file, index) => (
                            <div key={index} className="flex items-center justify-between bg-gray-100 px-3 py-2 rounded text-sm">
                              <span className="truncate">{file.name}</span>
                              <button type="button" className="text-red-500" onClick={() => setAttachedFileData((prev) => prev.filter((_, i) => i !== index))}>✕</button>
                            </div>
                          ))}
                        </div>
                      )}
                      <div
                        ref={textRef}
                        contentEditable
                        dir="ltr"
                        suppressContentEditableWarning
                        onInput={(e) => handleChange("customContent", e.currentTarget.innerHTML)}
                        onMouseUp={saveSelection}
                        onKeyUp={saveSelection}
                        onBlur={saveSelection}
                        style={{ border: "1px solid #ccc", padding: "10px", minHeight: "120px", fontSize: "14px" }}
                      />
                    </div>
                  )}
                </div>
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