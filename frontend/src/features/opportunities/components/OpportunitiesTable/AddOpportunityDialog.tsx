import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    DialogClose,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select"
import { AlertCircle, ChevronDown, CirclePlus, Loader, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { createOpportunity, getContact, getEmployees, getIndustryTypes, getOpportunityStages, getPipelines, getStatuses, getContactById, getSources } from "@/api/Opportunity"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Checkbox } from "@/components/ui/checkbox"
import { toast } from "sonner"
import { AxiosError } from "axios"
import { getTags } from "@/api/contact"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
// import addColumnCardIcon from "@/assets/addColumnCardIcon.svg"
import PhoneInput from "react-phone-input-2"
import 'react-phone-input-2/lib/style.css';
import { SourceSelect } from "./SourceSelect"
import { usePermissionStore } from "@/stores/permissionStore"


type Pipeline = {
    id: number
    name: string
    stages?: Stage[]
}

type Stage = {
    id: number
    name: string
}

type Status = {
    id: number
    status: string
}

type Tag = {
    id: number
    name: string
}

type Employee = {
    id: number
    username: string
    employee_id: string
}

type IndustryType = {
    id: number
    name: string
}

interface Contact {
    id: number;
    first_name: string;
    last_name: string;
    tags: Tag[];
    // Add more fields as needed
}

interface CustomPhoneInputProps {
    label: string;
    placeholder?: string;
    value: string;
    onChange: (value: string) => void;
    onCountryCodeChange?: (code: string) => void;
    error?: string;
    readOnly?: boolean
}
export function CustomPhoneInput({
    label,
    placeholder,
    value,
    onChange,
    onCountryCodeChange,
    error,
    readOnly = false,
}: CustomPhoneInputProps) {
    // const [dropdownOpen, setDropdownOpen] = useState(false);

    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <div className="">
                <PhoneInput
                    country="in"
                    placeholder={placeholder}
                    enableSearch
                    value={value}
                    onChange={(val, data) => {
                        onChange(val);
                        if (
                            onCountryCodeChange &&
                            data &&
                            typeof data === "object" &&
                            "dialCode" in data
                        ) {
                            onCountryCodeChange(data.dialCode || "");
                        }
                    }}
                    // inputClass="w-full text-sm px-3 py-2 border-none outline-none"
                    inputClass="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300"
                    buttonClass="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white"
                    dropdownClass="overflow-auto top-8"
                    containerClass="flex-1"
                    // dropdownClass="z-50"
                    buttonStyle={{ border: "none", background: "transparent" }}
                    disabled={readOnly}
                />
            </div>
            {error && (
                <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                </p>
            )}
        </div>
    );
}

export function AddOpportunityDialog({ type, pipeline, stageId, open, onOpenChange }: any) {

    const [formData, setFormData] = useState({
        contact_name: "",
        email: "",
        phone_no: "",
        opportunity_name: "",
        pipline_id: "",
        contact_id: "",
        opportunity_stage_id: "",
        opportunity_status_id: "",
        opportunity_value: "",
        owner_id: "",
        follower_id: "",
        followers: [] as number[],
        business_name: "",
        opportunity_source: "",
        tags: [] as number[],
        industry_type_id: "",
        source_id: "",
    })

    const resetForm = () => {
        setFormData({
            contact_name: "",
            email: "",
            phone_no: "",
            opportunity_name: "",
            pipline_id: "",
            contact_id: "",
            opportunity_stage_id: "",
            opportunity_status_id: "",
            opportunity_value: "",
            owner_id: "",
            follower_id: "",
            followers: [],
            business_name: "",
            opportunity_source: "",
            tags: [] as number[],
            industry_type_id: "",
            source_id: "",
        })
        setErrors({})
    }

    const [pipelines, setPipelines] = useState<Pipeline[]>([])
    const [stages, setStages] = useState<Stage[]>([])
    const [statuses, setStatuses] = useState<Status[]>([])
    const [tags, setTags] = useState<Tag[]>([])
    const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
    const [employees, setEmployees] = useState<Employee[]>([])
    const [sources, setSources] = useState<any[]>([])
    const [contact, setContact] = useState<Contact[]>([]);
    const [errors, setErrors] = useState<{ [key: string]: string }>({})
    const [loading, setLoading] = useState(false)
    // const [isDialogOpen, setIsDialogOpen] = useState(false);
    const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.setIsAnyThingChangedInOpportunities)
    const [contactSuggestions, setContactSuggestions] = useState<Contact[]>([]);
    const [isContactDropdownOpen, setIsContactDropdownOpen] = useState(false);
    const [isContactLoading, setIsContactLoading] = useState(false);
    const [isStagesLoading, setIsStagesLoading] = useState(false);
    const contactInputRef = useRef<HTMLInputElement>(null);
    const contactDropdownRef = useRef<HTMLDivElement>(null);
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);


    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (contactDropdownRef.current && !contactDropdownRef.current.contains(event.target as Node)) {
                setIsContactDropdownOpen(false);
            }
        };

        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const handleContactNameChange = (value: string) => {
        setFormData(prev => ({
            ...prev,
            contact_name: value,
            contact_id: ""
        }));

        if (contact && contact.length > 0) {
            const filtered = contact.filter(c => {
                if (!c.first_name && !c.last_name) return false;
                const fullName = `${c.first_name || ''} ${c.last_name || ''}`.trim();
                return fullName.toLowerCase().includes(value.toLowerCase().trim());
            });
            setContactSuggestions(filtered);
        } else {
            setContactSuggestions([]);
        }

        setIsContactDropdownOpen(true);
        validateField("contact_name", value);
    };

    const handleSelectContact = async (contact: Contact) => {
        const fullName = `${contact.first_name} ${contact.last_name}`;
        setFormData(prev => ({
            ...prev,
            contact_name: fullName,
            contact_id: contact.id.toString(),
        }));
        setContactSuggestions([]);
        setIsContactDropdownOpen(false);

        try {
            setIsContactLoading(true);
            const contactDetails = await getContactById(contact.id);
            if (contactDetails) {
                setFormData(prev => ({
                    ...prev,
                    email: contactDetails.email,
                    phone_no: contactDetails.phone_no ? formatPhoneNumber(contactDetails.phone_no) : '',
                    tags: contact.tags.map(t => t.id),
                }));

                validateField('email', contactDetails.email);
                validateField('phone_no', contactDetails.phone_no);

                setErrors(prevErrors => ({
                    ...prevErrors,
                    contact_name: '',
                    email: '',
                    phone_no: '',
                }));
            }
        } catch (error) {
            console.error("Failed to fetch contact details", error);
            toast.error("Failed to fetch contact details.", { duration: 3000 });
        } finally {
            setIsContactLoading(false);
        }
    };

    const handleContactInputFocus = () => {
        // setIsContactDropdownOpen(true);

        if (!contact || contact.length === 0) {
            setContactSuggestions([]);
            return;
        }

        if (formData.contact_name.trim() !== "") {
            const filtered = contact.filter(c => {
                if (!c.first_name && !c.last_name) return false;
                const fullName = `${c.first_name || ''} ${c.last_name || ''}`.trim();
                return fullName.toLowerCase().includes(formData.contact_name.toLowerCase().trim());
            });
            setContactSuggestions(filtered);
        } else {
            setContactSuggestions(contact);
        }
    };


    const handleContactInputBlur = () => {
        setTimeout(() => {
            if (!contactDropdownRef.current?.contains(document.activeElement)) {
                setIsContactDropdownOpen(false);
            }
        }, 150);
    };

    const clearContactSelection = () => {
        setFormData(prev => ({
            ...prev,
            contact_name: '',
            contact_id: '',
            email: '',
            phone_no: ''
        }));
        setContactSuggestions([]);
        setIsContactDropdownOpen(false);
        contactInputRef.current?.focus();
    };

    const toggleContactDropdown = () => {
        if (!isContactDropdownOpen) {
            setContactSuggestions(contact);
        }
        setIsContactDropdownOpen(!isContactDropdownOpen);
    };

    const formatPhoneNumber = (value: string): string => {
        const cleaned = value.replace(/\D/g, '').slice(0, 12)
        const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/)

        if (!match) return value

        let formatted = ''
        if (match[1]) formatted += `(${match[1]}`
        if (match[1]?.length === 3) formatted += ') '
        if (match[2]) formatted += match[2]
        if (match[2]?.length === 3) formatted += '-'
        if (match[3]) formatted += match[3]

        return formatted
    }
    const validate = (field: string, value: string) => {
        let error = "";
        if (field === "phone_no") {
            if (!value) error = "Phone number is required.";
            // else if (value.length < 10) error = "Phone number is too short.";
        }
        setErrors((prev) => ({ ...prev, [field]: error }));
        return error === "";
    };


    const handlePhoneChange = (value: string) => {
        // const formatted = formatPhoneNumber(value);
        setFormData((prev) => ({ ...prev, phone_no: value }));
        const digits = value.replace(/\D/g, "");
        validateField("phone_no", digits);
        validate("phone_no", digits);
    };


    const validateField = (field: string, value: string) => {
        let error = ""

        if (field === "contact_name") {
            if (!value.trim()) error = "Primary contact name is required."
        }

        if (field === "email") {
            if (!value.trim()) {
                error = "Email is required."
            } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                error = "Enter a valid email."
            }
        }

        if (field === "opportunity_stage_id") {
            if (!value.trim()) error = "Stage name is required."
        }
        if (field === "pipline_id") {
            if (!value.trim()) error = "Pipeline name is required."
        }
        if (field === "owner_id") {
            if (!value.trim()) error = "Owner name is required."
        }

        // if (field === "phone_no") {
        //     const digits = value.replace(/\D/g, '');
        //     if (!digits) {
        //         error = "Phone number is required.";
        //     } else if (digits.length !== 10) {
        //         error = "Phone must be 10 digits.";
        //     }
        // }

        if (field === "opportunity_name") {
            if (!value.trim()) error = "Opportunity name is required."
        }
        // if (field === "contact_id") {
        //     if (!value.trim()) error = "contact name is required."
        // }


        setErrors((prev) => ({ ...prev, [field]: error }))
        return error === ""
    }

    const handleInputTrim = (value: string): string => {
        return value.replace(/^\s+/, "")
    }


    const handleChange = (field: string, value: string) => {
        const cleanValue = handleInputTrim(value)

        setFormData((prev) => ({ ...prev, [field]: value }))
        validateField(field, cleanValue)
    }

    // const handleContactNameChange = (value: string) => {
    //     setFormData(prev => ({
    //         ...prev,
    //         contact_name: value,
    //         contact_id: ""
    //     }));

    //     const filtered = contact.filter(c =>
    //         `${c.first_name} ${c.last_name}`.toLowerCase().includes(value.toLowerCase())
    //     );
    //     setContactSuggestions(filtered);
    //     validateField("contact_name", value);
    // };
    // const handleSelectContact = async (contact: Contact) => {
    //     setFormData((prev) => ({
    //         ...prev,
    //         contact_name: `${contact.first_name} ${contact.last_name}`,
    //         contact_id: contact.id.toString(),
    //     }));
    //     setContactSuggestions([]);

    //     try {
    //         const contactDetails = await getContactById(contact.id);
    //         if (contactDetails) {
    //             setFormData((prev) => ({
    //                 ...prev,
    //                 email: contactDetails.email || "",
    //                 phone_no: contactDetails.phone_no ? formatPhoneNumber(contactDetails.phone_no) : "",
    //             }));
    //             validateField("email", contactDetails.email || "");
    //             validateField("phone_no", contactDetails.phone_no || "");
    //         }
    //     } catch (error) {
    //         console.error("Failed to fetch contact details:", error);
    //         toast.error("Failed to fetch contact details.");
    //     }
    // };

    const handleSubmit = async () => {
        let isValid = true
        Object.entries(formData).forEach(([field, value]) => {
            const valid = validateField(field, value as string)
            if (!valid) isValid = false
        })

        if (!isValid) return
        setLoading(true)

        try {
            const formattedPhoneNo = formData.phone_no ? formatPhoneNumber(formData.phone_no) : "";

            const dataToSend = Object.entries({
                ...formData,
                phone_no: formattedPhoneNo,
                followers: formData.followers,
                opportunity_value: formData.opportunity_value
                    ? Number(formData.opportunity_value)
                    : null,
            })
                .filter(([_, value]) => {
                    if (value === "" || value === null || value === undefined) return false;
                    if (Array.isArray(value) && value.length === 0) return false;
                    return true;
                })
                .reduce((obj, [key, value]) => {
                    obj[key] = value;
                    return obj;
                }, {} as Record<string, any>);

            await createOpportunity(dataToSend);
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities)
            toast.success("Opportunity added successfully", { duration: 3000 });
            resetForm();
            onOpenChange(false);
        } catch (error) {
            const err = error as AxiosError<any>
            console.error("Error creating opportunity:", err)

            const responseMessage =
                err.response?.data?.message ||
                "Something went wrong while submitting the form."

            const fieldErrors = err.response?.data?.errors

            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string")

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg))
                } else {
                    toast.error(responseMessage, { duration: 3000 })
                }
            } else {
                toast.error(responseMessage, { duration: 3000 })
            }
        } finally {
            setLoading(false)
        }
    }


    // const safeFetch = async <T,>(fn: () => Promise<T>, setter: React.Dispatch<React.SetStateAction<T>>) => {
    //     try {
    //         const res = await fn();
    //         setter(res);
    //         // console.log(fn.name, res);
    //     } catch (error) {
    //         console.error(`Failed to fetch ${fn.name}:`, error);
    //     }
    // };
    const safeFetch = async <T,>(
        fn: () => Promise<T>,
        setter: React.Dispatch<React.SetStateAction<T>>
    ): Promise<void> => {
        try {
            const res = await fn();
            setter(res);
        } catch (error) {
            console.error(`Failed to fetch ${fn.name}:`, error);
        }
    };


    const fetchStagesForPipeline = async (pipelineId: number) => {
        setIsStagesLoading(true);
        try {
            if (pipelineId) {
                const res = await getOpportunityStages(pipelineId);
                setStages(res);
            }
            // console.log("stages", res);
        } catch (error) {
            console.error("Failed to fetch opportunity stages:", error);
        } finally {
            setIsStagesLoading(false);
        }
    };

    // useEffect(() => {
    //     Promise.all([
    //         safeFetch(getPipelines, setPipelines),
    //         safeFetch(getStatuses, setStatuses),
    //         safeFetch(getTags, setTags),
    //         safeFetch(getIndustryTypes, setIndustryTypes),
    //         safeFetch(getEmployees, setEmployees),
    //         safeFetch(getContact, setContact),
    //     ]);

    // }, []);

    useEffect(() => {
        const loadData = async () => {
            await Promise.allSettled([
                safeFetch(getPipelines, setPipelines),
                safeFetch(getStatuses, setStatuses),
                safeFetch(getTags, setTags),
                safeFetch(getIndustryTypes, setIndustryTypes),
                safeFetch(getEmployees, setEmployees),
                safeFetch(getContact, setContact),
                safeFetch(getSources, setSources),
            ]);
        };

        loadData();
    }, []);


    // const memoArr = useMemo(() => [1, 2, 3], []);

    useEffect(() => {

        if (stageId) {
            setFormData((prev) => ({ ...prev, opportunity_stage_id: stageId }));
        }
        (async function () {
            if (pipeline && pipeline.id !== 0) {
                await fetchStagesForPipeline(pipeline.id);
                setFormData((prev) => ({ ...prev, pipline_id: pipeline.id }));
            } else if (selectedPipeline) {
                await fetchStagesForPipeline(selectedPipeline);
                setFormData((prev) => ({ ...prev, pipline_id: selectedPipeline.toString() }));
            }
        })()
    }, [stageId, pipeline, open])
 const permission = usePermissionStore((state) => state.permissions);
    return (
        <Dialog
            open={open}
            onOpenChange={(open) => {
                onOpenChange(open);
                if (!open) {
                    resetForm()
                }
            }}
        >
            {permission.includes('opportunities.add') && 
            <DialogTrigger asChild>
                {type === "column" ? (
                    <CirclePlus className="h-5 w-5 cursor-pointer hover:scale-110" />
                ) : (
                    <Button
                        variant="default"
                        size="icon"
                        onClick={() => onOpenChange(true)}
                        className={`hover:bg-[var(--crm-btnHover-color)] bg-[var(--crm-btn-color)] hover:shadow ${type === "grid" ? "w-auto" : ""} px-4`}
                    >
                        <CirclePlus className="h-4 w-4" />
                        {type === 'grid' ? 'Add Opportunity' : ''}
                    </Button>
                )}
            </DialogTrigger>
}

            <DialogContent className="w-[95vw] sm:w-[600px] md:w-[720px] lg:w-[960px] xl:w-[1040px] p-0 overflow-hidden rounded-2xl">
                <div className="grid h-[95vh] grid-rows-[auto,1fr,auto]">
                    <div className="px-6 pt-6 pb-2">
                        <DialogHeader className="items-start">
                            <DialogTitle className="text-base sm:text-lg md:text-xl lg:text-2xl font-semibold">
                                Add Opportunity
                            </DialogTitle>
                        </DialogHeader>
                    </div>
                    {loading && (
                        <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-2xl">
                            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                            <p className="mt-2 text-gray-600 text-sm">Submitting contact data...</p>
                        </div>
                    )}
                    <div className="px-6 overflow-y-auto">
                        <section className="py-2">
                            <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">
                                Contact Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="relative space-y-2" ref={contactDropdownRef}>
                                    <Label>
                                        Primary Contact Name
                                        <span className="text-red-500">*</span>
                                    </Label>

                                    <div className="relative">
                                        <Input
                                            ref={contactInputRef}
                                            placeholder="Search contact"
                                            value={formData.contact_name}
                                            onChange={(e) => handleContactNameChange(e.target.value)}
                                            onFocus={handleContactInputFocus}
                                            onBlur={handleContactInputBlur}
                                            autoComplete="off"
                                            className="w-full pr-20"
                                        />

                                        <div className="absolute right-1 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                            {(formData.contact_name || formData.contact_id) && (
                                                <button
                                                    type="button"
                                                    onClick={clearContactSelection}
                                                    className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
                                                >
                                                    <X className="w-4 h-4" />
                                                </button>
                                            )}
                                            <button
                                                type="button"
                                                onClick={toggleContactDropdown}
                                                className="p-1 hover:bg-gray-100 rounded text-gray-400 hover:text-gray-600"
                                            >
                                                <ChevronDown className={`w-4 h-4 transition-transform ${isContactDropdownOpen ? 'rotate-180' : ''}`} />
                                            </button>
                                        </div>
                                    </div>

                                    {isContactDropdownOpen && (
                                        <div className="absolute w-full bg-white border border-gray-300 rounded max-h-40 overflow-y-auto z-50 shadow-lg">
                                            {contactSuggestions.length > 0 ? (
                                                <>
                                                    {contactSuggestions.map((contactItem) => {
                                                        const fullName = `${contactItem.first_name} ${contactItem.last_name}`;
                                                        const isSelected = formData.contact_id === contactItem.id.toString();

                                                        return (
                                                            <div
                                                                key={contactItem.id}
                                                                onClick={() => handleSelectContact(contactItem)}
                                                                className={`px-3 py-2 cursor-pointer hover:bg-gray-100 text-sm border-l-2 ${isSelected
                                                                    ? 'bg-blue-50 border-blue-500 text-blue-700'
                                                                    : 'border-transparent'
                                                                    }`}
                                                            >
                                                                {fullName}
                                                            </div>
                                                        );
                                                    })}

                                                    {formData.contact_name.trim() &&
                                                        !contactSuggestions.some(
                                                            (c) => `${c.first_name} ${c.last_name}`.toLowerCase() === formData.contact_name.toLowerCase()
                                                        ) && (
                                                            <></>
                                                            // <div className="px-3 py-2 text-sm text-gray-500 border-t border-gray-100 bg-gray-50">
                                                            //     Add new contact: "<span className="font-semibold text-gray-700">{formData.contact_name}</span>"
                                                            // </div>
                                                        )}
                                                </>
                                            ) : (
                                                <div className="px-3 py-2 text-sm text-gray-500">
                                                    {formData.contact_name.trim() ? 'No contacts found' : 'No contacts available'}
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    {errors.contact_name && (
                                        <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.contact_name}
                                        </p>
                                    )}
                                </div>


                                <div className="space-y-2">
                                    <Label>Primary Email</Label>
                                    <Input
                                        placeholder="Enter Primary Email"
                                        value={formData.email}
                                        readOnly={true}
                                        onChange={(e) => handleChange("email", e.target.value)}
                                    />
                                    {errors.email && (
                                        <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.email}
                                        </p>
                                    )}
                                    {isContactLoading && <Loader size={20} />}
                                </div>
                                {/* <div className="space-y-2">
                                    <Label>Primary Phone No</Label>
                                    <div className="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300">
                                        <div className="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                            <img
                                                src="/images/clientdetail/flagIcon.svg"
                                                alt="US Flag"
                                                className="w-5 h-5 object-contain"
                                            />
                                            <ChevronDown className="w-3 h-3 text-gray-500" />
                                        </div>

                                        <input
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder="Enter Primary Phone No"
                                            className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                            value={formData.phone_no}
                                            // onChange={(e) => handleChange("phone", e.target.value)}
                                            // onChange={(e) => {
                                            //     let digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10)
                                            //     digitsOnly = handleInputTrim(digitsOnly)
                                            //     handleChange("phone_no", digitsOnly)
                                            // }}
                                            onChange={(e) => handlePhoneChange(e.target.value)}
                                        />
                                    </div>
                                    {errors.phone_no && (
                                        <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.phone_no}
                                        </p>
                                    )}
                                </div> */}
                                <CustomPhoneInput
                                    label="Primary Phone No"
                                    placeholder="Enter Primary Phone No"
                                    value={formData.phone_no}
                                    readOnly={true}
                                    onChange={handlePhoneChange}
                                    onCountryCodeChange={(code: string) => setFormData((prev) => ({ ...prev, phone_country_code: code }))}
                                    error={errors.phone_no}
                                />
                            </div>
                        </section>

                        <section className="py-6">
                            <h3 className="font-semibold text-foreground mb-4 border-b-2 border-gray-200 pb-1">
                                Opportunity Details
                            </h3>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label>
                                        Opportunity Name<span className="text-red-500">*</span>
                                    </Label>
                                    <Input
                                        placeholder="Enter Opportunity Name"
                                        value={formData.opportunity_name}
                                        onChange={(e) =>
                                            handleChange("opportunity_name", e.target.value)
                                        }
                                    />
                                    {errors.opportunity_name && (
                                        <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.opportunity_name}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-2">
                                    <Label>Pipeline<span className="text-red-500">*</span></Label>
                                    <Select
                                        onValueChange={(val) => {
                                            handleChange("pipline_id", val);
                                            if (val) {
                                                fetchStagesForPipeline(Number(val));
                                                // setFormData((prev) => ({ ...prev, stage: "" }));
                                            }
                                            // fetchStagesForPipeline(Number(val));
                                        }}
                                        //  value={selectedPipeline?.toString() || ""}
                                        value={formData?.pipline_id?.toString() || ""}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Pipeline" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {pipelines.length > 0 ? (
                                                    pipelines.map((pipeline) => (
                                                        <SelectItem key={pipeline.id} value={pipeline.id.toString()}>
                                                            {pipeline.name}
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    <div className="px-4 py-2 text-muted-foreground text-sm">
                                                        No data found
                                                    </div>
                                                )}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    {errors.pipline_id && (
                                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                                <AlertCircle className="w-4 h-4" />
                                                {errors.pipline_id}
                                            </p>
                                        )}
                                </div>
                                {/* <div className="space-y-2">
                                    <Label>contact <span className="text-red-500">*</span></Label>
                                    <Select onValueChange={(val) => handleChange("contact_id", val)}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select contact" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectGroup>
                                                {contact.length > 0 ? (
                                                    contact.map((contact) => (
                                                        <SelectItem key={contact.id} value={contact.id.toString()}>
                                                            {contact.first_name} {contact.last_name}
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    <div className="px-4 py-2 text-muted-foreground text-sm">
                                                        No data found
                                                    </div>
                                                )}
                                            </SelectGroup>
                                        </SelectContent>
                                    </Select>
                                    {errors.contact_id && (
                                        <p className="flex items-center gap-1 text-sm text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.contact_id}
                                        </p>
                                    )}
                                </div> */}

                                <div className="space-y-2">
                                    <>
                                        <Label>Stage<span className="text-red-500">*</span></Label>
                                        <Select
                                            onValueChange={(val) => handleChange("opportunity_stage_id", val)}
                                            value={formData.opportunity_stage_id || ""}
                                        >
                                            <SelectTrigger className="w-full">
                                                <SelectValue placeholder="Select Stage" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {isStagesLoading ? (
                                                    <div className="px-4 py-2 text-muted-foreground text-sm flex items-center justify-center">
                                                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-gray-900 mr-2"></div>
                                                        Loading stages...
                                                    </div>
                                                ) : stages.length > 0 ? (
                                                    stages.map((stage) => (
                                                        <SelectItem key={stage.id} value={stage.id.toString()}>
                                                            {stage.name}
                                                        </SelectItem>
                                                    ))
                                                ) : (
                                                    <div className="px-4 py-2 text-muted-foreground text-sm">
                                                        No data found
                                                    </div>
                                                )}
                                            </SelectContent>
                                        </Select>
                                        {errors.opportunity_stage_id && (
                                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                                <AlertCircle className="w-4 h-4" />
                                                {errors.opportunity_stage_id}
                                            </p>
                                        )}
                                    </>
                                </div>

                                <div className="space-y-2">
                                    <Label>Status</Label>
                                    <Select onValueChange={(val) => handleChange("opportunity_status_id", val)}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Status" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {statuses.length > 0 ? (
                                                statuses.map((status) => (
                                                    <SelectItem key={status.id} value={status.id.toString()}>
                                                        {status.status}
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-muted-foreground text-sm">
                                                    No data found
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="space-y-2">
                                    <Label>Value</Label>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        placeholder="Enter Value"
                                        value={formData.opportunity_value}
                                        // onChange={(e) => handleChange("opportunity_value", e.target.value)}
                                        onChange={(e) => {
                                            const val = e.target.value
                                            handleChange("opportunity_value", val === "" ? "" : String(Number(val)))
                                        }}

                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label>Owner<span className="text-red-500">*</span></Label>
                                    <Select onValueChange={(val) => handleChange("owner_id", val)}>
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Owner" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {employees.length > 0 ? (
                                                employees.map((emp) => (
                                                    <SelectItem key={emp.id} value={emp.id.toString()}>
                                                        {emp.username}
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-muted-foreground text-sm">
                                                    No data found
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                    {errors.owner_id && (
                                        <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                            <AlertCircle className="w-4 h-4" />
                                            {errors.owner_id}
                                        </p>
                                    )}
                                </div>

                                {/* <div className="space-y-2">
                                    <Label>Followers</Label>
                                    <Select
                                        onValueChange={(val) => handleChange("follower_id", val)}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Followers" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {employees.length > 0 ? (
                                                employees.map((emp) => (
                                                    <SelectItem key={emp.id} value={emp.id.toString()}>
                                                        {emp.username}
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-muted-foreground text-sm">
                                                    No data found
                                                </div>
                                            )
                                            }
                                        </SelectContent>
                                    </Select>
                                </div> */}
                                <div className="space-y-2">
                                    <Label>Followers</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full justify-between overflow-x-auto overflow-y-hidden"
                                            >
                                                {!formData.followers || formData.followers.length === 0 ? (
                                                    <span className="text-slate-500">Select Followers</span>
                                                ) : formData.followers.length === 1 ? (
                                                    employees.find(emp => emp.id === formData.followers[0])?.username || ""
                                                ) : (
                                                    `${formData.followers.length} selected`
                                                )}
                                                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>

                                        <PopoverContent
                                            align="start"
                                            sideOffset={4}
                                            style={{ width: 'var(--radix-popover-trigger-width)' }}
                                            className="p-2 max-h-[200px] overflow-y-auto"
                                        >
                                            {employees.length === 0 ? (
                                                <div className="text-sm text-gray-500 p-2 text-center">
                                                    No employees found
                                                </div>
                                            ) : (
                                                <div className="flex flex-col gap-2">
                                                    {employees.map(emp => {
                                                        const isSelected = formData?.followers?.includes(emp?.id);
                                                        const toggleFollower = () => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                followers: isSelected
                                                                    ? prev.followers.filter(id => id !== emp.id)
                                                                    : [...prev.followers, emp.id],
                                                            }));
                                                        };

                                                        return (
                                                            <label
                                                                key={emp.id}
                                                                className="flex items-center space-x-2 cursor-pointer"
                                                            >
                                                                <Checkbox
                                                                    checked={isSelected}
                                                                    onCheckedChange={toggleFollower}
                                                                    className="h-5 w-5 border border-gray-300"
                                                                />
                                                                <span className="text-sm">{emp.username}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div className="space-y-2">
                                    <Label>Business Name</Label>
                                    <Input
                                        placeholder="Enter Business Name"
                                        value={formData.business_name}
                                        onChange={(e) =>
                                            handleChange("business_name", e.target.value)
                                        }
                                    />
                                </div>

                                <div className="space-y-2">
                                    {/* <Label>Source</Label>
                                    <Input
                                        placeholder="Enter Source"
                                        value={formData.opportunity_source}
                                        onChange={(e) => handleChange("opportunity_source", e.target.value)}
                                    /> */}
                                    <SourceSelect onChange={(e) => handleChange("opportunity_source", e)} sources={sources} value={formData.opportunity_source} setValue={(val: any) =>
                                        setFormData((prev) => ({ ...prev, source_id: val }))
                                    } />
                                </div>

                                <div className="space-y-2">
                                    <Label>Tags</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button
                                                type="button"
                                                variant="outline"
                                                className="w-full justify-between"
                                            >
                                                {formData.tags.length === 0
                                                    ? <span className='text-slate-500' >Select Tags</span>
                                                    : formData.tags.length === 1
                                                        ? tags.find(tag => tag.id === formData.tags[0])?.name
                                                        : `${formData.tags.length} selected`}
                                                <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                            </Button>
                                        </PopoverTrigger>

                                        <PopoverContent
                                            align="start"
                                            sideOffset={4}
                                            style={{ width: 'var(--radix-popover-trigger-width)' }}
                                            className="max-h-[200px] overflow-y-auto"
                                        >
                                            {tags.length === 0 ? (
                                                <div className="px-4 py-2 text-muted-foreground text-sm">
                                                    No tags found
                                                </div>
                                            ) : (
                                                <div className="flex flex-col gap-2">
                                                    {tags.map(tag => {
                                                        const isSelected = formData.tags.includes(tag.id);

                                                        const toggleTag = () => {
                                                            setFormData(prev => ({
                                                                ...prev,
                                                                tags: isSelected
                                                                    ? prev.tags.filter(id => id !== tag.id)
                                                                    : [...prev.tags, tag.id],
                                                            }));
                                                        };

                                                        return (
                                                            <label
                                                                key={tag.id}
                                                                className="flex items-center space-x-2 cursor-pointer "
                                                            >
                                                                <Checkbox
                                                                    checked={isSelected}
                                                                    onCheckedChange={toggleTag}
                                                                    className="h-5 w-5 border border-gray-300"
                                                                />
                                                                <span className="text-sm">{tag.name}</span>
                                                            </label>
                                                        );
                                                    })}
                                                </div>
                                            )}
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div className="space-y-2">
                                    <Label>Industry Type</Label>
                                    <Select
                                        onValueChange={(val) => handleChange("industry_type_id", val)}
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue placeholder="Select Industry Type" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {industryTypes.length > 0 ? (
                                                industryTypes.map((industry) => (
                                                    <SelectItem key={industry.id} value={industry.id.toString()}>
                                                        {industry.name}
                                                    </SelectItem>
                                                ))
                                            ) : (
                                                <div className="px-4 py-2 text-muted-foreground text-sm">
                                                    No data found
                                                </div>
                                            )}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </section>
                    </div>

                    <div className="px-6 py-2 bg-background flex flex-col sm:flex-row justify-end gap-2 w-full">
                        <DialogClose asChild>
                            <Button variant="outline" className="w-[155px] h-[48px]" onClick={resetForm}>
                                Cancel
                            </Button>
                        </DialogClose>
                        <Button className="w-[155px] h-[48px] bg-[var(--crm-btn-color)]"
                            onClick={handleSubmit}>
                            Create
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    )
}