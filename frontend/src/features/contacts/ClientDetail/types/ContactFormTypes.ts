// src/components/contact/types/ContactFormTypes.ts

import { Control, FieldPath } from "react-hook-form";

export interface ContactFormValues {
    custom_fields: {
        username: string,
        tags: string[],
        personalNo: string,
        workNo: string,
        phone_number_country_code: string,
        home_phone_number_country_code: string,
        email: string,
        business_email: string,
        home_budget: string,
        preferredArea: string,
        home_type: string,
        intend_to_buy: string,
        homeRequirement: string,
        employerName: string,
        employer_name: string,
        job_title: string,
        gender: string,
        business_name: string,
        industry: string,
        linkedin_url: string,
        facebook_url: string,
        instagram_url: string,
        secondaryName: string,
        secondaryContactNo: string,
        secondaryEmail: string,
        relationship: string,
        estimated_move_in: Date | null,
        aboutClient: string,
        description: string,
        specialInstruction: string,
        special_instruction: string,
        totalFamilyMembers: string,
        no_of_people: string,
        knowAboutUs: string,
        businessName: string,
        first_contact_date: Date | null,
        second_contact_date: Date | null,
        country: string,
        state: string,
        city: string,
        zip_code: string,
        address: string,
        notes: string,
        currentlyRenting: string,
        currently_renting: string,
        howManyChildren: string,
        no_of_children: string,
        realtorName: string,
        realtorEmail: string,
        realtorPhoneNo: string,
        brokerage: string,
        comment: string,
        documentUpload?: File | null,
        first_name: string,
        home_phone_no: string,
        last_name: string,
        office_no: string,
        phone_no: string,
        status: string,
        dnd_call: number,
        dnd_mail: number,
        dnd_sms: number,
        dnd_whatsapp: number,
        dnd_all: number,
        is_business_email_verified: number,
        is_email_verified: number,
        secondary_contacts: {
            first_name: string | null,
            relationship: string | null,
            email: string | null,
            mobile_no: string | null,
        },
        social_reference: string,
        country_id: string,
        state_id: string,
        city_id: string,
        source: string,
        source_id: string,
        followers: number[],
        owner_id: number | null,
        dob: string | null,
        source_url: string | null,
    } | any
}

export interface SelectOption {
    value: string;
    label: string;
}

export interface FormInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    type?: string;
    onChangeFn?: () => void;
    externalError?: string;
    rules?: any;
}

export interface PhoneInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: any;
    placeholder: string;
    handleInputTrim?: (value: string) => string;
    onCountryCodeChange?: (code: string) => void;
    onIsoChange?: (iso: string) => void;
    onChangeOverride?: (value: string) => void;
    onBlurOverride?: (value: string) => void;
    validatorError?: string;
    lastCountry?: string | null;
    validatorKey?: string;
    setLastCountry?: (country: string) => void;
    clearError?: (key: string) => void;
    defaultCountry?: string;
}

export interface DatePickerInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder?: string;
}

export interface FormSelectProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    options: SelectOption[];
}

export interface FormMultiSelectProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    options: SelectOption[];
}

export interface FormTextareaProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
}

export interface CollapsibleSectionProps {
    title: string;
    isCollapsed: boolean;
    onToggle: (sectionId: string) => void;
    children: React.ReactNode;
    sectionId: string;
    activeSection: string | null;
}

export type Tag = {
    id: number | string;
    name: string;
};