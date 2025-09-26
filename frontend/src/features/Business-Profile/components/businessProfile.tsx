import { getAllCountries, getAllState, getAllTime, getAllBusinessType, getSuperAdmindetils, updateBusiness, getAllBusinessIndustry, getAllBusinessRegIdTypes, getAllBusinessRegions, updateBusinessLogo, getAllCity, } from "@/api/businessProfile";
import { Button } from "@/components/ui/button";
import { CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue, } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Copy, Loader2 } from "lucide-react";
import React, { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Upload, Trash2 } from "lucide-react"
import { AppSidebar } from "@/components/layout/app-sidebar";


export const BusinessProfile = () => {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const [business, setBusiness] = useState<any | null>(null);
    const [loading, setLoading] = useState(false);
    const [countries, setCountries] = useState<any[]>([]);
    const [states, setStates] = useState<any[]>([]);
    const [cities, setCities] = useState<any[]>([]);
    const [timeZones, setTimeZones] = useState<any[]>([]);
    const [selectedCountry, setSelectedCountry] = useState<any>("");
    const [selectedState, setSelectedState] = useState<any>("");
    const [selectedCity, setSelectedCity] = useState<string>("");
    const [selectedTimeZone, setSelectedTimeZone] = useState<string>("");
    const [selectedBusinessType, setSelectedBusinessType] = useState<string>("");
    const [selectedBusinessIndustry, setSelectedBusinessIndustry] = useState<string>("");
    const [selectedBusinessReg, setSelectedBusinessReg] = useState<string>("");
    const [selectedFirstName, setSelectedFirstName] = useState<string>("");
    const [selectedLastName, setSelectedLastName] = useState<string>("");
    const [friendlyNameError, setFriendlyNameError] = useState<string>("");
    const [legalnameError, setLegalNameError] = useState<string>("");
    const [selectedResEmail, setSelectedResEmail] = useState<string>("");
    const [selectedJobPosition, setSelectedJobPosition] = useState<string>("");
    const [selectedWorkPhone, setSelectedWorkPhone] = useState<string>("");
    const [businessTypes, setBusinessTypes] = useState<any[]>([]);
    const [businessIndustry, setBusinessIndustry] = useState<any[]>([]);
    const [businessReg, setBusinessReg] = useState<any[]>([]);
    const [regions, setRegions] = useState<any[]>([]);
    const [businessRegistrationNo, setBusinessRegistrationNo] = useState<any>("");
    const [selectedRegions, setSelectedRegions] = useState<string[]>([]);
    const [emailError, setEmailError] = useState("");
    const [phoneError, setPhoneError] = useState("");
    const [error, setError] = useState("");
    const [websiteError, setWebsiteError] = useState<boolean>(false);
    const [saveStatus, setSaveStatus] = useState<boolean>(false);
    const [latestBusiness, setLatestBusiness] = useState<any | null>(null);

    const [selectedImage, setSelectedImage] = useState<{
        file: File | null;
        preview: string | null;
    }>({ file: null, preview: null });
    const handleToggleRegion = (id: number) => {
        setSelectedRegions((prev) =>
            prev.includes(id.toString())
                ? prev.filter((r) => r !== id.toString())
                : [...prev, id.toString()]
        );
    };
    const handleButtonClick = () => fileInputRef.current?.click();
    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file && file.size <= 2 * 1024 * 1024) {
            setSelectedImage({ file, preview: URL.createObjectURL(file) });
        }
    };
    const handleRemove = () => {
        setSelectedImage({ file: null, preview: null });
        setBusiness((prev: any) => ({
            ...prev,
            company: {
                ...prev.company,
                logo: null,
            },
        }));
    };
    useEffect(() => {
        getSuperAdmindetils().then((data) => {
            setBusiness(data);
            if (data?.company?.country?.id) setSelectedCountry(data.company.country.id.toString());
            if (data?.company?.state?.id) setSelectedState(data.company.state.id.toString());
            if (data?.company?.city?.id) setSelectedCity(data.company.city.id.toString());
            if (data?.company?.timezone?.id) setSelectedTimeZone(data.company.timezone.id.toString());
            if (data?.company?.businessType?.id) setSelectedBusinessType(data.company.businessType.id.toString());
            if (data?.company?.businessIndustry?.id) setSelectedBusinessIndustry(data.company.businessIndustry.id.toString());
            if (data?.company?.businessRegistrationType?.id) setSelectedBusinessReg(data.company.businessRegistrationType.id.toString());
            if (data?.company?.businessRegions?.length) setSelectedRegions(data.company.businessRegions.map((r: any) => String(r.id)));
            if (data?.employee?.first_name) setSelectedFirstName(data.employee.first_name);
            if (data?.employee?.last_name) setSelectedLastName(data.employee.last_name);
            if (data?.employee?.work_email) setSelectedResEmail(data.employee.work_email);
            if (data?.employee?.job_title) setSelectedJobPosition(data.employee.job_title);
            if (data?.employee?.mobile_no) setSelectedWorkPhone(data.employee.mobile_no);
            if (data?.company?.business_registration_no) setBusinessRegistrationNo(data.company.business_registration_no);
            if (data?.company?.logo) setSelectedImage(data.company.logo);
        });
        getAllTime().then(setTimeZones);
        getAllBusinessType().then(setBusinessTypes);
        getAllBusinessIndustry().then(setBusinessIndustry);
        getAllBusinessRegIdTypes().then(setBusinessReg);
        getAllBusinessRegions().then(setRegions);
    }, [saveStatus]);
    useEffect(() => {
        getAllCountries().then(setCountries);
        if (selectedCountry) {
            getAllState(selectedCountry).then(setStates);
        }
        if (selectedState) {
            getAllCity(selectedState).then(setCities);
        }
    }, [selectedCountry, selectedState]);
    const handleUpdateProfile = async () => {
        if (!business) return;
        setLoading(true);

        if (emailError) {
            setLoading(false)
            return;
        }
        let isValid = true;
        if (!business.company.friendly_business_name?.trim()) {
            setFriendlyNameError("Friendly business name is required");
            isValid = false;
        } else {
            setFriendlyNameError("");
        }
        if (!business.company.name?.trim()) {
            setLegalNameError("Legal business Name is required");
            isValid = false;
        } else {
            setLegalNameError("");
        }
        const email = business.company.email ?? "";
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!email.trim()) {
            setEmailError("Email is required");
            isValid = false;
        } else if (!emailRegex.test(email)) {
            setEmailError("Enter a valid email address");
            isValid = false;
        } else {
            setEmailError("");
        }
        const phoneRegex = /^\(\d{3}\) \d{3}-\d{4}$/;
        if (!business.company.phone?.trim()) {
            setPhoneError("Phone is required");
            isValid = false;
        } else if (!phoneRegex.test(business.company.phone)) {
            setPhoneError("Enter a valid phone number, e.g., (123) 456-7890");
        } else {
            setPhoneError("");
        }
        const phoneCoRegex = /^\(\d{3}\) \d{3}-\d{4}$/;
        if (!selectedWorkPhone?.trim()) {

            setError("Phone is required");
            isValid = false;
        } else if (!phoneCoRegex.test(selectedWorkPhone)) {

            setError("Enter a valid phone number, e.g., (123) 456-7890");
            isValid = false;
        } else {

            setError("");
        }
        if (!isValid) {
            setLoading(false);
            return;
        }
        try {
            const payload: Record<string, any> = {};

            const appendIfExists = (key: string, value: any) => {
                if (value !== null && value !== undefined && value !== "") {
                    payload[key] = value;
                }
            };

            appendIfExists("id", business.company.id);
            appendIfExists("friendly_business_name", business.company.friendly_business_name);
            appendIfExists("name", business.company.name);
            appendIfExists("email", business.company.email);
            appendIfExists("phone", business.company.phone);
            appendIfExists("business_website", business.company.business_website);
            appendIfExists("business_niche", business.company.business_niche);
            appendIfExists("address", business.company.address);
            appendIfExists("city", business.company.city);
            appendIfExists("state_id", selectedState);
            appendIfExists("country_id", selectedCountry);
            appendIfExists("city_id", selectedCity);
            appendIfExists("timezone_id", selectedTimeZone);
            appendIfExists("first_name", selectedFirstName);
            appendIfExists("last_name", selectedLastName);
            appendIfExists("work_email", selectedResEmail);
            appendIfExists("job_title", selectedJobPosition);
            appendIfExists("mobile_no", selectedWorkPhone);
            appendIfExists("business_type_id", selectedBusinessType);
            appendIfExists("business_industry_id", selectedBusinessIndustry);
            appendIfExists("business_registration_type_id", selectedBusinessReg);
            appendIfExists("business_registration_no", businessRegistrationNo);

            payload["business_regions"] = selectedRegions.length > 0 ? selectedRegions : [];
            const updated = await updateBusiness(payload);
            setBusiness(updated);
            const logoFormData = new FormData();
            logoFormData.append("id", String(business.company.id ?? ""));
            if (selectedImage?.file) {
                logoFormData.append("logo", selectedImage.file);
                logoFormData.append("remove_logo", "0");
            } else if (selectedImage === null) {
                logoFormData.append("remove_logo", "1");
            } else {
                logoFormData.append("remove_logo", "0");
            }
            await updateBusinessLogo(logoFormData);
            toast.success("Business Profile Updated", { duration: 3000 });
            setSaveStatus(true);
            const latest = await getSuperAdmindetils();
            
            setLatestBusiness(latest);

        } catch (err) {
            console.error(err);
            toast.error("Failed to Update Business Profile", { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };
    const formatPhone = (value: string) => {
        if (!value) return "";
        const digits = value.replace(/\D/g, "");
        if (digits.length <= 3) return `(${digits}`;
        if (digits.length <= 6) return `(${digits.slice(0, 3)})-${digits.slice(3)}`;
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    };

    const handleFriendlyNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setBusiness((prev: any) => ({
            ...prev,
            company: {
                ...prev.company,
                friendly_business_name: value,
            },
        }));
        if (value.trim()) {
            setFriendlyNameError("");
        }
    };
    const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(value)) {
            setEmailError("Enter a valid email address");
        } else {
            setEmailError("");
        }
        setBusiness((prev: any) => ({
            ...prev,
            company: {
                ...prev.company,
                email: value,
            },
        }));
    };
    const phoneRegex = /^\(\d{3}\) \d{3}-\d{4}$/;
    const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const rawValue = e.target.value;
        const digits = rawValue.replace(/\D/g, "");
        const formattedPhone = formatPhone(digits);
        setBusiness((prev: any) => ({
            ...prev,
            company: {
                ...prev.company,
                phone: formattedPhone,
            },
        }));
        if (!phoneRegex.test(formattedPhone)) {
            setPhoneError("Enter a valid phone number, e.g., (123) 456-7890");
        } else {
            setPhoneError("");
        }
    };
    const websiteRegex = /^(https?:\/\/)?([a-zA-Z0-9-]+\.)+[a-zA-Z]{2,}(\/.*)?$/;
    const handleWebsiteChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        setBusiness((prev: any) => ({
            ...prev,
            company: {
                ...prev.company,
                business_website: value,
            },
        }));

        setWebsiteError(value.length > 0 && !websiteRegex.test(value));

    }
    const phoneCoRegex = /^\(\d{3}\) \d{3}-\d{4}$/;
    const handlePhoneCoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;

        setSelectedWorkPhone(value);

        if (!phoneCoRegex.test(value)) {
            setError("Enter a valid phone number with country code");
        } else {
            setError("");
        }
    };
    return (
        <>
            {/* Genral Information */}
            <div className="p-3 mt-2">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <CardTitle className="text-md font-funnel text-[#111322]">
                        Account Security
                    </CardTitle>
                    <div className="flex rounded bg-background font-funnel border border-muted text-sm text-muted-foreground mt-2 md:mt-0">
                        <span className="px-2 py-1 text-xs text-[#111322]">Location ID:</span>
                        <code className=" px-2 py-1 text-[#444CE7] underline text-xs">
                            {business?.company?.id}
                        </code>
                        <Button
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6"
                            aria-label="Copy Location ID"
                        >
                            <Copy className="h-3 w-3" />
                        </Button>
                    </div>
                </div>

                <CardContent className="grid grid-cols-1 lg:grid-cols-4 gap-8">
                    {/* Left Column - Logo Upload */}
                    <div className="col-span-1 felx justify-start items-start">
                        <img
                            className="rounded-lg bg-background h-48 flex items-center justify-center text-sm text-muted-foreground"
                            src={selectedImage?.preview || business?.company.logo || '/default-avatar.png'}
                            alt="Profile"
                        />
                        <div className="mt-3">
                            <Label className="text-sm font-bold font-funnel text-[#111322]">Business Logo</Label>
                            <p className="text-xs mt-1 font-funnel text-muted-foreground">
                                We support PNGs, JPEGs and GIFs under 2MB
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-2">

                                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                                <Button
                                    variant="outline"
                                    onClick={handleRemove}
                                    className="w-full sm:w-32 font-funnel text-xs sm:text-xs md:text-xs"
                                >
                                    Remove <Trash2 className="h-4 w-4" />
                                </Button>
                                <Button onClick={handleButtonClick} className="w-full sm:w-32 bg-[var(--crm-btn-color)] font-funnel text-xs sm:text-xs md:text-xs">
                                    Upload <Upload className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    </div>
                    {/* Right Column - Form Fields */}
                    <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 lg:border-l lg:border-gray-300 lg:pl-8">
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Friendly Business Name</Label>
                            <Input
                                placeholder="Enter Friendly Business Name"
                                className={`font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                       focus-visible:bg-blue-50`}
                                value={business?.company?.friendly_business_name ?? ""}
                                onChange={handleFriendlyNameChange}
                            />
                            {friendlyNameError && (
                                <p className="text-red-500 font-funnel text-xs">{friendlyNameError}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Legal Business Name</Label>
                            <Input placeholder="Legal Business Name" className="font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                       focus-visible:bg-blue-50"
                                value={business?.company?.name ?? ""}
                                onChange={(e) => {
                                    const value = e.target.value;
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            name: e.target.value,
                                        },
                                    }))
                                    if (value.trim()) {
                                        setLegalNameError("");
                                    }

                                }
                                }
                            />
                            {legalnameError && (
                                <p className="text-red-500 font-funnel text-xs">{legalnameError}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Email</Label>
                            <Input
                                type="email"
                                placeholder="Enter Business Email"
                                className={`font-funnel ${emailError ? "border-red-500" : ""} focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                            focus-visible:bg-blue-50`}
                                value={business?.company?.email ?? ""}
                                onChange={handleEmailChange}
                            />
                            {emailError && (
                                <p className="text-red-500 font-funnel text-xs">{emailError}</p>
                            )}
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Phone</Label>
                            <Input
                                placeholder="Enter Business Phone"
                                value={formatPhone(business?.company?.phone ?? "")}
                                className={`font-funnel ${phoneError ? "border-red-500" : ""} focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                            focus-visible:bg-blue-50`}
                                onChange={handlePhoneChange}
                            />
                            {phoneError && (
                                <p className="text-red-500 font-funnel text-xs">{phoneError}</p>
                            )}
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Website</Label>
                            <Input placeholder="Enter Business Website"
                                className={`font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                           focus-visible:bg-blue-50`}
                                value={business?.company?.business_website}
                                onChange={handleWebsiteChange}
                            />
                            {websiteError && (
                                <p className="text-red-500 text-sm mt-1">
                                    Please enter a valid website URL
                                </p>
                            )}

                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Niche</Label>
                            <Input placeholder="Enter Business Niche" className="font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                                                                focus-visible:bg-blue-50"
                                value={business?.company?.business_niche}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            business_niche: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                    </div>
                </CardContent>
            </div>
            {/* Business Physical Address */}
            <div className="w-full p-6">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-funnel text-[#111322]">Business Physical Address</h3>
                    {/* Row 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        <div className="space-y-2 md:col-span-1">
                            <Label className="text-sm font-funnel">Street Address</Label>
                            <Input id="street" placeholder="Enter Street Address" className="font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                                            focus-visible:bg-blue-50"
                                value={business?.company?.address}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            address: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">City</Label>
                            <Select
                                value={selectedCity}
                                onValueChange={(value) => setSelectedCity(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                        focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select City" />
                                </SelectTrigger>
                                <SelectContent>
                                    {cities.map((city) => (
                                        <SelectItem key={city.id} value={city.id.toString()}>
                                            {city.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Postal/Zip code</Label>
                            <Input id="postal" placeholder="Enter Postal/Zip code" className="font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                                                                               focus-visible:bg-blue-50"
                                value={business?.company?.zip_code}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            zip_code: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                    </div>
                    {/* Row 2 */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">State / Prov / Region</Label>
                            <Select
                                value={selectedState}
                                onValueChange={(value) => setSelectedState(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                        focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select State" />
                                </SelectTrigger>
                                <SelectContent>
                                    {states.map((state) => (
                                        <SelectItem key={state.id} value={state.id.toString()}>
                                            {state.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Country</Label>
                            <Select
                                value={selectedCountry}
                                onValueChange={(value) => setSelectedCountry(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                            focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                            focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select Country" />
                                </SelectTrigger>
                                <SelectContent>
                                    {countries.map((country) => (
                                        <SelectItem key={country.id} value={country.id.toString()}>
                                            {country.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    {/* Row 3 */}
                    <div className='grid grid-cols-1 md:grid-cols-4 sm:grid-cols-2 gap-4'>
                        <div className="space-y-2 ">
                            <Label className="text-sm font-funnel">Time Zone</Label>

                            <Select value={selectedTimeZone} onValueChange={setSelectedTimeZone}>
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Choose Timezone" />
                                </SelectTrigger>
                                <SelectContent className="max-h-60 overflow-y-auto scrollbar-thin z-50">
                                    {timeZones.map((time) => (
                                        <SelectItem key={time.id} value={time.id.toString()}>
                                            {time.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>
            </div>
            {/* Authorized Representative */}
            <div className="w-full p-6 pt-0">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-funnel text-[#111322]">Authorized Representative</h3>
                    {/* Row 1 */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">First Name</Label>
                            <Input
                                className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                           focus-visible:bg-blue-50"
                                placeholder="Enter First Name"
                                value={selectedFirstName}
                                onChange={(e) => setSelectedFirstName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Last Name</Label>

                            <Input
                                className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                                focus-visible:bg-blue-50"
                                placeholder="Enter Last Name"
                                value={selectedLastName}
                                onChange={(e) => setSelectedLastName(e.target.value)}
                            />
                        </div>
                    </div>
                    {/* Row 2 */}
                    <div className="grid grid-cols-1 lg:grid-cols-4 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Representative Email</Label>
                            <Input
                                className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                            focus-visible:bg-blue-50"
                                placeholder="Representative Email"
                                value={selectedResEmail}
                                onChange={(e) => setSelectedResEmail(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Job Position</Label>
                            <Input
                                className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                         focus-visible:bg-blue-50"
                                placeholder="Job Position"
                                value={selectedJobPosition}
                                onChange={(e) => setSelectedJobPosition(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Phone Number (With Country Code)</Label>
                            <div
                                className={`flex items-center border rounded-md overflow-hidden bg-white 
                                            ${error ? "border-red-500" : "border-[#D1D5DB]"} 
                                            focus-within:ring-2 focus-within:ring-blue-500`}
                            >
                                {/* Country code selector */}
                                <div className="flex items-center gap-1 px-3 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                    <span className="text-sm"><span>+</span>{business?.company?.country_code}</span>
                                </div>

                                {/* Phone input */}
                                <input
                                    type="tel"
                                    inputMode="numeric"
                                    placeholder="Enter Primary Phone No"
                                    className="w-full font-funnel px-3 py-2 text-sm text-gray-800 placeholder:text-sm placeholder:text-gray-400 focus:outline-none border-none"
                                    value={formatPhone(selectedWorkPhone)}
                                    onChange={handlePhoneCoChange}
                                />
                            </div>
                            {error && <p className="text-xs text-red-500 font-funnel">{error}</p>}
                        </div>
                    </div>
                </div>
            </div>
            {/* Business Information */}
            <div className="w-full p-6 pt-0">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-funnel text-[#111322]">Business Information</h3>

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        <div className="space-y-2 md:col-span-1">
                            <Label className="text-sm font-funnel">Business Type</Label>
                            <Select
                                value={selectedBusinessType}
                                onValueChange={(value) => setSelectedBusinessType(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                        focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select Business Type" />
                                </SelectTrigger>
                                <SelectContent>
                                    {businessTypes.map((type) => (
                                        <SelectItem key={type.id} value={type.id.toString()}>
                                            {type.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Industry</Label>
                            <Select
                                value={selectedBusinessIndustry}
                                onValueChange={(value) => setSelectedBusinessIndustry(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                        focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select Business Industry" />
                                </SelectTrigger>
                                <SelectContent>
                                    {businessIndustry.map((ins) => (
                                        <SelectItem key={ins.id} value={ins.id.toString()}>
                                            {ins.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    {/* Row 2 */}
                    <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Registration ID Type</Label>
                            <Select
                                value={selectedBusinessReg}
                                onValueChange={(value) => setSelectedBusinessReg(value)}
                            >
                                <SelectTrigger className={`w-full font-funnel rounded-lg border border-gray-300
                                                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 
                                                    focus-visible:border-blue-500 focus-visible:bg-blue-50`}>
                                    <SelectValue placeholder="Select Business Registration ID" />
                                </SelectTrigger>
                                <SelectContent>
                                    {businessReg.map((reg) => (
                                        <SelectItem key={reg.id} value={reg.id.toString()}>
                                            {reg.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label className="text-sm font-funnel">Business Registration Number</Label>
                            <Input id="country" placeholder="Business Registration Number" className="font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                                                        focus-visible:bg-blue-50"
                                value={businessRegistrationNo}
                                onChange={(e) => setBusinessRegistrationNo(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
                {/* Business Regions of Operations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium font-funnel text-gray-700">
                            Business Regions of Operations
                        </label>
                        <div className="flex flex-wrap gap-4 items-center mt-3">
                            {regions.map((region) => (
                                <label
                                    key={region.id}
                                    className="flex items-center font-funnel gap-1 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedRegions.includes((region.id).toString())}
                                        onChange={() => handleToggleRegion(region.id)}
                                        className="w-4 h-4 "
                                    />
                                    <span className="text-sm font-funnel text-gray-800">{region.name}</span>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
            {/* Update button with call */}
            <div className="mt-6 flex justify-end">
                <Button className="bg-[#5D5BD4] text-white px-6 py-3 font-funnel text-sm rounded" onClick={handleUpdateProfile}>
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
            {latestBusiness && (
                <>
                    <AppSidebar business={latestBusiness} />
                </>
            )}
        </>
    )
}