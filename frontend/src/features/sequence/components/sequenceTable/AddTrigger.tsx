// src/components/AddTrigger.tsx
import * as Dialog from "@radix-ui/react-dialog";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { AlertCircle, X, Loader2, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next"
import { formatPhoneNumber } from '@/utils/numberFormat';

import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { useState, useEffect } from "react";
import axios from "axios";
import { getTrigarModule, getTrigarByModule } from "@/api/emailApi";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { ContactMultiSearch } from "@/components/searchable-dropdowns/contact-search";

import { getPipelines, getOpportunityStages } from "@/api/Opportunity";
import { cn } from "@/lib/utils";
import { useFileUpload } from "@/features/upload/hooks/useContactUpload";
import { CSVUploadFlow } from "./CSVUploadFlow";
import { ApiResponse } from "./FieldMappingStep";
import { toast } from "@/lib/toast-utils";
import { createContact, deleteContacts, getContactById } from "@/api/contact";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import { countryPhoneRules } from "@/features/employees/add/phoneRules";
import { Input } from "@/components/ui/input";

interface AddTriggerProps {
    open: boolean;
    onClose: (open: boolean) => void;
    onSave: (trigger: { trigger_model: string, name: string, audience?: any }) => void;
    existingTrigger?: { trigger_model: string, name: string, audience?: any, sequences?: any[] } | null;
}

export default function AddTrigger({
    open,
    onClose,
    onSave,
    existingTrigger,
}: AddTriggerProps) {

    const [selectedModule, setSelectedModule] = useState<string>("");
    const [selectedTrigger, setSelectedTrigger] = useState<string>("");

    const [error, setError] = useState<string>("");

    // MODULE LIST
    const [modules, setModules] = useState<string[]>([]);
    const [loadingModules, setLoadingModules] = useState<boolean>(false);
    const [kayModules, setKayModules] = useState<string[]>([]);

    // TRIGGERS LIST BASED ON SELECTED MODULE
    const [triggers, setTriggers] = useState<string[]>([]);
    const [loadingTriggers, setLoadingTriggers] = useState<boolean>(false);
    const { t, i18n } = useTranslation();
    const [errors, setErrors] = useState({
        module: "",
        trigger: ""
    });

    // NEW STATES FOR AUDIENCE MODAL
    const [showAudienceModal, setShowAudienceModal] = useState(false);
    const [audienceSource, setAudienceSource] = useState<string>("crm_contacts");
    const [showConfirmDialog, setShowConfirmDialog] = useState(false);
    const [showModuleChangeAlert, setShowModuleChangeAlert] = useState(false);
    const [isSubmitted, setIsSubmitted] = useState(false);
    const [showManualEntryCloseAlert, setShowManualEntryCloseAlert] = useState(false);
    // 'back' = navigate back to trigger drawer, 'close' = close everything
    const [manualCloseIntent, setManualCloseIntent] = useState<'back' | 'close'>('close');

    // For CRM Contacts
    const [selectedContacts, setSelectedContacts] = useState<any[]>([]);

    // For Pipeline Opportunities
    const [pipelines, setPipelines] = useState<any[]>([]);
    const [selectedPipeline, setSelectedPipeline] = useState<string>("");
    const [stages, setStages] = useState<any[]>([]);
    const [selectedStage, setSelectedStage] = useState<string>("");
    const [loadingAudienceData, setLoadingAudienceData] = useState(false);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [fileError, setFileError] = useState<string>("");
    const [isMappingMode, setIsMappingMode] = useState(false);
    const [mappingResponse, setMappingResponse] = useState<ApiResponse | null>(null);
    const [csvImportedContacts, setCsvImportedContacts] = useState<any[]>([]);
    const [csvImportedIds, setCsvImportedIds] = useState<number[]>([]);
    const [currentMappings, setCurrentMappings] = useState<Record<string, string>>({});
    const { uploadFileAsync, isUploading } = useFileUpload();

    // MANUAL ENTRY STATES
    const [manualContact, setManualContact] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: ""
    });
    const [manualErrors, setManualErrors] = useState({
        firstName: "",
        lastName: "",
        email: "",
        phone: ""
    });
    const [manualPhoneData, setManualPhoneData] = useState<any>(null);
    const [isAddingManual, setIsAddingManual] = useState(false);
    const [manuallyAddedContacts, setManuallyAddedContacts] = useState<any[]>([]);
    const [audienceErrors, setAudienceErrors] = useState({
        contacts: "",
        pipeline: "",
        stage: "",
        file: ""
    });


    // Load workflow modules on open
    useEffect(() => {
        if (open) {
            // We only fetch modules once per open if not already loaded
            if (modules.length === 0) {
                fetchModules();
            }

            setError("");
            setErrors({ module: "", trigger: "" });

            if (existingTrigger) {
                setSelectedModule(existingTrigger.trigger_model);
                setSelectedTrigger(existingTrigger.name);
                setIsSubmitted(true);

                // Initialize Audience states
                if (existingTrigger.audience) {
                    const aud = existingTrigger.audience;
                    setAudienceSource(aud.source || "crm_contacts");

                    if (aud.source === "crm_contacts" && aud.contacts) {
                        setSelectedContacts(aud.contacts.map((id: any) => ({ id })));
                    } else if (aud.source === "pipelines") {
                        setSelectedPipeline(String(aud.pipeline_id || ""));
                        setSelectedStage(String(aud.opportunity_stage_id || "all"));
                    } else if (aud.source === "csv" && aud.contacts) {
                        const ids = aud.contacts.map((id: any) => Number(id));
                        setCsvImportedIds(ids);

                        // Populate mapping response for UI display (file name, etc.)
                        if (aud.upload_id) {
                            setMappingResponse({
                                upload_id: aud.upload_id,
                                file_name: aud.file_name || (typeof aud.file === 'object' ? aud.file?.name : aud.file) || "Imported CSV",
                                type: "edit",
                                static_mapping: {},
                                file_mapping: []
                            } as ApiResponse);
                        }

                        const fetchCSVContacts = async (contactIds: number[]) => {
                            if (contactIds.length === 0) return;
                            try {
                                setLoadingAudienceData(true);
                                // Use allSettled so a single bad ID doesn't blank the whole list
                                const results = await Promise.allSettled(
                                    contactIds.slice(0, 100).map(id => getContactById(id))
                                );
                                const validContacts = results
                                    .filter(r => r.status === 'fulfilled' && r.value)
                                    .map(r => (r as PromiseFulfilledResult<any>).value);
                                if (validContacts.length > 0) {
                                    setCsvImportedContacts(validContacts);
                                }
                            } catch (error) {
                                console.error("Failed to fetch CSV contacts", error);
                            } finally {
                                setLoadingAudienceData(false);
                            }
                        };
                        fetchCSVContacts(ids);
                    } else if (aud.source === "manual" && aud.contacts) {
                        // Fetch full contact details for manual entries
                        const fetchManualContacts = async (ids: any[]) => {
                            if (ids.length === 0) return;
                            try {
                                setLoadingAudienceData(true);
                                const contacts = await Promise.all(
                                    ids.map(id => getContactById(Number(id)))
                                );
                                const validContacts = contacts.filter(c => !!c);
                                setManuallyAddedContacts(validContacts);
                                setSelectedContacts(validContacts);
                            } catch (error) {
                                console.error("Failed to fetch manual contacts", error);
                            } finally {
                                setLoadingAudienceData(false);
                            }
                        };
                        fetchManualContacts(aud.contacts);
                    }
                }
            } else {
                setSelectedModule("");
                setSelectedTrigger("");
                setIsSubmitted(false);
                resetAudienceStates();
            }
        }
    }, [open, existingTrigger]);


    const fetchModules = async () => {
        try {
            setLoadingModules(true);
            const response = await getTrigarModule(i18n.language);
            setModules(response.data || []);
            setKayModules(response.key || []);
        } catch (error) {
            console.error("Failed to load modules", error);
        } finally {
            setLoadingModules(false);
        }
    };

    // Load triggers when a module is selected
    useEffect(() => {
        if (selectedModule) {
            fetchTriggers(selectedModule);
        }
    }, [selectedModule, i18n.language]);

    const fetchTriggers = async (module: string) => {
        try {
            setLoadingTriggers(true);
            const response = await getTrigarByModule(module, i18n.language);
            setTriggers(response || []);
            return response;
        } catch (err) {
            console.error("Failed to fetch triggers", err);
        } finally {
            setLoadingTriggers(false);
        }
    };

    const fetchAudienceData = async () => {
        try {
            setLoadingAudienceData(true);
            const [pipelinesRes] = await Promise.all([
                getPipelines({}, i18n.language)
            ]);

            setPipelines(pipelinesRes || []);
        } catch (error) {
            console.error("Failed to fetch audience data", error);
        } finally {
            setLoadingAudienceData(false);
        }
    };

    const fetchStages = async (pipelineId: string) => {
        if (!pipelineId) return;
        try {
            const stagesRes = await getOpportunityStages(Number(pipelineId), "all", i18n.language);
            setStages(stagesRes || []);
        } catch (error) {
            console.error("Failed to fetch stages", error);
        }
    };

    useEffect(() => {
        if (showAudienceModal) {
            fetchAudienceData();
        }
    }, [showAudienceModal]);

    useEffect(() => {
        if (selectedPipeline) {
            fetchStages(selectedPipeline);
            // Only clear stage if we are NOT in edit mode with a pre-selected stage
            if (!existingTrigger?.audience?.opportunity_stage_id || selectedPipeline !== String(existingTrigger.audience.pipeline_id)) {
                setSelectedStage("");
            }
        }
    }, [selectedPipeline]);

    const resetAudienceStates = () => {
        setAudienceSource("crm_contacts");
        setSelectedContacts([]);
        setSelectedPipeline("");
        setSelectedStage("all");
        setSelectedFile(null);
        setFileError("");
        setIsMappingMode(false);
        setMappingResponse(null);
        setCurrentMappings({});
        setCsvImportedContacts([]);
        setCsvImportedIds([]);
        setManuallyAddedContacts([]);
        setAudienceErrors({ contacts: "", pipeline: "", stage: "", file: "" });
    };

    const handleContactMappingClick = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!selectedFile) return;

        try {
            const res = await uploadFileAsync(selectedFile);
            if (res.success && res.data) {
                setMappingResponse({
                    ...res.data,
                    upload_id: res.upload_id,
                    file_name: selectedFile.name,
                    type: "create" // default type
                });
                setIsMappingMode(true);
            }
        } catch (err) {
            console.error("Upload failed", err);
            setFileError("Failed to process file for mapping.");
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        setFileError("");
        if (file) {
            // Validation: 24MB max size
            const maxSizeBytes = 24 * 1024 * 1024;
            if (file.size > maxSizeBytes) {
                setFileError("File size exceeds 24MB limit.");
                setSelectedFile(null);
                return;
            }

            // Validation: CSV type only
            if (!file.name.endsWith(".csv")) {
                setFileError("Only .CSV files are allowed.");
                setSelectedFile(null);
                return;
            }

            setSelectedFile(file);
            setAudienceErrors(prev => ({ ...prev, file: "" }));
            setMappingResponse(null);
            setIsMappingMode(false);
            setCurrentMappings({});
        }
    };

    const downloadSampleCSV = () => {
        const csvContent = "First Name,Last Name,Email,Phone\nJohn,Doe,john@example.com,+911234567890";
        const blob = new Blob([csvContent], { type: "text/csv" });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "sample_contacts.csv";
        a.click();
        window.URL.revokeObjectURL(url);
    };

    const validateManualField = (name: string, value: string) => {
        let error = "";
        const lettersOnly = /^[a-zA-Z]+$/;

        if (name === "firstName") {
            if (!value?.trim()) {
                error = "First name is required";
            } else if (!lettersOnly.test(value.trim())) {
                error = "Only letters allowed, no special chars/numbers";
            } else if (value.length > 255) {
                error = "Maximum length 255";
            }
        } else if (name === "lastName") {
            if (value?.trim()) {
                if (!lettersOnly.test(value.trim())) {
                    error = "Only letters allowed, no special chars/numbers";
                } else if (value.length > 255) {
                    error = "Maximum length 255";
                }
            }
        } else if (name === "email") {
            if (value?.trim()) {
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
                    error = "Invalid email format";
                }
            }
        } else if (name === "phone") {
            if (value?.trim()) {
                if (manualPhoneData) {
                    const country = manualPhoneData.countryCode?.toUpperCase();
                    const rules = countryPhoneRules[country];
                    if (rules) {
                        const dialCodeLen = manualPhoneData.dialCode?.length || 0;
                        const numberPartLen = value.length - dialCodeLen;
                        if (Array.isArray(rules)) {
                            if (!rules.includes(numberPartLen)) {
                                //error = `Phone must be ${rules.join(" or ")} digits`;
                                error = `Please enter a valid phone no`;
                            }
                        } else if (numberPartLen !== rules) {
                            //error = `Phone must be ${rules} digits`;
                            error = `Please enter a valid phone no`;
                        }
                    }
                }
            }
        }
        setManualErrors(prev => ({ ...prev, [name]: error }));
        return error === "";
    };

    const handleEmailBlur = async () => {
        const val = manualContact.email?.trim();
        const isValidFormat = validateManualField("email", val);
        if (!isValidFormat || !val) return;

        try {
            const res = await axios.get('/contacts_list', {
                params: { email: val }
            });
            const contacts = res.data?.data || [];
            const isExactMatch = contacts.some((c: any) => c.email?.toLowerCase() === val.toLowerCase());

            if (isExactMatch) {
                setManualErrors(prev => ({ ...prev, email: "The email has already been taken" }));
            }
        } catch (error: any) {
            console.error('Email check failed', error);
        }
    };

    const validateManualInputs = () => {
        const isFnValid = validateManualField("firstName", manualContact.firstName);
        const isLnValid = validateManualField("lastName", manualContact.lastName);
        const isEmValid = validateManualField("email", manualContact.email);
        const isPhValid = validateManualField("phone", manualContact.phone);

        // Cross-field validation: Either email or phone required
        const emailVal = manualContact.email?.trim();
        const phoneVal = manualContact.phone?.trim();
        const dialCodeDigits = manualPhoneData?.dialCode?.replace(/\D/g, '') || '';
        const phoneDigitsOnly = phoneVal?.replace(/\D/g, '') || '';
        const phoneActuallyFilled = phoneDigitsOnly.length > dialCodeDigits.length;

        if (!emailVal && !phoneActuallyFilled) {
            setManualErrors(prev => ({
                ...prev,
                email: "Either Email or Phone is required",
                phone: "Either Email or Phone is required"
            }));
            return false;
        }

        return (isFnValid && isLnValid && (isEmValid || !emailVal) && (isPhValid || !phoneActuallyFilled));
    };

    const handleManualAdd = async () => {
        if (validateManualInputs()) {
            try {
                const phoneVal = manualContact.phone?.trim();
                const dialCodeDigits = manualPhoneData?.dialCode?.replace(/\D/g, '') || '';
                const phoneDigitsOnly = phoneVal?.replace(/\D/g, '') || '';
                const phoneActuallyFilled = phoneDigitsOnly.length > dialCodeDigits.length;

                setIsAddingManual(true);
                const formData = new FormData();
                formData.append("first_name", manualContact.firstName.trim());
                formData.append("last_name", manualContact.lastName.trim());
                formData.append("email", manualContact.email.trim());
                formData.append("phone_no", phoneActuallyFilled ? manualContact.phone.trim() : "");

                const newContact = await createContact(formData);
                toast.success("Contact created successfully", { duration: 3000 });

                // Add to selected list
                setSelectedContacts(prev => [newContact, ...prev]);
                setManuallyAddedContacts(prev => [newContact, ...prev]);

                // Reset manual entry for a "new row"
                setManualContact({ firstName: "", lastName: "", email: "", phone: "" });
                setManualErrors({ firstName: "", lastName: "", email: "", phone: "" });
            } catch (err: any) {
                const msg = err.response?.data?.message || "Failed to create contact";
                toast.error(msg, { duration: 3000 });
            } finally {
                setIsAddingManual(false);
            }
        }
    };

    const handleRemoveManualContact = async (index: number) => {
        const contactToRemove = manuallyAddedContacts[index];
        if (!contactToRemove?.id) return;

        try {
            await deleteContacts({ ids: [contactToRemove.id] });
            setManuallyAddedContacts(prev => prev.filter((_, i) => i !== index));
            setSelectedContacts(prev => prev.filter(c => c.id !== contactToRemove.id));
            toast.success("Contact deleted successfully", { duration: 3000 });
        } catch (error: any) {
            console.error('Failed to delete contact', error);
            toast.error("Failed to delete contact from CRM", { duration: 3000 });
        }
    };

    const handleRemoveCSVContact = async (index: number) => {
        const contactToRemove = csvImportedContacts[index];
        // contactToRemove is always a full CRM contact object fetched via getContactById,
        // so contactToRemove.id is the real CRM contact ID — never fall back to contact_id.
        const contactId = contactToRemove?.id;

        if (!contactId) {
            console.error('Contact ID missing for deletion', contactToRemove);
            // Still remove from local list so the UI stays clean
            setCsvImportedContacts(prev => prev.filter((_, i) => i !== index));
            toast.success("Contact removed from list", { duration: 2000 });
            return;
        }

        try {
            await deleteContacts({ ids: [Number(contactId)] });

            const removedId = Number(contactId);
            setCsvImportedContacts(prev => prev.filter((_, i) => i !== index));
            // Keep csvImportedIds in sync — this is what gets sent to bulk-store API
            setCsvImportedIds(prev => prev.filter(id => id !== removedId));

            toast.success("Contact deleted successfully", { duration: 3000 });
        } catch (error: any) {
            console.error('Failed to delete contact', error);
            toast.error("Failed to delete contact from CRM", { duration: 3000 });
        }
    };

    const handleClearAllCSVContacts = async () => {
        if (csvImportedIds.length === 0 && csvImportedContacts.length === 0) return;

        try {
            setLoadingAudienceData(true);
            const idsToDelete = csvImportedIds.length > 0 ? csvImportedIds : csvImportedContacts.map(c => Number(c.id || (c as any).contact_id));
            await deleteContacts({ ids: idsToDelete });
            setCsvImportedContacts([]);
            setCsvImportedIds([]);
            toast.success("All imported contacts deleted successfully", { duration: 3000 });
        } catch (error: any) {
            console.error('Failed to delete contacts', error);
            toast.error("Failed to delete contacts from CRM", { duration: 3000 });
        } finally {
            setLoadingAudienceData(false);
        }
    };

    const handleSave = () => {
        const newErrors = {
            module: "",
            trigger: ""
        };

        if (!selectedModule) {
            newErrors.module = t("sequence.error_select_module");
        }
        if (!selectedTrigger) {
            newErrors.trigger = t("sequence.error_select_trigger");
        }

        // If any error → show messages
        if (newErrors.module || newErrors.trigger) {
            setErrors(newErrors);
            return;
        }

        const isEmailCampaign = selectedModule === "Contacts" && selectedTrigger === "Email Campaign";

        const isPreviouslyEmailCampaign = existingTrigger?.trigger_model === "Contacts" && existingTrigger?.name === "Email Campaign";
        if (existingTrigger && isPreviouslyEmailCampaign && !isEmailCampaign) {
            setShowModuleChangeAlert(true);
            return;
        }

        if (isEmailCampaign) {
            setShowAudienceModal(true);
        } else {
            // Save basic trigger info
            onSave({
                trigger_model: selectedModule,
                name: selectedTrigger,
                audience: existingTrigger?.audience // Preserve existing audience if any
            });
        }

        // Always close the current dialog
        onClose(false);
    };

    const handleFinalSave = () => {
        const newErrors = { contacts: "", pipeline: "", stage: "", file: "" };
        let hasError = false;

        if (audienceSource === "crm_contacts" && selectedContacts.length === 0) {
            newErrors.contacts = "Please select at least one contact";
            hasError = true;
        }

        if (audienceSource === "pipelines") {
            if (!selectedPipeline) {
                newErrors.pipeline = "Please select pipeline";
                hasError = true;
            }
            if (!selectedStage) {
                newErrors.stage = "Please select stage";
                hasError = true;
            }
        }

        if (audienceSource === "csv") {
            const hasExistingContacts = csvImportedContacts.length > 0 || csvImportedIds.length > 0;

            if (!hasExistingContacts && !selectedFile && !mappingResponse) {
                // No file chosen and no existing contacts
                newErrors.file = "Please upload csv file";
                hasError = true;
            } else if (!hasExistingContacts && selectedFile && !mappingResponse) {
                // File chosen but mapping not completed yet and no existing contacts
                newErrors.file = "Please complete the contact mapping step first";
                hasError = true;
            }
            // If they have existing contacts, we allow submit even if they started picking a new file but didn't map it,
            // because they can just stick with the previous list.
        }

        if (audienceSource === "manual" && manuallyAddedContacts.length === 0) {
            const isValid = validateManualInputs();
            if (!isValid) {
                hasError = true;
            }
        }

        if (hasError) {
            setAudienceErrors(newErrors);
            return;
        }

        setAudienceErrors({ contacts: "", pipeline: "", stage: "", file: "" });
        setShowConfirmDialog(true);
    };

    const handleActualSubmit = async () => {
        try {
            setLoadingAudienceData(true);
            let finalContacts = selectedContacts;

            // 1. Reset/Delete based on audienceSource
            if (audienceSource === "crm_contacts") {
                // Reset Pipeline
                setSelectedPipeline("");
                setSelectedStage("all");
                // Reset CSV
                setSelectedFile(null);
                setMappingResponse(null);
                setCurrentMappings({});
                // Delete Manual Contacts
                if (manuallyAddedContacts.length > 0) {
                    const manualIds = new Set(manuallyAddedContacts.map(c => String(c.id)));
                    await deleteContacts({ ids: Array.from(manualIds).map(id => Number(id)) });
                    finalContacts = selectedContacts.filter(c => !manualIds.has(String(c.id)));
                    setSelectedContacts(finalContacts);
                    setManuallyAddedContacts([]);
                }
            } else if (audienceSource === "pipelines") {
                // Fetch contacts from pipeline and stage
                const response = await axios.get(`/contacts-by-pipeline-stage?pipeline_id=${selectedPipeline}&stage_id=${selectedStage === "all" ? "" : selectedStage}`);
                if (response.data && response.data.code === 200) {
                    finalContacts = response.data.data;
                    if (!finalContacts || finalContacts.length === 0) {
                        toast.error("Which you selected pipeline and stage related contact is empty", { duration: 3000 });
                        setShowConfirmDialog(false);
                        return;
                    }
                } else {
                    finalContacts = [];
                    toast.error("Which you selected pipeline and stage related contact is empty", { duration: 3000 });
                    setShowConfirmDialog(false);
                    return;
                }

                // Reset CSV
                setSelectedFile(null);
                setMappingResponse(null);
                setCurrentMappings({});
                // Delete Manual Contacts
                if (manuallyAddedContacts.length > 0) {
                    await deleteContacts({ ids: manuallyAddedContacts.map(c => Number(c.id)) });
                    setManuallyAddedContacts([]);
                }
            } else if (audienceSource === "csv") {
                // Determine final contacts — prefer explicit IDs, then derive from imported contacts
                if (csvImportedIds.length > 0) {
                    finalContacts = csvImportedIds.map(id => ({ id }));
                } else if (csvImportedContacts.length > 0) {
                    // csvImportedContacts may be log entries (contact_id) or full CRM objects (id)
                    finalContacts = csvImportedContacts.map(c => ({
                        id: c.id || (c as any).contact_id
                    })).filter(c => !!c.id);
                }

                if (!finalContacts || finalContacts.length === 0) {
                    setAudienceErrors(prev => ({ ...prev, file: "Please upload and process a CSV file first" }));
                    setShowConfirmDialog(false);
                    return;
                }
                // Reset CRM Contacts
                setSelectedContacts([]);
                // Reset Pipeline
                setSelectedPipeline("");
                setSelectedStage("all");
                // Delete Manual Contacts
                if (manuallyAddedContacts.length > 0) {
                    await deleteContacts({ ids: manuallyAddedContacts.map(c => Number(c.id)) });
                    setManuallyAddedContacts([]);
                }
            } else if (audienceSource === "manual") {
                // Reset CRM Contacts - keep only manually added ones
                const manualIds = new Set(manuallyAddedContacts.map(c => String(c.id)));
                finalContacts = selectedContacts.filter(c => manualIds.has(String(c.id)));
                setSelectedContacts(finalContacts);
                // Reset Pipeline
                setSelectedPipeline("");
                setSelectedStage("all");
                // Reset CSV
                setSelectedFile(null);
                setMappingResponse(null);
                setCurrentMappings({});
            }

            // 2. API call for CRM Contacts, Pipelines or Manual
            if ((audienceSource === "crm_contacts" || audienceSource === "pipelines" || audienceSource === "manual") && finalContacts.length > 0) {
                await axios.post("email-sequences/check-contact-sequence", {
                    Contact_id: finalContacts.map(c => Number(c.id)),
                    sent_type: "Send Email"
                });
            }

            // 3. Final Submit
            onSave({
                trigger_model: selectedModule,
                name: selectedTrigger,
                audience: {
                    source: audienceSource,
                    contacts: finalContacts.map(c => Number(c.id || (c as any).contact_id)),
                    pipeline_id: selectedPipeline,
                    opportunity_stage_id: selectedStage === "all" ? null : selectedStage,
                    file: selectedFile,
                    file_name: selectedFile?.name || mappingResponse?.file_name,
                    upload_id: mappingResponse?.upload_id
                }
            });

            // Success toast based on target source
            let successMsg = "Campaign created successfully";
            if (audienceSource === "crm_contacts") {
                successMsg = "Campaign created from CRM Contacts";
            } else if (audienceSource === "pipelines") {
                successMsg = "Campaign created from Pipeline and Opportunities";
            } else if (audienceSource === "manual") {
                successMsg = "Campaign created from manual inputs entry";
            } else if (audienceSource === "csv") {
                successMsg = "Campaign created from CSV Upload";
            }
            toast.success(successMsg, { duration: 3000 });

            setIsSubmitted(true);
            setShowConfirmDialog(false);
            setShowAudienceModal(false);
            onClose(false);
            setSelectedModule("");
            setSelectedTrigger("");
            setErrors({ module: "", trigger: "" });
            resetAudienceStates(); // Ensure all states are cleaned up
        } catch (error: any) {
            console.error("Submit failed", error);
            toast.error("Failed to complete action", { duration: 3000 });
        } finally {
            setLoadingAudienceData(false);
        }
    };

    const handleConfirmModuleChange = async () => {
        if (existingTrigger && existingTrigger.sequences) {
            const idsToDelete = existingTrigger.sequences
                .filter((s: any) => s.step_order > 1 && s.id && s.id < 9999999999)
                .map((s: any) => s.id);

            if (idsToDelete.length > 0) {
                try {
                    // Force delete each child action ID to permanently remove from backend
                    await Promise.all(idsToDelete.map(id =>
                        axios.delete(`email-sequences-steps/${id}/force`)
                    ));
                } catch (err) {
                    console.error("❌ Failed to force delete old actions:", err);
                }
            }

            // Keep only the first action
            existingTrigger.sequences = existingTrigger.sequences.filter((s: any) => (s as any).step_order === 1);
        }

        onSave({
            trigger_model: selectedModule,
            name: selectedTrigger,
            audience: existingTrigger?.audience
        });
        setShowModuleChangeAlert(false);
        onClose(false);
    };

    return (
        <Dialog.Root
            open={open}
            onOpenChange={(value) => {
                if (!value) {
                    setErrors({ module: "", trigger: "" });
                    // Only clear module/trigger if we are not moving to audience modal
                    if (!showAudienceModal && selectedTrigger !== "Email Campaign") {
                        setSelectedModule("");
                        setSelectedTrigger("");
                    }
                }
                onClose(value);
            }}
        >
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm" />

                <Dialog.Content className="fixed top-0 right-0 h-full w-full sm:w-[420px] bg-white shadow-xl border-l border-gray-200 p-4 sm:p-5 animate-slideIn overflow-y-auto z-[50]">

                    {/* HEADER */}
                    <div className="flex justify-between items-center mb-4 border-b pb-2">
                        <div>
                            <Dialog.Title className="text-lg font-semibold">
                                {existingTrigger ? t("sequence.edit_trigger") : t("sequence.add_trigger")}
                            </Dialog.Title>

                            <Dialog.Description className="text-xs text-gray-500">
                                {t("sequence.select_desc")}
                            </Dialog.Description>
                        </div>

                        <button onClick={() => onClose(false)} className="p-2 rounded-full hover:bg-gray-100">
                            <X className="w-5 h-5 text-gray-500" />
                        </button>
                    </div>

                    {/* FORM */}
                    <form className="flex flex-col gap-5">

                        {/* MODULE DROPDOWN */}
                        <div>
                            <Label className="text-sm font-medium mb-2 block">
                                {t("sequence.event_trigger")} <span className="text-red-500">*</span>
                            </Label>


                            <Select
                                value={selectedModule || undefined}
                                onValueChange={(val) => {
                                    setSelectedModule(val);
                                    setSelectedTrigger("");
                                    setTriggers([]);
                                    setErrors((prev) => ({
                                        ...prev,
                                        module: "",
                                        //trigger: "", // reset trigger error when module changes
                                    }));
                                }}
                            >
                                <SelectTrigger className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 ${errors.module || error ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20" : ""}`}>
                                    <SelectValue placeholder={t("sequence.placeholder_select_module")} />
                                </SelectTrigger>

                                <SelectContent className="z-[50]">
                                    <SelectGroup>
                                        {loadingModules && <SelectItem value="loading" disabled>Loading...</SelectItem>}
                                        {!loadingModules && modules.length === 0 && (
                                            <SelectItem value="no-data" disabled>{t("sequence.module_not_found")}</SelectItem>
                                        )}
                                        {!loadingModules &&
                                            modules.map((item, index) => (
                                                <SelectItem key={item} value={kayModules[index]}>
                                                    {item}
                                                </SelectItem>
                                            ))}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>
                            {errors.module && (
                                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                    <AlertCircle className='h-4 w-4' />
                                    {errors.module}
                                </p>
                            )}

                        </div>

                        {/* TRIGGER DROPDOWN BASED ON MODULE */}
                        <div>
                            <Label className="text-sm font-medium mb-2 block">
                                {t("sequence.label_event")} <span className="text-red-500">*</span>
                            </Label>


                            <Select
                                value={selectedTrigger || undefined}
                                onValueChange={(val) => {
                                    setSelectedTrigger(val);
                                    // clear trigger error
                                    setErrors((prev) => ({
                                        ...prev,
                                        trigger: "",
                                    }));
                                }}
                                disabled={!selectedModule}
                            >
                                <SelectTrigger
                                    className={`w-full bg-white [&>svg]:!text-black [&>svg]:opacity-100 border ${errors.trigger ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""
                                        } ${!selectedModule ? "opacity-50 cursor-not-allowed" : ""}`}
                                >
                                    <SelectValue placeholder={t("sequence.select_trigger")} />
                                </SelectTrigger>

                                <SelectContent className="z-[50]">
                                    <SelectGroup>
                                        {loadingTriggers && <SelectItem value="loading" disabled>{t("sequence.loading")}</SelectItem>}

                                        {!loadingTriggers && triggers.length === 0 && selectedModule && (
                                            <SelectItem value="no-data" disabled>{t("sequence.no_triggers_found")}</SelectItem>
                                        )}

                                        {!loadingTriggers &&
                                            triggers.map((item) => (
                                                <SelectItem key={item} value={item}>
                                                    {item}
                                                </SelectItem>
                                            ))}
                                        {/* <SelectItem value="Email Campaign">Email Campaign</SelectItem> */}
                                    </SelectGroup>
                                </SelectContent>
                            </Select>

                            {errors.trigger && (
                                <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                                    <AlertCircle className='h-4 w-4' />
                                    {errors.trigger}
                                </p>
                            )}

                        </div>
                    </form>

                    {/* FOOTER */}
                    <div className="flex justify-end mt-6 gap-2">
                        <Button variant="outline" onClick={() => onClose(false)}>
                            {t("sequence.button_cancel")}
                        </Button>
                        <Button className="bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)] hover:text-white" onClick={handleSave}>
                            {existingTrigger ? t("sequence.update_trigger") : t("sequence.apply_trigger")}
                        </Button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>

            {/* AUDIENCE SOURCE MODAL */}
            <Dialog.Root open={showAudienceModal} onOpenChange={(val) => {
                if (!val) {
                    resetAudienceStates();
                    setSelectedModule("");
                    setSelectedTrigger("");
                }
                setShowAudienceModal(val);
            }}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-[50] bg-black/40 backdrop-blur-sm" />
                    <Dialog.Content
                        onPointerDownOutside={(e) => e.preventDefault()}
                        onEscapeKeyDown={(e) => e.preventDefault()}
                        className={cn(
                            "fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full bg-white shadow-2xl rounded-2xl p-6 animate-in fade-in zoom-in duration-200 outline-none z-[51]",
                            isMappingMode ? "max-w-[950px]" : "max-w-[650px]"
                        )}
                    >
                        {isMappingMode && mappingResponse ? (
                            <div className="overflow-y-auto max-h-[calc(100vh-100px)]">
                                <CSVUploadFlow
                                    initiatedResponse={mappingResponse}
                                    initialMappings={currentMappings}
                                    onComplete={async (mappings, uploadId, contactIds, contactDetails) => {
                                        setCurrentMappings(mappings);
                                        const updatedMappingRes = { ...mappingResponse, upload_id: uploadId } as ApiResponse;
                                        setMappingResponse(updatedMappingRes);
                                        setCsvImportedIds(contactIds); // Persist all imported IDs

                                        // Step 1: Immediately show log entries so the list appears right away
                                        // This makes the list visible instantly without waiting for API calls
                                        if (contactDetails && contactDetails.length > 0) {
                                            setCsvImportedContacts(contactDetails);
                                        }

                                        // Step 2: Close the mapping view so the audience modal reappears
                                        setAudienceSource("csv");
                                        setIsMappingMode(false);

                                        // Step 3: Process and fetch full contact details
                                        setLoadingAudienceData(true);
                                        try {
                                            let allContactIds = [...contactIds];

                                            // If IDs are missing but we have emails, fetch them from the API
                                            if (contactDetails && contactDetails.length > 0) {
                                                const logsMissingIds = contactDetails.filter(log => !log.contact_id && log.email);

                                                if (logsMissingIds.length > 0) {
                                                    const fetchedIdsResults = await Promise.allSettled(
                                                        logsMissingIds.map(async (log) => {
                                                            const res = await axios.get('/contacts_list', { params: { email: log.email } });
                                                            const contacts = res.data?.data || [];
                                                            return contacts[0]?.id;
                                                        })
                                                    );

                                                    fetchedIdsResults.forEach(result => {
                                                        if (result.status === 'fulfilled' && result.value) {
                                                            if (!allContactIds.includes(Number(result.value))) {
                                                                allContactIds.push(Number(result.value));
                                                            }
                                                        }
                                                    });
                                                }
                                            }

                                            // Update the final IDs state
                                            setCsvImportedIds(allContactIds);

                                            // Toast alert with all finalized contact IDs
                                            if (allContactIds.length > 0) {
                                                toast.success(`Total newly created contacts: ${allContactIds.length}`, {
                                                    duration: 3000,
                                                });
                                            }

                                            // Upgrade the display list to full CRM objects (includes .id for deletion and phone numbers)
                                            if (allContactIds.length > 0) {
                                                const results = await Promise.allSettled(
                                                    allContactIds.slice(0, 100).map(id => getContactById(id))
                                                );
                                                const validContacts = results
                                                    .filter(r => r.status === 'fulfilled' && r.value)
                                                    .map(r => (r as PromiseFulfilledResult<any>).value);

                                                if (validContacts.length > 0) {
                                                    setCsvImportedContacts(validContacts);
                                                }
                                            }
                                        } catch (err) {
                                            console.error("Failed to process and fetch imported contact details", err);
                                        } finally {
                                            setLoadingAudienceData(false);
                                        }
                                    }}
                                    onBack={() => setIsMappingMode(false)}
                                />
                            </div>
                        ) : (
                            <>
                                <div className="flex justify-between items-start mb-4">
                                    <div className="space-y-1">
                                        <Dialog.Title className="text-sm sm:text-xl font-bold text-[#111827]">
                                            Create New Campaign
                                        </Dialog.Title>
                                        <Dialog.Description className="text-[#6B7280] text-xs sm:text-sm">
                                            Follow the steps to configure your marketing outreach.
                                        </Dialog.Description>
                                    </div>

                                    <button
                                        onClick={() => {
                                            if (audienceSource === "manual" && manuallyAddedContacts.length > 0) {
                                                setManualCloseIntent('close');
                                                setShowManualEntryCloseAlert(true);
                                            } else {
                                                resetAudienceStates();
                                                setShowAudienceModal(false);
                                            }
                                        }}
                                        className="p-1 rounded-full hover:bg-gray-100 transition-colors"
                                    >
                                        <X className="w-5 h-5 text-gray-400" />
                                    </button>
                                </div>

                                <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-200px)]">
                                    <h3 className="text-base font-semibold text-[#111827]">Target Audience Source</h3>

                                    <RadioGroup
                                        value={audienceSource}
                                        onValueChange={(val) => {
                                            setAudienceSource(val);
                                            setAudienceErrors({ contacts: "", pipeline: "", stage: "", file: "" });
                                        }}
                                        className="grid gap-4"
                                    >
                                        {/* Select CRM Contacts */}
                                        <div className={cn(
                                            "relative flex flex-col p-4 rounded-xl border transition-all cursor-pointer",
                                            audienceSource === "crm_contacts" ? "border-[#5B5BD6] bg-[#F8F8FF]" : "border-gray-200 hover:border-gray-300"
                                        )} onClick={() => setAudienceSource("crm_contacts")}>
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <p className="font-semibold text-[14px] text-[#111827]">Select CRM Contacts</p>
                                                    <p className="text-[12px] text-[#6B7280]">Pick specific contacts from your CRM</p>
                                                </div>
                                                <RadioGroupItem value="crm_contacts" id="crm_contacts" className="mt-1" />
                                            </div>

                                            {audienceSource === "crm_contacts" && (
                                                <div className="mt-2 pt-2 border-t border-gray-100">
                                                    <Label className="text-xs font-medium text-[#6B7280] mb-2 block">
                                                        Select Contacts
                                                    </Label>
                                                    {loadingAudienceData ? (
                                                        <div className="text-xs text-gray-400 mt-2 flex items-center gap-2">
                                                            <Loader2 className="h-4 w-4 animate-spin" />
                                                            Loading contacts...
                                                        </div>
                                                    ) : (
                                                        <>
                                                            <ContactMultiSearch
                                                                value={selectedContacts.map(c => String(c.id))}
                                                                onValueChange={(ids: string[]) => {
                                                                    setSelectedContacts(ids.map((id: string) => ({ id })));
                                                                    if (ids.length > 0) {
                                                                        setAudienceErrors(prev => ({ ...prev, contacts: "" }));
                                                                    }
                                                                }}
                                                                className={cn("z-[51] w-full", audienceErrors.contacts && "border-red-500")}
                                                                hideLabel
                                                                placeholder="Search and Select Contacts"
                                                            />
                                                            {audienceErrors.contacts && (
                                                                <p className="text-red-500 text-xs flex items-center gap-1 mt-1">
                                                                    <AlertCircle className="h-4 w-4" />
                                                                    {audienceErrors.contacts}
                                                                </p>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            )}
                                        </div>

                                        {/* Pipeline Opportunities */}
                                        <div className={cn(
                                            "relative flex flex-col p-4 rounded-xl border transition-all cursor-pointer",
                                            audienceSource === "pipelines" ? "border-[#5B5BD6] bg-[#F8F8FF]" : "border-gray-200 hover:border-gray-300"
                                        )} onClick={() => setAudienceSource("pipelines")}>
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <p className="font-semibold text-[14px] text-[#111827]">Pipeline Opportunities</p>
                                                    <p className="text-[12px] text-[#6B7280]">Target contacts from a pipeline/stage</p>
                                                </div>
                                                <RadioGroupItem value="pipelines" id="pipelines" className="mt-1" />
                                            </div>

                                            {audienceSource === "pipelines" && (
                                                <div className="mt-2 pt-2 border-t border-gray-100 grid grid-cols-2 gap-4">
                                                    <div className="space-y-2">
                                                        <Label className="text-xs font-medium text-[#6B7280]">Select Pipeline</Label>
                                                        <Select value={selectedPipeline} onValueChange={(val) => {
                                                            setSelectedPipeline(val);
                                                            setAudienceErrors(prev => ({ ...prev, pipeline: "" }));
                                                        }}>
                                                            <SelectTrigger className={cn("w-full bg-white", audienceErrors.pipeline && "border-red-500")}>
                                                                <SelectValue placeholder="Select Pipeline" />
                                                            </SelectTrigger>
                                                            <SelectContent className="z-[51]">
                                                                {loadingAudienceData ? (
                                                                    <SelectItem value="loading" disabled>Loading...</SelectItem>
                                                                ) : (
                                                                pipelines.map(p => (
                                                                    <SelectItem key={p.id} value={String(p.id)} title={p.name}>
                                                                        <span className="block truncate max-w-[200px] sm:max-w-[220px]">
                                                                            {p.name}
                                                                        </span>
                                                                    </SelectItem>
                                                                ))
                                                                )}
                                                            </SelectContent>
                                                        </Select>
                                                        {audienceErrors.pipeline && (
                                                            <p className="text-red-500 text-xs flex items-center gap-1 mt-1">
                                                                <AlertCircle className="h-3 w-3" />
                                                                {audienceErrors.pipeline}
                                                            </p>
                                                        )}
                                                    </div>
                                                    <div className="space-y-2">
                                                        <Label className="text-xs font-medium text-[#6B7280]">Select Stage</Label>
                                                        <Select value={selectedStage} onValueChange={(val) => {
                                                            setSelectedStage(val);
                                                            setAudienceErrors(prev => ({ ...prev, stage: "" }));
                                                        }} disabled={!selectedPipeline}>
                                                            <SelectTrigger className={cn("w-full bg-white", audienceErrors.stage && "border-red-500")}>
                                                                <SelectValue placeholder="Select Stage" />
                                                            </SelectTrigger>
                                                            <SelectContent className="z-[51]">
                                                                {stages.map(s => (
                                                                    <SelectItem key={s.id} value={String(s.id)} title={s.name}>
                                                                        <span className="block truncate max-w-[200px] sm:max-w-[220px]">
                                                                            {s.name}
                                                                        </span>
                                                                    </SelectItem>
                                                                ))}
                                                            </SelectContent>
                                                        </Select>
                                                        {audienceErrors.stage && (
                                                            <p className="text-red-500 text-xs flex items-center gap-1 mt-1">
                                                                <AlertCircle className="h-3 w-3" />
                                                                {audienceErrors.stage}
                                                            </p>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* CSV Upload */}
                                        <div className={cn(
                                            "relative flex flex-col p-4 rounded-xl border transition-all cursor-pointer",
                                            audienceSource === "csv" ? "border-[#5B5BD6] bg-[#F8F8FF]" : "border-gray-200 hover:border-gray-300"
                                        )} onClick={() => setAudienceSource("csv")}>
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-semibold text-[14px] text-[#111827]">CSV Upload</p>
                                                        {csvImportedContacts.length > 0 && (
                                                            <span className="text-[10px] bg-[#5B5BD6]/10 text-[#5B5BD6] px-2 py-0.5 rounded-full font-bold">
                                                                {csvImportedContacts.length} Imported
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[12px] text-[#6B7280]">Import a list from a .CSV file</p>
                                                </div>
                                                <RadioGroupItem value="csv" id="csv" className="mt-1" />
                                            </div>

                                            {audienceSource === "csv" && (
                                                <div className="mt-2 pt-2 border-t border-gray-100 flex flex-col gap-3">
                                                    {/* CSV Imported Contacts List Card (Appears after import) */}
                                                    {(loadingAudienceData || csvImportedContacts.length > 0) && (
                                                        <div className="mt-2 p-4 rounded-xl border border-[#D1E0FF] bg-white shadow-sm overflow-hidden" onClick={(e) => e.stopPropagation()}>
                                                            <div className="flex items-center justify-between mb-3 pb-2 border-b border-gray-100">
                                                                <p className="text-[14px] font-bold text-[#111827]">Successfully Imported Contacts</p>
                                                                <div className="flex items-center gap-3">
                                                                    <span className="text-[11px] font-bold bg-[#5B5BD6]/10 text-[#5B5BD6] px-2 py-0.5 rounded-full">
                                                                        {csvImportedIds.length || csvImportedContacts.length} Total
                                                                    </span>
                                                                    {(csvImportedIds.length > 0 || csvImportedContacts.length > 0) && (
                                                                        <button
                                                                            onClick={(e) => {
                                                                                e.stopPropagation();
                                                                                handleClearAllCSVContacts();
                                                                            }}
                                                                            className="text-[11px] text-red-500 hover:text-red-600 hover:underline font-semibold"
                                                                        >
                                                                            Clear All
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            {loadingAudienceData && csvImportedContacts.length === 0 ? (
                                                                <div className="p-8 text-center bg-gray-50 rounded-lg">
                                                                    <Loader2 className="h-6 w-6 animate-spin mx-auto text-[#5B5BD6] mb-2" />
                                                                    <p className="text-xs text-gray-500 font-medium">Fetching imported contact details...</p>
                                                                </div>
                                                            ) : (
                                                                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                                                                    {csvImportedContacts.map((contact, idx) => (
                                                                        <div key={contact.id || (contact as any).contact_id || idx} className="flex items-center justify-between p-2.5 rounded-lg bg-[#F9FAFB] border border-gray-100 hover:border-[#5B5BD6]/30 transition-all group">
                                                                            <div className="flex flex-col gap-0.5">
                                                                                <span className="text-[12px] font-bold text-[#111827]">
                                                                                    {contact.first_name} {contact.last_name}
                                                                                </span>
                                                                                <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                                                                                    <span className="truncate max-w-[150px]">{contact.email}</span>
                                                                                    {(contact.email && (contact.mobile_no || contact.phone_no)) ? <span className="w-1 h-1 rounded-full bg-gray-300" /> : null}
                                                                                    <span>{(contact.mobile_no || contact.phone_no) ? formatPhoneNumber(String(contact.mobile_no || contact.phone_no).replace(/\s+/g, "")) : ""}</span>
                                                                                </div>
                                                                            </div>
                                                                            <button
                                                                                onClick={(e) => {
                                                                                    e.stopPropagation();
                                                                                    handleRemoveCSVContact(idx);
                                                                                }}
                                                                                className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-red-100 transition-all"
                                                                                title="Remove from campaign"
                                                                            >
                                                                                <Trash2 className="w-4 h-4" />
                                                                            </button>
                                                                        </div>
                                                                    ))}
                                                                </div>
                                                            )}
                                                        </div>
                                                    )}

                                                    <div className="flex items-center justify-between">
                                                        <p className="text-[12px] text-[#4B5563]">Upload a .CSV file — rows will be converted to contacts</p>
                                                        <button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                downloadSampleCSV();
                                                            }}
                                                            className="text-[12px] text-[#5B5BD6] font-medium hover:underline"
                                                        >
                                                            Sample CSV Download
                                                        </button>
                                                    </div>

                                                    <div className="flex items-center gap-3">
                                                        <Label
                                                            htmlFor="csv-upload"
                                                            className="bg-[#EDF2FE] text-[#5B5BD6] px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:bg-[#E0E7FF] transition-colors"
                                                            onClick={(e) => e.stopPropagation()}
                                                        >
                                                            Choose file
                                                        </Label>
                                                        <input
                                                            id="csv-upload"
                                                            type="file"
                                                            accept=".csv"
                                                            className="hidden"
                                                            onChange={handleFileChange}
                                                            onClick={(e) => e.stopPropagation()}
                                                        />
                                                        {(selectedFile || mappingResponse) && (
                                                            <span className="text-xs text-[#6B7280] truncate max-w-[200px]">
                                                                {selectedFile?.name || mappingResponse?.file_name}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {audienceErrors.file && (
                                                        <p className="text-red-500 text-xs flex items-center gap-1 mt-1">
                                                            <AlertCircle className="h-4 w-4" />
                                                            {audienceErrors.file}
                                                        </p>
                                                    )}

                                                    {selectedFile && !fileError && (
                                                        <div className="flex items-center justify-between w-full">
                                                            <p className="text-[12px] text-[#10B981] flex items-center gap-1.5 font-medium">
                                                                <span className="w-4 h-4 rounded-full bg-[#10B981]/10 flex items-center justify-center">
                                                                    <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                                                                    </svg>
                                                                </span>
                                                                File uploaded — header mapping ready on next step
                                                            </p>
                                                            <Button
                                                                variant="default"
                                                                onClick={handleContactMappingClick}
                                                                disabled={isUploading}
                                                                className="text-[12px] font-medium disabled:opacity-50"
                                                                title="Map CSV columns to database fields"
                                                            >
                                                                {isUploading ? "Uploading..." : mappingResponse ? "Edit Mapping" : "Contact Mapping"}
                                                            </Button>
                                                        </div>
                                                    )}

                                                    {fileError && (
                                                        <p className="text-[12px] text-red-500 flex items-center gap-1.5">
                                                            <AlertCircle className="w-3.5 h-3.5" />
                                                            {fileError}
                                                        </p>
                                                    )}

                                                    {/* Notes Section - Only appears for CSV Upload */}
                                                    <div className="mt-4 p-4 rounded-xl border border-[#D1E0FF] bg-[#F0F7FF]" onClick={(e) => e.stopPropagation()}>
                                                        <p className="text-[14px] font-semibold text-[#1E3A8A] mb-3">Before uploading:</p>
                                                        <ul className="space-y-2">
                                                            {[
                                                                "Maximum file size is 24 MB",
                                                                "Ensure your CSV file has headers in the first row",
                                                                "Remove any special characters from column names",
                                                                "Include country code before phone numbers (e.g., +1, +91)",
                                                                "Make sure email addresses and phone numbers are properly formatted"
                                                            ].map((note, index) => (
                                                                <li key={index} className="flex items-start gap-2 text-[12px] text-[#1E40AF]">
                                                                    <span className="mt-1.5 w-1 h-1 rounded-full bg-[#1E40AF] shrink-0" />
                                                                    {note}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        <div className={cn(
                                            "relative flex flex-col p-4 rounded-xl border transition-all cursor-pointer",
                                            audienceSource === "manual" ? "border-[#5B5BD6] bg-[#F8F8FF]" : "border-gray-200 hover:border-gray-300"
                                        )} onClick={() => setAudienceSource("manual")}>
                                            <div className="flex items-start justify-between">
                                                <div className="space-y-1">
                                                    <div className="flex items-center gap-2">
                                                        <p className="font-semibold text-[14px] text-[#111827]">Manual Entry</p>
                                                        {manuallyAddedContacts.length > 0 && (
                                                            <span className="text-[10px] bg-[#5B5BD6]/10 text-[#5B5BD6] px-2 py-0.5 rounded-full font-bold">
                                                                {manuallyAddedContacts.length} Created
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="text-[12px] text-[#6B7280]">Type contact details directly</p>
                                                </div>
                                                <RadioGroupItem value="manual" id="manual" className="mt-1" />
                                            </div>

                                            {audienceSource === "manual" && (
                                                <div className="mt-2 pt-2 border-t border-gray-100 flex flex-col gap-4">
                                                    {/* Manually Added List */}
                                                    {manuallyAddedContacts.length > 0 && (
                                                        <div className="space-y-2 max-h-[160px] overflow-y-auto pr-1">
                                                            <p className="text-[12px] font-semibold text-[#374151] mb-1">Manually Added Contacts ({manuallyAddedContacts.length})</p>
                                                            {manuallyAddedContacts.map((contact, idx) => (
                                                                <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg bg-white border border-gray-200 shadow-sm hover:border-[#5B5BD6]/30 transition-all">
                                                                    <div className="flex flex-col gap-0.5">
                                                                        <span className="text-[12px] font-bold text-[#111827]">
                                                                            {contact.first_name} {contact.last_name}
                                                                        </span>
                                                                        <div className="flex items-center gap-2 text-[11px] text-[#6B7280]">
                                                                            <span>{contact.email}</span>
                                                                            <span className="w-1 h-1 rounded-full bg-gray-300" />
                                                                            <span>{(contact.mobile_no || contact.phone_no) ? formatPhoneNumber(String(contact.mobile_no || contact.phone_no).replace(/\s+/g, "")) : ""}</span>
                                                                        </div>
                                                                    </div>
                                                                    <button
                                                                        onClick={(e) => {
                                                                            e.stopPropagation();
                                                                            handleRemoveManualContact(idx);
                                                                        }}
                                                                        className="p-1.5 rounded-md text-[#9CA3AF] hover:text-red-500 hover:bg-red-50 transition-all"
                                                                        title="Remove contact"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    )}

                                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 w-full">
                                                        <div className="space-y-1.5">
                                                            <Label className="text-[12px] font-medium text-[#4B5563]">First Name <span className="text-red-500">*</span></Label>
                                                            <Input
                                                                className={cn("h-9 bg-white text-xs focus-visible:ring-[#5B5BD6]/20", manualErrors.firstName && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                                                                placeholder="Enter First Name"
                                                                value={manualContact.firstName}
                                                                onChange={(e) => setManualContact(prev => ({ ...prev, firstName: e.target.value }))}
                                                                onBlur={() => validateManualField("firstName", manualContact.firstName)}
                                                                onClick={(e) => e.stopPropagation()}
                                                            />
                                                            {manualErrors.firstName && <p className="text-red-500 text-xs flex items-start gap-1 mt-1"><AlertCircle className="h-4 w-4" />{manualErrors.firstName}</p>}
                                                        </div>

                                                        <div className="space-y-1.5">
                                                            <Label className="text-[12px] font-medium text-[#4B5563]">Last Name</Label>
                                                            <Input
                                                                className={cn("h-9 bg-white text-xs focus-visible:ring-[#5B5BD6]/20", manualErrors.lastName && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                                                                placeholder="Enter Last Name"
                                                                value={manualContact.lastName}
                                                                onChange={(e) => setManualContact(prev => ({ ...prev, lastName: e.target.value }))}
                                                                onBlur={() => validateManualField("lastName", manualContact.lastName)}
                                                                onClick={(e) => e.stopPropagation()}
                                                            />
                                                            {manualErrors.lastName && <p className="text-red-500 text-xs flex items-start gap-1 mt-1"><AlertCircle className="h-4 w-4" />{manualErrors.lastName}</p>}
                                                        </div>

                                                        <div className="space-y-1.5">
                                                            <Label className="text-[12px] font-medium text-[#4B5563]">Email</Label>
                                                            <Input
                                                                className={cn("h-9 bg-white text-xs focus-visible:ring-[#5B5BD6]/20", manualErrors.email && "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30")}
                                                                placeholder="Enter Email"
                                                                type="email"
                                                                value={manualContact.email}
                                                                onChange={(e) => {
                                                                    setManualContact(prev => ({ ...prev, email: e.target.value }));
                                                                    if (manualErrors.email || manualErrors.phone) {
                                                                        setManualErrors(prev => ({ ...prev, email: "", phone: "" }));
                                                                    }
                                                                }}
                                                                onBlur={handleEmailBlur}
                                                                onClick={(e) => e.stopPropagation()}
                                                            />
                                                            {manualErrors.email && <p className="text-red-500 text-xs flex items-start gap-1 mt-1"><AlertCircle className="h-4 w-4" />{manualErrors.email}</p>}
                                                        </div>

                                                        <div className="space-y-1.5">
                                                            <Label className="text-[12px] font-medium text-[#4B5563]">Phone No</Label>
                                                            <div onClick={(e) => e.stopPropagation()}>
                                                                <PhoneInput
                                                                    country={'in'}
                                                                    value={manualContact.phone}
                                                                    onChange={(phone, data) => {
                                                                        setManualContact(prev => ({ ...prev, phone }));
                                                                        setManualPhoneData(data);
                                                                        if (manualErrors.email || manualErrors.phone) {
                                                                            setManualErrors(prev => ({ ...prev, email: "", phone: "" }));
                                                                        }
                                                                    }}
                                                                    onBlur={() => validateManualField("phone", manualContact.phone)}
                                                                    inputClass={cn(
                                                                        "!w-full !h-9 !text-xs !border-gray-200 !rounded-md focus:!border-[#5B5BD6] focus:!ring-[#5B5BD6]/20",
                                                                        manualErrors.phone && "!border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30"
                                                                    )}
                                                                    buttonClass={cn("!border-gray-200 !rounded-l-md", manualErrors.phone && "!border-red-500")}
                                                                    containerClass="!w-full"
                                                                />
                                                            </div>
                                                            {manualErrors.phone && <p className="text-red-500 text-xs flex items-start gap-1 mt-1"><AlertCircle className="h-4 w-4" />{manualErrors.phone}</p>}
                                                        </div>
                                                    </div>

                                                    <div className="flex justify-end pt-1">
                                                        <Button
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                handleManualAdd();
                                                            }}
                                                            disabled={isAddingManual}
                                                            className="h-9 bg-[#F0F7FF] text-[#5B5BD6] hover:bg-[#E0E7FF] border-none shadow-none text-xs font-semibold px-6"
                                                        >
                                                            {isAddingManual ? <Loader2 className="h-4 w-4 animate-spin" /> : "Add contacts"}
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </RadioGroup>
                                </div>

                                <div className="flex items-center justify-between mt-4">
                                    <Button
                                        variant={"outline"}
                                        onClick={() => {
                                            if (audienceSource === "manual" && manuallyAddedContacts.length > 0) {
                                                setManualCloseIntent('back');
                                                setShowManualEntryCloseAlert(true);
                                            } else {
                                                resetAudienceStates();
                                                setShowAudienceModal(false);
                                                onClose(true); // Open the back modal
                                            }
                                        }}
                                        className="text-[#6B7280] font-medium hover:text-[#111827] transition-colors"
                                    >
                                        Back
                                    </Button>
                                    <Button
                                        onClick={handleFinalSave}
                                        disabled={loadingAudienceData}
                                        className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white px-4 py-2 h-[36px] rounded-md font-medium transition-all"
                                    >
                                        {loadingAudienceData && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        {isSubmitted ? "Update" : "Submit"}
                                    </Button>
                                </div>
                            </>
                        )}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
            {/* CONFIRMATION DIALOG */}
            <Dialog.Root open={Boolean(showConfirmDialog)} onOpenChange={setShowConfirmDialog}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[420px] bg-white shadow-2xl rounded-2xl p-6 z-[101] outline-none">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 text-amber-500">
                                <AlertCircle className="w-6 h-6" />
                                <Dialog.Title className="text-lg font-bold text-gray-900">
                                    Confirm Action
                                </Dialog.Title>
                            </div>

                            <Dialog.Description className="text-sm text-gray-600 leading-relaxed">
                                Current target source data only getting other target source data was not taken,
                                <br />
                                <br />
                                Are you sure do you want to proceed this action?
                            </Dialog.Description>

                            <div className="flex justify-end gap-3 mt-6">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowConfirmDialog(false)}
                                    className="px-4 py-2 border-gray-200 text-gray-600 hover:bg-gray-50 h-[36px]"
                                >
                                    Cancel
                                </Button>
                                <Button
                                    onClick={handleActualSubmit}
                                    disabled={loadingAudienceData}
                                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white px-6 py-2 h-[36px]"
                                >
                                    {loadingAudienceData ? <Loader2 className="w-4 h-4 animate-spin" /> : "Confirm"}
                                </Button>
                            </div>
                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            {/* MODULE CHANGE CONFIRMATION DIALOG */}
            <Dialog.Root open={Boolean(showModuleChangeAlert)} onOpenChange={setShowModuleChangeAlert}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[420px] bg-white shadow-2xl rounded-2xl p-6 z-[101] outline-none">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 text-amber-500">
                                <AlertCircle className="w-6 h-6" />
                                <Dialog.Title className="text-lg font-bold text-gray-900">
                                    Confirmation
                                </Dialog.Title>
                            </div>

                            <Dialog.Description className="text-sm text-gray-600 leading-relaxed">
                                If you want to change trigger module Email Campaign to Others, Which your previous complete the Action setup has been deleted.
                            </Dialog.Description>

                            <div className="flex justify-end gap-3 mt-6">
                                <Button
                                    variant="outline"
                                    onClick={() => setShowModuleChangeAlert(false)}
                                    className="px-4 py-2 border-gray-200 text-gray-600 hover:bg-gray-50 h-[36px]"
                                >
                                    Close
                                </Button>
                                <Button
                                    onClick={handleConfirmModuleChange}
                                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white px-6 py-2 h-[36px]"
                                >
                                    Okay
                                </Button>
                            </div>
                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>

            {/* MANUAL ENTRY CLOSE ALERT */}
            <Dialog.Root open={showManualEntryCloseAlert} onOpenChange={setShowManualEntryCloseAlert}>
                <Dialog.Portal>
                    <Dialog.Overlay className="fixed inset-0 z-[110] bg-black/40 backdrop-blur-sm" />
                    <Dialog.Content className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-[440px] bg-white shadow-2xl rounded-2xl p-6 z-[111] outline-none">
                        <div className="space-y-4">
                            <div className="flex items-center gap-3 text-amber-500">
                                <AlertCircle className="w-6 h-6" />
                                <Dialog.Title className="text-lg font-bold text-gray-900">
                                    Unsaved Contacts
                                </Dialog.Title>
                            </div>

                            <Dialog.Description className="text-sm text-gray-600 leading-relaxed">
                                If you want to close this dialog, do you want to keep the previously created contact list?
                                <br /><br />
                                Click <span className="font-semibold text-gray-800">OK</span> to keep the list, or click <span className="font-semibold text-red-500">No</span> to delete the contact list created from manual entry.
                            </Dialog.Description>

                            <div className="flex justify-end gap-3 mt-6">
                                {/* Close = stay on manual entry screen */}
                                <Button
                                    variant="outline"
                                    onClick={() => setShowManualEntryCloseAlert(false)}
                                    className="px-4 py-2 border-gray-200 text-gray-500 hover:bg-gray-50 h-[36px]"
                                >
                                    Close
                                </Button>
                                {/* No = delete contacts */}
                                <Button
                                    variant="outline"
                                    onClick={async () => {
                                        setShowManualEntryCloseAlert(false);
                                        try {
                                            setLoadingAudienceData(true);
                                            const ids = manuallyAddedContacts.map((c: any) => Number(c.id)).filter(Boolean);
                                            if (ids.length > 0) {
                                                await deleteContacts({ ids });
                                            }
                                            setManuallyAddedContacts([]);
                                            setSelectedContacts([]);
                                        } catch (err) {
                                            console.error('Failed to delete manual contacts', err);
                                        } finally {
                                            setLoadingAudienceData(false);
                                        }
                                        resetAudienceStates();
                                        setShowAudienceModal(false);
                                        if (manualCloseIntent === 'back') onClose(true);
                                    }}
                                    className="px-5 py-2 border-red-200 text-red-500 hover:bg-red-50 h-[36px]"
                                >
                                    No
                                </Button>
                                {/* OK = keep contacts, just navigate */}
                                <Button
                                    onClick={() => {
                                        setShowManualEntryCloseAlert(false);
                                        setShowAudienceModal(false);
                                        if (manualCloseIntent === 'back') onClose(true);
                                    }}
                                    className="bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white px-6 py-2 h-[36px]"
                                >
                                    OK
                                </Button>
                            </div>
                        </div>
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </Dialog.Root>
    );
}
