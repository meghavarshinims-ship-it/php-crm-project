import { getAllCalendars, getAllLanguages, getLoginEmployee, updateProfile } from '@/api/profile';
import { TextEditorToolbar } from '@/components/commonTextEditorToolbar/RichTextEditor';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from '@/context/AuthContext';
import { calender, language } from "@/types/profile";
import { Separator } from "@radix-ui/react-separator";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from 'sonner';

const MyProfile = () => {
    const textRef = useRef<HTMLDivElement | null>(null)

    const [selectedImage, setSelectedImage] = useState<{ file: File | null; preview: string | null }>({
        file: null,
        preview: null,
    });

    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [email, setEmail] = useState("");
    const [emailError, setEmailError] = useState("");
    const [phone, setPhone] = useState("");
    const [telephone, settelePhone] = useState("");
    const [phoneError, setPhoneError] = useState(false);
    const [telephoneError, setTelePhoneError] = useState(false);
    const [toggleSignatureEnabled, setToggleSignatureEnabled] = useState<boolean>(false);
    const [toggleIncludeSignatureEnabled, setToggleIncludeSignatureEnabled] = useState<boolean>(false);
    const [languages, setLanguages] = useState<language[]>([]);
    const [selectedLanguage, setSelectedLanguage] = useState<language | null>(null);
    const [calendars, setCalendars] = useState<calender[]>([]);
    const [selectedCalendar, setSelectedCalendar] = useState<calender | null>(null);
    const [password, setPassword] = useState("");
    const [profileData, setProfileData] = useState<any | null>(null);
    const [firstName, setFirstName] = useState("");
    const [lastName, setLastName] = useState("");
    const [signature, setSignature] = useState("");
    const [errors, setErrors] = useState<{ firstName?: string; lastName?: string }>({});
    const [accountAccordion, setAccountAccordion] = useState<string | undefined>("account-details");
    const [languageAccordion, setLanguageAccordion] = useState<string | undefined>("language-date");
    const [securityAccordion, setSecurityAccordion] = useState<string | undefined>("security");
    const [signatureAccordion, setSignatureAccordion] = useState<string | undefined>("signature");
    const { user } = useAuth()

    const [loading, setLoading] = useState(false)



    useEffect(() => {
        const user_role = user?.role;

        if (user_role) {
            getLoginEmployee().then((res) => {
                if (res && res.id) {
                    onUserDetails(res);
                }
            });
        }
    }, []);

    const onUserDetails = (user_details: any) => {
        setProfileData(user_details);
        setFirstName(user_details.first_name || user_details.name || "");
        setLastName(user_details.last_name || "");
        setEmail(user_details.personal_email || user_details.work_email || "");
        let formattedPhone = formatPhoneValue(user_details?.mobile_no?.toString());
        setPhone(formattedPhone || "");
        let formattedTelephone = formatPhoneValue(user_details?.work_phone_no?.toString());
        settelePhone(formattedTelephone || "");
        setSelectedImage(user_details?.profile_picture);
        setSignature(user_details?.signature_description || "");
        setToggleSignatureEnabled(user_details?.is_signature_enabled || false);
        setSelectedCalendar({
            id: user_details?.calendar_id ? Number(user_details?.calendar_id) : 0,
            name: user_details?.preferred_calendar || "Default Calendar",
        });
        setSelectedLanguage({
            id: user_details?.language_id ? Number(user_details?.language_id) : 0,
            name: user_details?.language_id,
        })
    }

    const getAllApis = async () => {

        getAllLanguages().then((langs) => {
            setLanguages(langs);
        });

        getAllCalendars().then((fetchedCalendars) => {
            setCalendars(fetchedCalendars);
        });

    }


    useEffect(() => {
        getAllApis();

    }, []);


    const handleUpdateProfile = async () => {

        setLoading(true)
        if (!profileData) {
            setLoading(false)
            return;
        }
        if (!validateEmail(email)) {
            setEmailError("Email id is requried");
            setLoading(false)

            return;
        }

        const formData = new FormData();

        formData.append("id", String(profileData.id));
        formData.append("first_name", firstName);
        formData.append("last_name", lastName);
        formData.append("work_email", email);
        formData.append("mobile_no", phone);
        formData.append("work_phone_no", telephone);

        if (selectedImage.file) {
            formData.append("profile_picture", selectedImage.file);
            formData.append("remove_profile_picture", "0");
        } else if (selectedImage === null) {
            formData.append("remove_profile_picture", "1");
        } else {
            formData.append("remove_profile_picture", "0");
        }

        if(selectedLanguage?.id){
           formData.append(
            "language_id",
            selectedLanguage?.id ? String(selectedLanguage.id) : ""
        );  
        }
       
        if(selectedCalendar?.id){
          formData.append("calendar_id", selectedCalendar?.id ? String(selectedCalendar.id) : "");  
        }
        


        if (currentPassword) formData.append("current_password", String(currentPassword));
        if (newPassword) {
            formData.append("password", String(newPassword));
            if (confirmPassword) formData.append("password_confirmation", String(confirmPassword));
        }

        if (toggleSignatureEnabled) {
            formData.append("signature_description", signature ?? "");
            formData.append("is_signature_enabled", "1");
        } else {
            formData.append("is_signature_enabled", "0");
        }

        formData.append("include_signature_in_replies", toggleIncludeSignatureEnabled ? "1" : "0");
        formData.append("is_include_signature_enabled", toggleIncludeSignatureEnabled ? "1" : "0");
        formData.append("is_signature_quoted", toggleIncludeSignatureEnabled ? "1" : "0");


        try {
            const updated = await updateProfile(formData);
            setProfileData(updated);
            if (updated) {
                toast.success('Business Profile Updated', {
                    duration: 3000
                })
            }

        } catch (err: any) {
            toast.error('Failed to Update Business Profile', {
                duration: 3000
            })
        }
        finally {
            setLoading(false)
        }
    };


    const handleButtonClick = () => {
        fileInputRef.current?.click();
    };


    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.size <= 2 * 1024 * 1024) {
            setSelectedImage({
                file,
                preview: URL.createObjectURL(file),
            });
        }
    };

    const handleRemove = () => {
        setProfileData((prev: any) => ({
            ...prev,
        }));
    };

    const validateEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setEmail(value);
        setEmailError(validateEmail(value) ? "" : "Please enter a valid email address");
    };


    const formatPhoneValue = (value: any) => {
        value = value.replace(/\D/g, '');

        if (value.length > 10) value = value.slice(0, 10);

        let formatted = value;
        if (value.length > 6) {
            formatted = `(${value.slice(0, 3)}) ${value.slice(3, 6)}-${value.slice(6)}`;
        } else if (value.length > 3) {
            formatted = `(${value.slice(0, 3)}) ${value.slice(3)}`;
        } else if (value.length > 0) {
            formatted = `(${value}`;
        }
        return formatted;
    }

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value.replace(/\D/g, "");

        if (value.length > 10) {
            value = value.slice(0, 10);
        }
        setPhoneError(value.length > 0 && value.length !== 10);

        setPhone(formatPhoneValue(value));
    };
    const handleTelephoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let value = e.target.value.replace(/\D/g, "");
        if (value.length > 10) {
            value = value.slice(0, 10);
        }
        setTelePhoneError(value.length > 0 && value.length !== 10);

        settelePhone(formatPhoneValue(value));

    };

    const validateField = (field: "firstName" | "lastName", value: string) => {
        if (!value.trim()) {
            setErrors((prev) => ({ ...prev, [field]: `${field === "firstName" ? "First" : "Last"} name is required` }));
        } else {
            setErrors((prev) => ({ ...prev, [field]: "" }));
        }
    };

    const [showPassword, setShowPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [currentPassword, setIsChangingPassword] = useState(false);
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    return (
        <div className="p-4 sm:p-6">
            {/* Image Upload */}
            <div className="mb-8 flex flex-col sm:flex-row sm:items-start sm:space-x-6 space-y-4 sm:space-y-0">
                <img
                    src={selectedImage?.preview || profileData?.profile_picture || '/default-avatar.png'}


                    alt="Profile"
                    className="w-20 h-20 sm:w-[80px] sm:h-[80px] rounded-full object-cover mx-auto sm:mx-0"
                />
                <div className="flex flex-col space-y-3 ms-5">
                    <div className="flex flex-col sm:flex-row gap-3">
                        <Button onClick={handleButtonClick} className="bg-[#455DE4] text-white hover:bg-[#455DE4]">
                            + Change Image
                        </Button>
                        <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                        <Button onClick={handleRemove} className="bg-[#CBD5E1] hover:bg-[#CBD5E1] text-[#535862]">
                            Remove Image
                        </Button>
                    </div>
                    <p className="text-xs ms-1 text-[#64748B]">We support PNGs, JPEGs and GIFs under 2MB</p>
                </div>
            </div>

            {/* Name Inputs */}
            <div className="flex flex-col sm:flex-row sm:space-x-6 space-y-4 sm:space-y-0 md:gap-5 lg:gap-12">                    {/* First Name */}
                <div className="w-full">
                    <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                        First Name
                    </label>
                    <Input
                        placeholder="Enter Firstname"
                        className={`w-full ${errors.firstName ? "border-red-500" : ""}`}
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        onBlur={() => validateField("firstName", firstName)}
                    />
                    {errors.firstName && (
                        <p className="text-red-500 text-xs mt-1 font-['IBM_Plex_Sans']">{errors.firstName}</p>
                    )}
                </div>

                {/* Last Name */}
                <div className="w-full">
                    <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                        Last Name
                    </label>
                    <Input
                        placeholder="Enter Lastname"
                        className={`w-full ${errors.lastName ? "border-red-500" : ""}`}
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        onBlur={() => validateField("lastName", lastName)}
                    />
                    {errors.lastName && (
                        <p className="text-red-500 text-xs mt-1 font-['IBM_Plex_Sans']">{errors.lastName}</p>
                    )}
                </div>
            </div>

            <Separator className="my-6" />

            {/* Accordion: Account Details */}
            <Accordion type="single" collapsible value={accountAccordion} onValueChange={setAccountAccordion} className="mb-0">
                <AccordionItem value="account-details">
                    <AccordionTrigger className={`no-underline hover:no-underline focus:no-underline border-b border-gray-300 transition-all duration-200 pr-2 ${accountAccordion !== "account-details" ? "shadow-md" : ""
                        }`}>
                        <div className="flex justify-between items-center w-full">
                            <span className="text-lg font-medium text-[#030712] ps-2 font-['IBM_Plex_Sans']">Account details</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className='mt-3'>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 sm:gap-8 md:gap-12 lg:gap-12 mt-0">
                            {/* Email */}
                            <div className="mt-0">
                                <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">Email</label>
                                <Input
                                    type="email"
                                    placeholder="Email address"
                                    value={email}
                                    onChange={handleEmailChange}
                                    className={`w-full ${emailError ? "border-red-500" : "border-[#CBD5E1]"}`}
                                />
                                {emailError && <p className="text-xs text-red-500 mt-1">{emailError}</p>}
                            </div>

                            {/* Phone */}
                            <div>
                                <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                    Mobile Number
                                </label>
                                <Input
                                    type="tel"
                                    placeholder="(901) 258-9375"
                                    value={phone}
                                    onChange={handleChange}
                                    className={`w-full border rounded-md p-2 ${phoneError ? "border-red-500" : "border-[#CBD5E1]"
                                        }`}
                                />
                                {phoneError && (
                                    <p className="text-red-500 text-sm mt-1">Enter a valid 10-digit Mobile Number</p>
                                )}
                            </div>

                            {/* Telephone */}
                            <div>
                                <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">Telephone Number</label>
                                <Input
                                    type="tel"
                                    placeholder="(901) 258-9375"
                                    value={telephone}
                                    onChange={handleTelephoneChange}
                                    className={`w-full border rounded-md p-2 ${telephoneError ? "border-red-500" : "border-[#CBD5E1]"
                                        }`}
                                />
                                {telephoneError && (
                                    <p className="text-red-500 text-sm mt-1">Enter a valid 10-digit Telephone Number</p>
                                )}
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            {/* Accordion: Language and Date */}
            <Accordion type="single" collapsible value={languageAccordion} onValueChange={setLanguageAccordion} className="mb-0">
                <AccordionItem value="language-date">
                    <AccordionTrigger className={`no-underline hover:no-underline focus:no-underline border-b border-gray-300 transition-all duration-200 pr-2 ${languageAccordion !== "language-date" ? "shadow-md" : ""
                        }`}>
                        <div className="flex justify-between items-center w-full">
                            <span className="text-lg font-medium text-[#030712] font-['IBM_Plex_Sans'] ps-2">Language and Event Detail</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className='mt-3'>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:gap-5 lg:gap-20 mt-3">
                            <div className="mb-3">
                                <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                    Calendar
                                </label>
                                <Select
                                    value={selectedCalendar?.id?.toString()}
                                    onValueChange={(idStr) => {
                                        const cal = calendars.find(c => c.id === Number(idStr));
                                        setSelectedCalendar(cal || null);
                                    }}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select calendar" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {calendars.map((cal) => (
                                            <SelectItem key={cal.id} value={cal.id.toString()}>
                                                {cal.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>


                            <div>
                                <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">Platform Language</label>
                                <Select
                                    value={selectedLanguage?.id?.toString() || ""}
                                    onValueChange={(idStr) => {
                                        const lan = languages.find((l) => l.id === Number(idStr));
                                        setSelectedLanguage(lan || null);
                                    }}
                                >
                                    <SelectTrigger className="w-full">
                                        <SelectValue placeholder="Select language" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {languages.map((lan) => (
                                            <SelectItem key={lan.id} value={lan.id.toString()}>
                                                {lan.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>


                                {/* <p className="text-xs mt-2 text-muted-foreground">Selected: <strong>{languages}</strong></p> */}
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>

            {/* Accordion: Password */}
            <Accordion type="single" collapsible value={securityAccordion} onValueChange={setSecurityAccordion} className="mb-0">
                <AccordionItem value="security">
                    <AccordionTrigger className={`no-underline hover:no-underline focus:no-underline border-b border-gray-300 transition-all duration-200 pr-2 ${securityAccordion !== "security" ? "shadow-md" : ""
                        }`}>
                        <div className="flex justify-between items-center w-full">
                            <span className="text-lg font-medium text-[#030712] font-['IBM_Plex_Sans'] ps-2">Account Security</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className='mt-3'>
                        <div className="space-y-4 mt-6">
                            {!currentPassword ? (
                                <div className="flex justify-between items-center">
                                    <div className="relative w-full max-w-md">
                                        <label className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                            Password
                                        </label>
                                        <div className="relative">
                                            <Input
                                                type={showPassword ? "text" : "password"}
                                                value={password}
                                                onChange={(e) => {
                                                    setPassword(e.target.value)
                                                }}
                                                className="lg:w-full bg-[#E2E4E9] pr-10"
                                            />
                                            <button
                                                type="button"
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="w-4 h-4 text-[#64748B]" />
                                                ) : (
                                                    <Eye className="w-4 h-4 text-[#64748B]" />
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                    <Button
                                        onClick={() => setIsChangingPassword(true)}
                                        className="block text-sm font-medium text-[#030712] font-['IBM_Plex_Sans'] flex items-center gap-2 bg-[#F8FAFC] border text-[#64748B] h-10 ml-3 mt-4 
                                                    hover:bg-[#F8FAFC] hover:text-[#64748B] hover:border 
                                                    focus:outline-none active:bg-[#F8FAFC]"
                                    >
                                        <Eye className="w-4 h-4" />
                                        Change Password
                                    </Button>
                                </div>
                            ) : (
                                <div className="space-y-4">
                                    <div className="relative w-full max-w-md">
                                        <label className="block text-md font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                            Current Password
                                        </label>
                                        <div className="relative">
                                            <Input
                                                type={showPassword ? "text" : "password"}
                                                placeholder="Enter current password"
                                                className="lg:w-full bg-[#E2E4E9] pr-10"
                                            />
                                            <button
                                                type="button"
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                                onClick={() => setShowPassword(!showPassword)}
                                            >
                                                {showPassword ? (
                                                    <EyeOff className="w-4 h-4 text-[#64748B]" />
                                                ) : (
                                                    <Eye className="w-4 h-4 text-[#64748B]" />
                                                )}
                                            </button>
                                        </div>
                                    </div>

                                    <div className="relative w-full max-w-md">
                                        <label className="block text-md font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                            New Password
                                        </label>
                                        <div className="relative">
                                            <Input
                                                type={showNewPassword ? "text" : "password"}
                                                placeholder="Enter new password"
                                                value={newPassword}
                                                onChange={(e) => {
                                                    setNewPassword(e.target.value)
                                                }}
                                                className="lg:w-full bg-[#E2E4E9] pr-10"
                                            />
                                            <button
                                                type="button"
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                                onClick={() => setShowNewPassword(!showNewPassword)}
                                            >
                                                {showNewPassword ? (
                                                    <EyeOff className="w-4 h-4 text-[#64748B]" />
                                                ) : (
                                                    <Eye className="w-4 h-4 text-[#64748B]" />
                                                )}
                                            </button>
                                        </div>


                                    </div>

                                    <div className="relative w-full max-w-md">
                                        <label className="block text-md font-medium text-[#030712] font-['IBM_Plex_Sans'] mb-1">
                                            Confirm New Password
                                        </label>
                                        <div className="relative">
                                            <Input
                                                type={showConfirmPassword ? "text" : "password"}
                                                placeholder="Confirm new password"
                                                value={confirmPassword}
                                                onChange={(e) => setConfirmPassword(e.target.value)}
                                                className="lg:w-full bg-[#E2E4E9] pr-10"
                                            />
                                            <button
                                                type="button"
                                                className="absolute inset-y-0 right-0 pr-3 flex items-center"
                                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                            >
                                                {showConfirmPassword ? (
                                                    <EyeOff className="w-4 h-4 text-[#64748B]" />
                                                ) : (
                                                    <Eye className="w-4 h-4 text-[#64748B]" />
                                                )}
                                            </button>
                                        </div>

                                    </div>

                                    <div className="flex justify-end space-x-3 pt-2">
                                        <Button
                                            variant="outline"
                                            onClick={() => {
                                                setIsChangingPassword(false);
                                                setNewPassword("");
                                                setConfirmPassword("");
                                            }}
                                            className="text-[#64748B] border-[#CBD5E1]"
                                        >
                                            Cancel
                                        </Button>

                                    </div>
                                </div>
                            )}
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            {/* Accordion: Signature */}
            <Accordion type="single" collapsible value={signatureAccordion} onValueChange={setSignatureAccordion} className="mb-0">
                <AccordionItem value="signature">
                    <AccordionTrigger className={`no-underline hover:no-underline focus:no-underline border-b border-gray-300 transition-all duration-200 pr-2 ${signatureAccordion !== "signature" ? "shadow-md" : ""
                        }`}>
                        <div className="flex justify-between items-center w-full">
                            <span className="text-lg font-medium text-[#030712] font-['IBM_Plex_Sans'] ps-2">Signature</span>
                        </div>
                    </AccordionTrigger>
                    <AccordionContent className='mt-3'>
                        <div className="mt-4 space-y-4">
                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setToggleSignatureEnabled(!toggleSignatureEnabled)}
                                    className={`relative w-[28px] h-[16px] rounded-full transition-colors ${toggleSignatureEnabled ? 'bg-[#455DE4]' : 'bg-gray-300'}`}
                                >
                                    <span
                                        className={`absolute top-[2px] left-0 h-[12px] w-[12px] bg-white rounded-full transition-transform duration-300 ${toggleSignatureEnabled ? 'translate-x-[15px]' : 'translate-x-[0px]'}`}
                                    />
                                </button>
                                <span className="text-sm text-[#030712]">Enable signature in all outgoing messages</span>
                            </div>
                            {/* 
                            <SignatureEditor value={signature}
                                onChange={setSignature} /> */}


                            <div className="border border-[#CBD5E1] rounded-md p-2">
                                <textarea
                                    value={signature}
                                    onChange={(e) => setSignature(e.target.value)}
                                    contentEditable
                                    className="resize-none border-none shadow-none h-32 p-2 outline-none empty:before:content-[attr(data-placeholder)] empty:before:text-muted-foreground empty:before:pointer-events-none"
                                    suppressContentEditableWarning
                                    data-placeholder="Enter Description"
                                />


                                <TextEditorToolbar targetRef={textRef} />
                            </div>


                            <div className="flex items-center space-x-3">
                                <button
                                    onClick={() => setToggleIncludeSignatureEnabled(!toggleIncludeSignatureEnabled)}
                                    className={`relative w-[28px] h-[16px] rounded-full transition-colors ${toggleIncludeSignatureEnabled ? 'bg-[#455DE4]' : 'bg-gray-300'}`}
                                >
                                    <span
                                        className={`absolute top-[2px] left-0 h-[12px] w-[12px] bg-white rounded-full transition-transform duration-300 ${toggleIncludeSignatureEnabled ? 'translate-x-[15px]' : 'translate-x-[0px]'}`}
                                    />
                                </button>
                                <span className="text-sm text-[#030712]">Include this signature before quoted text in replies</span>
                            </div>
                        </div>
                    </AccordionContent>
                </AccordionItem>
            </Accordion>
            {/* Update button with call */}
            <div className="mt-6 flex justify-end">
                <Button className="bg-[#5D5BD4] text-white px-6 py-3 text-sm rounded" onClick={handleUpdateProfile}>
                    {loading ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Updating...
                        </>
                    ) : (
                        'Update Profile'
                    )}
                </Button>
            </div>
        </div >

    );
};

export default MyProfile;


