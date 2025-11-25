import { getContactById, getHomeRequirements, updateContactsBId, verifyEmail, updateProfilePicture, getCountries, getTags, getRelationships, getStatesByCountry, getCitiesByState } from '@/api/contact';
import FolderIcon from '@/assets/Contact/FolderIcon.svg';
import MessageSquareMoreIcon from '@/assets/Contact/MessageIcon.svg';
import TagIcon from '@/assets/Contact/TagsIcon.svg';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { useContactStore } from '@/stores/contactStore';
import { format } from 'date-fns';
import { Mail, Phone, Folder, Tag, ChevronDown, Pencil, MessageSquareMore, CircleCheckBig, MessageCircle, Loader2 } from 'lucide-react';
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import React, { useEffect, useState } from 'react';
import { Control, Controller, FieldPath, useForm } from "react-hook-form";
import PhoneInput from "react-phone-input-2";
import 'react-phone-input-2/lib/style.css';
import { toast } from '@/lib/toast-utils'
import { Skeleton } from '@/components/ui/skeleton';
import { usePermissionStore } from '@/stores/permissionStore';
import ShowAllTagsAddNewTags from './dialogs/ShowAllTagsAddNewTags';
import { Option } from '@/types/api';
import { SelectField } from '../form/SelectField';
import { getUserLocation } from '@/api/Employee';
import { getSources } from '@/api/Opportunity';
import { SourceSelect } from './sourceSelect';
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search';

interface ContactFormValues {
    username: string;
    tags: string[];
    personalNo: string;
    workNo: string;
    phone_number_country_code: string;
    home_phone_number_country_code: string;
    email: string;
    business_email: string;
    home_budget: string;
    preferredArea: string;
    homeType: string;
    intendToBuy: string;
    homeRequirement: string;
    employerName: string;
    job_title: string;
    gender: string;
    business_name: string;
    industry: string;
    linkedin_url: string;
    facebook_url: string;
    instagram_url: string;
    secondaryName: string;
    secondaryContactNo: string;
    secondaryEmail: string;
    relationship: string;
    estimatedMoveInDate: Date | null;
    aboutClient: string;
    specialInstruction: string;
    totalFamilyMembers: string;
    knowAboutUs: string;
    businessName: string;
    first_contact_date: Date | null;
    second_contact_date: Date | null;
    country: string;
    state: string;
    city: string;
    zip_code: string;
    notes: string;
    currentlyRenting: string;
    howManyChildren: string;
    realtorName: string;
    realtorEmail: string;
    realtorPhoneNo: string;
    brokerage: string;
    comment: string;
    documentUpload?: File | null;
    first_name: string;
    home_phone_no: string;
    last_name: string;
    office_no: string;
    phone_no: string;
    status: string;
    dnd_call: number,
    dnd_mail: number,
    dnd_sms: number,
    dnd_whatsapp: number,
    dnd_all: number,
    is_business_email_verified: number,
    is_email_verified: number,
    secondary_contacts: {
        first_name: string | null;
        relationship: string | null;
        email: string | null;
        mobile_no: string | null;
    }
    social_reference: string;
    country_id: string;
    state_id: string;
    city_id: string;
    source: string;      // selected source name for UI
    source_id: string;   // real id to send to backend
    owner_id: string;
    followers: string[];
}

interface SelectOption {
    value: string;
    label: string;
}

interface FormInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    type?: string;
    onChangeFn?: () => void
    externalError?: string
}

interface PhoneInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    handleInputTrim?: (value: string) => string;
    onCountryCodeChange?: (code: string) => void;
}

interface DatePickerInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder?: string;
}

interface FormSelectProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    options: SelectOption[];
}

interface FormMultiSelectProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    options: SelectOption[];
}

interface FormTextareaProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
}

interface CollapsibleSectionProps {
    title: string;
    isCollapsed: boolean;
    // onToggle: () => void;
    onToggle: (sectionId: string) => void;
    children: React.ReactNode;
    sectionId: string;
    activeSection: string | null;
}

type Tag = {
    id: number | string;
    name: string;
};
const FormInput: React.FC<FormInputProps> = ({
    control,
    name,
    label,
    placeholder,
    type = "text",
    onChangeFn,
    externalError,
}) => (
    <FormField
        control={control}
        name={name}
        rules={{
            required:
                ["first_name", "phone_no", "email"].includes(name)
                    ? `${label || "This field"} is required`
                    : false,
            pattern:
                (name === "home_budget")
                    ? {
                        value: /^\d+(\.\d+)?$/,
                        message: "Only numbers or decimal values are allowed",
                    }
                    : (name === "email" || name === "business_email")
                        ? {
                            value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                            message: "Invalid email address",
                        }
                        : undefined
        }}
        render={({ field, fieldState: { error } }) => (
            <FormItem className="relative">
                <FormLabel>{label}</FormLabel>
                <FormControl>
                    <Input
                        type={type}
                        placeholder={placeholder}
                        {...field}
                        maxLength={50}
                        value={typeof field.value === "string" ? field.value : ""}
                        className={`w-full ${error ? "border-destructive focus:border-destructive" : ""
                            }`}
                        onChange={(e) => {
                            field.onChange(e) // keep react-hook-form in sync
                            onChangeFn?.() // trigger custom handler
                        }}
                    />
                </FormControl>
                {(error || externalError) && (
                    <div className="text-destructive text-sm">
                        {error?.message || externalError}
                    </div>
                )}
            </FormItem>
        )}
    />
)


const formatPhoneNumber = (value: string): string => {
    const cleaned = value.replace(/\D/g, "").slice(0, 10);
    const match = cleaned.match(/^(\d{0,3})(\d{0,3})(\d{0,4})$/);

    if (!match) return value;

    let formatted = "";
    if (match[1]) formatted += `(${match[1]}`;
    if (match[1]?.length === 3) formatted += ") ";
    if (match[2]) formatted += match[2];
    if (match[2]?.length === 3) formatted += "-";
    if (match[3]) formatted += match[3];

    return formatted;
};

export const PhoneInputField: React.FC<PhoneInputProps> = ({
    control,
    name,
    label,
    placeholder,
    onCountryCodeChange,
}) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const { value, onChange } = field;

                return (
                    <FormItem>
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                            <PhoneInput
                                country="in"
                                enableSearch
                                inputProps={{
                                    name,
                                    required: true,
                                    placeholder,
                                    autoFocus: false,
                                }}
                                inputClass="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                containerClass="w-full"
                                value={typeof value === "string" ? value : ""}
                                onChange={(value, data) => {
                                    onChange(value);
                                    if (onCountryCodeChange && data && typeof data === "object") {
                                        const dialCode = (data as any).dialCode || "";
                                        onCountryCodeChange(dialCode);
                                    }
                                }}
                            />
                        </FormControl>
                    </FormItem>
                );
            }}
        />
    );
};

export const DatePickerInput: React.FC<DatePickerInputProps> = ({
    control,
    name,
    label,
    placeholder = 'Pick a date',
}) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                // Narrow the value to `Date | undefined`
                const dateValue: Date | undefined = field.value instanceof Date
                    ? field.value
                    : typeof field.value === 'string' && field.value !== ''
                        ? new Date(field.value)
                        : undefined;

                return (
                    <FormItem className="flex flex-col">
                        <FormLabel>{label}</FormLabel>
                        <Popover>
                            <PopoverTrigger asChild>
                                <FormControl>
                                    <Button
                                        variant="outline"
                                        className={cn(
                                            'w-full pl-3 text-left font-normal bg-white',
                                            !dateValue && 'text-muted-foreground'
                                        )}
                                    >
                                        {dateValue ? format(dateValue, 'PPP') : <span>{placeholder}</span>}
                                        <img
                                            src="/images/clientdetail/calenderIcon.svg"
                                            alt="calendericon"
                                            className="ml-auto h-4 w-4 opacity-50"
                                        />
                                    </Button>
                                </FormControl>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                    mode="single"
                                    selected={dateValue}
                                    onSelect={field.onChange}
                                    initialFocus
                                />
                            </PopoverContent>
                        </Popover>
                        <FormMessage />
                    </FormItem>
                );
            }}
        />
    );
};

const FormSelect: React.FC<FormSelectProps> = ({ control, name, label, placeholder, options }) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem>
                <FormLabel>{label}</FormLabel>
                <Select onValueChange={field.onChange} value={typeof field.value === "string" ? field.value : ""}>
                    <FormControl>
                        <SelectTrigger className={`w-full`}>
                            <SelectValue placeholder={placeholder} />
                        </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                        {options.length > 0 ? (
                            options.map(option => (
                                <SelectItem key={option.value} value={option.value}>
                                    {option.label}
                                </SelectItem>
                            ))
                        ) : (
                            <p className="p-2 text-sm text-muted-foreground text-center w-full">
                                No data found
                            </p>
                        )}
                    </SelectContent>
                </Select>
            </FormItem>
        )}
    />
);

export const FormMultiSelect: React.FC<FormMultiSelectProps> = ({
    control,
    name,
    label,
    placeholder,
    options,
}) => {
    const [open, setOpen] = useState(false);

    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => {
                const selectedValues: string[] = Array.isArray(field.value)
                    ? field.value
                    : [];

                const toggleValue = (val: string) => {
                    let newValues;
                    newValues = selectedValues.includes(val)
                        ? selectedValues.filter(v => v !== val)
                        : Array.from(new Set([...selectedValues, val])); // remove duplicates
                    field.onChange(newValues);
                };

                const getDisplayText = () => {
                    if (selectedValues.length === 0) return placeholder;
                    if (selectedValues.length === 1)
                        return (
                            options.find((opt) => opt.value === selectedValues[0])?.label || ""
                        );
                    return `${selectedValues.length} selected`;
                };

                return (
                    <FormItem>
                        <FormLabel>{label}</FormLabel>
                        <FormControl>
                            <Popover open={open} onOpenChange={setOpen}>
                                <PopoverTrigger asChild>
                                    <Button
                                        type="button"
                                        variant="outline"
                                        role="combobox"
                                        className="w-full justify-between bg-white"
                                    >
                                        {getDisplayText()}
                                        <ChevronDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent
                                    style={{ width: 'var(--radix-popover-trigger-width)' }}
                                    className="p-2 max-h-[200px] overflow-y-auto z-0"
                                >
                                    <div className="flex flex-col gap-2">
                                        {options.length > 0 ? (
                                            options.map((option) => (
                                                <label
                                                    key={option.value}
                                                    className="flex items-center space-x-2 cursor-pointer"
                                                >
                                                    <Checkbox
                                                        checked={selectedValues.includes(option.value)}
                                                        onCheckedChange={() => toggleValue(option.value)}
                                                        className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:border-[var(--crm-btn-color)]"
                                                    />
                                                    <span>{option.label}</span>
                                                </label>
                                            ))
                                        ) : (
                                            <p className="p-2 text-sm text-muted-foreground text-center w-full">
                                                No data found
                                            </p>
                                        )}
                                    </div>
                                </PopoverContent>
                            </Popover>
                        </FormControl>
                    </FormItem>
                );
            }}
        />
    );
};

const FormTextarea: React.FC<FormTextareaProps> = ({ control, name, label, placeholder }) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                    <Textarea placeholder={placeholder} {...field} maxLength={300} className={`resize-none h-10 w-full px-3 py-2 text-sm leading-tight`} value={typeof field.value === 'string' ? field.value : ''} />
                </FormControl>
            </FormItem>
        )}
    />
);

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
    title,
    sectionId,
    activeSection,
    onToggle,
    children,
}) => {
    const isCollapsed = activeSection !== sectionId;

    return (
        <div>
            <div
                className="cursor-pointer font-semibold text-base mb-2 flex items-center justify-between"
                onClick={() => onToggle(sectionId)}
            >
                {title && <span className="font-semibold text-base text-[#0F172A]">{title}</span>}

                <span
                    className={`flex items-center gap-2 text-xs ${title === '' ? 'block md:hidden' : ''
                        }`}
                >
                    {isCollapsed ? (
                        <img src="/images/clientdetail/Downarrow.svg" alt="arrowIcon" />
                    ) : (
                        <img src="/images/clientdetail/Uparrow.svg" alt="arrowIcon" />
                    )}
                </span>
            </div>

            {!isCollapsed && (
                <div
                    className={`space-y-3 pt-2 ${title === '' ? 'border-none' : 'border-t-1'
                        }`}
                >
                    {children}
                </div>
            )}
        </div>
    );
};

const handleVerifyEmail = async (email: string, setVerified: any, setError: any) => {
    try {
        const response = await verifyEmail({ email: email })
        if (response.verified) {
            // toast.success('Email is verified', { duration: 3000 })
            setVerified(true)
        } else {
            setError(response?.details?.deliverability)
            // toast.error('Email is not verified: ' + response?.details?.deliverability, { duration: 3000 })
            toast.error('Email is not valid!', { duration: 3000 })
        }
    } catch (error) {
        // toast.error('Failed to verify email!', { duration: 3000 })
        setError('Failed to verify email!')
    } finally {
        setTimeout(() => setError(''), 3000)
    }
};

const CheckboxRow = ({ label, checked, onChange, isHeader = false }: any) => {
    if (isHeader) {
        return (
            <div className="py-2">
                <h3 className="text-md font-semibold text-gray-900">{label}</h3>
            </div>
        );
    }

    return (
        <div className="flex items-center justify-between py-3">
            <label className="text-md text-gray-900 font-semibold">{label}</label>
            {/* <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="h-4 w-4 bg-[#EEF0FE] text-[var(--crm-btn-color)] border-[var(--crm-btn-color)]"
            /> */}
            <Checkbox
                checked={checked}
                onCheckedChange={(e) => onChange(e)}
                className="border border-gray-300 bg-white data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:border-[var(--crm-btn-color)]"
            />
        </div>
    );
};

function ClientDetailSkeleton() {
    return (
        <div className="rounded-xl border p-2 shadow-sm h-[calc(100vh-50px)] flex flex-col">
            {/* Header */}
            <div className="flex items-center gap-4 px-4 py-4 bg-white lg:sticky lg:top-0 lg:z-10 lg:w-full lg:h-20">
                {/* Avatar */}
                <div className="relative w-12 h-12">
                    <Skeleton className="w-12 h-12 rounded-full" />
                    <Skeleton className="absolute bottom-0 right-0 w-5 h-5 rounded-md" />
                </div>

                {/* Name + tags */}
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-32" />
                    <div className="flex gap-2 flex-wrap">
                        <Skeleton className="h-5 w-16 rounded-md" />
                        <Skeleton className="h-5 w-12 rounded-md" />
                        <Skeleton className="h-5 w-10 rounded-md" />
                    </div>
                </div>

                {/* Collapse arrow */}
                <div className="ml-auto">
                    <Skeleton className="w-5 h-5 rounded" />
                </div>
            </div>

            {/* Sticky icons row */}
            <div className="hidden lg:flex lg:sticky lg:top-20 lg:z-10 lg:w-full lg:py-4 justify-between text-gray-600 flex-shrink-0 px-4 bg-white border-b">
                <div className="flex gap-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="w-8 h-8 rounded-md" />
                    ))}
                </div>
                <Skeleton className="w-8 h-8 rounded-md" />
            </div>

            {/* Form sections */}
            <div className="w-full flex-1 overflow-y-auto px-4 mt-2 space-y-6">
                {/* Contact Overview */}
                <div>
                    <Skeleton className="h-5 w-32 mb-3" />
                    <div className="space-y-3">
                        {Array.from({ length: 6 }).map((_, i) => (
                            <Skeleton key={i} className="h-10 w-full rounded-md" />
                        ))}
                    </div>
                </div>

                {/* General Info */}
                <div>
                    <Skeleton className="h-5 w-40 mb-3" />
                    <div className="space-y-3">
                        {Array.from({ length: 5 }).map((_, i) => (
                            <Skeleton key={i} className="h-10 w-full rounded-md" />
                        ))}
                    </div>
                </div>

                {/* Additional Info */}
                <div>
                    <Skeleton className="h-5 w-44 mb-3" />
                    <div className="space-y-3">
                        {Array.from({ length: 2 }).map((_, i) => (
                            <Skeleton key={i} className="h-10 w-full rounded-md" />
                        ))}
                    </div>
                </div>

                {/* Realtor Details */}
                <div>
                    <Skeleton className="h-5 w-40 mb-3" />
                    <div className="space-y-3">
                        {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-10 w-full rounded-md" />
                        ))}
                    </div>
                </div>
            </div>

            {/* Submit button */}
            <div className="pt-4 pb-2 lg:sticky lg:bottom-0 lg:z-10 bg-white">
                <Skeleton className="h-10 w-full rounded-md" />
            </div>
        </div>
    )
};

function Clientdetailform({ contactId, setActiveTab, setProfileData }: any) {
    // const [collapsed, setCollapsed] = useState(true);
    const [collapsedAll, setCollapsedAll] = useState(true);
    // const [collapsedTwo, setCollapsedTwo] = useState(true);
    // const [collapsedThree, setCollapsedThree] = useState(true);
    // const [collapsedFour, setCollapsedFour] = useState(true);
    const [activeSection, setActiveSection] = useState<string | null>('contactOverview');

    const [isSubmitting, setIsSubmitting] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    // const [uploadedProfileFile, setUploadedProfileFile] = useState<string | null>(null);

    //api data fetching
    const [countryOptions, setCountryOptions] = useState<SelectOption[]>([]);
    const [stateOptions, setStateOptions] = useState<SelectOption[]>([]);
    const [cityOptions, setCityOptions] = useState<SelectOption[]>([]);
    const [contact, setContact] = useState<any>(null);
    const [openShowAllTags, setOpenShowAllTags] = useState(false);
    const setIsAnyThingChangedInContactDetails = useContactStore((state) => state.setIsAnyThingChangedInContactDetails)
    const isAnyThingChangedInContactDetails = useContactStore((state) => state.isAnyThingChangedInContactDetails)

    // const [cityOptions, setCityOptions] = useState<SelectOption[]>([]); //Shaheer: Razak i commented because creating build issues
    // const [priceRangeOptions, setPriceRangeOptions] = useState<SelectOption[]>([]); //Shaheer: Razak i commented because creating build issues
    const [homeRequirementOptions, setHomeRequirementOptions] = useState<SelectOption[]>([]);
    const [tagOptions, setTagOptions] = useState<SelectOption[]>([]);
    const [homeTypeOptions, setHomeTypeOptions] = useState<SelectOption[]>([]);
    const [hearAboutOptions, setHearAboutOptions] = useState<SelectOption[]>([
        { value: 'friend_or_colleague', label: 'Friend or Colleague' },
        { value: "google_search", label: 'Google Search' },
        { value: 'social_media', label: 'Social Media' },
        { value: 'facebook', label: 'Facebook' },
        { value: 'linkedin', label: 'LinkedIn' },
        { value: 'event_or_conference', label: 'Event or Conference' },
        { value: 'partner_referral', label: 'Partner Referral' },
        { value: 'website_signup', label: 'Website Signup' },
        { value: 'other', label: 'Other' },
    ]);
    const [genderOptions, setGenderOptions] = useState<SelectOption[]>([
        { value: 'MALE', label: 'Male' },
        { value: 'FEMALE', label: 'Female' },
        { value: 'OTHER', label: 'Other' }
    ]);
    const [relationshipOptions, setRelationshipOptions] = useState<SelectOption[]>([]);
    const [contactTags, setContactTags] = useState<{ id: number; name: string }[]>([]);
    const [verifiedPersonalEmail, setVerifiedPersonalEmail] = useState(false);
    const [verifiedWorkEmail, setVerifiedWorkEmail] = useState(false);
    const [verifyingPersonalEmailError, setVerifyingPersonalEmailError] = useState('');
    const [verifyingWorkEmailError, setVerifyingWorkEmailError] = useState('');
    const [verifyingEmail, setVerifyingEmail] = useState(false);
    const [verifyingPersonalEmail, setVerifyingPersonalEmail] = useState(false);
    const permission = usePermissionStore((state) => state.industryType)
    const [sourceOptions, setSourceOptions] = useState<any[]>([]);

    const form = useForm<ContactFormValues>({
        defaultValues: {
            username: '', tags: [], personalNo: '', workNo: '', email: '', business_email: '',
            home_budget: '', preferredArea: '', homeType: '', intendToBuy: '', homeRequirement: '',
            employerName: '', job_title: '', gender: '', business_name: '', industry: '', linkedin_url: '', facebook_url: '', instagram_url: '',
            secondaryName: '', secondaryContactNo: '', secondaryEmail: '', relationship: '',
            estimatedMoveInDate: null, aboutClient: '', specialInstruction: '', totalFamilyMembers: '',
            knowAboutUs: '', businessName: '', first_contact_date: null, second_contact_date: null, country: '',
            state: '', city: '', zip_code: '', notes: '', currentlyRenting: '', howManyChildren: '',
            realtorName: '', realtorEmail: '', realtorPhoneNo: '', brokerage: '', comment: '', documentUpload: null,
            first_name: '', last_name: '', phone_no: '', office_no: '', home_phone_no: '', status: '',
            dnd_call: 0,
            dnd_mail: 0,
            dnd_sms: 0,
            dnd_whatsapp: 0,
            dnd_all: 0,
            phone_number_country_code: '',
            home_phone_number_country_code: '',
            is_business_email_verified: 0,
            is_email_verified: 0,
            secondary_contacts: {
                first_name: '',
                relationship: '',
                email: '',
                mobile_no: ''
            },
            social_reference: '',
            owner_id: "",
            followers: [],
        }
    });
    const [selectedCountryId, setSelectedCountryId] = useState<number | null>(
        null
    )
    const [selectedStateId, setSelectedStateId] = useState<number | null>(null)
    const [country, setCountry] = useState<string | null>(null)
    const [isCitiesLoading, setIsCitiesLoading] = useState(false)
    const [isStateLoading, setIsStateLoading] = useState(false)

    useEffect(() => {
        getSources().then((res) => {
            setSourceOptions(res); // already [{id,name}]
        });
    }, []);

    const fetchContact = async () => {
        setIsLoading(true);
        try {
            const [contact, homeReqList] = await Promise.all([
                getContactById(contactId),
                getHomeRequirements()
            ]);
            setContact(contact);
            if (contact?.first_name || contact?.last_name) {
                const fullName = `${contact.first_name || ''} ${contact.last_name || ''}`.trim();
                const profileUrl = contact?.profile || "";
                setProfileData({ name: fullName, profileUrl });
            }

            const homeRequirementOptions = homeReqList.map((req: any) => ({
                value: String(req.id),
                label: req.name
            }));
            setHomeRequirementOptions(homeRequirementOptions);

            // OWNER
            if (contact.owner) {
                form.setValue("owner_id", String(contact.owner.id));
            }

            // FOLLOWERS
            if (contact.followers?.length) {
                const followerIds = contact.followers.map((f: any) => String(f.id));
                form.setValue("followers", followerIds);
            }

            // Preselect saved homeRequirements
            if (contact.homeRequirements?.length) {
                const selectedHomeReqs = contact.homeRequirements.map((r: any) => String(r.id));
                form.setValue('homeRequirement', selectedHomeReqs);
            }
            if (contact?.source_detail) {
                form.setValue("source", contact.source_detail.name || ""); // name in dropdown
                form.setValue("source_id", String(contact.source_detail.id || "")); // id for payload
            }
            // Prefill form fields
            form.setValue('username', `${contact.first_name || ''} ${contact.last_name || ''}`.trim());
            // form.setValue('phone_no', formatPhoneNumber(contact.phone_no) || '');
            // form.setValue('office_no', formatPhoneNumber(contact.office_no) || '');
            form.setValue('phone_no', contact.phone_no || '');

            form.setValue('phone_number_country_code', contact.phone_number_country_code || '');

            form.setValue('home_phone_no', contact.home_phone_no || '');
            form.setValue('home_phone_number_country_code', contact.home_phone_number_country_code || '');


            form.setValue('email', contact.email || '');
            form.setValue('business_email', contact.business_email || '');
            form.setValue('home_budget', contact.home_budget ? String(contact.home_budget) : '');
            form.setValue('homeType', contact.home_type || '');
            form.setValue('intendToBuy', contact.intend_to_buy || '');
            form.setValue('employerName', contact.employer_name || '');

            form.setValue('social_reference', contact?.social_reference || '');
            form.setValue('job_title', contact.job_title || '');
            form.setValue('gender', contact.gender || '');
            form.setValue('industry', contact.industry || '');
            form.setValue('business_name', contact.business_name || '');
            form.setValue('linkedin_url', contact.linkedin_url || '');

            form.setValue('facebook_url', contact.facebook_url || '');
            form.setValue('instagram_url', contact.instagram_url || '');
            form.setValue('estimatedMoveInDate', contact.estimated_move_in || '');
            form.setValue('aboutClient', contact.description || '');
            form.setValue('specialInstruction', contact.special_instruction || '');
            form.setValue('totalFamilyMembers', contact.no_of_people ? String(contact.no_of_people) : '');
            //form.setValue('businessName', contact.business_name || '');
            form.setValue('first_contact_date', contact.first_contact_date && contact.first_contact_date.split('T')[0] || '');
            form.setValue('second_contact_date', contact.second_contact_date && contact.second_contact_date.split('T')[0] || '');
            form.setValue('country', contact.country_id ? String(contact.country_id) : '');
            form.setValue('state', contact.state_id ? String(contact.state_id) : '');
            form.setValue('city', contact.city_id ? String(contact.city_id) : '');
            form.setValue('zip_code', contact.zip_code || '');
            form.setValue('dnd_call', contact.dnd_call ? contact.dnd_call : 0);
            form.setValue('dnd_mail', contact.dnd_mail ? contact.dnd_mail : 0);
            form.setValue('dnd_sms', contact.dnd_sms ? contact.dnd_sms : 0);
            form.setValue('dnd_whatsapp', contact.dnd_whatsapp ? contact.dnd_whatsapp : 0);

            // form.setValue('currentlyRenting', contact.currently_renting ? String(contact.currently_renting) : '');
            form.setValue('currentlyRenting', contact.currently_renting === 1 ? 'Yes' : 'No');
            form.setValue('howManyChildren', contact.no_of_children ? String(contact.no_of_children) : '');
            form.setValue('comment', contact.additional_information || '');



            // Example: mapping tags if your form expects comma-separated
            // if (contact.tags?.length) {
            //     form.setValue('tags', contact.tags.map(t => t.name).join(', '));
            // }
            if (contact.country) {
                setCountryOptions([{ value: String(contact.country.id), label: contact.country.name }]);
            }

            if (contact.state) {
                const stateOption = { value: String(contact.state.id), label: contact.state.name };
                const matchedOption = stateOptions.find((option) => option.value === stateOption.value);
                if (!matchedOption) {
                    setStateOptions((prevOptions) => [...prevOptions, stateOption]);
                }
                form.setValue('state', String(contact.state.id));
            }

            if (contact.city) {
                const cityOption = { value: String(contact.city.id), label: contact.city.name };
                setCityOptions([cityOption]);  //Shaheer: Razak i commented because creating build issues
                form.setValue('city', String(contact.city?.id) || '');
            }

            if (contact.priceRange) {
                // const priceRangeOption = { value: String(contact.priceRange.id), label: contact.priceRange.range };
                // setPriceRangeOptions([priceRangeOption]);  //Shaheer: Razak i commented because creating build issues
            }
            if (contact.homeRequirements?.length) {
                setHomeRequirementOptions(
                    contact.homeRequirements.map((r: any) => ({ value: String(r.id), label: r.name }))
                );
            }
            // if (contact.tags?.length) {
            //     setTagOptions(contact.tags.map((t: any) => ({ value: String(t.id), label: t.name })));
            // } //Shaheer: Razak i commented because creating build issues
            if (contact.tags?.length) {
                setContactTags(contact.tags);
                const tagOpts = (contact.tags as Tag[]).map((t) => ({
                    value: String(t.id),
                    label: t.name,
                }));

                setTagOptions(tagOpts);
                form.setValue('tags', contact.tags.map((t: any) => String(t.id)));
            }
            // if (contact.tags?.length) {
            //     const tagOpts = contact.tags.map((t: any) => ({
            //         value: String(t.id),
            //         label: t.name
            //     }));
            //     setTagOptions(tagOpts);
            //     form.setValue('tags', tagOpts.map(t => t.value));
            // }

            if (contact.homeType) {
                setHomeTypeOptions([{ value: String(contact.homeType.id), label: contact.homeType.name }]);
                form.setValue('homeType', contact.home_type || '');
            }

            if (contact.social_reference) {
                const social_reference = contact.social_reference || '';
                const options = [
                    { value: 'friend_or_colleague', label: 'Friend or Colleague' },
                    { value: "google_search", label: 'Google Search' },
                    { value: 'social_media', label: 'Social Media' },
                    { value: 'facebook', label: 'Facebook' },
                    { value: 'linkedin', label: 'LinkedIn' },
                    { value: 'event_or_conference', label: 'Event or Conference' },
                    { value: 'partner_referral', label: 'Partner Referral' },
                    { value: 'website_signup', label: 'Website Signup' },
                    { value: 'other', label: 'Other' },
                ]
                setHearAboutOptions(options);

                const matchedOption = options.find(option => option.value === social_reference);

                if (matchedOption) {
                    form.setValue('social_reference', matchedOption.value); // Set the actual value
                }
            }

            if (contact.gender) {
                const genderValue = contact.gender.toUpperCase(); // Ensure value matches option format

                const options = [
                    { value: 'MALE', label: 'Male' },
                    { value: 'FEMALE', label: 'Female' },
                    { value: 'OTHER', label: 'Other' }
                ];

                setGenderOptions(options);

                const matchedOption = options.find(option => option.value === genderValue);

                if (matchedOption) {
                    form.setValue('gender', matchedOption.value); // Set the actual value
                }
            }


            if (contact.priceRange) {
                // setPriceRangeOptions([{ value: String(contact.priceRange.id), label: contact.priceRange.range }]); //Shaheer: Razak i commented because creating build issues
            }

            if (contact.secondaryContact) {
                const sc = contact.secondaryContact;
                form.setValue('secondaryName', `${sc.first_name || ''} ${sc.last_name || ''}`.trim());
                form.setValue('secondaryContactNo', sc.mobile_no || '');
                form.setValue('secondaryEmail', sc.email || '');
                form.setValue('relationship', sc.relationship || '');
            }

            if (contact.realtorInfo) {
                const r = contact.realtorInfo;
                form.setValue('realtorName', `${r.first_name || ''} ${r.last_name || ''}`.trim());
                form.setValue('realtorEmail', r.email || '');
                form.setValue('realtorPhoneNo', r.phone_no || '');
                form.setValue('brokerage', r.brokerage || '');
                form.setValue('comment', r.comment || '');
            }
            form.setValue('first_name', contact.first_name || '');
            form.setValue('last_name', contact.last_name || '');
            // form.setValue('phone_no', formatPhoneNumber(contact.phone_no) || '');
            form.setValue('office_no', formatPhoneNumber(contact.office_no || '') || '');
            form.setValue('home_phone_no', contact.home_phone_no || '');
            form.setValue('status', contact.status || '');
            if (contact.is_email_verified === 1 || verifiedPersonalEmail) {
                form.setValue('is_email_verified', 1);
                setVerifiedPersonalEmail(true);
            }
            if (contact.is_business_email_verified === 1 || verifiedWorkEmail) {
                form.setValue('is_business_email_verified', 1);
                setVerifiedWorkEmail(true);
            }

        } catch (error) {
            console.error('Error fetching contact:', error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchContact();
    }, [isAnyThingChangedInContactDetails]);



    const [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp, dndAllChannels] = form.watch([
        "dnd_call",
        "dnd_mail",
        "dnd_sms",
        "dnd_whatsapp",
        "dnd_all",
    ]) as number[];

    const values = [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp];
    const allSelected = values.every((v) => v === 1);
    const someSelected = values.some((v) => v === 1) && !allSelected;

    // keep "select all" synced with individuals
    useEffect(() => {
        if (allSelected && dndAllChannels === 0) {
            form.setValue("dnd_all", 1);
        }
        if (!allSelected && dndAllChannels === 1) {
            form.setValue("dnd_all", 0);
        }
    }, [allSelected, dndAllChannels, form.setValue]);

    useEffect(() => {
        const fetchStaticOptions = async () => {
            try {
                const [
                    countriesRes,
                    // statesRes,
                    // priceRangeRes,
                    // communitiesRes,
                    // regionsRes,
                    tagsRes,
                    // homeDesignsRes,
                    // realtorsRes,
                    relationshipsRes,
                ] = await Promise.all([
                    getCountries(),
                    // getStatesByCountry(1),
                    // getPriceRanges(),
                    // getCommunities(),
                    // getRegions(),
                    getTags(),
                    // getHomeDesigns(),
                    // getRealtors(),
                    getRelationships(),
                ])
                setCountryOptions(
                    countriesRes.map((c: Option) => ({
                        label: c.name,
                        value: String(c.id),
                    }))
                )
                // setAllStates(statesRes.map((s: Option) => ({ label: s.name, value: String(s.id), countryId: s.countryId })));
                // setPriceRanges(
                //     priceRangeRes.map((p: Option) => ({
                //         label: p.range || '',
                //         value: String(p.id),
                //     }))
                // )
                // setCommunitiesOptions(communitiesRes.map((c: Option) => ({ label: c.name, value: String(c.id) })));
                // setRegionsOptions(regionsRes.map((r: Option) => ({ label: r.name, value: String(r.id) })));
                setTagOptions(
                    tagsRes.map((t: Option) => ({ label: t.name, value: String(t.id) }))
                )
                // setHomeDesignOptions(homeDesignsRes.map((d: Option) => ({ label: d.name, value: String(d.id) })));
                // setRealtorOptions(realtorsRes.map((r: Option) => ({ label: r.name, value: String(r.id) })));
                setRelationshipOptions(
                    relationshipsRes.map((rel: string) => ({ label: rel, value: rel }))
                )
            } catch (err) {
                console.error('Failed to load form options:', err)
            }
        }
        getUserLocation().then((res) => {
            setCountry(res.country.name);
            setSelectedCountryId(res?.country?.id)
        })
        fetchStaticOptions()
    }, [])

    useEffect(() => {
        if (!selectedCountryId) {
            setStateOptions([]) // Clear states if no country selected
            return
        }
        const fetchStates = async () => {
            try {
                setIsStateLoading(true)
                const res = await getStatesByCountry(selectedCountryId)
                setStateOptions(
                    res.map((s: Option) => ({ label: s.name, value: String(s.id) }))
                )
                // setCities([]); // Clear cities if country changes
            } catch (err) {
                console.error('Failed to load states:', err)
            } finally {
                setIsStateLoading(false)
            }
        }
        fetchStates()
    }, [selectedCountryId])

    // Dynamic: Cities by State
    useEffect(() => {
        if (!selectedStateId) return
        const fetchCities = async () => {
            try {
                setIsCitiesLoading(true)
                const res = await getCitiesByState(selectedStateId)
                setCityOptions(
                    res.map((c: Option) => ({ label: c.name, value: String(c.id) }))
                )
            } catch (err) {
                console.error('Failed to load cities:', err)
                setCityOptions([])
            } finally {
                setIsCitiesLoading(false)
            }
        }
        fetchCities()
    }, [selectedStateId])

    // toggle all
    const toggleAll = () => {
        const next = allSelected ? 0 : 1;
        form.setValue("dnd_call", next);
        form.setValue("dnd_mail", next);
        form.setValue("dnd_sms", next);
        form.setValue("dnd_whatsapp", next);
        form.setValue("dnd_all", next);
    };

    const onSubmit = async (data: ContactFormValues) => {
        setIsSubmitting(true);

        try {
            // Construct initial payload
            const payload = {
                ...data,
                first_name: data.first_name,
                last_name: data.last_name,
                phone_no: data.phone_no,
                phone_number_country_code: data.phone_number_country_code,
                home_phone_no: data.home_phone_no,
                home_phone_number_country_code: data.home_phone_number_country_code,
                is_email_verified: verifiedPersonalEmail ? 1 : 0,
                is_business_email_verified: verifiedWorkEmail ? 1 : 0,
                second_contact_date: data.second_contact_date
                    ? new Date(data.second_contact_date).toISOString().split('T')[0]
                    : null,

                first_contact_date: data.first_contact_date
                    ? new Date(data.first_contact_date).toISOString().split('T')[0]
                    : null,

            };

            // Remove keys with empty values ("" | null | undefined)
            // const cleanedPayload = Object.fromEntries(
            //     Object.entries(payload).filter(
            //         ([_, value]) =>
            //             value !== "" &&
            //             value !== null &&
            //             value !== undefined
            //     )
            // );
            if (data.source_id) {
                payload.source_id = data.source_id;   // ✅ instead of cleanedPayload.source_id
            }

            if (data.secondaryContactNo || data.secondaryEmail || data.secondaryName || data.relationship) {
                payload.secondary_contacts = {
                    first_name: data.secondaryName || null,
                    email: data.secondaryEmail || null,
                    mobile_no: data.secondaryContactNo || null,
                    relationship: data.relationship || null
                }
            }
            if (data.country) {
                payload.country_id = data.country;
                payload.state_id = data.state;
                payload.city_id = data.city;
            }

            // OWNER
            if (data.owner_id) {
                payload.owner_id = data.owner_id;
            }

            // FOLLOWERS (array)
            if (data.followers?.length) {
                payload.followers = data.followers;
            }

            // Replace all empty strings ("") with null
            const cleanedPayload = Object.fromEntries(
                Object.entries(payload).map(([key, value]) => [
                    key,
                    (value === "" || (Array.isArray(value) && value.length === 0)) ? null : value,
                ])
            );

            await updateContactsBId(cleanedPayload, contactId);

            setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails);

            toast.success(`${permission === 'homeBuilder' ? 'Buyer Details' : 'Contact Details'} updated successfully`, { duration: 3000 });
        } catch (error) {
            toast.error(`Failed to update ${permission === 'homeBuilder' ? 'Buyer Details' : 'Contact Details'}: ` + (error as any).response?.data.message, {
                duration: 3000,
            });
        } finally {
            setIsSubmitting(false);
        }
    };


    const areaOptions: SelectOption[] = [
        { value: "downtown", label: "Downtown" },
        { value: "suburbs", label: "Suburbs" },
        { value: "countryside", label: "Countryside" }
    ];

    const colorClasses = [
        'bg-[#F5F8FF] text-[var(--crm-btn-color)]',
        'bg-[#FAFAFF] text-[#5925DC]',
        'bg-[#FFFAF5] text-[#C4320A]',
    ]

    if (isLoading) {
        return (
            <ClientDetailSkeleton />
        );
    }

    type TabKey = "call" | "chat" | "email" | "notes" | "task" | 'document';
    interface IconsRowProps {
        setActiveTab: (tab: TabKey) => void;
        setOpenShowAllTags: React.Dispatch<React.SetStateAction<boolean>>;
    }

    const IconsRow: React.FC<IconsRowProps> = ({
        setActiveTab,
        setOpenShowAllTags,
    }) => {
        const iconLabels: Record<string, string> = {
            Mail: "Email",
            Phone: "Call",
            MessageSquareMore: "Chat",
            Folder: "Documents",
            Tag: "Tags",
            MessageCircle: "WhatsApp",
        }

        return (
            <TooltipProvider>
                <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 w-auto lg:w-full lg:flex-col lg:items-center">
                    {[Mail, Phone, MessageSquareMore, Folder, Tag, MessageCircle].map((Icon, i) => {
                        const iconMap: Record<any, any> = {
                            MessageSquareMore: MessageSquareMoreIcon,
                            Folder: FolderIcon,
                            Tag: TagIcon,
                            MessageCircle: "/images/clientdetail/whatsapp.svg",
                        };

                        const isCustomImg =
                            Icon === MessageSquareMore ||
                            Icon === Folder ||
                            Icon === Tag ||
                            Icon === MessageCircle;

                        const label = iconLabels[Icon.displayName || Icon.name] || "Action";

                        return (
                            <Tooltip key={i}>
                                <TooltipTrigger asChild>
                                    <div
                                        className="brounded-md cursor-pointer flex justify-center items-center"
                                        style={{ width: '60px', height: '60px' }} // Fixed size for grid items
                                        onClick={() => {
                                            switch (Icon) {
                                                case MessageSquareMore:
                                                    useContactStore.getState().setShowWhatsAppChat(false);
                                                    setActiveTab("chat");
                                                    break;
                                                case Folder:
                                                    setActiveTab("document");
                                                    break;
                                                case Tag:
                                                    setOpenShowAllTags(true);
                                                    break;
                                                case MessageCircle:
                                                    setActiveTab("chat");
                                                    useContactStore.getState().setShowWhatsAppChat(true);
                                                    break;
                                                case Mail:
                                                    setActiveTab("email");
                                                    break;
                                                case Phone:
                                                    setActiveTab("call");
                                                    break;
                                            }
                                        }}
                                    >
                                        {isCustomImg ? (
                                            <img
                                                src={iconMap[Icon.displayName || Icon.name]}
                                                alt={label}
                                                className="w-4 h-4 cursor-pointer"
                                            />
                                        ) : (
                                            <Icon className="w-4 h-4 cursor-pointer text-[#505050]" />
                                        )}
                                    </div>
                                </TooltipTrigger>
                                <TooltipContent side="top">
                                    <p>{label}</p>
                                </TooltipContent>
                            </Tooltip>
                        );
                    })}
                </div>
            </TooltipProvider>



        )
    }
    const handleProfileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Optional: check file type before uploading
        const allowedTypes = ["image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.type)) {
            toast.success('Only JPG or PNG files are allowed', { duration: 3000 });
            return;
        }

        try {
            const response = await updateProfilePicture(contact.id, { file, type: "Update" });
            toast.success('Profile profile updated successfully', { duration: 3000 });

            setContact((prev: any) => ({
                ...prev,
                profile: response.profile || prev.profile,
            }));
        } catch (error: any) {
            console.error("Upload failed:", error.response?.data || error.message);
        }
    };


    return (
        <div className="rounded-xl border p-2 shadow-sm h-[calc(100vh-50px)] flex flex-col">
            <p className='px-4 py-4 font-semibold text-lg'>Contact Information</p>
            <div className="flex items-center gap-4 px-4 py-4 bg-white lg:sticky lg:top-0 lg:z-10 lg:w-full lg:h-20 ">
                <div className="relative w-12 h-12 group">
                    <Avatar className='w-12 h-12'>
                        <AvatarImage src={contact?.profile} alt={'User'} className="object-contain" />
                        <AvatarFallback>
                            {contact?.first_name ? contact?.first_name.charAt(0).toUpperCase() : 'U'}
                        </AvatarFallback>
                    </Avatar>
                    <div className="absolute bottom-0 right-0 bg-white  rounded-md flex items-center justify-center  ">
                        <label htmlFor="profile-upload" className=" cursor-pointer text-sm">
                            <Pencil className='w-5 h-5 bg-transparent' />
                        </label>
                    </div>

                    <input
                        type="file"
                        id="profile-upload"
                        accept="image/*"
                        onChange={handleProfileUpload}
                        className="hidden"
                    />
                </div>
                <div>
                    <h2 className="font-semibold text-base text-[#0F172A]">
                        {/* {form.watch('username') || 'Jerry Helfer'} */}
                        {(contact?.first_name || contact?.last_name)
                            ? `${contact?.first_name || ''} ${contact?.last_name || ''}`.trim()
                            : 'Jerry Helfer'}
                    </h2>

                    {contactTags.length > 0 &&
                        <div className="flex gap-1 text-[10px] mt-1 flex-wrap items-center overflow-auto h-[44px]">
                            {contactTags.map((tag, i) => (
                                <span
                                    key={tag.name}
                                    className={`inline-flex items-center text-md rounded-md ${colorClasses[i % 3]} px-[15px]`}
                                >
                                    <span className="pr-1 text-lg scale-[1.2]">•</span>
                                    <span className="font-semibold text-xs">{tag.name}</span>
                                </span>
                            ))}
                            {/* {contactTags.length > 2 && (
                            <span
                                onClick={() => setOpenShowAllTags(true)}
                                className="cursor-pointer text-xs font-semibold text-blue-600"
                            >
                                +{contactTags.length - 2} more
                            </span>
                        )} */}
                        </div>}
                </div>
                <div>
                    <span
                        onClick={() => setCollapsedAll(!collapsedAll)}
                        className="block lg:hidden"
                    >
                        {collapsedAll ? <img src="/images/clientdetail/Uparrow.svg" alt="arrowIcon" /> : <img src="/images/clientdetail/Downarrow.svg" alt="arrowIcon" />}
                    </span>
                </div>
            </div>
            {/* <CollapsibleSection
                title=""
                isCollapsed={collapsedAll}
                onToggle={() => setCollapsedAll(!collapsedAll)}
                className="h-screen overflow-auto"
            > */}
            <div className="hidden lg:flex lg:sticky lg:top-20 lg:z-10 lg:w-full justify-between text-gray-600 flex-shrink-0 px-2 bg-white border-b ">
                {/* {[Mail, Phone, MessageSquareMore, Folder, Tag].map((Icon, i) => (
                    <div key={i} className='bg-[#F5F5F2] p-1 rounded-md'>
                        {Icon === Folder ? (
                            <img
                                src="/images/clientdetail/folder.svg"
                                alt="folder"
                                className="w-4\ h-4 cursor-pointer"
                            />
                        ) : (
                            <Icon className="w-4 h-4 cursor-pointer" />
                        )}
                    </div>
                ))} */}
                <IconsRow setActiveTab={setActiveTab} setOpenShowAllTags={setOpenShowAllTags} />
                {/* <div className='bg-[#F9F9FF] p-3 rounded-md' onClick={() => setActiveTab("chat")}>
                    <img src="/images/clientdetail/whatsapp.svg" alt="whatsapp" className="w-4 h-4 cursor-pointer" />
                </div> */}
                {/* <TooltipProvider>
                    <Tooltip>
                        <TooltipTrigger asChild>
                            <div
                                className="bg-[#F9F9FF] p-3 rounded-md cursor-pointer"
                                onClick={() => setActiveTab("chat")}
                            >
                                <img
                                    src="/images/clientdetail/whatsapp.svg"
                                    alt="whatsapp"
                                    className="w-4 h-4"
                                />
                            </div>
                        </TooltipTrigger>
                        <TooltipContent side="top">
                            <p>WhatsApp</p>
                        </TooltipContent>
                    </Tooltip>
                </TooltipProvider> */}
                {/* <ShowAllTagsDialog
                    open={openShowAllTags}
                    setOpen={setOpenShowAllTags}
                    tagsData={contactTags}
                /> */}
                <ShowAllTagsAddNewTags
                    open={openShowAllTags}
                    setOpen={setOpenShowAllTags}
                    tagsData={contactTags}
                />
                {/* <TagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} mode="add" tagsData={contactTags} /> */}

                {/* <UpdateTagsDialog open={openShowAllTags} setOpen={setOpenShowAllTags} mode="edit" tagsData={contactTags} /> */}
            </div>

            {/* <Separator /> */}

            <div className="w-full flex-1 overflow-y-auto px-4 mt-2" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <Form {...form}>
                    <div className="space-y-4">

                        <CollapsibleSection
                            title={permission === "homeBuilder" ? "Buyer Overview" : "Contact Overview"}
                            sectionId="contactOverview"
                            activeSection={activeSection}
                            isCollapsed={true}
                            // onToggle={() => setCollapsed(!collapsed)}
                            onToggle={(id) => setActiveSection(prev => prev === id ? null : id)}
                        >
                            <FormInput control={form.control} name="first_name" label="First Name" placeholder="Enter First Name" />
                            <FormInput control={form.control} name="last_name" label="Last Name" placeholder="Enter Last Name" />
                            {/* <FormSelect control={form.control} name="tags" label="Tags" placeholder="Select Tags" options={tagOptions} /> */}
                            <FormMultiSelect
                                control={form.control}
                                name="tags"
                                label="Tags"
                                placeholder="Select Tags"
                                options={tagOptions}
                            />

                            {/* <PhoneInputField control={form.control} name="phone_no" label="Personal No" placeholder="Enter Mobile No" />
                            <PhoneInputField control={form.control} name="office_no" label="Work No" placeholder="Enter Mobile No" /> */}
                            <PhoneInputField
                                control={form.control}
                                name="phone_no"
                                label="Primary No"
                                placeholder="Enter Mobile No"
                                onCountryCodeChange={(code) => form.setValue("phone_number_country_code", code)}
                            />

                            {permission && permission === "homeBuilder" && (

                                <PhoneInputField
                                    control={form.control}
                                    name="home_phone_no"
                                    label="Secondary No"
                                    placeholder="Enter Mobile No"
                                    onCountryCodeChange={(code) => form.setValue("home_phone_number_country_code", code)}
                                />
                            )}

                            <div className='relative'>
                                <FormInput control={form.control} name="email" label="Primary Email" placeholder="Enter Primary Email" onChangeFn={() => setVerifiedPersonalEmail(false)} externalError={verifyingPersonalEmailError} />
                                {/* {verifiedPersonalEmail ? (<CircleCheckBig className='absolute top-[0%] right-2 transform text-xs text-[var(--crm-btn-color)] w-4 h-4' />) : (<span className='absolute top-[0%] right-2 transform text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)] ' onClick={() => handleVerifyEmail(form.getValues('email'), setVerifiedPersonalEmail)}>Verify</span>)} */}
                                {verifiedPersonalEmail || form.getValues("is_email_verified") ? (
                                    <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                                ) : verifyingPersonalEmail || form.getValues("is_email_verified") ? (
                                    <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                                ) : (
                                    form.getValues('email') && <span
                                        className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                        onClick={async () => {
                                            setVerifyingPersonalEmail(true); // start spinner
                                            try {
                                                await handleVerifyEmail(
                                                    form.getValues("email"),
                                                    setVerifiedPersonalEmail,
                                                    setVerifyingPersonalEmailError
                                                );
                                            } catch (error) {
                                                console.log(error)
                                            } finally {
                                                setVerifyingPersonalEmail(false); // stop spinner
                                            }
                                        }}
                                    >
                                        Verify
                                    </span>
                                )}
                            </div>

                            <SourceSelect
                                value={form.watch("source")}
                                sources={sourceOptions}
                                onChange={(val) => form.setValue("source", val)}
                                setValue={(id: any) => form.setValue("source_id", id)}
                                onSourceAdd={() => getSources().then(res => setSourceOptions(res))}
                            />

                            {/* OWNER FIELD */}
                            <Controller
                                control={form.control}
                                name="owner_id"
                                render={({ field }) => (
                                    <TeamMemberSearch
                                        label="Owner"
                                        value={field.value}
                                        onValueChange={(val) => field.onChange(val)}
                                        placeholder="Select Owner"
                                    />
                                )}
                            />

                            {/* FOLLOWERS FIELD */}
                            <Controller
                                control={form.control}
                                name="followers"
                                render={({ field }) => (
                                    <TeamMemberMultiSelect
                                        label="Followers"
                                        value={field.value ?? []}
                                        onValueChange={(val) => field.onChange(val)}
                                        placeholder="Select Followers"
                                    />
                                )}
                            />


                            <div className='relative'>
                                <FormInput control={form.control} name="business_email" label="Secondary Email" placeholder="Enter Secondary Email" onChangeFn={() => setVerifiedWorkEmail(false)} externalError={verifyingWorkEmailError} />
                                {
                                    verifiedWorkEmail || form.getValues("is_business_email_verified") ? (
                                        <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                                    ) : verifyingEmail || form.getValues("is_business_email_verified") ? (
                                        <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                                    ) : (
                                        form.getValues('business_email') && <span
                                            className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                            onClick={async () => {
                                                setVerifyingEmail(true); // start spinner
                                                await handleVerifyEmail(
                                                    form.getValues("business_email"),
                                                    setVerifiedWorkEmail,
                                                    setVerifyingWorkEmailError
                                                );
                                                setVerifyingEmail(false); // stop spinner
                                            }}
                                        >
                                            Verify
                                        </span>
                                    )}

                            </div>
                            <FormInput control={form.control} name="home_budget" label="Project Budget" placeholder="Enter Project Budget" />
                            {permission === "homeBuilder" && <FormSelect control={form.control} name="preferredArea" label="Preferred Area" placeholder="Select Preferred Area" options={areaOptions} />}
                            {permission === "homeBuilder" && <FormSelect
                                control={form.control}
                                name="homeType"
                                label="Home Type"
                                placeholder="Select Home Type"
                                options={homeTypeOptions}
                            />}

                            {/* <DocumentUploadInput control={form.control} name="documentUpload" label="Upload Document" /> */}


                            <FormSelect control={form.control} name="social_reference" label="How did you hear about us" placeholder="Select" options={hearAboutOptions} />
                            {permission === "homeBuilder" && <FormInput control={form.control} name="intendToBuy" label="Intend to Buy" placeholder="Enter Intend to Buy" />}
                            {permission === "homeBuilder" && <FormMultiSelect
                                control={form.control}
                                name="homeRequirement"
                                label="Home Requirement"
                                placeholder="Select Home Requirement"
                                options={homeRequirementOptions}
                            />}

                            {permission && permission === "homeBuilder" && (

                                <FormInput control={form.control} name="employerName" label="Company Name" placeholder="Enter Company Name" />

                            )}

                            <FormInput control={form.control} name="job_title" label="Job Title" placeholder="Enter Job Title" />
                            <FormSelect control={form.control} name="gender" label="Gender" placeholder="Select Gender" options={genderOptions} />
                            <FormInput control={form.control} name="business_name" label="Business Name" placeholder="Enter Business Name" />
                            <FormInput control={form.control} name="industry" label="Industry" placeholder="Enter Industry" />
                            <FormInput control={form.control} name="linkedin_url" label="LinkedIn URL" placeholder="Enter LinkedIn URL" />
                            <FormInput control={form.control} name="facebook_url" label="Facebook URL" placeholder="Enter Facebook URL" />
                            <FormInput control={form.control} name="instagram_url" label="Instagram URL" placeholder="Enter Instagram URL" />
                            {permission === "homeBuilder" && (
                                <>
                                    <FormInput control={form.control} name="secondaryName" label="Secondary Name" placeholder="Enter Secondary Name" />
                                    <FormInput control={form.control} name="secondaryContactNo" label="Secondary Contact No" placeholder="Enter Secondary Contact No" />
                                    <FormInput control={form.control} name="secondaryEmail" label="Secondary Email" placeholder="Enter Secondary Email" />
                                    {/* <FormInput control={form.control} name="relationship" label="Relationship" placeholder="Enter Relationship" /> */}
                                    <FormSelect control={form.control} name="relationship" label="Relationship" placeholder="Select Relationship" options={relationshipOptions} />
                                    <DatePickerInput control={form.control} name="estimatedMoveInDate" label="Estimated Move in Date" placeholder="Select Estimated Move in Date" />
                                    <FormTextarea control={form.control} name="aboutClient" label="About Client" placeholder="Enter about client" />
                                    <FormTextarea control={form.control} name="specialInstruction" label="Special Instruction" placeholder="Enter special instruction" />
                                    <FormInput control={form.control} name="totalFamilyMembers" label="Total Family Members" placeholder="Enter Total Family Members" />
                                </>
                            )}
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="General Information"
                            isCollapsed={true}
                            // onToggle={() => setCollapsedTwo(!collapsedTwo)}
                            sectionId="generalInfo"
                            activeSection={activeSection}
                            onToggle={(id) => setActiveSection(prev => prev === id ? null : id)}

                        >
                            {/* <FormInput control={form.control} name="businessName" label="Company Name" placeholder="Enter Company Name" /> */}
                            <DatePickerInput control={form.control} name="first_contact_date" label="First Contact Date" placeholder='Select First Contact Date' />
                            <DatePickerInput control={form.control} name="second_contact_date" label="Second Contact Date" placeholder='Select Second Contact Date' />

                            {/* <FormSelect control={form.control} name="country" label="Country" placeholder="Select Country" options={countryOptions} /> */}
                            <SelectField
                                name='country'
                                label='Country'
                                // placeholder={country ? country : 'Select Country'}
                                placeholder={
                                    country ? (
                                        <span className="text-black">{country}</span>
                                    ) : (
                                        'Select Country'
                                    )
                                }
                                options={countryOptions}
                                form={form as any}
                                onValueChange={(val) => {
                                    setSelectedCountryId(Number(val))
                                    form.setValue('country', val)
                                    form.setValue('state', '')
                                    form.setValue('city', '')
                                }}
                            />
                            {/* <FormSelect control={form.control} name="state" label="State" placeholder="Select State" options={stateOptions} /> */}
                            <SelectField
                                name='state'
                                label='State'
                                // placeholder={selectedCountryId ? "Select State" : "Choose a country first"}
                                placeholder='Select State'
                                options={stateOptions}
                                form={form as any}
                                onValueChange={(val) => {
                                    setSelectedStateId(Number(val))
                                    form.setValue('state', val)
                                    form.setValue('city', '')
                                }}
                                loading={isStateLoading}
                            // disabled={!selectedCountryId || states.length === 0}
                            />

                            <SelectField
                                name='city'
                                label='City'
                                // placeholder={selectedStateId ? "Select City" : "Choose a state first"}
                                placeholder='Select City'
                                options={cityOptions}
                                form={form as any}
                                loading={isCitiesLoading}
                            // disabled={!selectedStateId || cities.length === 0}
                            />
                            {/* <FormSelect control={form.control} name="city" label="City" placeholder="Select City" options={cityOptions} /> */}
                            <FormInput control={form.control} name="zip_code" label="Zip Code" placeholder="Enter Zip Code" />
                            {/* <FormTextarea control={form.control} name="notes" label="Notes" placeholder="Enter notes" /> */}
                            {/* <Controller
                                control={form.control}
                                name="dnd_all" // helper, not submitted
                                render={() => {
                                    // read current values
                                    const values = form.getValues(["dnd_call", "dnd_mail", "dnd_sms", "dnd_whatsapp"]);
                                    const allSelected = values.every((v) => v === 1);

                                    const toggleAll = () => {
                                        const newValue = allSelected ? 0 : 1;
                                        form.setValue("dnd_call", newValue);
                                        form.setValue("dnd_mail", newValue);
                                        form.setValue("dnd_sms", newValue);
                                        form.setValue("dnd_whatsapp", newValue);
                                    };

                                    return (
                                        <CheckboxRow
                                            label="DND All Channels"
                                            checked={allSelected}
                                            onChange={toggleAll}
                                        />
                                    );
                                }}
                            /> */}
                            <CheckboxRow
                                label="DND All Channels"
                                checked={allSelected}
                                indeterminate={someSelected}
                                onChange={toggleAll}
                            />

                            <hr className="my-4" />

                            <Controller
                                control={form.control}
                                name="dnd_call"
                                render={({ field }) => {
                                    return (
                                        <CheckboxRow
                                            label="Calls & Voicemails"
                                            checked={field.value === 1}
                                            onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                        />
                                    )
                                }}
                            />

                            <Controller
                                control={form.control}
                                name="dnd_mail"
                                render={({ field }) => (
                                    <CheckboxRow
                                        label="Email"
                                        checked={field.value === 1}
                                        onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                    />
                                )}
                            />

                            <Controller
                                control={form.control}
                                name="dnd_sms"
                                render={({ field }) => (
                                    <CheckboxRow
                                        label="Text Messages"
                                        checked={field.value === 1}
                                        onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                    />
                                )}
                            />

                            <Controller
                                control={form.control}
                                name="dnd_whatsapp"
                                render={({ field }) => (
                                    <CheckboxRow
                                        label="WhatsApp"
                                        checked={field.value === 1}
                                        onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                    />
                                )}
                            />
                            {/* <hr className="my-4" /> */}


                            {/* <CheckboxRow label="DND" isHeader={true} />

                            <CheckboxRow
                                label="DND All Channels"
                                checked={settings.dndAllChannels}
                                onChange={() => handleToggleAll()}
                            />

                            <hr className="my-4" />

                            <CheckboxRow
                                label="Email"
                                checked={settings.email}
                                onChange={() => handleToggle('email')}
                            />
                            <CheckboxRow
                                label="Text Messages"
                                checked={settings.textMessages}
                                onChange={() => handleToggle('textMessages')}
                            />
                            <CheckboxRow
                                label="Calls & Voicemails"
                                checked={settings.callsVoicemails}
                                onChange={() => handleToggle('callsVoicemails')}
                            />

                            <CheckboxRow
                                label="WhatsApp"
                                checked={settings.whatsApp}
                                onChange={() => handleToggle('whatsApp')}
                            /> */}

                        </CollapsibleSection>

                        {permission === "homeBuilder" && <CollapsibleSection
                            title="Additional Information"
                            isCollapsed={true}
                            // onToggle={() => setCollapsedThree(!collapsedThree)}
                            sectionId="additionalInfo"
                            activeSection={activeSection}
                            onToggle={(id) => setActiveSection(prev => prev === id ? null : id)}

                        >
                            <FormInput control={form.control} name="currentlyRenting" label="Are You Currently Renting?" placeholder="Yes / No" />
                            <FormInput control={form.control} name="howManyChildren" label="How Many Children?" placeholder="Enter number of children" />
                        </CollapsibleSection>}

                        {permission === "homeBuilder" && <CollapsibleSection
                            title="Realtor Details"
                            isCollapsed={true}
                            // onToggle={() => setCollapsedFour(!collapsedFour)}
                            sectionId="realtorDetails"
                            activeSection={activeSection}
                            onToggle={(id) => setActiveSection(prev => prev === id ? null : id)}
                        >
                            <FormInput control={form.control} name="realtorName" label="Realtor Name" placeholder="Enter Realtor Name" />
                            <FormInput control={form.control} name="realtorEmail" label="Email" placeholder="Enter Email" />
                            {/* <FormInput control={form.control} name="realtorPhoneNo" label="Phone No" placeholder="Enter Phone No" /> */}
                            <PhoneInputField control={form.control} name="realtorPhoneNo" label="Primary No" placeholder="Enter Phone No" />
                            <FormInput control={form.control} name="brokerage" label="Brokerage" placeholder="Enter Brokerage" />
                            <FormTextarea control={form.control} name="comment" label="Comment" placeholder="Enter comment" />
                        </CollapsibleSection>}
                    </div>
                    <div className="pt-4 pb-2 lg:sticky lg:bottom-0 lg:z-10 bg-white">
                        <Button
                            onClick={form.handleSubmit(onSubmit)}
                            className="w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : `Update ${permission === 'homeBuilder' ? 'Buyer Details' : 'Contact Details'}`}
                        </Button>
                    </div>
                </Form>
            </div >
            {/* </CollapsibleSection> */}
        </div >
    )
}

export default Clientdetailform