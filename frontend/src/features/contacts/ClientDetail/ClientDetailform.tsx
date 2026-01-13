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
import { getUserLocation } from '@/api/Employee';
import { getSourcesById } from '@/api/Opportunity';
import { useTranslation } from "react-i18next";
// Import TanStack Query Hooks
import {
    useContactDetail,
    useHomeRequirements,
    useCountries,
    useStates,
    useCities,
    // useTags,
    useRelationships,
    useUpdateContact,
    // useVerifyEmail,
    useUpdateProfilePicture,
    contactKeys,
} from '@/hooks/queries/useContactQueries';

// Import local components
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
import { SearchableSelectField } from '../form/SearchableSelectField';
import ShowAllTagsAddNewTags from './dialogs/ShowAllTagsAddNewTags';

// Import types
import { ContactFormValues, SelectOption, Tag } from './types/ContactFormTypes';
import { handleVerifyEmail } from './utils/contactFormUtils';
import { useQueryClient } from '@tanstack/react-query';
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search';
import { Label } from '@/components/ui/label';
import { SourceSearch } from '@/components/searchable-dropdowns/source-search';
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm';
// import { TagMultiSelectField } from '@/components/TagMultiSelect';
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search';
// import { AddOpportunityDialog } from '@/features/opportunities/components/OpportunitiesTable/AddOpportunityDialog';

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
            <Checkbox
                checked={checked}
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
    // ==================== STATE ====================
    const [collapsedAll, setCollapsedAll] = useState(true);
    const [activeSection, setActiveSection] = useState<string | null>('contactOverview');
    const [openShowAllTags, setOpenShowAllTags] = useState(false);
    const [contactTags, setContactTags] = useState<Tag[]>([]);
    const [verifiedPersonalEmail, setVerifiedPersonalEmail] = useState(false);
    const [verifiedWorkEmail, setVerifiedWorkEmail] = useState(false);
    const [verifyingPersonalEmailError, setVerifyingPersonalEmailError] = useState('');
    const [verifyingWorkEmailError, setVerifyingWorkEmailError] = useState('');
    const [verifyingEmail, setVerifyingEmail] = useState(false);
    const [verifyingPersonalEmail, setVerifyingPersonalEmail] = useState(false);
    const [selectedCountryId, setSelectedCountryId] = useState<number | null>(null);
    const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
    const [country, setCountry] = useState<string | null>(null);
    // const [addOpportunityOpen, setAddOpportunityOpen] = useState(false);
    const { t, i18n } = useTranslation();
    // const [sourceOptions, setSourceOptions] = useState<any[]>([]);
    const queryClient = useQueryClient();

    // ==================== STORES ====================
    const permission = usePermissionStore((state) => state.industryType);

    // ==================== TANSTACK QUERIES ====================
    const { data: contact, isLoading: isLoadingContact } = useContactDetail(contactId, i18n.language);
    const { data: homeRequirements = [] } = useHomeRequirements(i18n.language);
    const { data: countries = [] } = useCountries(i18n.language);
    const { data: states = [], isLoading: isStateLoading } = useStates(selectedCountryId);
    const { data: cities = [], isLoading: isCitiesLoading } = useCities(selectedStateId);
    // const { data: tags = [] } = useTags(i18n.language);
    const { data: relationships = [] } = useRelationships(i18n.language);

    // ==================== MUTATIONS ====================
    const updateContactMutation = useUpdateContact();
    // const verifyEmailMutation = useVerifyEmail();
    const updateProfilePictureMutation = useUpdateProfilePicture();

    // Continue in Part 2...

    // src/components/contact/ClientDetailForm.tsx (PART 2 - Form Setup & Effects)

    // ==================== FORM ====================
    const form = useForm<ContactFormValues>({
        defaultValues: {
            username: '', tags: [], personalNo: '', workNo: '', email: '', business_email: '',
            home_budget: '', preferredArea: '', homeType: '', intendToBuy: '', homeRequirement: '',
            employerName: '', job_title: '', gender: '', business_name: '', industry: '',
            linkedin_url: '', facebook_url: '', instagram_url: '', secondaryName: '',
            secondaryContactNo: '', secondaryEmail: '', relationship: '', estimated_move_in: null,
            aboutClient: '', specialInstruction: '', totalFamilyMembers: '', knowAboutUs: '',
            businessName: '', first_contact_date: null, second_contact_date: null, country: '',
            state: '', city: '', zip_code: '', notes: '', currentlyRenting: '', howManyChildren: '',
            realtorName: '', realtorEmail: '', realtorPhoneNo: '', brokerage: '', comment: '',
            documentUpload: null, first_name: '', last_name: '', phone_no: '', office_no: '',
            home_phone_no: '', status: '', dnd_call: 0, dnd_mail: 0, dnd_sms: 0, dnd_whatsapp: 0,
            dnd_all: 0, phone_number_country_code: '', home_phone_number_country_code: '',
            is_business_email_verified: 0, is_email_verified: 0,
            secondary_contacts: { first_name: '', relationship: '', email: '', mobile_no: '' },
            social_reference: '', country_id: '', state_id: '', city_id: '', source: '', source_id: '',
            owner_id: 0, followers: [], dob: null, source_url: '', address: ''



        }
    });

    const emailValue = form.watch('email');
    const phoneValue = form.watch('phone_no');

    useEffect(() => {
        if (emailValue || phoneValue) {
            form.trigger(['email', 'phone_no']);
        }
    }, [emailValue, phoneValue, form]);


    // ==================== DERIVED OPTIONS ====================
    const homeRequirementOptions: SelectOption[] = homeRequirements.map((req: { id: number | string; name: string }) => ({
        value: String(req.id),
        label: req.name
    }));

    const countryOptions: SelectOption[] = countries.map((c: { id: number | string; name: string }) => ({
        label: c.name,
        value: String(c.id),
    }));

    const stateOptions: SelectOption[] = states.map((s: { id: number | string; name: string }) => ({
        label: s.name,
        value: String(s.id)
    }));

    const cityOptions: SelectOption[] = cities.map((c: { id: number | string; name: string }) => ({
        label: c.name,
        value: String(c.id)
    }));



    // const fetchTags = async () => {
    //     await queryClient.invalidateQueries({ queryKey: ['tags'] });
    // };

    // const tagOptions: SelectOption[] = tags.map((t: any) => ({
    //     label: t.name,
    //     value: String(t.id)
    // }));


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

    const areaOptions: SelectOption[] = [
        { value: "downtown", label: t('common.downtown') },
        { value: "suburbs", label: t('common.suburbs') },
        { value: "countryside", label: t('common.countryside') }
    ];

    const homeTypeOptions: SelectOption[] = contact?.homeType
        ? [{ value: String(contact.homeType.id), label: contact.homeType.name }]
        : [];

    // ==================== EFFECTS ====================

    // Load sources on mount
    // useEffect(() => {
    //     getSources().then((res) => {
    //         setSourceOptions(res);
    //     });
    // }, []);

    // Load user location on mount
    useEffect(() => {
        getUserLocation().then((res) => {
            setCountry(res.country.name);
            setSelectedCountryId(res?.country?.id);
        });
    }, []);

    // Populate form when contact data loads
    useEffect(() => {
        if (!contact) return;

        // Set profile data for parent component
        if (contact?.first_name || contact?.last_name) {
            const fullName = `${contact.first_name || ''} ${contact.last_name || ''}`.trim();
            const profileUrl = contact?.profile || "";
            setProfileData({ name: fullName, profileUrl });
        }
        // Populate all form fields
        form.setValue('username', `${contact.first_name || ''} ${contact.last_name || ''}`.trim());
        form.setValue('first_name', contact.first_name || '');
        form.setValue('last_name', contact.last_name || '');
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
        form.setValue(
            "estimated_move_in",
            contact.estimated_move_in ? contact.estimated_move_in.split("T")[0] : null
        );
        form.setValue('aboutClient', contact.description || '');
        form.setValue('specialInstruction', contact.special_instruction || '');
        form.setValue('totalFamilyMembers', contact.no_of_people ? String(contact.no_of_people) : '');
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
        form.setValue('currentlyRenting', contact.currently_renting === 1 ? 'Yes' : 'No');
        form.setValue('howManyChildren', contact.no_of_children ? String(contact.no_of_children) : '');
        form.setValue('comment', contact.additional_information || '');
        form.setValue('followers', contact.followers?.map((f: any) => f.id) ?? []);
        form.setValue('owner_id', contact.owner_id || '');
        form.setValue('source_url', contact.source_url || '');
        // Home requirements
        if (contact.homeRequirements?.length) {
            const selectedHomeReqs = contact.homeRequirements.map((r: any) => String(r.id));
            form.setValue('homeRequirement', selectedHomeReqs);
        }

        // Source
        if (contact?.source_detail) {
            form.setValue("source", contact.source_detail.name || "");
            form.setValue("source_id", String(contact.source_detail.id || ""));
        }

        // Secondary contact
        if (contact.secondaryContact) {
            const sc = contact.secondaryContact;
            form.setValue('secondaryName', `${sc.first_name || ''} ${sc.last_name || ''}`.trim());
            form.setValue('secondaryContactNo', sc.mobile_no || '');
            form.setValue('secondaryEmail', sc.email || '');
            form.setValue('relationship', sc.relationship || '');
        }

        // Realtor info
        if (contact.realtorInfo) {
            const r = contact.realtorInfo;
            form.setValue('realtorName', `${r.first_name || ''} ${r.last_name || ''}`.trim());
            form.setValue('realtorEmail', r.email || '');
            form.setValue('realtorPhoneNo', r.phone_no || '');
            form.setValue('brokerage', r.brokerage || '');
            form.setValue('comment', r.comment || '');
        }

        // Email verification status
        if (contact.is_email_verified === 1) {
            form.setValue('is_email_verified', 1);
            setVerifiedPersonalEmail(true);
        }
        if (contact.is_business_email_verified === 1) {
            form.setValue('is_business_email_verified', 1);
            setVerifiedWorkEmail(true);
        }

        // Set country/state IDs for cascading dropdowns
        if (contact.country_id) {
            setSelectedCountryId(contact.country_id);
        }
        if (contact.state_id) {
            setSelectedStateId(contact.state_id);
        }
        form.setValue('address', contact.address || '')

    }, [contact]);

    // Separate effect to ensure tags update when contact.tags changes
    // Use useMemo to create a stable dependency that detects tag changes
    const tagsKey = useMemo(() => {
        if (!contact) return '';
        return JSON.stringify(contact.tags?.map((t: any) => `${t.id}-${t.name}`) || []);
    }, [contact?.tags, contact?.id]);

    useEffect(() => {
        if (!contact) {
            setContactTags([]);
            return;
        }

        // Always sync tags with contact data
        const tags = contact.tags || [];
        setContactTags(tags);

        // Also update form value
        if (tags.length > 0) {
            form.setValue('tags', tags.map((t: any) => String(t.id)));
        } else {
            form.setValue('tags', []);
        }
    }, [tagsKey, contact?.id]); // Watch tags key (stringified) and contact id

    // Continue in Part 3...
    // src/components/contact/ClientDetailForm.tsx (PART 3 - Handlers & DND Logic)

    // ==================== DND LOGIC ====================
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

    // Keep "select all" synced with individuals
    useEffect(() => {
        if (allSelected && dndAllChannels === 0) {
            form.setValue("dnd_all", 1);
        }
        if (!allSelected && dndAllChannels === 1) {
            form.setValue("dnd_all", 0);
        }
    }, [allSelected, dndAllChannels, form.setValue]);

    const toggleAll = () => {
        const next = allSelected ? 0 : 1;
        form.setValue("dnd_call", next);
        form.setValue("dnd_mail", next);
        form.setValue("dnd_sms", next);
        form.setValue("dnd_whatsapp", next);
        form.setValue("dnd_all", next);
    };

    // ==================== HANDLERS ====================

    /**
     * Handle profile picture upload
     * Uses TanStack Query mutation with optimistic update
     */
    const handleProfileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const allowedTypes = ["image/jpeg", "image/png"];
        if (!allowedTypes.includes(file.type)) {
            toast.error('Only JPG or PNG files are allowed', { duration: 3000 });
            return;
        }

        const normalizedContactId = Number(contactId);
        if (!normalizedContactId) {
            toast.error('Missing contact id, please refresh and try again', { duration: 3000 });
            return;
        }

        updateProfilePictureMutation.mutate(
            { contactId: normalizedContactId, data: { file, type: "Update" } },
            {
                onSuccess: (_) => {
                    toast.success('Profile picture updated successfully', { duration: 3000 });
                    queryClient.invalidateQueries({ queryKey: contactKeys.detail(normalizedContactId) });
                    queryClient.invalidateQueries({ queryKey: contactKeys.notes(normalizedContactId) });
                    queryClient.invalidateQueries({ queryKey: contactKeys.tasks(normalizedContactId) });
                    queryClient.invalidateQueries({ queryKey: contactKeys.appointments(normalizedContactId) });
                    queryClient.invalidateQueries({ queryKey: contactKeys.activities(normalizedContactId) });

                },
                onError: (error: any) => {
                    toast.error('Failed to upload profile picture', { duration: 3000 });
                    console.error("Upload failed:", error.response?.data || error.message);
                }
            }
        );
    };

    /**
     * Handle form submission
     * Uses TanStack Query mutation
     */
    const onSubmit = async (data: ContactFormValues) => {
        // Construct payload
        const payload: any = {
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
            employer_name: data.employerName || '',
            description: data.aboutClient || '',
            special_instruction: data.specialInstruction || '',
            no_of_people: data.totalFamilyMembers || '',
            intend_to_buy: data.intendToBuy || '',
            no_of_children: data.howManyChildren || '',


        };

        // Add source if exists
        if (data.source_id) {
            payload.source_id = data.source_id;
        }

        // Add secondary contacts if any field is filled
        if (data.secondaryContactNo || data.secondaryEmail || data.secondaryName || data.relationship) {
            payload.secondary_contacts = {
                first_name: data.secondaryName || null,
                email: data.secondaryEmail || null,
                mobile_no: data.secondaryContactNo || null,
                relationship: data.relationship || null
            };
        }

        // Add location data if country is selected
        if (data.country) {
            payload.country_id = data.country;
            payload.state_id = data.state;
            payload.city_id = data.city;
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

        // Use TanStack Query mutation
        updateContactMutation.mutate(
            { data: cleanedPayload, contactId },
            {
                onSuccess: () => {
                    toast.success(
                        `${permission === 'homeBuilder' ? t("contact.details.realtor_buyer_details") : t("opportunity.add_opportunity.header_contact_details")} ${t('common.updated_successfully')}`,
                        { duration: 3000 }
                    );
                },
                onError: (error: any) => {
                    toast.error(
                        `Failed to update ${permission === 'homeBuilder' ? t("contact.details.realtor_buyer_details") : t("opportunity.add_opportunity.header_contact_details")}: ` +
                        (error.response?.data.message || 'Unknown error'),
                        { duration: 3000 }
                    );
                }
            }
        );
    };

    // ==================== RENDER ====================

    if (isLoadingContact) {
        return <ClientDetailSkeleton />;
    }

    if (!contact) {
        return (
            <div className="rounded-xl border p-4 shadow-sm h-[calc(100vh-50px)] flex items-center justify-center">
                <p className="text-muted-foreground">{t("contact.details.contact_not_found")}</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border p-2 shadow-sm h-auto flex flex-col">
            <p className='px-4 py-4 font-semibold text-lg'>{t("contact.details.contact_information")}</p>
            {/* <div className='flex items-center justify-between w-full'>
                <AddOpportunityDialog
                    open={addOpportunityOpen}
                    onOpenChange={setAddOpportunityOpen}
                />
            </div> */}

            {/* Contact Header */}
            <ContactHeader
                contact={contact}
                contactTags={contactTags}
                collapsedAll={collapsedAll}
                setCollapsedAll={setCollapsedAll}
                onProfileUpload={handleProfileUpload}
            />

            {/* Icons Row */}
            <div className="hidden lg:flex lg:sticky lg:top-20 lg:z-10 lg:w-full justify-between text-gray-600 flex-shrink-0 px-2 bg-white border-b">
                <IconsRow setActiveTab={setActiveTab} setOpenShowAllTags={setOpenShowAllTags} />
            </div>

            {/* Tags Dialog */}
            <ShowAllTagsAddNewTags
                open={openShowAllTags}
                setOpen={setOpenShowAllTags}
                tagsData={contactTags as any}
            />

            {/* Form Content - Continue in Part 4 */}
            <div className="w-full flex-1 overflow-y-auto px-4 mt-2 max-h-[calc(100vh-325px)]" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
                <Form {...form}>
                    <div className="space-y-4">
                        {/* Contact Overview Section */}
                        <CollapsibleSection
                            title={permission === "homeBuilder" ? t("contact.details.buyer_overview") : t("contact.details.contact_overview")}
                            sectionId="contactOverview"
                            activeSection={activeSection}
                            isCollapsed={true}
                            onToggle={(id: any) => setActiveSection(prev => prev === id ? null : id)}
                        >
                            <FormInput control={form.control} name="first_name" label={t("contact.details.first_name")} placeholder={t("contact.details.placeholder_first_name")} />
                            <FormInput control={form.control} name="last_name" label={t("contact.details.last_name")} placeholder={t("contact.details.placeholder_last_name")} />

                            <TagMultiSelect
                                label={
                                    <Label>
                                        {t("opportunity.add_opportunity.tags")}
                                    </Label>}
                                value={form.watch("tags") ?? []}
                                onValueChange={(val) => {
                                    const uniqueValues = Array.from(new Set(val));
                                    form.setValue("tags", uniqueValues as string[]);
                                }}
                                className="bg-white"
                                placeholder={t("opportunity.add_opportunity.select_tags")}
                            />

                             <PhoneInputField
                                control={form.control}
                                name="phone_no"
                                label={t("contact.details.primary_no")}
                                placeholder={t("contact.details.placeholder_primary_no")}
                                rules={{
                                    validate: (value: any) => {
                                        const email = form.getValues('email');
                                        if (!value && !email) {
                                            return t("contact.add_contact_form.validation_email_or_phone");
                                        }
                                        return true;
                                    }
                                }}
                                onCountryCodeChange={(code) => form.setValue("phone_number_country_code", code)}
                            />

                            {permission && permission === "homeBuilder" && (
                                <PhoneInputField
                                    control={form.control}
                                    name="home_phone_no"
                                    label={t("contact.details.secondary_no")}
                                    placeholder={t("contact.details.placeholder_secondary_no")}
                                    onCountryCodeChange={(code) => form.setValue("home_phone_number_country_code", code)}
                                />
                            )}

                             <div className='relative'>
                                <FormInput
                                    control={form.control}
                                    name="email"
                                    label={t("contact.details.primary_email")}
                                    placeholder={t("contact.details.placeholder_primary_email")}
                                    rules={{
                                        validate: (value: any) => {
                                            const phone = form.getValues('phone_no');
                                            if (!value && !phone) {
                                                return t("contact.add_contact_form.validation_email_or_phone");
                                            }
                                            return true;
                                        }
                                    }}
                                    onChangeFn={() => setVerifiedPersonalEmail(false)}
                                    externalError={verifyingPersonalEmailError}
                                />
                                {verifiedPersonalEmail || form.getValues("is_email_verified") ? (
                                    <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                                ) : verifyingPersonalEmail ? (
                                    <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                                ) : (
                                    form.getValues('email') && (
                                        <span
                                            className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                            onClick={async () => {
                                                setVerifyingPersonalEmail(true);
                                                try {
                                                    await handleVerifyEmail(
                                                        form.getValues("email"),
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
                            <SourceSearch
                                value={form.watch("source_id") || ''}
                                onValueChange={async (value) => {
                                    form.setValue("source_id", value)

                                    // Fetch source details to get the name
                                    try {
                                        const source = await getSourcesById(Number(value))
                                        form.setValue("source", source.name || '')
                                    } catch (error) {
                                        console.error('Failed to fetch source:', error)
                                    }
                                }}
                            />
                            <FormInput
                                control={form.control}
                                name="source_url"
                                label={t("common.source_url")}
                                placeholder={t("common.source_url")}
                                onChangeFn={() => setVerifiedPersonalEmail(false)}
                                externalError={verifyingPersonalEmailError}
                            />

                            <FormInput
                                control={form.control}
                                name="address"
                                label={t("common.address")} 
                                placeholder={t("common.placeholder_address")} 
                            />
                            <TeamMemberSearch
                                label={
                                    <Label>
                                        {t("contact.details.owner")}
                                    </Label>
                                }
                                value={form.watch("owner_id")}
                                onValueChange={(val) => form.setValue('owner_id', val)}
                                placeholder={t("contact.details.select_owner")}
                            />
                            <TeamMemberMultiSelect
                                label={
                                    <Label>
                                        {t("contact.details.follower")}
                                    </Label>
                                }
                                value={form.watch("followers") ?? []}
                                onValueChange={(newValue) => {
                                    // Get the current owner ID
                                    const ownerId = form.getValues("owner_id");

                                    // Ensure newValue is an array and convert to numbers
                                    const valueArray = Array.isArray(newValue) ? newValue : [];

                                    // Filter out the owner and any non-numeric values
                                    const filtered = valueArray
                                        .map((v: any) => {
                                            const num = typeof v === 'string' ? parseInt(v, 10) : Number(v);
                                            return Number.isNaN(num) ? null : num;
                                        })
                                        .filter((v): v is number => v !== null && v !== Number(ownerId));

                                    // Remove duplicates using Set
                                    const uniqueValues = Array.from(new Set(filtered));

                                    // Convert back to strings for consistency with the component
                                    const finalValues = uniqueValues.map(v => Number(v));

                                    // Update the form value
                                    form.setValue('followers', finalValues, {
                                        shouldValidate: false,
                                        shouldDirty: true,
                                        shouldTouch: false
                                    });
                                }}
                                placeholder={t("contact.details.followers")}
                                className="bg-white"
                            />

                            {/* Continue with rest of fields in Part 4... */}

                            {/* Secondary Email */}
                            <div className='relative'>
                                <FormInput
                                    control={form.control}
                                    name="business_email"
                                    label={t("contact.details.secondary_email")}
                                    placeholder={t("contact.details.placeholder_sec_email")}
                                    onChangeFn={() => setVerifiedWorkEmail(false)}
                                    externalError={verifyingWorkEmailError}
                                />
                                {verifiedWorkEmail || form.getValues("is_business_email_verified") ? (
                                    <CircleCheckBig className="absolute top-[0%] right-2 text-[var(--crm-btn-color)] w-4 h-4" />
                                ) : verifyingEmail ? (
                                    <Loader2 className="absolute top-[0%] right-2 w-4 h-4 text-[var(--crm-btn-color)] animate-spin" />
                                ) : (
                                    form.getValues('business_email') && (
                                        <span
                                            className="absolute top-[0%] right-2 text-xs text-[var(--crm-btn-color)] cursor-pointer hover:text-[var(--crm-btnHover-color)]"
                                            onClick={async () => {
                                                setVerifyingEmail(true);
                                                await handleVerifyEmail(
                                                    form.getValues("business_email"),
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

                            <FormInput control={form.control} name="home_budget" label={t("contact.details.project_budget")} placeholder={t("contact.details.placeholder_project_budget")} />

                            {permission === "homeBuilder" && (
                                <FormSelect
                                    control={form.control}
                                    name="preferredArea"
                                    label={t("contact.details.preferred_area")}
                                    placeholder={t("contact.details.select_preferred_area")}
                                    options={areaOptions}
                                />
                            )}

                            {permission === "homeBuilder" && (
                                <FormSelect
                                    control={form.control}
                                    name="homeType"
                                    label={t("contact.details.home_type")}
                                    placeholder={t("contact.details.select_home_type")}
                                    options={homeTypeOptions}
                                />
                            )}
                            <FormSelect
                                control={form.control}
                                name="social_reference"
                                label={t("contact.details.how_did_you_hear")}
                                placeholder={t("contact.details.place_holder_how_did_you_hear")}
                                options={hearAboutOptions}
                            />

                            {permission === "homeBuilder" && (
                                <FormInput control={form.control} name="intendToBuy" label={t("common.intend_buy")} placeholder={t("common.placeholder_intend_to_buy")} />
                            )}

                            {permission === "homeBuilder" && (
                                <FormMultiSelect
                                    control={form.control}
                                    name="homeRequirement"
                                    label={t("contact.details.home_requirement")}
                                    placeholder={t("contact.details.placeholder_home_requirement")}
                                    options={homeRequirementOptions}
                                />
                            )}

                            {permission && permission === "homeBuilder" && (
                                <FormInput control={form.control} name="employerName" label={t("contact.details.company_name")} placeholder={t("contact.details.placeholder_company_name")} />
                            )}

                            <FormInput control={form.control} name="job_title" label={t("contact.details.job_title")} placeholder={t("contact.details.placeholder_job_title")} />
                            <FormSelect control={form.control} name="gender" label={t("contact.details.gender")} placeholder={t("contact.details.placeholder_gender")} options={genderOptions} />
                            <FormInput control={form.control} name="business_name" label={t("contact.details.business_name")} placeholder={t("contact.details.placeholder_business_name")} />
                            <FormInput control={form.control} name="industry" label={t("contact.details.industry")} placeholder={t("contact.details.placeholder_industry")} />
                            <FormInput control={form.control} name="linkedin_url" label={t("contact.details.linkedin_url")} placeholder={t("contact.details.placeholder_linkedin_url")} />
                            <FormInput control={form.control} name="facebook_url" label={t("contact.details.facebook_url")} placeholder={t("contact.details.placeholder_facebook_url")} />
                            <FormInput control={form.control} name="instagram_url" label={t("contact.details.instagram_url")} placeholder={t("contact.details.placeholder_instagram_url")} />

                            {permission === "homeBuilder" && (
                                <>
                                    <FormInput control={form.control} name="secondaryName" label={t('common.secondary_name')} placeholder={t('common.placeholder_secondary_name')} />
                                    <FormInput control={form.control} name="secondaryContactNo" label={t('common.secondary_contact_no')} placeholder={t('common.placeholder_secondary_contact_no')} />
                                    <FormInput control={form.control} name="secondaryEmail" label={t('common.secondary_email')} placeholder={t('common.placeholder_secondary_email')} />
                                    <FormSelect control={form.control} name="relationship" label={t('common.relationship')} placeholder={t('common.placeholder_relationship')} options={relationshipOptions} />
                                    {/* <Controller
                                        control={form.control}
                                        name="estimatedMoveInDate"
                                        render={({ field, fieldState }) => (
                                            <DatePickerDOB
                                                label="Estimated Move in Date"
                                                placeholder="Select Estimated Move in Date"
                                                value={field.value}
                                                onChange={(val) => field.onChange(val)}   // val is string 'yyyy-mm-dd'
                                                error={fieldState.error?.message}
                                            />
                                        )}
                                    /> */}
                                    <DatePickerDOBForm
                                        control={form.control}
                                        name="estimated_move_in"
                                        label={t('common.estimated_move_in')}
                                        placeholder={t('common.placeholder_estimated_move_in')}
                                    />



                                    <FormTextarea control={form.control} name="aboutClient" label={t('common.about_client')} placeholder={t('common.placeholder_about_client')} />
                                    <FormTextarea control={form.control} name="specialInstruction" label={t('common.special_instruction')} placeholder={t('common.placeholder_special_instruction')} />
                                    <FormInput control={form.control} name="totalFamilyMembers" label={t('common.total_family_members')} placeholder={t('common.placeholder_total_family_members')} />
                                </>
                            )}
                        </CollapsibleSection>

                        {/* General Information Section */}
                        <CollapsibleSection
                            title={t("contact.details.general_infor")}
                            isCollapsed={true}
                            sectionId="generalInfo"
                            activeSection={activeSection}
                            onToggle={(id: any) => setActiveSection(prev => prev === id ? null : id)}
                        >
                            {/* <DatePickerInput control={form.control} name="first_contact_date" label={t("contact.details.first_contact_date")} placeholder={t("contact.details.placeholder_first_contact_date")} />
                            <DatePickerInput control={form.control} name="second_contact_date" label={t("contact.details.second_contact_date")} placeholder={t("contact.details.placeholder_second_contact_date")} /> */}
                            <DatePickerDOBForm
                                control={form.control}
                                name="first_contact_date"
                                label={t("contact.details.first_contact_date")}
                                placeholder={t("contact.details.placeholder_first_contact_date")}
                            />

                            <DatePickerDOBForm
                                control={form.control}
                                name="second_contact_date"
                                label={t("contact.details.second_contact_date")}
                                placeholder={t("contact.details.placeholder_second_contact_date")}
                            />


                            <SearchableSelectField
                                name='country'
                                label={t("contact.details.country")}
                                placeholder={country ? <span className="text-black">{country}</span> : t("contact.details.country_title")}
                                options={countryOptions}
                                form={form as any}
                                onValueChange={(val) => {
                                    setSelectedCountryId(Number(val));
                                    form.setValue('country', val);
                                    form.setValue('state', '');
                                    form.setValue('city', '');
                                }}
                            />

                            <SearchableSelectField
                                name='state'
                                label={t("contact.details.state")}
                                placeholder={t("contact.details.state_title")}
                                options={stateOptions}
                                form={form as any}
                                onValueChange={(val) => {
                                    setSelectedStateId(Number(val));
                                    form.setValue('state', val);
                                    form.setValue('city', '');
                                }}
                                loading={isStateLoading}
                            />

                            <SearchableSelectField
                                name='city'
                                label={t("contact.details.city")}
                                placeholder={t("contact.details.city_title")}
                                options={cityOptions}
                                form={form as any}
                                loading={isCitiesLoading}
                            />

                            <FormInput control={form.control} name="zip_code" label={t("contact.details.zip")} placeholder={t("contact.details.zip_title")} />

                            {/* DND Checkboxes */}
                            <CheckboxRow
                                label={t("contact.details.dnd_all")}
                                checked={allSelected}
                                indeterminate={someSelected}
                                onChange={toggleAll}
                            />

                            <hr className="my-4" />

                            <Controller
                                control={form.control}
                                name="dnd_call"
                                render={({ field }) => (
                                    <CheckboxRow
                                        label={t("contact.details.call_voice")}
                                        checked={field.value === 1}
                                        onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                    />
                                )}
                            />

                            <Controller
                                control={form.control}
                                name="dnd_mail"
                                render={({ field }) => (
                                    <CheckboxRow
                                        label={t("contact.details.email")}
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
                                        label={t("contact.details.text_msg")}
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
                                        label={t("contact.details.whatsapp")}
                                        checked={field.value === 1}
                                        onChange={() => field.onChange(field.value === 1 ? 0 : 1)}
                                    />
                                )}
                            />
                        </CollapsibleSection>

                        {/* Additional Information Section */}
                        {permission === "homeBuilder" && (
                            <CollapsibleSection
                                title={t("contact.details.additional_info")}
                                isCollapsed={true}
                                sectionId="additionalInfo"
                                activeSection={activeSection}
                                onToggle={(id: any) => setActiveSection(prev => prev === id ? null : id)}
                            >
                                <FormInput control={form.control} name="currentlyRenting" label={t("contact.details.are_you_renting")} placeholder={t("contact.details.yes_no")} />
                                <FormInput control={form.control} name="howManyChildren" label={t("contact.details.how_many_child")} placeholder={t("contact.details.enter_no_children")} />
                            </CollapsibleSection>
                        )}

                        {/* Realtor Details Section */}
                        {permission === "homeBuilder" && (
                            <CollapsibleSection
                                title={t("contact.details.realtor_detail")}
                                isCollapsed={true}
                                sectionId="realtorDetails"
                                activeSection={activeSection}
                                onToggle={(id: any) => setActiveSection(prev => prev === id ? null : id)}
                            >
                                <FormInput control={form.control} name="realtorName" label={t("contact.details.realtor_name")} placeholder={t("contact.details.enter_realtor_name")} />
                                <FormInput control={form.control} name="realtorEmail" label={t("contact.details.realtor_email")} placeholder={t("contact.details.realtor_email_placeholder")} />
                                <PhoneInputField control={form.control} name="realtorPhoneNo" label={t("contact.details.r_primary_no")} placeholder={t("contact.details.r_primary_no_placeholder")} />
                                <FormInput control={form.control} name="brokerage" label={t("contact.details.realtor_brockerage")} placeholder={t("contact.details.realtor_brockerage_placeholder")} />
                                <FormTextarea control={form.control} name="comment" label={t("contact.details.realtor_comment")} placeholder={t("contact.details.realtor_comment_placeholder")} />
                            </CollapsibleSection>
                        )}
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
            </div>
        </div>
    );
}

export default ClientDetailForm;