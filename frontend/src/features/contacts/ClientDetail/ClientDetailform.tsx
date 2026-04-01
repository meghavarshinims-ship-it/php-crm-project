// src/components/contact/ClientDetailForm.tsx (PART 1 - Hooks & State Setup)

import React, { useState, useEffect, useMemo } from 'react';
import { useForm, Controller } from "react-hook-form";
import { Loader2, CircleCheckBig } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/lib/toast-utils';
import { usePermissionStore } from '@/stores/permissionStore';
import { getSourcesById } from '@/api/Opportunity';
import { useTranslation } from "react-i18next";
import axios from 'axios';
import showEmptyIconUserRole from "@/assets/UserRole/tableListUserRole.svg"
import { useParams, useNavigate } from '@tanstack/react-router';

// Import TanStack Query Hooks
import {
    useContactDetail,
    useCountries,
    useStates,
    useCities,
    useRelationships,
    useUpdateContact,
    useUpdateProfilePicture,
} from '@/hooks/queries/useContactQueries';

// Import local components
import { getCountryCallingCode } from 'libphonenumber-js';
import { ContactHeader } from './common/ContactHeader';
import { IconsRow } from './common/ContactIconsRow';
import { CollapsibleSection } from './common/CollapsibleSection';
import {
    FormInput,
    PhoneInputField,
    FormSelect,
    FormMultiSelect,
    FormTextarea,
} from './form-fields/ContactFormFields';
import { SelectField } from '../form/SelectField';
import { CheckboxField } from '../form/CheckboxField';
import ShowAllTagsAddNewTags from './dialogs/ShowAllTagsAddNewTags';

// Import types
import { ContactFormValues, SelectOption, Tag } from './types/ContactFormTypes';
import { handleVerifyEmail } from './utils/contactFormUtils';
import { useQueryClient } from '@tanstack/react-query';
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search';
import { Label } from '@/components/ui/label';
import { SourceSearch } from '@/components/searchable-dropdowns/source-search';
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm';
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search';
import { getCustomFieldsMeta } from '@/features/custom-fields/api/custom-fields.api';
import { CustomField } from '@/features/custom-fields/types/custom-fields.types';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useEmployeeFormValidator } from '@/features/employees/add/validators';
import { getUserLocation } from '@/api/Employee';
import { useRef } from 'react';
import { EmptyCardState } from '../components/EmptyCard/EmptyState';
import { PhoneCountrySyncProvider } from '@/components/phone/PhoneCountrySync';

// Skeleton Component
function ClientDetailSkeleton() {
    return (
        <div className="rounded-xl border p-2 shadow-sm h-auto flex flex-col">
            <div className="flex items-center gap-4 px-4 py-4 bg-white lg:sticky lg:top-0 lg:z-10 lg:w-full lg:h-20">
                <div className="relative w-12 h-12">
                    <Skeleton className="w-12 h-12 rounded-full" />
                    <Skeleton className="absolute bottom-0 right-0 w-5 h-5 rounded-md" />
                </div>
                <div className="flex flex-col gap-2">
                    <Skeleton className="h-4 w-32" />
                    <div className="flex gap-2 flex-wrap">
                        <Skeleton className="h-5 w-16 rounded-md" />
                        <Skeleton className="h-5 w-12 rounded-md" />
                        <Skeleton className="h-5 w-10 rounded-md" />
                    </div>
                </div>
                <div className="ml-auto">
                    <Skeleton className="w-5 h-5 rounded" />
                </div>
            </div>
            <div className="hidden lg:flex lg:sticky lg:top-20 lg:z-10 lg:w-full lg:py-4 justify-between text-gray-600 flex-shrink-0 px-4 bg-white border-b">
                <div className="flex gap-2">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="w-8 h-8 rounded-md" />
                    ))}
                </div>
                <Skeleton className="w-8 h-8 rounded-md" />
            </div>
            <div className="w-full flex-1 overflow-y-auto px-4 mt-2 space-y-6">
                {Array.from({ length: 4 }).map((_, sectionIdx) => (
                    <div key={sectionIdx}>
                        <Skeleton className="h-5 w-32 mb-3" />
                        <div className="space-y-3">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <Skeleton key={i} className="h-10 w-full rounded-md" />
                            ))}
                        </div>
                    </div>
                ))}
            </div>
            <div className="pt-4 pb-2 lg:sticky lg:bottom-0 lg:z-10 bg-white">
                <Skeleton className="h-10 w-full rounded-md" />
            </div>
        </div>
    );
}

// Checkbox Row Component
const CheckboxRow = ({ label, checked, onChange, isHeader = false, indeterminate = false }: any) => {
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
            <Checkbox
                checked={indeterminate ? "indeterminate" : checked}
                onCheckedChange={(e) => onChange(e)}
                className="border border-gray-300 bg-white data-[state=checked]:text-[var(--crm-btn-color)] data-[state=checked]:bg-[#EEF0FE] data-[state=checked]:border-[var(--crm-btn-color)]"
            />
        </div>
    );
};

interface ClientDetailFormProps {
    contactId: number;
    setActiveTab: (tab: any) => void;
    setProfileData: (data: any) => void;
}

function ClientDetailForm({ contactId, setActiveTab, setProfileData }: ClientDetailFormProps) {
    const { identifier } = useParams({ strict: false });
    const navigate = useNavigate();

    // ==================== STATE ====================
    const [collapsedAll, setCollapsedAll] = useState(true);
    const [activeSection, setActiveSection] = useState<string | null>('1');
    const [openShowAllTags, setOpenShowAllTags] = useState(false);
    const [contactTags, setContactTags] = useState<Tag[]>([]);
    // Single discriminated-union for pending profile action.
    // 'upload'  → user picked a new image (file + local preview URL)
    // 'remove'  → user clicked the X button
    // null      → no pending profile change
    type ProfileAction =
        | { type: 'upload'; file: File; preview: string }
        | { type: 'remove' }
        | null;
    const [profileAction, setProfileAction] = useState<ProfileAction>(null);
    const [verifiedPersonalEmail, setVerifiedPersonalEmail] = useState(false);
    const [verifiedWorkEmail, setVerifiedWorkEmail] = useState(false);
    const [verifyingPersonalEmailError, setVerifyingPersonalEmailError] = useState('');
    const [verifyingWorkEmailError, setVerifyingWorkEmailError] = useState('');
    const [verifyingEmail, setVerifyingEmail] = useState(false);
    const [verifyingPersonalEmail, setVerifyingPersonalEmail] = useState(false);
    const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
    const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
    const country = null;

    // Dynamic fields state
    const [customFields, setCustomFields] = useState<CustomField[]>([]);
    const [dynamicOptions, setDynamicOptions] = useState<Record<string, any[]>>({});
    const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({});

    const { t, i18n } = useTranslation();
    const queryClient = useQueryClient();

    // ==================== STORES ====================
    const permission = usePermissionStore((state) => state.industryType);

    // ==================== TANSTACK QUERIES ====================
    const { data: contact, isLoading: isLoadingContact } = useContactDetail(contactId, i18n.language);
    const { data: countries = [] } = useCountries(i18n.language);
    const { data: states = [], isLoading: isStateLoading } = useStates(selectedCountryId);
    const { data: cities = [], isLoading: isCitiesLoading } = useCities(selectedStateId);
    const { data: relationships = [] } = useRelationships(i18n.language);

    // ==================== MUTATIONS ====================
    const updateContactMutation = useUpdateContact();
    const updateProfilePictureMutation = useUpdateProfilePicture();

    // ==================== FETCH CUSTOM FIELDS ====================
    useEffect(() => {
        const fetchCustomFields = async () => {
            try {
                const response: any = await getCustomFieldsMeta({
                    type: 'contact',
                    limit: 'all',
                    lang: i18n.language
                });
                if (response?.data) {
                    setCustomFields(response.data);
                }
            } catch (err) {
                console.error('Failed to load custom fields:', err);
            }
        };
        fetchCustomFields();
    }, [i18n.language]);

    // ==================== FETCH DYNAMIC OPTIONS ====================
    const fetchOptionsFromAPI = async (fieldKey: string, apiUrl: string) => {
        if (dynamicOptions[fieldKey]) return;

        setLoadingOptions(prev => ({ ...prev, [fieldKey]: true }));
        try {
            const response = await axios.get(`${apiUrl}?lang=${i18n.language}`);

            let options = [];
            if (response.data?.data) {
                options = response.data.data;
            } else if (Array.isArray(response.data)) {
                options = response.data;
            } else {
                options = [];
            }

            setDynamicOptions(prev => ({ ...prev, [fieldKey]: options }));
        } catch (error) {
            console.error(`Failed to load options from ${apiUrl}:`, error);
            setDynamicOptions(prev => ({ ...prev, [fieldKey]: [] }));
        } finally {
            setLoadingOptions(prev => ({ ...prev, [fieldKey]: false }));
        }
    };

    // Continue in Part 2...
    // ==================== FORM ====================
    const form = useForm<ContactFormValues>({
        defaultValues: {
            custom_fields: {} as Record<string, any>,
        }
    });

    const countryOptions: SelectOption[] = countries.map((c: any) => ({
        label: c.name,
        value: String(c.id),
    }));

    const stateOptions: SelectOption[] = states.map((s: any) => ({
        label: s.name,
        value: String(s.id)
    }));

    const cityOptions: SelectOption[] = cities.map((c: any) => ({
        label: c.name,
        value: String(c.id)
    }));

    const relationshipOptions: any = Object.entries(relationships).map(
        ([key, value]) => ({
            label: value,
            value: key,
        })
    );

    const genderOptions: SelectOption[] = [
        { value: 'MALE', label: t('common.male') },
        { value: 'FEMALE', label: t('common.female') },
        { value: 'OTHER', label: t('common.other') },
    ];

    const hearAboutOptions: SelectOption[] = [
        { value: 'friend_or_colleague', label: t('common.friend_or_colleague') },
        { value: "google_search", label: t('common.google_search') },
        { value: 'social_media', label: t('common.social_media') },
        { value: 'facebook', label: t('common.facebook') },
        { value: 'linkedin', label: t('common.linkedin') },
        { value: 'event_or_conference', label: t('common.event_or_conference') },
        { value: 'partner_referral', label: t('common.partner_referral') },
        { value: 'website_signup', label: t('common.website_signup') },
        { value: 'other', label: t('common.other') },
    ];

    const [phoneCountryCodeMobile, setPhoneCountryCodeMobile] = useState<string>('91');
    const [phoneCountryCodeWork, setPhoneCountryCodeWork] = useState<string>('91');
    const [phoneIsoMobile, setPhoneIsoMobile] = useState<string>('in');
    const [phoneIsoWork, setPhoneIsoWork] = useState<string>('in');
    const [defaultCountry, setDefaultCountry] = useState<string>('in');
    const lastCountry = useRef<string | null>(null);
    // Tracks whether the contact data effect has already seeded the phone ISO states.
    // Used to prevent the async geo-detection effect from overwriting them afterwards.
    const phoneIsoInitializedFromContact = useRef<boolean>(false);
    const [phoneOrEmailError, setPhoneOrEmailError] = useState<string>('');

    const { errors: validatorErrors, handleChange, clearError } = useEmployeeFormValidator(
        form.getValues().custom_fields || {},
        (data: any | ((prev: any) => any)) => {
            if (typeof data === 'function') {
                const current = form.getValues().custom_fields || {};
                const next = data(current);
                form.setValue('custom_fields', next);
            } else {
                const current = form.getValues().custom_fields || {};
                form.setValue('custom_fields', { ...current, ...data });
            }
        },
        undefined,
        phoneCountryCodeMobile,
        phoneCountryCodeWork,
        phoneIsoMobile,
        phoneIsoWork
    );

    // ==================== EFFECTS ====================

    useEffect(() => {
        const detectUserCountry = async () => {
            try {
                const data = await getUserLocation();
                if (data?.country) {
                    const detectedCountry = data.country.iso_code?.toLowerCase() || 'in';
                    setDefaultCountry(detectedCountry);
                    // Only apply geo-detected values if the contact-data effect hasn't
                    // already seeded the phone ISO states. This prevents the async
                    // response from arriving late and overwriting the contact's stored
                    // country codes (which caused the UI to flash back to India).
                    if (!phoneIsoInitializedFromContact.current) {
                        setPhoneIsoMobile(detectedCountry);
                        setPhoneIsoWork(detectedCountry);
                        if (data.country.phone_code) {
                            setPhoneCountryCodeMobile(String(data.country.phone_code).replace('+', ''));
                            setPhoneCountryCodeWork(String(data.country.phone_code).replace('+', ''));
                        }
                    }
                }
            } catch (error) {
                console.error('Error detecting country:', error);
            }
        };
        detectUserCountry();
    }, []);

    // Removed unnecessary location call
    // Detect user's country
    // Removed unnecessary location call
    // Detect user's country
    // useEffect(() => {
    //     const detectUserCountry = async () => {
    //         try {
    //             const res = await getUserLocation();
    //             if (res?.country?.iso_code) {
    //                 setDefaultCountry(String(res.country.iso_code).toLowerCase());
    //             }
    //         } catch (error) {
    //             console.warn('Failed to detect user location', error);
    //         }
    //     };
    //     detectUserCountry();
    // }, []);

    // Populate form when contact data loads
    useEffect(() => {
        if (!contact) return;

        // If an upload was pending and the server has now returned a real (non-blob) profile URL,
        // revoke the blob URL and clear the action — the avatar will show contact.profile.
        // We explicitly exclude blob: URLs to avoid clearing prematurely when the cache
        // still holds the optimistic blob patch from onSubmit.
        if (profileAction?.type === 'upload' && contact.profile && !contact.profile.startsWith('blob:')) {
            URL.revokeObjectURL(profileAction.preview);
            setProfileAction(null);
        }

        // Set profile data for parent component
        if (contact?.first_name || contact?.last_name) {
            const fullName = `${contact.first_name || ''} ${contact.last_name || ''}`.trim();
            const profileUrl = contact?.profile || "";
            setProfileData({ name: fullName, profileUrl });
        }



        // Populate custom_fields from contact data
        const customFieldsData: Record<string, any> = {};

        // Initialize customFieldsData with contact data
        customFieldsData.first_name = contact.first_name || '';
        customFieldsData.last_name = contact.last_name || '';
        customFieldsData.email = contact.email || '';
        customFieldsData.phone_no = contact.phone_no || '';
        customFieldsData.phone_number_country_code = contact.phone_number_country_code || localStorage.getItem('country_code')?.toLowerCase() || 'in';
        customFieldsData.home_phone_no = contact.home_phone_no || '';
        customFieldsData.home_phone_number_country_code = contact.home_phone_number_country_code || localStorage.getItem('country_code')?.toLowerCase() || 'in';
        customFieldsData.gender = contact.gender?.toUpperCase() || '';
        customFieldsData.home_type = contact.home_type?.toUpperCase() || '';
        customFieldsData.intend_to_buy = contact.intend_to_buy || '';
        customFieldsData.employer_name = contact.employer_name || '';
        customFieldsData.social_reference = contact?.social_reference || '';
        customFieldsData.dnd_all = contact.dnd_all || 0;
        customFieldsData.dnd_call = contact.dnd_call || 0;
        customFieldsData.dnd_mail = contact.dnd_mail || 0;
        customFieldsData.dnd_sms = contact.dnd_sms || 0;
        customFieldsData.dnd_whatsapp = contact.dnd_whatsapp || 0;
        customFieldsData.currently_renting = contact.currently_renting === 1 ? 'Yes' : 'No';
        customFieldsData.no_of_children = contact.no_of_children ? String(contact.no_of_children) : '';
        customFieldsData.comment = contact.additional_information || '';
        customFieldsData.description = contact.description || '';
        customFieldsData.special_instruction = contact.special_instruction || '';
        customFieldsData.no_of_people = contact.no_of_people ? String(contact.no_of_people) : '';
        customFieldsData.source_url = contact.source_url || '';

        // Populate both normalized and original keys for location
        customFieldsData.country = contact.country_id ? String(contact.country_id) : '';
        customFieldsData.country_id = contact.country_id ? String(contact.country_id) : '';
        customFieldsData.state = contact.state_id ? String(contact.state_id) : '';
        customFieldsData.state_id = contact.state_id ? String(contact.state_id) : '';
        customFieldsData.city = contact.city_id ? String(contact.city_id) : '';
        customFieldsData.city_id = contact.city_id ? String(contact.city_id) : '';

        customFieldsData.address = contact.address || '';
        customFieldsData.zip_code = contact.zip_code || '';
        customFieldsData.dob = contact.dob || null;
        customFieldsData.owner_id = contact.owner_id ? Number(contact.owner_id) : null;
        customFieldsData.followers = contact.followers ? contact.followers.map((f: any) => typeof f === 'object' ? f.id : f) : [];
        customFieldsData.tags = contact.tags ? contact.tags.map((t: any) => typeof t === 'object' ? t.name : t) : [];
        customFieldsData.source_id = contact.source_id ? String(contact.source_id) : '';
        customFieldsData.business_email = contact.business_email || '';
        customFieldsData.home_budget = contact.home_budget ? String(contact.home_budget) : '';
        customFieldsData.job_title = contact.job_title || '';
        customFieldsData.industry = contact.industry || '';
        customFieldsData.business_name = contact.business_name || '';
        customFieldsData.linkedin_url = contact.linkedin_url || '';
        customFieldsData.facebook_url = contact.facebook_url || '';
        customFieldsData.instagram_url = contact.instagram_url || '';
        customFieldsData.estimated_move_in = contact.estimated_move_in ? contact.estimated_move_in.split("T")[0] : null;
        customFieldsData.first_contact_date = contact.first_contact_date ? contact.first_contact_date.split('T')[0] : '';
        customFieldsData.second_contact_date = contact.second_contact_date ? contact.second_contact_date.split('T')[0] : '';
        // Home requirements
        if (contact.homeRequirements?.length) {
            customFieldsData.homeRequirement = contact.homeRequirements.map((r: any) => String(r.id));
        }

        // Tags
        if (contact.tags?.length) {
            customFieldsData.tags = contact.tags.map((t: any) => String(t.id));
        }

        // Source
        if (contact?.source_detail) {
            customFieldsData.source = contact.source_detail.name || "";
            customFieldsData.source_id = String(contact.source_detail.id || "");
        }

        // Secondary contact
        if (contact.secondaryContact) {
            const sc = contact.secondaryContact;
            customFieldsData.secondaryName = `${sc.first_name || ''} ${sc.last_name || ''}`.trim();
            customFieldsData.secondaryContactNo = sc.mobile_no || '';
            customFieldsData.secondaryEmail = sc.email || '';
            customFieldsData.relationship = sc.relationship || '';
        }

        // Realtor info
        if (contact.realtorInfo) {
            const r = contact.realtorInfo;
            customFieldsData.realtorName = `${r.first_name || ''} ${r.last_name || ''}`.trim();
            customFieldsData.realtorEmail = r.email || '';
            customFieldsData.realtorPhoneNo = r.phone_no || '';
            customFieldsData.brokerage = r.brokerage || '';
            customFieldsData.realtorComment = r.comment || '';
        }

        // Email verification status
        customFieldsData.is_email_verified = contact.is_email_verified || 0;
        customFieldsData.is_business_email_verified = contact.is_business_email_verified || 0;

        if (contact.is_email_verified === 1) {
            setVerifiedPersonalEmail(true);
        }
        if (contact.is_business_email_verified === 1) {
            setVerifiedWorkEmail(true);
        }

        // Set country/state IDs for cascading dropdowns
        if (contact.country_id) {
            setSelectedCountryId(contact.country_id);
        }
        if (contact.state_id) {
            setSelectedStateId(contact.state_id);
        }

        // Merge contact.custom_fields into customFieldsData
        const obj = contact?.custom_fields || {};
        for (const key in obj) {
            if (obj.hasOwnProperty(key)) {
                customFieldsData[key] = obj[key];
            }
        }

        // Use reset to properly initialize form with all values
        form.reset({
            custom_fields: customFieldsData
        }, {
            keepDefaultValues: false,
            keepValues: false
        });

        // Sync phone country states from the contact's stored country codes
        // so validateForm() uses the correct country for length validation
        const mobileIso = (contact.phone_number_country_code || localStorage.getItem('country_code') || 'in').toLowerCase();
        const workIso = (contact.home_phone_number_country_code || localStorage.getItem('country_code') || 'in').toLowerCase();
        setPhoneIsoMobile(mobileIso);
        setPhoneIsoWork(workIso);
        // Mark that contact data has seeded the phone ISO states so the async
        // geo-detection effect won't overwrite them if it resolves afterwards.
        phoneIsoInitializedFromContact.current = true;
        try {
            const mobileCode = getCountryCallingCode(mobileIso.toUpperCase() as any);
            if (mobileCode) setPhoneCountryCodeMobile(String(mobileCode));
        } catch (_) { /* unknown iso, keep default */ }
        try {
            const workCode = getCountryCallingCode(workIso.toUpperCase() as any);
            if (workCode) setPhoneCountryCodeWork(String(workCode));
        } catch (_) { /* unknown iso, keep default */ }

    }, [contact, customFields.length]);

    // Separate effect to ensure tags update when contact.tags changes
    const tagsKey = useMemo(() => {
        if (!contact) return '';
        return JSON.stringify(contact.tags?.map((t: any) => `${t.id}-${t.name}`) || []);
    }, [contact?.tags, contact?.id]);

    useEffect(() => {
        if (!contact) {
            setContactTags([]);
            return;
        }

        const tags = contact.tags || [];
        setContactTags(tags);

        if (tags.length > 0) {
            form.setValue('custom_fields.tags', tags.map((t: any) => String(t.id)));
        } else {
            form.setValue('custom_fields.tags', []);
        }
    }, [tagsKey, contact?.id]);

    // Continue in Part 3...
    // ==================== DND LOGIC ====================
    const [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp, dndAllChannels] = form.watch([
        "custom_fields.dnd_call",
        "custom_fields.dnd_mail",
        "custom_fields.dnd_sms",
        "custom_fields.dnd_whatsapp",
        "custom_fields.dnd_all",
    ]) as number[];

    const values = [dnd_call, dnd_mail, dnd_sms, dnd_whatsapp];
    const allSelected = values.every((v) => v === 1);
    const someSelected = values.some((v) => v === 1) && !allSelected;

    useEffect(() => {
        if (allSelected && dndAllChannels === 0) {
            form.setValue("custom_fields.dnd_all", 1);
        }
        if (!allSelected && dndAllChannels === 1) {
            form.setValue("custom_fields.dnd_all", 0);
        }
    }, [allSelected, dndAllChannels]);

    const toggleAll = () => {
        const next = allSelected ? 0 : 1;
        form.setValue("custom_fields.dnd_call", next);
        form.setValue("custom_fields.dnd_mail", next);
        form.setValue("custom_fields.dnd_sms", next);
        form.setValue("custom_fields.dnd_whatsapp", next);
        form.setValue("custom_fields.dnd_all", next);
    };

    // ==================== HELPER FUNCTIONS ====================

    const getFieldOptions = (field: CustomField) => {
        const apiUrl = field.fields?.api_url;
        const staticOptions = field.fields?.options || [];

        if (apiUrl) {
            if (!dynamicOptions[field.key] && !loadingOptions[field.key]) {
                fetchOptionsFromAPI(field.key, apiUrl);
            }

            const options = dynamicOptions[field.key] || [];
            return options.map((opt: any) => ({
                label: opt.name || opt.label || opt.title || opt.value || opt,
                value: opt.id?.toString() || opt.value || opt.name || opt
            }));
        }

        return staticOptions.map((opt: any) => ({
            label: typeof opt === 'string' ? opt : (opt.name || opt.label || opt.value),
            value: typeof opt === 'string' ? opt : (opt.id?.toString() || opt.value || opt.name)
        }));
    };



    // ==================== HANDLERS ====================

    const handleProfileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Validate file type
        const allowedTypes = ['image/jpeg', 'image/png'];
        if (!allowedTypes.includes(file.type)) {
            toast.error(t('product_list.validation.image_type') || 'Only JPG or PNG files are allowed.', { duration: 3000 });
            e.target.value = '';
            return;
        }

        // Validate file size (max 2MB)
        if (file.size > 2 * 1024 * 1024) {
            toast.error(t('bussiness_profile.logo_upload_size') || 'Image size must be under 2MB.', { duration: 3000 });
            e.target.value = '';
            return;
        }

        // Revoke any existing blob URL to avoid memory leaks
        if (profileAction?.type === 'upload') {
            URL.revokeObjectURL(profileAction.preview);
        }

        const preview = URL.createObjectURL(file);
        setProfileAction({ type: 'upload', file, preview });
        e.target.value = '';
    };

    const handleProfileRemove = () => {
        // If there is no existing profile on the server, this is just
        // cancelling a pending upload — don't schedule a Remove API call.
        if (!contact?.profile) {
            if (profileAction?.type === 'upload') {
                URL.revokeObjectURL(profileAction.preview);
            }
            setProfileAction(null);
            return;
        }

        // Revoke any pending upload blob URL before switching to remove
        if (profileAction?.type === 'upload') {
            URL.revokeObjectURL(profileAction.preview);
        }
        setProfileAction({ type: 'remove' });
    };

    const onSubmit = async (data: ContactFormValues) => {
        const customFieldsData = data.custom_fields || {};
        const emailValue = (customFieldsData.email as string | undefined)?.trim() || '';
        const rawPhoneVal = (customFieldsData.phone_no as string | undefined) || '';
        // Strip dial code to detect if user has entered an actual number (not just selected a country)
        const phoneDigitsOnly = rawPhoneVal.replace(/\D/g, '');
        const dialCodeDigits = phoneCountryCodeMobile.replace(/\D/g, '');
        const phoneWithoutDialCode = phoneDigitsOnly.startsWith(dialCodeDigits)
            ? phoneDigitsOnly.slice(dialCodeDigits.length)
            : phoneDigitsOnly;
        const phoneValue = phoneWithoutDialCode.trim();

        // Phone-or-email cross-field validation: at least one must be provided
        if (!emailValue && !phoneValue) {
            setPhoneOrEmailError(t('contact.add_contact_form.validation_email_or_phone') || 'Phone number or email is required.');
            return;
        } else {
            setPhoneOrEmailError('');
        }

        // If the user has interacted with the phone field (validatorErrors set on blur),
        // block submit when there is an active format error.
        // We do NOT call validateForm() as it runs employee-specific checks
        // (first_name min-3, work_email pattern, etc.) that are inappropriate here.
        const existingPhoneError = validatorErrors['mobile_no'] || validatorErrors['phone_no'];
        if (phoneValue && existingPhoneError) {
            return;
        }

        // Helper: returns null when phone has fewer than 5 digits (dial-code-only), preventing server validation errors
        const sanitizePhone = (rawPhone: string | undefined): string | null => {
            if (!rawPhone) return null;
            // const digits = rawPhone.replace(/\D/g, '');
            // Most dial codes are 1-4 digits; a valid subscriber number needs additional digits.
            // If total digit count <= 4, it's just a dial code — send null.
            // return digits.length > 4 ? rawPhone : null;
            return rawPhone;
        };

        // Construct payload from custom_fields
        const payload: any = {
            first_name: customFieldsData.first_name,
            last_name: customFieldsData.last_name,
            phone_no: sanitizePhone(customFieldsData.phone_no),
            phone_number_country_code: customFieldsData.phone_number_country_code,
            home_phone_no: sanitizePhone(customFieldsData.home_phone_no),
            home_phone_number_country_code: customFieldsData.home_phone_number_country_code,
            email: customFieldsData.email,
            business_email: customFieldsData.business_email,
            is_email_verified: verifiedPersonalEmail ? 1 : 0,
            is_business_email_verified: verifiedWorkEmail ? 1 : 0,
            second_contact_date: customFieldsData.second_contact_date
                ? new Date(customFieldsData.second_contact_date).toISOString().split('T')[0]
                : null,
            first_contact_date: customFieldsData.first_contact_date
                ? new Date(customFieldsData.first_contact_date).toISOString().split('T')[0]
                : null,
            intend_to_buy: customFieldsData.intend_to_buy || '',
            employer_name: customFieldsData.employer_name || '',
            description: customFieldsData.description || '',
            special_instruction: customFieldsData.special_instruction || '',
            no_of_people: customFieldsData.no_of_people || '',
            no_of_children: customFieldsData.no_of_children || '',
            currently_renting: customFieldsData.currently_renting === 'Yes' ? 1 : 0,
            tags: customFieldsData.tags || [],
            owner_id: customFieldsData.owner_id,
            followers: customFieldsData.followers || [],
            source_url: customFieldsData.source_url || '',
            address: customFieldsData.address || '',
            dob: customFieldsData.dob || null,
            home_type: customFieldsData.home_type?.toUpperCase() || '',
            dnd_all: customFieldsData.dnd_all ?? 0,
            dnd_call: customFieldsData.dnd_call ?? 0,
            dnd_mail: customFieldsData.dnd_mail ?? 0,
            dnd_sms: customFieldsData.dnd_sms ?? 0,
            dnd_whatsapp: customFieldsData.dnd_whatsapp ?? 0,
        };

        const customFieldsPayload: Record<string, any> = {};

        // Add all other custom fields
        Object.entries(customFieldsData).forEach(([key, value]) => {
            if (value !== undefined && value !== null && value !== '') {
                const fieldMeta = customFields.find((f) => f.key === key);
                if (fieldMeta?.deletable) {
                    customFieldsPayload[key] = value;
                } else if (!payload.hasOwnProperty(key)) {
                    payload[key] = value;
                }
            }
        });

        if (Object.keys(customFieldsPayload).length > 0) {
            payload.custom_fields = customFieldsPayload;
        }

        // Add source if exists
        if (customFieldsData.source_id) {
            payload.source_id = customFieldsData.source_id;
        }

        // Add secondary contacts if any field is filled
        if (customFieldsData.secondaryContactNo || customFieldsData.secondaryEmail ||
            customFieldsData.secondaryName || customFieldsData.relationship) {
            payload.secondary_contacts = {
                first_name: customFieldsData.secondaryName || null,
                email: customFieldsData.secondaryEmail || null,
                mobile_no: customFieldsData.secondaryContactNo || null,
                relationship: customFieldsData.relationship || null
            };
        }

        // Add location data if country is selected
        if (customFieldsData.country) {
            payload.country_id = customFieldsData.country;
            payload.state_id = customFieldsData.state;
            payload.city_id = customFieldsData.city;
        }

        // Replace empty strings with null
        const cleanedPayload = Object.fromEntries(
            Object.entries(payload).map(([key, value]) => [
                key,
                (value === "" || (Array.isArray(value) && value.length === 0)) ? null : value,
            ])
        );

        if (cleanedPayload.followers === null) {
            cleanedPayload.followers = [];
        }

        const normalizedContactId = Number(contactId);

        // Build the list of API calls to run concurrently.
        // mutateAsync is used so we can await both and handle results together.
        const calls: Promise<any>[] = [
            updateContactMutation.mutateAsync({ data: cleanedPayload, contactId }),
        ];

        if (profileAction && normalizedContactId) {
            const isRemove = profileAction.type === 'remove';
            calls.push(
                updateProfilePictureMutation.mutateAsync({
                    contactId: normalizedContactId,
                    data: {
                        file: isRemove ? null : (profileAction as { type: 'upload'; file: File; preview: string }).file,
                        type: isRemove ? 'Remove' : 'Update',
                    },
                })
            );
        }

        const results = await Promise.allSettled(calls);

        const contactResult = results[0];
        const profileResult = results[1]; // undefined when no profile action

        // ── Contact update feedback ──
        if (contactResult.status === 'fulfilled') {
            toast.success(
                `${permission === 'homeBuilder' ? t('contact.details.realtor_buyer_details_small') : t('opportunity.add_opportunity.header_contact_details')} ${t('common.updated_successfully_small')}`,
                { duration: 3000 }
            );
        } else {
            const errorData = (contactResult as PromiseRejectedResult).reason?.response?.data;
            if (errorData?.errors) {
                Object.entries(errorData.errors).forEach(([key, messages]) => {
                    const message = Array.isArray(messages) ? messages[0] : (messages as string);
                    form.setError(`custom_fields.${key}` as any, { message });
                });
            }
            toast.error(
                `Failed to update ${permission === 'homeBuilder' ? t('contact.details.realtor_buyer_details') : t('opportunity.add_opportunity.header_contact_details')}: ` +
                (errorData?.message || 'Unknown error'),
                { duration: 3000 }
            );
        }

        // ── Profile update feedback ──
        if (profileResult) {
            const isRemove = profileAction?.type === 'remove';
            if (profileResult.status === 'fulfilled') {
                if (isRemove) {
                    setProfileAction(null);
                    // Optimistically patch the cache so profile is null before the refetch
                    // completes. Without this, the old photo flashes back during the gap
                    // between invalidateQueries and the server response arriving.
                    queryClient.setQueriesData(
                        {
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'detail' &&
                                query.queryKey[2] === normalizedContactId,
                        },
                        (old: any) => (old ? { ...old, profile: null } : old)
                    );
                    // toast.success(
                    //     t('contact.profile_picture_removed_successfully') || 'Profile picture removed successfully',
                    //     { duration: 3000 }
                    // );
                }
                // Upload: patch the cache with the local blob preview so the old photo
                // never flashes back during the refetch gap. The useEffect above will
                // clear profileAction once the server URL (non-blob) arrives.
                if (!isRemove && profileAction?.type === 'upload') {
                    queryClient.setQueriesData(
                        {
                            predicate: (query) =>
                                query.queryKey[0] === 'contacts' &&
                                query.queryKey[1] === 'detail' &&
                                query.queryKey[2] === normalizedContactId,
                        },
                        (old: any) => (old ? { ...old, profile: profileAction.preview } : old)
                    );
                }
            } else {
                const error = (profileResult as PromiseRejectedResult).reason;
                const msg = isRemove
                    ? (t('contact.failed_to_remove_profile_picture') || 'Failed to remove profile picture')
                    : (t('contact.failed_to_upload_profile_picture') || 'Failed to upload profile picture');
                toast.error(msg, { duration: 3000 });
                console.error(isRemove ? 'Profile removal failed:' : 'Profile upload failed:', error?.response?.data || error?.message);
            }
        }

        // ── Single invalidation after both calls settle ──
        // The mutation hooks' own onSuccess handlers have been stripped so
        // this is the only place that triggers refetches, preventing duplicates.
        if (contactResult.status === 'fulfilled' || profileResult?.status === 'fulfilled') {
            queryClient.invalidateQueries({
                predicate: (query) =>
                    query.queryKey[0] === 'contacts' &&
                    query.queryKey[2] === normalizedContactId,
            });
        }
    };

    // Continue in Part 4 for renderDynamicField...
    // ==================== DYNAMIC FIELD RENDERING ====================

    const renderDynamicField = (field: CustomField) => {
        const fieldName = `custom_fields.${field.key}`;
        const fieldLabel = field.fields?.label || field.key;
        const fieldPlaceholder = field.fields?.placeholder || "";
        const isRequired = field.fields?.required || false;
        const inputType = field.fields?.input_type;
        const selectionType = field.fields?.selection_type;
        const isLoading = loadingOptions[field.key];

        // ========== SPECIAL FIELD HANDLING ==========

        // Owner field
        if (field.key === 'owner_id') {
            return (
                <Controller
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} ${t("common.is_required")}` } } : {}}
                    render={({ field: controllerField, fieldState: { error } }) => (
                        <TeamMemberSearch
                            label={<Label className="mb-1">{fieldLabel} {isRequired && <span className="text-red-500">*</span>}</Label>}
                            value={controllerField.value}
                            onValueChange={(val) => controllerField.onChange(val)}
                            placeholder={fieldPlaceholder}
                            errorMessage={error?.message}
                            required={isRequired}
                            hideLabel={false}
                        />
                    )}
                />
            );
        }

        // Followers field
        if (field.key === 'followers') {
            const selectedOwnerId = form.watch('custom_fields.owner_id')
            return (
                <Controller
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} ${t("form.validation.is_required_small")}` } } : {}}
                    render={({ field: controllerField, fieldState: { error } }) => (
                        <TeamMemberMultiSelect
                            label={<Label className="mb-1">{fieldLabel} {isRequired && <span className="text-red-500">*</span>}</Label>}
                            value={controllerField.value ?? []}
                            onValueChange={(newValue) => {
                                const ownerId = form.getValues("custom_fields.owner_id");
                                const valueArray = Array.isArray(newValue) ? newValue : [];
                                const filtered = valueArray
                                    .map((v: any) => {
                                        const num = typeof v === 'string' ? parseInt(v, 10) : Number(v);
                                        return Number.isNaN(num) ? null : num;
                                    })
                                    .filter((v): v is number => v !== null && v !== Number(ownerId));
                                const uniqueValues = Array.from(new Set(filtered));
                                const finalValues = uniqueValues.map(v => Number(v));
                                controllerField.onChange(finalValues);
                            }}
                            placeholder={fieldPlaceholder}
                            className="bg-white"
                            errorMessage={error?.message}
                            required={isRequired}
                            hideLabel={false}
                            excludeIds={selectedOwnerId ? [selectedOwnerId.toString()] : []}
                        />
                    )}
                />
            );
        }

        // Tags field
        if (field.key === 'tags' || field.key === 'tag') {
            return (
                <Controller
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} ${t("form.validation.is_required_small")}` } } : {}}
                    render={({ field: controllerField, fieldState: { error } }) => (
                        <TagMultiSelect
                            label={<Label className="mb-1">{fieldLabel} {isRequired && <span className="text-red-500">*</span>}</Label>}
                            value={controllerField.value ?? []}
                            onValueChange={(val) => {
                                const uniqueValues = Array.from(new Set(val));
                                controllerField.onChange(uniqueValues);
                            }}
                            className="bg-white"
                            placeholder={fieldPlaceholder}
                            errorMessage={error?.message}
                            required={isRequired}
                            hideLabel={false}
                        />
                    )}
                />
            );
        }

        // Source field
        if (field.key === 'source_id' || field.key === 'contactSource') {
            return (
                <Controller
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} ${t("form.validation.is_required_small")}` } } : {}}
                    render={({ field: controllerField, fieldState: { error } }) => (
                        <SourceSearch
                            value={controllerField.value || ''}
                            label={<Label className='font-semibold'>{fieldLabel}</Label>}
                            onValueChange={async (value) => {
                                controllerField.onChange(value);
                                try {
                                    const source = await getSourcesById(Number(value));
                                    form.setValue("custom_fields.source" as any, source.name || '');
                                } catch (error) {
                                    // fail silently
                                }
                            }}
                            errorMessage={error?.message}
                            required={isRequired}
                        />
                    )}
                />
            );
        }

        // Country field with cascade
        if (field.key === 'country' || field.key === 'country_id') {
            return (
                <SelectField
                    key={field.id}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={country ? <span className="text-black">{country}</span> : fieldPlaceholder}
                    options={countryOptions}
                    form={form as any}
                    onValueChange={(val) => {
                        setSelectedCountryId(Number(val));
                        form.setValue(fieldName as any, val);
                        form.setValue('custom_fields.state' as any, '');
                        form.setValue('custom_fields.city' as any, '');
                    }}
                />
            );
        }

        // State field with cascade
        if (field.key === 'state' || field.key === 'state_id') {
            return (
                <SelectField
                    key={field.id}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={stateOptions}
                    form={form as any}
                    onValueChange={(val) => {
                        setSelectedStateId(Number(val));
                        form.setValue(fieldName as any, val);
                        form.setValue('custom_fields.city' as any, '');
                    }}
                    loading={isStateLoading}
                />
            );
        }

        // City field
        if (field.key === 'city' || field.key === 'city_id') {
            return (
                <SelectField
                    key={field.id}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={cityOptions}
                    form={form as any}
                    loading={isCitiesLoading}
                />
            );
        }

        // Relationship field
        if (field.key === 'relationship' || field.key === 'secondaryRelationship') {
            return (
                <FormSelect
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={relationshipOptions}
                />
            );
        }

        // Gender field
        if (field.key === 'gender') {
            return (
                <FormSelect
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={genderOptions}
                />
            );
        }

        // Social reference (how did you hear)
        if (field.key === 'social_reference' || field.key === 'knowAboutUs') {
            return (
                <FormSelect
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={hearAboutOptions}
                />
            );
        }

        // Home type
        if (field.key === 'home_type') {
            if (permission !== 'homeBuilder') return null;
            const options = getFieldOptions(field)
            return (
                <FormSelect
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    options={options}
                />
            );
        }

        // Email verification fields
        if (field.key === 'email') {
            return (
                <div key={field.id} className='relative'>
                    <FormInput
                        control={form.control}
                        name={fieldName as any}
                        label={fieldLabel}
                        placeholder={fieldPlaceholder}
                        onChangeFn={() => {
                            setVerifiedPersonalEmail(false);
                            handleChange(field.key, form.getValues(fieldName as any));
                            // Clear cross-field error if email is being filled
                            const val = (form.getValues(fieldName as any) as string | undefined)?.trim() || '';
                            if (val) setPhoneOrEmailError('');
                        }}
                        externalError={verifyingPersonalEmailError || validatorErrors[field.key] || (phoneOrEmailError && !form.getFieldState(fieldName as any).error ? phoneOrEmailError : '')}
                    />
                    {verifiedPersonalEmail || form.getValues("custom_fields.is_email_verified") ? (
                        <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                    ) : verifyingPersonalEmail ? (
                        <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                    ) : (
                        form.getValues(fieldName as any) && (
                            <span
                                className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                onClick={async () => {
                                    setVerifyingPersonalEmail(true);
                                    try {
                                        await handleVerifyEmail(
                                            form.getValues(fieldName as any),
                                            setVerifiedPersonalEmail,
                                            setVerifyingPersonalEmailError
                                        );
                                    } finally {
                                        setVerifyingPersonalEmail(false);
                                    }
                                }}
                            >
                                {t("contact.details.verify")}
                            </span>
                        )
                    )}
                </div>
            );
        }

        if (field.key === 'business_email') {
            return (
                <div key={field.id} className='relative'>
                    <FormInput
                        control={form.control}
                        name={fieldName as any}
                        label={fieldLabel}
                        placeholder={fieldPlaceholder}
                        onChangeFn={() => {
                            setVerifiedWorkEmail(false);
                            handleChange(field.key, form.getValues(fieldName as any));
                        }}
                        externalError={verifyingWorkEmailError || validatorErrors[field.key]}
                    />
                    {verifiedWorkEmail || form.getValues("custom_fields.is_business_email_verified") ? (
                        <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                    ) : verifyingEmail ? (
                        <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                    ) : (
                        form.getValues(fieldName as any) && (
                            <span
                                className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                onClick={async () => {
                                    setVerifyingEmail(true);
                                    await handleVerifyEmail(
                                        form.getValues(fieldName as any),
                                        setVerifiedWorkEmail,
                                        setVerifyingWorkEmailError
                                    );
                                    setVerifyingEmail(false);
                                }}
                            >
                                {t("contact.details.verify")}
                            </span>
                        )
                    )}
                </div>
            );
        }

        // ========== STANDARD FIELD TYPES ==========

        if (inputType === 'phone') {
            const isPersonal = field.key === 'personalNo' || field.key === 'phone_no';
            const isWork = field.key === 'workNo' || field.key === 'office_no' || field.key === 'business_phone' || field.key === 'home_phone_no' || field.key === 'secondary_no' || field.key === 'secondary_contact_no' || field.key === 'secondaryContactNo';
            const validatorKey = isPersonal ? 'mobile_no' : (isWork ? 'work_phone_no' : null);

            // For personal phone, merge phone-or-email cross-field error with format errors
            const effectiveValidatorError = validatorKey
                ? (validatorErrors[validatorKey] || (isPersonal ? phoneOrEmailError : undefined))
                : undefined;

            return (
                <PhoneInputField
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    onCountryCodeChange={(code) => {
                        if (isPersonal) setPhoneCountryCodeMobile(code);
                        if (isWork) setPhoneCountryCodeWork(code);
                    }}
                    onIsoChange={(iso) => {
                        // Map phone field keys to their actual country-code field names in the form/API
                        // The backend stores ISO codes (e.g. "hk"), not dial codes (e.g. "852")
                        const countryCodeFieldMap: Record<string, string> = {
                            'phone_no': 'custom_fields.phone_number_country_code',
                            'personalNo': 'custom_fields.phone_number_country_code',
                            'home_phone_no': 'custom_fields.home_phone_number_country_code',
                            'workNo': 'custom_fields.home_phone_number_country_code',
                        };
                        const countryCodeField = countryCodeFieldMap[field.key] ?? `${fieldName}_country_code`;
                        form.setValue(countryCodeField as any, iso);
                        if (isPersonal) setPhoneIsoMobile(iso);
                        if (isWork) setPhoneIsoWork(iso);
                    }}
                    validatorError={effectiveValidatorError}
                    lastCountry={lastCountry.current}
                    setLastCountry={(iso) => { lastCountry.current = iso; }}
                    validatorKey={validatorKey || undefined}
                    clearError={clearError}
                    onBlurOverride={(val) => {
                        const digitsOnly = val.replace(/\D/g, '');
                        const dialDigits = (isPersonal ? phoneCountryCodeMobile : phoneCountryCodeWork).replace(/\D/g, '');
                        const phoneWithout = digitsOnly.startsWith(dialDigits) ? digitsOnly.slice(dialDigits.length) : digitsOnly;
                        const hasPhone = !!phoneWithout.trim();

                        if (validatorKey) {
                            if (hasPhone) {
                                // Phone has content — run format validation as usual
                                handleChange(validatorKey, val, fieldLabel);
                            } else {
                                // Phone was cleared — wipe any lingering format error
                                clearError(validatorKey);
                            }
                        }
                        // Clear cross-field error when phone has been cleared OR has a real number
                        if (isPersonal) {
                            if (!hasPhone || phoneWithout.trim()) {
                                setPhoneOrEmailError('');
                            }
                        }
                    }}
                    defaultCountry={isPersonal ? phoneIsoMobile : (isWork ? phoneIsoWork : defaultCountry)}
                />
            );
        }

        // Date inputs
        if (inputType === 'date' || inputType === 'date_picker') {
            return (
                <DatePickerDOBForm
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                    usecase="page"
                />
            );
        }

        // Textarea
        if (inputType === 'textarea') {
            return (
                <FormTextarea
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={fieldPlaceholder}
                />
            );
        }

        // Select (single/multiple)
        if (inputType === 'select') {
            const options = getFieldOptions(field);

            if (selectionType === 'multiple') {
                return (
                    <FormMultiSelect
                        key={field.id}
                        control={form.control}
                        name={fieldName as any}
                        label={fieldLabel}
                        placeholder={isLoading ? 'Loading options...' : fieldPlaceholder}
                        options={options}
                    />
                );
            }

            return (
                <FormSelect
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    label={fieldLabel}
                    placeholder={isLoading ? 'Loading options...' : fieldPlaceholder}
                    options={options}
                />
            );
        }

        // Checkbox
        if (inputType === 'checkbox' && !(field.key.startsWith('dnd'))) {
            return (
                <div key={field.id} className="flex items-center pt-2">
                    <CheckboxField
                        name={fieldName as any}
                        label={fieldLabel}
                        form={form as any}
                        required={isRequired}
                    />
                </div>
            );
        }

        if (inputType === 'radio') {
            const options = getFieldOptions(field)
            return (
                <Controller
                    key={field.id}
                    control={form.control}
                    name={fieldName as any}
                    rules={isRequired ? { required: { value: true, message: `${fieldLabel} is required` } } : {}}
                    render={({ field: controllerField }) => (
                        <div className="space-y-2">
                            <Label className='font-semibold mb-2'>{fieldLabel}</Label>
                            <RadioGroup
                                onValueChange={controllerField.onChange}
                                value={controllerField.value}
                                className="flex flex-col space-y-1"
                            >
                                {options.map((option) => (
                                    <div key={option.value} className="flex items-center space-x-2">
                                        <RadioGroupItem value={option.value} id={`radio-${field.id}-${option.value}`} />
                                        <Label htmlFor={`radio-${field.id}-${option.value}`}>
                                            {option.label}
                                        </Label>
                                    </div>
                                ))}
                            </RadioGroup>
                        </div>
                    )}
                />
            )
        }

        // Text, number, email inputs (default)
        return (
            <FormInput
                key={field.id}
                control={form.control}
                name={fieldName as any}
                label={fieldLabel}
                placeholder={fieldPlaceholder}
                onChangeFn={() => handleChange(field.key, form.getValues(fieldName as any))}
                externalError={validatorErrors[field.key]}
            />
        );
    };

    // Continue in Part 5 for the main render...
    // ==================== RENDER ====================

    if (isLoadingContact) {
        return <ClientDetailSkeleton />;
    }

    if (!contact) {
        return (
            <div className="rounded-xl border p-4 shadow-sm h-[calc(100vh-50px)] flex items-center justify-center">
                <EmptyCardState
                    imageSrc={showEmptyIconUserRole}
                    title={t("contact.details.contact_not_found")}
                    primaryButton={{
                        label: "Back",
                        onClick: () => navigate({ to: `/${identifier}/contacts` })
                    }}
                />
                {/* <p className="text-muted-foreground">{t("contact.details.contact_not_found")}</p> */}
            </div>
        );
    }

    return (
        <div className="rounded-xl border p-2 shadow-sm h-auto flex flex-col">
            <div className='flex items-center justify-between'>
                <p className='px-2 sm:px-4 py-4 font-semibold text-lg'>{t("contact.details.contact_information")}</p>
                {/* <AddOpportunityDialog
                    open={isAddDialogOpen}
                    onOpenChange={setIsAddDialogOpen}
                    pipeline={pipelineData.find((pipeline: any) => pipeline.id == selectedPipeline)}
                    isFromContact={true}
                    hideBtn={false}
                /> */}
            </div>

            {/* Contact Header */}
            <ContactHeader
                contact={
                    profileAction?.type === 'remove'
                        ? { ...contact, profile: null }
                        : profileAction?.type === 'upload'
                            ? { ...contact, profile: profileAction.preview }
                            : contact
                }
                contactTags={contactTags}
                collapsedAll={collapsedAll}
                setCollapsedAll={setCollapsedAll}
                onProfileUpload={handleProfileUpload}
                onProfileRemove={handleProfileRemove}
                isUploading={updateProfilePictureMutation.isPending}
            />

            {/* Icons Row */}
            <div className="hidden lg:flex lg:sticky lg:top-20 lg:z-9 lg:w-full justify-between text-gray-600 flex-shrink-0 px-2 bg-white border-b">
                <IconsRow setActiveTab={setActiveTab} setOpenShowAllTags={setOpenShowAllTags} />
            </div>

            {/* Tags Dialog */}
            <ShowAllTagsAddNewTags
                open={openShowAllTags}
                setOpen={setOpenShowAllTags}
                tagsData={contactTags as any}
            />

            {/* Form Content */}
            <div className="w-full flex-1 overflow-y-auto px-2 sm:px-4 mt-2 max-h-[calc(100vh-325px)]" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <PhoneCountrySyncProvider initialIsoCode="" initialDialCode="">
                    <Form {...form}>
                        <div className="space-y-4">
                            {/* Render Dynamic Fields Grouped by Folders */}
                            {Object.entries(
                                customFields.reduce((acc: Record<string, { folder: any, fields: CustomField[] }>, field: CustomField) => {
                                    const folderId = field.custom_folder_id || 'no-folder';
                                    if (!acc[folderId]) acc[folderId] = {
                                        folder: field.custom_folder || field.folder,
                                        fields: []
                                    };
                                    acc[folderId].fields.push(field);
                                    return acc;
                                }, {} as Record<string, { folder: any, fields: CustomField[] }>)
                            ).map(([folderId, { folder, fields }]) => {
                                const industryType = permission === 'homeBuilder' ? 'homeBuilder' : 'default';
                                const folderIndustryTypes = folder?.fields?.industry_type || [];

                                // Filter folder based on industry type
                                if (folderIndustryTypes.length > 0 && !folderIndustryTypes.includes(permission)) {
                                    return null;
                                }

                                // Filter fields based on industry type
                                const filteredFields = fields.filter(field => {
                                    const fieldIndustryTypes = field.fields?.industry_type || [];
                                    if (fieldIndustryTypes.length === 0) return true;
                                    return fieldIndustryTypes.includes(permission);
                                });

                                if (filteredFields.length === 0) return null;

                                // Get folder label
                                const folderLabel = folder?.fields?.labels?.[industryType] ||
                                    folder?.fields?.label ||
                                    folder?.key ||
                                    t("custom_fields.title");

                                const dndKeys = ['dnd_call', 'dnd_mail', 'dnd_sms', 'dnd_whatsapp'];
                                const dndFieldsInFolder = filteredFields.filter(f => dndKeys.includes(f.key));
                                const nonDNDFieldsInFolder = filteredFields.filter(f => !dndKeys.includes(f.key) && f.key !== 'dnd_all');

                                return (
                                    <CollapsibleSection
                                        key={folderId}
                                        title={folderLabel}
                                        sectionId={folderId}
                                        activeSection={activeSection}
                                        isCollapsed={true}
                                        onToggle={(id: any) => setActiveSection(prev => prev === id ? null : id)}
                                    >
                                        <div className="space-y-4">
                                            {/* Regular fields rendering */}
                                            {nonDNDFieldsInFolder.length > 0 && (
                                                <div className="space-y-4">
                                                    {nonDNDFieldsInFolder
                                                        // .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                                                        .map((field) => renderDynamicField(field))
                                                    }
                                                </div>
                                            )}

                                            {/* Special handling for DND fields within this folder */}
                                            {dndFieldsInFolder.length > 0 && (
                                                <div className="space-y-2 mt-4 pt-4 border-t">
                                                    {/* DND All Checkbox */}
                                                    <CheckboxRow
                                                        label={t("contact.details.dnd_all")}
                                                        checked={allSelected}
                                                        indeterminate={someSelected}
                                                        onChange={toggleAll}
                                                    />

                                                    <hr className="my-4" />

                                                    {/* Map only the DND fields that exist in this folder */}
                                                    {dndFieldsInFolder
                                                        // .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0))
                                                        .map(field => {
                                                            const name = `custom_fields.${field.key}`;
                                                            const label = field.fields?.label || field.key;
                                                            return (
                                                                <Controller
                                                                    key={field.id}
                                                                    control={form.control}
                                                                    name={name as any}
                                                                    render={({ field: controllerField }) => (
                                                                        <CheckboxRow
                                                                            label={label}
                                                                            checked={controllerField.value === 1}
                                                                            onChange={() => controllerField.onChange(controllerField.value === 1 ? 0 : 1)}
                                                                        />
                                                                    )}
                                                                />
                                                            );
                                                        })
                                                    }
                                                </div>
                                            )}
                                        </div>
                                    </CollapsibleSection>
                                );
                            })}
                        </div>

                        {/* Submit Button */}
                        <div className="pt-4 pb-2 lg:sticky lg:bottom-0 lg:z-10 bg-white">
                            <Button
                                onClick={form.handleSubmit(onSubmit)}
                                className="w-full bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)] text-white"
                                disabled={updateContactMutation.isPending}
                            >
                                {updateContactMutation.isPending ? (
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                ) : (
                                    ` ${permission === 'homeBuilder' ? t("contact.details.realtor_update_but") + ' ' + t("contact.details.realtor_buyer_details") : t("contact.details.realtor_update_but") + ' ' + t("contact.details.realtor_contact_details")}`
                                )}
                            </Button>
                        </div>
                    </Form>
                </PhoneCountrySyncProvider>
            </div>
        </div>
    );
}

export default ClientDetailForm;
