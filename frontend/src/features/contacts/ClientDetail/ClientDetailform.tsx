import React, { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Mail, Phone, MessageSquareMore, Folder, Tag, ChevronDown, Upload, CalendarIcon } from 'lucide-react';
import { useForm, Control, FieldPath } from "react-hook-form";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from '@/components/ui/form';
import { Separator } from '@/components/ui/separator'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface ContactFormValues {
    username: string;
    tags: string;
    personalNo: string;
    workNo: string;
    personalEmail: string;
    workEmail: string;
    homeBudget: string;
    preferredArea: string;
    homeType: string;
    intendToBuy: string;
    homeRequirement: string;
    employerName: string;
    jobTitle: string;
    gender: string;
    linkedinUrl: string;
    facebookUrl: string;
    instagramUrl: string;
    secondaryName: string;
    secondaryContactNo: string;
    secondaryEmail: string;
    relationship: string;
    estimatedMoveInDate: string;
    aboutClient: string;
    specialInstruction: string;
    totalFamilyMembers: string;
    knowAboutUs: string;
    businessName: string;
    firstContactDate: string;
    secondContactDate: string;
    country: string;
    state: string;
    city: string;
    zipCode: string;
    notes: string;
    currentlyRenting: string;
    howManyChildren: string;
    realtorName: string;
    realtorEmail: string;
    realtorPhoneNo: string;
    brokerage: string;
    comment: string;
    documentUpload?: File | null;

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
}

interface PhoneInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
    handleInputTrim?: (value: string) => string;
}

interface DocumentUploadInputProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
}

interface DatePickerInputProps {
    control: Control<any>;
    name: FieldPath<any>;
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

interface FormTextareaProps {
    control: Control<ContactFormValues>;
    name: FieldPath<ContactFormValues>;
    label: string;
    placeholder: string;
}

interface CollapsibleSectionProps {
    title: string;
    isCollapsed: boolean;
    onToggle: () => void;
    children: React.ReactNode;
}

const FormInput: React.FC<FormInputProps> = ({ control, name, label, placeholder, type = "text" }) => (
    <FormField
        control={control}
        name={name}
        rules={{
            // required: "This field is required",
            pattern: name === "personalEmail" ? {
                value: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,
                message: "Invalid email address",
            } : undefined,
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
                        className={`w-full ${error ? "border-destructive focus:border-destructive" : ""}`}
                    />
                </FormControl>
                {error && (
                    <div className="text-destructive text-sm">
                        {error.message}
                    </div>
                )}
            </FormItem>
        )}
    />
);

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

export const PhoneInput: React.FC<PhoneInputProps> = ({
    control,
    name,
    label,
    placeholder,
    handleInputTrim,
}) => {
    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl>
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
                                placeholder={placeholder}
                                value={formatPhoneNumber(typeof field.value === "string" ? field.value : "")}
                                onKeyDown={(e) => {
                                    const blockedKeys = [
                                        "ArrowUp",
                                        "ArrowDown",
                                        "e",
                                        "E",
                                        "+",
                                        "-",
                                        ".",
                                        " ",
                                    ];
                                    if (blockedKeys.includes(e.key)) {
                                        e.preventDefault();
                                    }
                                }}
                                onChange={(e) => {
                                    let value = e.target.value;

                                    value = handleInputTrim ? handleInputTrim(value) : value.trimStart();

                                    const digitsOnly = value.replace(/\D/g, "").slice(0, 10); // limit to 10 digits
                                    field.onChange(digitsOnly); // store only raw digits
                                }}
                                className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                            />
                        </div>
                    </FormControl>
                </FormItem>
            )}
        />
    );
};

const DocumentUploadInput: React.FC<DocumentUploadInputProps> = ({
    control,
    name,
    label,
}) => {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);

    return (
        <FormField
            control={control}
            name={name}
            render={({ field }) => (
                <FormItem>
                    <FormLabel>{label}</FormLabel>
                    <FormControl>
                        <div>
                            <div className="flex border border-gray-300 rounded-md overflow-hidden w-full">
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="flex-1 text-left text-sm text-blue-600 px-4 py-2 hover:underline"
                                >
                                    Click to Upload <span className="text-gray-500">or drag and drop</span>
                                </button>
                                <div className="bg-gray-50 px-4 py-2 border-l border-gray-300 text-sm font-medium text-gray-800 flex items-center gap-1">
                                    <Upload className="w-4 h-4" />
                                    Upload
                                </div>
                            </div>

                            <input
                                ref={fileInputRef}
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                                className="hidden"
                                onChange={(e) => {
                                    const file = e.target.files?.[0];
                                    if (file) {
                                        setSelectedFile(file);
                                        field.onChange(file); // store File object or file.name based on your need
                                    }
                                }}
                            />

                            {selectedFile && (
                                <p className="mt-1 text-sm text-gray-600 truncate">{selectedFile.name}</p>
                            )}
                        </div>
                    </FormControl>
                </FormItem>
            )}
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
            render={({ field }) => (
                <FormItem className="flex flex-col">
                    <FormLabel>{label}</FormLabel>
                    <Popover>
                        <PopoverTrigger asChild>
                            <FormControl>
                                <Button
                                    variant="outline"
                                    className={cn(
                                        'w-full pl-3 text-left font-normal',
                                        !field.value && 'text-muted-foreground'
                                    )}
                                >
                                    {field.value ? format(field.value, 'PPP') : <span>{placeholder}</span>}
                                    {/* <CalendarIcon className="ml-auto h-4 w-4 opacity-50" /> */}
                                    <img src="/images/clientdetail/calenderIcon.svg" alt="calendericon" className="ml-auto h-4 w-4 opacity-50" />
                                </Button>
                            </FormControl>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0" align="start">
                            <Calendar
                                mode="single"
                                selected={field.value}
                                onSelect={field.onChange}
                                initialFocus
                            />
                        </PopoverContent>
                    </Popover>
                    <FormMessage />
                </FormItem>
            )}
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
                        {options.map(option => (
                            <SelectItem key={option.value} value={option.value}>
                                {option.label}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </FormItem>
        )}
    />
);

const FormTextarea: React.FC<FormTextareaProps> = ({ control, name, label, placeholder }) => (
    <FormField
        control={control}
        name={name}
        render={({ field }) => (
            <FormItem>
                <FormLabel>{label}</FormLabel>
                <FormControl>
                    <Textarea placeholder={placeholder} {...field} maxLength={50} className={`resize-none h-10 w-full px-3 py-2 text-sm leading-tight`} value={typeof field.value === 'string' ? field.value : ''} />
                </FormControl>
            </FormItem>
        )}
    />
);

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({ title, isCollapsed, onToggle, children }) => (
    <div>
        <div
            className="cursor-pointer font-semibold text-base mb-2 flex items-center justify-between"
            onClick={onToggle}
        >
            <span>{title}</span>
            <span className="text-xs">{isCollapsed ? <img src="/images/clientdetail/Downarrow.svg" alt="arrowIcon" /> : <img src="/images/clientdetail/Uparrow.svg" alt="arrowIcon" />}</span>
        </div>
        {!isCollapsed && <div className={isCollapsed ? `space-y-3` : 'space-y-3 border-t-1 pt-2'}>{children}</div>}
    </div>
);


function Clientdetailform() {
    const [collapsed, setCollapsed] = useState(false);
    const [collapsedTwo, setCollapsedTwo] = useState(true);
    const [collapsedThree, setCollapsedThree] = useState(true);
    const [collapsedFour, setCollapsedFour] = useState(true);
    const [isSubmitting, setIsSubmitting] = useState(false);

    const form = useForm<ContactFormValues>({
        defaultValues: {
            username: '', tags: '', personalNo: '', workNo: '', personalEmail: '', workEmail: '',
            homeBudget: '', preferredArea: '', homeType: '', intendToBuy: '', homeRequirement: '',
            employerName: '', jobTitle: '', gender: '', linkedinUrl: '', facebookUrl: '', instagramUrl: '',
            secondaryName: '', secondaryContactNo: '', secondaryEmail: '', relationship: '',
            estimatedMoveInDate: '', aboutClient: '', specialInstruction: '', totalFamilyMembers: '',
            knowAboutUs: '', businessName: '', firstContactDate: '', secondContactDate: '', country: '',
            state: '', city: '', zipCode: '', notes: '', currentlyRenting: '', howManyChildren: '',
            realtorName: '', realtorEmail: '', realtorPhoneNo: '', brokerage: '', comment: '', documentUpload: null,
        }
    });

    // Handle form submission
    const onSubmit = async (data: ContactFormValues) => {
        setIsSubmitting(true);
        try {
            console.log('Submitting form data:', data);

            // Here you can add your API call or data processing logic
            // Example API call:
            // const response = await fetch('/api/client-details', {
            //   method: 'POST',
            //   headers: { 'Content-Type': 'application/json' },
            //   body: JSON.stringify(data)
            // });

            // Simulate API call delay
            await new Promise(resolve => setTimeout(resolve, 1000));

            alert('Client details updated successfully!');
        } catch (error) {
            console.error('Error submitting form:', error);
            alert('Error updating client details. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const tagOptions: SelectOption[] = [
        { value: "accounting", label: "Accounting" },
        { value: "biotech", label: "BioTech" },
        { value: "design", label: "Design" }
    ];

    const areaOptions: SelectOption[] = [
        { value: "downtown", label: "Downtown" },
        { value: "suburbs", label: "Suburbs" },
        { value: "countryside", label: "Countryside" }
    ];

    const homeRequirementOptions: SelectOption[] = [
        { value: "1bhk", label: "1 BHK" },
        { value: "2bhk", label: "2 BHK" },
        { value: "3bhk", label: "3 BHK" },
        { value: "4bhk", label: "4 BHK" }
    ];

    const genderOptions: SelectOption[] = [
        { value: "male", label: "Male" },
        { value: "female", label: "Female" },
        { value: "other", label: "Other" }
    ];

    const countryOptions: SelectOption[] = [
        { value: "usa", label: "United States" },
        { value: "canada", label: "Canada" },
        { value: "uk", label: "United Kingdom" },
        { value: "india", label: "India" }
    ];

    const hearAboutOptions: SelectOption[] = [
        { value: "website", label: "Website" },
        { value: "friend", label: "Friend" },
        { value: "social", label: "Social Media" },
        { value: "referral", label: "Referral" }
    ];


    const tags = [
        { name: "Accounting", bg: "#F1F5F9", color: "#0F172A" },
        { name: "BioTech", bg: "#ECFEFF", color: "#0E7490" },
        { name: "Design", bg: "#FFE4E6", color: "#E11D48" },
    ];
    return (
        <div className="rounded-xl border py-4 shadow-sm h-full flex flex-col">
            <div className="flex items-center gap-4 flex-shrink-0 px-4">
                <img src="/images/clientdetail/clientprofile.jpg" alt="avatar" className="w-12 h-12 rounded-full object-cover" />
                <div>
                    <h2 className="font-semibold text-base text-[#0F172A]">
                        Jerry Helfer
                    </h2>
                    <div className="flex gap-1 text-[10px] mt-1 flex-wrap">
                        {tags.map((tag) => (
                            <span
                                key={tag.name}
                                className="flex items-center gap-1 px-2 py-0.5 rounded-sm font-medium"
                                style={{
                                    backgroundColor: tag.bg,
                                    color: tag.color,
                                }}
                            >
                                <span
                                    className="w-1.5 h-1.5 rounded-full"
                                    style={{ backgroundColor: tag.color }}
                                />
                                {tag.name}
                            </span>
                        ))}
                    </div>
                </div>
            </div>

            <div className="my-4 flex justify-between text-gray-600 flex-shrink-0 px-4">
                {[Mail, Phone, MessageSquareMore, Folder, Tag].map((Icon, i) => (
                    <div key={i} className='bg-[#F5F5F2] p-1 rounded-md'>
                        {Icon === Folder ? (
                            <img
                                src="/images/clientdetail/folder.svg"
                                alt="folder"
                                className="w-4 h-4 cursor-pointer"
                            />
                        ) : (
                            <Icon className="w-4 h-4 cursor-pointer" />
                        )}
                    </div>
                ))}
                <div className='bg-[#F5F5F2] p-1 rounded-md'>
                    <img src="/images/clientdetail/whatsapp.svg" alt="whatsapp" className="w-4 h-4 cursor-pointer" />
                </div>
            </div>

            <Separator />

            <div className="flex-1 overflow-y-auto px-4 mt-2" style={{
                scrollbarWidth: 'none',
                msOverflowStyle: 'none',
            }}>
                <Form {...form}>
                    <div className="space-y-4">

                        <CollapsibleSection
                            title="Contact Overview"
                            isCollapsed={collapsed}
                            onToggle={() => setCollapsed(!collapsed)}
                        >
                            <FormInput control={form.control} name="username" label="User Name" placeholder="Enter User Name" />
                            <FormSelect control={form.control} name="tags" label="Tags" placeholder="Select Tags" options={tagOptions} />
                            <PhoneInput control={form.control} name="personalNo" label="Personal No" placeholder="Enter Mobile No" />
                            <PhoneInput control={form.control} name="workNo" label="Work No" placeholder="Enter Mobile No" />

                            <FormInput control={form.control} name="personalEmail" label="Personal Email" placeholder="Enter Personal Email" />
                            <FormInput control={form.control} name="workEmail" label="Work Email" placeholder="Enter Work Email" />
                            <FormInput control={form.control} name="homeBudget" label="Home Budget" placeholder="Enter Home Budget" />
                            <FormSelect control={form.control} name="preferredArea" label="Preferred Area" placeholder="Select Preferred Area" options={areaOptions} />
                            <FormInput control={form.control} name="homeType" label="Home Type" placeholder="Enter Home Type" />

                            <DocumentUploadInput control={form.control} name="documentUpload" label="Upload Document" />


                            <FormSelect control={form.control} name="knowAboutUs" label="How did you hear about us" placeholder="Select" options={hearAboutOptions} />
                            <FormInput control={form.control} name="intendToBuy" label="Intend to Buy" placeholder="Enter Intend to Buy" />
                            <FormSelect control={form.control} name="homeRequirement" label="Home Requirement" placeholder="Select Home Requirement" options={homeRequirementOptions} />
                            <FormInput control={form.control} name="employerName" label="Employer Name" placeholder="Enter Employer Name" />
                            <FormInput control={form.control} name="jobTitle" label="Job Title" placeholder="Enter Job Title" />
                            <FormSelect control={form.control} name="gender" label="Gender" placeholder="Select Gender" options={genderOptions} />
                            <FormInput control={form.control} name="linkedinUrl" label="LinkedIn URL" placeholder="Enter LinkedIn URL" />
                            <FormInput control={form.control} name="facebookUrl" label="Facebook URL" placeholder="Enter Facebook URL" />
                            <FormInput control={form.control} name="instagramUrl" label="Instagram URL" placeholder="Enter Instagram URL" />
                            <FormInput control={form.control} name="secondaryName" label="Secondary Name" placeholder="Enter Secondary Name" />
                            <FormInput control={form.control} name="secondaryContactNo" label="Secondary Contact No" placeholder="Enter Secondary Contact No" />
                            <FormInput control={form.control} name="secondaryEmail" label="Secondary Email" placeholder="Enter Secondary Email" />
                            <FormInput control={form.control} name="relationship" label="Relationship" placeholder="Enter Relationship" />

                            <DatePickerInput control={form.control} name="estimatedMoveInDate" label="Estimated Move in Date" placeholder="Select Estimated Move in Date" />
                            <FormTextarea control={form.control} name="aboutClient" label="About Client" placeholder="Enter about client" />
                            <FormTextarea control={form.control} name="specialInstruction" label="Special Instruction" placeholder="Enter special instruction" />
                            <FormInput control={form.control} name="totalFamilyMembers" label="Total Family Members" placeholder="Enter Total Family Members" />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="General Information"
                            isCollapsed={collapsedTwo}
                            onToggle={() => setCollapsedTwo(!collapsedTwo)}
                        >
                            <FormInput control={form.control} name="businessName" label="Business Name" placeholder="Enter Business Name" />
                            <DatePickerInput control={form.control} name="firstContactDate" label="First Contact Date" placeholder='Select First Contact Date' />
                            <DatePickerInput control={form.control} name="secondContactDate" label="Second Contact Date" placeholder='Select Second Contact Date' />

                            <FormSelect control={form.control} name="country" label="Country" placeholder="Select Country" options={countryOptions} />
                            <FormInput control={form.control} name="state" label="State" placeholder="Enter State" />
                            <FormInput control={form.control} name="city" label="City" placeholder="Enter City" />
                            <FormInput control={form.control} name="zipCode" label="Zip Code" placeholder="Enter Zip Code" />
                            <FormTextarea control={form.control} name="notes" label="Notes" placeholder="Enter notes" />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Additional Information"
                            isCollapsed={collapsedThree}
                            onToggle={() => setCollapsedThree(!collapsedThree)}
                        >
                            <FormInput control={form.control} name="currentlyRenting" label="Are You Currently Renting?" placeholder="Yes / No" />
                            <FormInput control={form.control} name="howManyChildren" label="How Many Children?" placeholder="Enter number of children" />
                        </CollapsibleSection>

                        <CollapsibleSection
                            title="Realtor Details"
                            isCollapsed={collapsedFour}
                            onToggle={() => setCollapsedFour(!collapsedFour)}
                        >
                            <FormInput control={form.control} name="realtorName" label="Realtor Name" placeholder="Enter Realtor Name" />
                            <FormInput control={form.control} name="realtorEmail" label="Email" placeholder="Enter Email" />
                            {/* <FormInput control={form.control} name="realtorPhoneNo" label="Phone No" placeholder="Enter Phone No" /> */}
                            <PhoneInput control={form.control} name="realtorPhoneNo" label="Personal No" placeholder="Enter Phone No" />
                            <FormInput control={form.control} name="brokerage" label="Brokerage" placeholder="Enter Brokerage" />
                            <FormTextarea control={form.control} name="comment" label="Comment" placeholder="Enter comment" />
                        </CollapsibleSection>

                        <div className="pt-4 pb-2 sticky bottom-0 bg-white">
                            <Button
                                onClick={form.handleSubmit(onSubmit)}
                                className="w-full"
                                disabled={isSubmitting}
                            >
                                {isSubmitting ? 'Updating...' : 'Update Client Details'}
                            </Button>
                        </div>

                    </div>
                </Form>
            </div>
        </div>
    )
}

export default Clientdetailform