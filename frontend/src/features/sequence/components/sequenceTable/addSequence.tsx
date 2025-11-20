// src/components/AddSequence.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { X, PencilLine } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useRef, useState } from "react";
import { TextEditorToolbar } from "@/components/commonTextEditorToolbar/RichTextEditor";
import { getEmailTemplates, getTempletById } from "@/api/sequenceApi";

export interface SequenceFormData {
  system_type?: string;
  content_type?: string;
  template_type?: string;
  template_id?: number | null;
  sequences_id?: number | null;
  actionName: string;
  fromName: string;
  fromEmail: string;
  cc?: string;
  bcc?: string;
  subject: string;
  content_tags?: string;
  step_type?: string;
  wait_for?: string;
  wait_for_duration?: string;
  execution_time?: string;
  template?: string;
  customContent?: string;
  step_order?: number;
  finalText?: string;
  id?: number;
  templates: string;

}

interface EmailTemplate {
  id: number;
  name: string;
  subject: string;
  html_content: string;
  email_template_folder_id: number;
  created_at?: string;
  updated_at?: string;
  emailTemplateFolder?: {
    id: number;
    name: string;
  };
  updated_by?: {
    id: number;
    first_name: string;
  };
}

export interface FullSequenceData extends SequenceFormData {
  action_name: string;
  from_name: string;
  from_email: string;
}

interface AddSequenceProps {
  open: boolean;
  onClose: (open: boolean) => void;
  onSave?: (data: FullSequenceData) => void;
  editData?: Partial<SequenceFormData> | null;
  index?: number;
}

export default function AddSequence({
  open,
  onClose,
  onSave,
  editData,
  index,
}: AddSequenceProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const textRef = useRef<HTMLDivElement | null>(null);
  const [, setAttachedFileData] = useState<unknown[]>([]);
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [loadingTemplates, setLoadingTemplates] = useState<boolean>(true);
  const [showCc, setShowCc] = useState<boolean | null>(null);
  const [showBcc, setShowBcc] = useState<boolean | null>(null);
  const [templateData, setTemplateData] = useState<EmailTemplate | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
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
  });



  // ❌ Disallowed special characters
  const forbiddenChars = /[!#$%^&*()+={}[\]:;"'<>,?\/\\|]/g;

  // ✅ Email pattern for validation
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  const handleEmailChange = (e: any) => {
    let value = e.target.value;

    // Step 1: Remove forbidden characters while typing
    if (forbiddenChars.test(value)) {
      value = value.replace(forbiddenChars, "");
    }

    // Step 2: Update parent state
    handleChange("fromEmail", value);

    // Step 3: Live validation
    if (value && !emailPattern.test(value)) {
      setError("Please enter a valid email address.");
    } else {
      setError("");
    }
  };

  // Fetch templates on mount
  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const templatesList = await getEmailTemplates();
        setTemplates(templatesList);
      } catch (error) {
        console.error("❌ Error fetching templates:", error);
      } finally {
        setLoadingTemplates(false);
      }
    };
    fetchTemplates();
  }, []);

  // Handle editData changes
  useEffect(() => {
    console.log("🧩 AddSequence useEffect triggered", { editData, open, index });

    const fetchTemplate = async (templateId: number) => {
      try {
        const data = await getTempletById(templateId);
        console.log("🧩 Fetched template data:", data);
        if (data) {
          setTemplateData(data);
          setFormData((prev) => ({ ...prev, subject: data.subject }));
        }
      } catch (err) {
        console.error("❌ Error fetching template by ID:", err);
        setTemplateData(null);
      }
    };

    if (editData && open) {
      console.log("🧩 Editing sequence data:", editData);
      setFormData((prev) => ({
        ...prev,
        ...editData,
        template: editData.template_id ? String(editData.template_id) : "",
      }));

      if (editData.template_id) {
        fetchTemplate(editData.template_id);
      } else {
        setTemplateData(null);
      }
    } else if (!editData && open) {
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
      });
      setShowCc(null);
      setShowBcc(null);
      setErrors({});
      setTemplateData(null);
    }
  }, [editData, open, index]);

  const handleEmailListChange = (
    key: "cc" | "bcc",
    value: string
  ) => {
    // Step 1: Remove forbidden characters (except comma & space)
    if (forbiddenChars.test(value)) {
      value = value.replace(forbiddenChars, "");
    }

    // Step 2: Update the field value
    handleChange(key, value);

    // Step 3: Split by comma and trim
    const emails = value
      .split(",")
      .map((email) => email.trim())
      .filter((email) => email.length > 0);

    // Step 4: Validate all emails
    const invalidEmails = emails.filter((email) => !emailPattern.test(email));

    if (invalidEmails.length > 0) {
      setErrors((prev: any) => ({
        ...prev,
        [key]: `Invalid email`,
      }));
    } else {
      setErrors((prev: any) => ({ ...prev, [key]: "" }));
    }
  };

  // Handle input / dropdown changes
  const handleChange = async (field: keyof SequenceFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: "" }));

    if (field === "template") {
      if (value && value !== "none") {
        const templateId = Number(value);
        const selected = templates.find((tpl) => tpl.id === templateId);

        if (selected) {
          setTemplateData(selected);
          setFormData((prev) => ({ ...prev, subject: selected.subject }));
        }

        // Fetch template from API as fallback
        try {
          const data = await getTempletById(templateId);
          if (data) {
            setTemplateData(data);
            setFormData((prev) => ({ ...prev, subject: data.subject }));
          }
        } catch (err) {
          console.error("❌ Error fetching template:", err);
          setTemplateData(null);
        }
      } else {
        setTemplateData(null);
        setFormData((prev) => ({ ...prev, subject: "" }));
      }
    }
  };

  // Validation
  const validate = () => {
    const newErrors: Record<string, string> = {};
    if (!formData.actionName.trim())
      newErrors.actionName = "Action name is required";
    // if (!formData.subject.trim()) newErrors.subject = "Subject is required";
    if (!formData.wait_for) newErrors.wait_for = "Wait unit is required";
    if (!formData.wait_for_duration)
      newErrors.wait_for_duration = "Wait Duration is required";
    if (!formData.step_type)
      newErrors.step_type = "Step Type is required";
    if (!formData.template)
      newErrors.template = "template is required";


    return newErrors;
  };

  // Submit
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = validate();
    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const finalContent =
      formData.template && formData.template !== "none"
        ? templateData?.html_content || ""
        : formData.customContent;

    const fullData: FullSequenceData = {
      ...formData,
      system_type: "Automated",
      step_order: formData.step_order ?? 1,
      content_type: "Email",
      template_type: formData.template ? "Manage Templates" : "New from Existing",
      template_id: formData.template ? Number(formData.template) : null,
      sequences_id: formData.sequences_id ?? null,
      action_name: formData.actionName,
      from_name: formData.fromName,
      from_email: formData.fromEmail,
      content_tags: "{first_name}, {company_name}, {email}",
      id: formData.id ?? Date.now(),
      finalText: finalContent,
      customContent: formData.customContent,
    };

    console.log("🧩 Full Submitted Email Drawer Object:", fullData);
    if (onSave) onSave(fullData);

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
      step_order: (formData.step_order ?? 0) + 1,
      templates: "",

    });
    setTemplateData(null);
    onClose(false);
  };

  const filteredTemplates = templates.filter((tpl) =>
    tpl.name?.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />
        <Dialog.Content
          className="fixed top-0 right-0 h-full w-[400px] bg-white shadow-xl border-l border-gray-200 
                     p-4 animate-slideIn z-[100000] overflow-y-auto"
        >
          {/* Header */}
          <div className="flex justify-between items-center mb-4 border-b pb-3">
            <div>
              <Dialog.Title className="text-lg font-semibold leading-none">
                {editData ? "Edit Action" : "Action"}
              </Dialog.Title>
              <Dialog.Description className="text-xs text-gray-500 mb-0 mt-2">
                {editData
                  ? "Modify the existing option for this step"
                  : "pick an option for this step"}
              </Dialog.Description>
            </div>
            <button
              onClick={() => onClose(false)}
              className="p-1 rounded-full hover:bg-gray-100"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit}>
            <div className="flex-1 flex gap-5 flex-col overflow-y-auto pr-2 max-h-[calc(100vh-170px)]">
              {/* Action Name */}
              <div>
                <Label className="text-sm font-medium mb-1 block">
                  Action Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  type="text"
                  placeholder="Action Name"
                  value={formData.actionName}
                  onChange={(e) => handleChange("actionName", e.target.value)}
                  className="w-full"
                />
                {errors.actionName && (
                  <p className="text-red-500 text-xs mt-1">{errors.actionName}</p>
                )}
              </div>

              {/* From Name */}
              <div>
                <Label className="text-sm font-medium mb-1 block">From Name</Label>
                <Input
                  type="text"
                  placeholder="From Name"
                  value={formData.fromName}
                  onChange={(e) => handleChange("fromName", e.target.value)}
                  className="w-full"
                />
              </div>

              {/* From Email */}
              <div>
                <Label className="text-sm font-medium mb-1 block">From Email</Label>
                <Input
                  type="text"
                  placeholder="From Email"
                  value={formData.fromEmail}
                  onChange={handleEmailChange}
                  className={`w-full ${error ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                />

                {error && <p className="text-red-500 text-xs mt-1">{error}</p>}
              </div>

              {/* CC / BCC */}
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCc((prev) => !prev)}

                  className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showCc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"
                    }`}
                >
                  Cc
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowBcc((prev) => !prev)}
                  className={`border-gray-300 text-gray-700 hover:bg-gray-100 ${showBcc ? "bg-gray-200 border-blue-500 text-blue-600" : "bg-white"
                    }`}
                >
                  Bcc
                </Button>
              </div>
              {showCc && (
                <div className="transition-all">
                  <Label className="text-sm font-medium mb-1 block">Cc</Label>
                  <Input
                    type="text"
                    placeholder="Enter Cc emails (comma separated)"
                    value={formData.cc}
                    onChange={(e) => handleEmailListChange("cc", e.target.value)}
                    className={`w-full ${errors.cc ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {errors.cc && <p className="text-red-500 text-xs mt-1">{errors.cc}</p>}
                </div>
              )}

              {showBcc && (
                <div className="transition-all">
                  <Label className="text-sm font-medium mb-1 block">Bcc</Label>
                  <Input
                    type="text"
                    placeholder="Enter Bcc emails (comma separated)"
                    value={formData.bcc}
                    onChange={(e) => handleEmailListChange("bcc", e.target.value)}
                    className={`w-full ${errors.bcc ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                  />
                  {errors.bcc && <p className="text-red-500 text-xs mt-1">{errors.bcc}</p>}
                </div>
              )}


              {/* Step Type */}
              <div>
                <Label className="text-sm font-medium mb-1 block">
                  Step Type <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.step_type || ""}
                  onValueChange={(val) => handleChange("step_type", val)}
                >
                  <SelectTrigger className="w-full bg-white">
                    <SelectValue placeholder="Select Step Type" />
                  </SelectTrigger>
                  <SelectContent className="z-111111">
                    <SelectGroup>
                      <SelectItem value="Send Email">Send Email</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>


                {errors.step_type && (
                  <p className="text-red-500 text-xs mt-1">{errors.step_type}</p>
                )}
              </div>

              {/* Wait For & Duration */}
              <div className="flex flex-col gap-4 w-full max-w-md">
                <div className="flex flex-col">
                  <Label className="text-sm font-medium mb-1 block">
                    Wait for <span className="text-red-500">*</span>
                  </Label>
                  <Select
                    value={formData.wait_for || ""}
                    onValueChange={(val) => handleChange("wait_for", val)}
                  >
                    <SelectTrigger className="w-full shadow-none text-black border hover:bg-gray-200 focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-md px-2 py-1">
                      <SelectValue placeholder="Select wait unit" />
                    </SelectTrigger>
                    <SelectContent className="z-[111111]">
                      <SelectGroup>
                        <SelectItem value="Minutes">Minutes</SelectItem>
                        <SelectItem value="Hours">Hours</SelectItem>
                        <SelectItem value="Days">Days</SelectItem>
                        {/* <SelectItem value="Scheduled Days">Scheduled Days</SelectItem> */}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {errors.wait_for && (
                    <p className="text-red-500 text-xs mt-1">{errors.wait_for}</p>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    Wait Duration <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    type="text"
                    placeholder="Enter wait duration"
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
                    className="w-full"
                  />
                  {errors.wait_for_duration && (
                    <p className="text-red-500 text-xs mt-1">{errors.wait_for_duration}</p>
                  )}
                </div>
                {/* Execution Time (conditional) */}
                {/* Execution Time */}
                {(formData.wait_for === "Days" || formData.wait_for === "Scheduled Days") && (
                  <div className="flex flex-col">
                    <label className="text-sm font-medium mb-1">
                      Execution time
                    </label>
                    <Select
                      value={formData.execution_time || ""}
                      onValueChange={(val) => handleChange("execution_time", val)}
                    >
                      <SelectTrigger className="w-full shadow-none text-black border hover:bg-gray-200 
        focus:ring-2 focus:ring-blue-500 focus:outline-none rounded-md px-2 py-1">
                        <SelectValue placeholder="Select time" />
                      </SelectTrigger>

                      <SelectContent className="z-[111111] max-h-[200px] overflow-y-auto">
                        <SelectGroup>
                          {Array.from({ length: 96 }).map((_, i) => {
                            const totalMinutes = i * 15;
                            const hours = Math.floor(totalMinutes / 60);
                            const minutes = totalMinutes % 60;
                            const time = `${hours.toString().padStart(2, "0")}:${minutes
                              .toString()
                              .padStart(2, "0")}`;
                            return (
                              <SelectItem key={time} value={time}>
                                {time}
                              </SelectItem>
                            );
                          })}
                        </SelectGroup>
                      </SelectContent>
                    </Select>

                    {errors.execution_time && (
                      <p className="text-red-500 text-xs mt-1">{errors.execution_time}</p>
                    )}
                  </div>
                )}

              </div>


              {/* Template Selection */}
              <div className="flex flex-col">
                <Label className="text-sm font-medium mb-1 block">
                  Templates<span className="text-red-500">*</span>
                </Label>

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
                  <SelectTrigger className="w-full bg-white">
                    <SelectValue placeholder={loadingTemplates ? "Loading..." : "Select Template"} />
                  </SelectTrigger>

                  <SelectContent
                    position="popper"                // ⭐ FIXED
                    className="z-[111111] p-0"
                    onCloseAutoFocus={(e) => e.preventDefault()}
                  >
                    {/* Search Bar */}
                    <div
                      className="p-2 border-b bg-white sticky top-0 z-10"
                      onMouseDown={(e) => e.stopPropagation()}
                    >
                      <Input
                        id="template-search"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search..."
                        className="h-8"
                        onKeyDown={(e) => e.stopPropagation()}
                        // onKeyDownCapture={(e) => e.stopPropagation()}  // ⭐ important
                      />
                    </div>

                    {/* Scrollable List Only */}
                    <div className="max-h-[100px] overflow-y-auto">
                      <SelectGroup>
                        {!loadingTemplates &&
                          filteredTemplates.map((tpl) => (
                            <SelectItem key={tpl.id} value={String(tpl.id)}>
                              {tpl.name}
                            </SelectItem>
                          ))}
                        <SelectItem value="none">None</SelectItem>
                        {!loadingTemplates && filteredTemplates.length === 0 && (
                          <SelectItem value="no-results" disabled>
                            No results found
                          </SelectItem>
                        )}
                      </SelectGroup>
                    </div>
                  </SelectContent>
                </Select>

                {errors.template && (
                  <p className="text-red-500 text-xs mt-1">{errors.template}</p>
                )}
              </div>


              {/* Subject */}
              {/* <div>
                <Label className="text-sm font-medium mb-1 block">
                  Subject
                </Label>
                <Input
                  type="text"
                  placeholder="Subject"
                  value={formData.subject}
                  // readOnly
                  className="w-full bg-gray-100 "
                />
                {errors.subject && (
                  <p className="text-red-500 text-xs mt-1">{errors.subject}</p>
                )}
              </div> */}

              <div>
                <Label className="text-sm font-medium mb-1 block">
                  Subject
                </Label>
                <Input
                  type="text"
                  placeholder="Subject"
                  value={formData.subject?formData.subject: templateData?.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  className="w-full bg-white"
                />
                {errors.subject && (
                  <p className="text-red-500 text-xs mt-1">{errors.subject}</p>
                )}
              </div>

              {/* Template Preview / Custom Content */}
              {formData.template && templateData ? (
                <div className="border rounded-md p-4 bg-gray-50">
                  <div className="group relative">
                    <div className="border rounded-md bg-white mb-3 min-h-[260px] max-h-[260px] overflow-hidden">
                      <div
                        className="origin-top-left scale-[0.60]"
                        style={{ width: "167%" }}
                        dangerouslySetInnerHTML={{
                          __html: templateData?.html_content || "<p>No content available</p>",
                        }}
                      />
                    </div>
                    <div 
                      className="
                        absolute inset-0 flex items-center justify-center
                        opacity-0 backdrop-blur-[1px] scale-90 pointer-events-none
                        transition-all duration-500 ease-[cubic-bezier(0.4,0.0,0.2,1)]
                        group-hover:opacity-100 group-hover:scale-100 group-hover:pointer-events-auto
                      ">
                      <Button
                        variant="outline"
                        className="flex items-center gap-2 text-left bg-white hover:bg-[#F3F4F8] py-2 px-4"
                        // onClick={() => {
                        //   if (formData.template) {
                        //     //setEditTemplateId(Number(formData.template)); 
                        //     // setOpenEditTemplate(true);
                        //   }
                        // }}
                      >
                        <PencilLine className="w-5 h-5 text-muted-foreground" />
                        <span className="text-md text-muted-foreground font-medium">Edit</span>
                      </Button>
                    </div>
                  </div>
                  <div className="text-xs text-gray-600">
                     <p>
                        Created On:{" "}
                        <span className="font-medium">
                          {templateData?.updated_by?.first_name
                            ? templateData?.updated_by?.first_name
                            : "N/A"}
                        </span>
                      </p>
                      <p>
                        Updated On:{" "}
                        <span className="font-medium">
                          {templateData?.updated_at
                            ? templateData.updated_at
                            : "N/A"}
                        </span>
                      </p>
                  </div>
                </div>
              ) : (
                <div>
                  <Label className="text-sm font-medium mb-1 block">Message</Label>
                  <TextEditorToolbar targetRef={textRef} setFile={setAttachedFileData} />
                  <div
                    ref={textRef}
                    contentEditable
                    dir="ltr"
                    suppressContentEditableWarning
                    onInput={(e) => handleChange("customContent", e.currentTarget.innerHTML)}
                    style={{
                      border: "1px solid #ccc",
                      padding: "10px",
                      minHeight: "120px",
                      fontSize: "14px"
                    }}
                  />
                </div>
              )}

            </div>

            {/* Footer */}
            <div className="flex justify-end pt-4 border-t mt-3">
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => onClose(false)}>
                  Cancel
                </Button>
                <Button type="submit" className="bg-blue-600 text-white hover:bg-blue-700">
                  {editData ? "Update Action" : "Save Action"}
                </Button>
              </div>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
