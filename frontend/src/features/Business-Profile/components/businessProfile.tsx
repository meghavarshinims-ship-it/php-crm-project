import {
  getAllCountries,
  getAllState,
  getAllTime,
  getAllBusinessType,
  getSuperAdmindetils,
  updateBusiness,
  getAllBusinessIndustry,
  getAllBusinessRegIdTypes ,
  getAllBusinessRegions,
  updateBusinessLogo,
  getAllCity,
} from "@/api/businessProfile";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Copy, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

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
  const [domain, setDomain] = useState("");
  const [selectedTimeZone, setSelectedTimeZone] = useState<string>("");
  const [selectedBusinessType, setSelectedBusinessType] = useState<string>("");
  const [selectedBusinessIndustry, setSelectedBusinessIndustry] = useState<string>("");
  const [selectedBusinessReg, setSelectedBusinessReg] = useState<string>("");

  const [selectedFirstName, setSelectedFirstName] = useState<string>("");
  const [selectedLastName, setSelectedLastName] = useState<string>("");
  const [selectedResEmail, setSelectedResEmail] = useState<string>("");
  const [selectedJobPosition, setSelectedJobPosition] = useState<string>("");
  const [selectedWorkPhone, setSelectedWorkPhone] = useState<string>("");

  const [businessTypes, setBusinessTypes] = useState<any[]>([]);
  const [businessIndustry, setBusinessIndustry] = useState<any[]>([]);
  const [businessReg, setBusinessReg] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [businessRegistrationNo, setBusinessRegistrationNo] = useState<any>("");
  const [selectedRegions, setSelectedRegions] = useState<string[]>([]);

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

  //  This ensures remove really clears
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

  //  Load initial business data + lists
  useEffect(() => {
    getSuperAdmindetils().then((data) => {
      setBusiness(data);

      if (data?.company?.country?.id)
        setSelectedCountry(data.company.country.id.toString());
      if (data?.company?.state?.id)
        setSelectedState(data.company.state.id.toString());
      if (data?.company?.city?.id)
        setSelectedCity(data.company.city.id.toString());
      if (data?.company?.timezone?.id)
        setSelectedTimeZone(data.company.timezone.id.toString());
      if (data?.company?.businessType?.id)
        setSelectedBusinessType(data.company.businessType.id.toString());
      if (data?.company?.businessIndustry?.id)
        setSelectedBusinessIndustry(data.company.businessIndustry.id.toString());
      if (data?.company?.businessRegistrationType?.id)
        setSelectedBusinessReg(
          data.company.businessRegistrationType.id.toString()
        );
      if (data?.company?.businessRegions?.length)
        setSelectedRegions(
          data.company.businessRegions.map((r: any) => String(r.id))
        );

      if (data?.employee?.first_name) setSelectedFirstName(data.employee.first_name);
      if (data?.employee?.last_name) setSelectedLastName(data.employee.last_name);
      if (data?.employee?.work_email) setSelectedResEmail(data.employee.work_email);
      if (data?.employee?.job_title) setSelectedJobPosition(data.employee.job_title);
      if (data?.employee?.mobile_no) setSelectedWorkPhone(data.employee.mobile_no);
      if (data?.company?.business_registration_no) setBusinessRegistrationNo(data.company.business_registration_no);

      if (data?.company?.logo)
        setSelectedImage(data.company.logo);
    });

    getAllTime().then(setTimeZones);
    getAllBusinessType().then(setBusinessTypes);
    getAllBusinessIndustry().then(setBusinessIndustry);
    getAllBusinessRegIdTypes().then(setBusinessReg);
    getAllBusinessRegions().then(setRegions);
  }, []);

  useEffect(() => {
    getAllCountries().then(setCountries);
    if (selectedCountry) {
        getAllState(selectedCountry).then(setStates);
    }
    if (selectedState){
        getAllCity(selectedState).then(setCities);
    }
  }, [selectedCountry, selectedState]);

  //  Update profile (including logo remove)
  const handleUpdateProfile = async () => {
    if (!business) return;
    setLoading(true);

    try {
      const formData = new FormData();
      formData.append("id", String(business.company.id ?? ""));
      formData.append(
        "friendly_business_name",
        business.company.friendly_business_name ?? ""
      );
      formData.append("name", business.company.name ?? "");
      formData.append("email", business.company.email ?? "");
      formData.append("phone", business.company.phone ?? "");
      formData.append("business_website", business.company.business_website ?? "");
      formData.append("business_niche", business.company.business_niche ?? "");
      formData.append("address", business.company.address ?? "");
      formData.append("city", business.company.city ?? "");
      formData.append("zip_code", business.company.zip_code ?? "");
      formData.append("state_id", selectedState ?? "");
      formData.append("country_id", selectedCountry ?? "");
      formData.append("city_id", selectedCity ?? "");
      formData.append("timezone_id", selectedTimeZone ?? "");
      formData.append("first_name", selectedFirstName ?? "");
      formData.append("last_name", selectedLastName ?? "");
      formData.append("work_email", selectedResEmail ?? "");
      formData.append("job_title", selectedJobPosition ?? "");
      formData.append("mobile_no", selectedWorkPhone ?? "");
      formData.append("business_type_id", selectedBusinessType ?? "");
      formData.append("business_industry_id", selectedBusinessIndustry ?? "");
      formData.append("business_registration_type_id", selectedBusinessReg ?? "");
      formData.append("business_registration_no", businessRegistrationNo ?? "");
      selectedRegions.forEach((regionId) => {
        formData.append("business_regions[]", regionId);
      });

      const updated = await updateBusiness(formData);
      setBusiness(updated);

      //  update logo separately
      const logoFormData = new FormData();
        logoFormData.append("id", String(business.company.id ?? ""));

        if (selectedImage?.file) {
        logoFormData.append("logo", selectedImage.file); 
        logoFormData.append("remove_logo", "0");
        } else if (selectedImage === null){
        logoFormData.append("remove_logo", "1");
        } else {
            formData.append("remove_logo", "0");
        }
      await updateBusinessLogo(logoFormData);

      toast.success("Business Profile Updated", { duration: 3000 });
    } catch (err) {
      toast.error("Failed to Update Business Profile", { duration: 3000 });
    } finally {
      setLoading(false);
    }
  };
      const formatPhone = (value: string) => {
        if (!value) return "";
        const digits = value.replace(/\D/g, ""); // keep only numbers

        if (digits.length <= 3) return `(${digits}`;
        if (digits.length <= 6) return `(${digits.slice(0, 3)})-${digits.slice(3)}`;
        return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6, 10)}`;
    };

        const handleAddDomain = async () => {
        if (!domain) return;

        const res = await fetch("/api/domains", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ domain }),
        });

        if (res.ok) {
            alert("Domain added successfully!");
        } else {
            alert("Failed to add domain");
        }
    };
    return (
        <>
            {/* Genral Information */}
            <Card className="bg-muted p-3 mt-2">
                {/* Header */}
                <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6">
                    <CardTitle className="text-md font-[IBM Plex Sans] text-[#535862]">
                        General Information
                    </CardTitle>
                    <div className="flex rounded bg-background text-sm text-muted-foreground mt-2 md:mt-0">
                        <span className="px-2 py-1 text-xs">Location ID:</span>
                        <code className=" px-2 py-1 text-xs">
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

                <CardContent className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Logo Upload */}
                    <div className="col-span-1 felx justify-start items-start">
                        <img
                            className="border rounded-lg bg-background h-48 flex items-center justify-center text-sm text-muted-foreground"
                            src={selectedImage?.preview || business?.company.logo || '/default-avatar.png'}
                            alt="Profile"
                        />
                        <div className="mt-3">
                            <Label className="text-sm font-medium font-[IBM Plex Sans] text-[#535862]">Business Logo</Label>
                            <p className="text-xs mt-1 text-muted-foreground">
                                We support PNGs, JPEGs and GIFs under 2MB
                            </p>
                            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto mt-2">
                                <Button onClick={handleButtonClick} className="w-full sm:w-32 bg-[#64748B] font-[IBM Plex Sans] text-xs sm:text-xs md:text-xs">
                                    Upload
                                </Button>
                                <input type="file" accept="image/*" ref={fileInputRef} onChange={handleImageChange} className="hidden" />
                                <Button
                                    variant="outline"
                                    onClick={handleRemove}
                                    className="w-full sm:w-32 font-[IBM Plex Sans] text-xs sm:text-xs md:text-xs"
                                >
                                    Remove
                                </Button>
                            </div>
                        </div>
                    </div>
                    {/* Right Column - Form Fields */}
                    <div className="col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 lg:border-l lg:border-gray-300 lg:pl-8">
                        <div className="space-y-2">
                            <Label className="text-xs">Friendly Business Name</Label>
                            <Input placeholder="Evergreen Solutions" className="placeholder:text-xs"
                                value={business?.company?.friendly_business_name ?? ""}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            friendly_business_name: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Legal Business Name</Label>
                            <Input placeholder="Evergreen Solutions, Inc." className="placeholder:text-xs"
                                value={business?.company?.name ?? ""}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            name: e.target.value,
                                        },
                                    }))
                                } />
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Business Email</Label>
                            <Input placeholder="info@evergreensolutions.com" className="placeholder:text-xs"
                                value={business?.company?.email}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            email: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Business Phone</Label>
                            <Input
                                placeholder="(099)-987-9876"
                                value={formatPhone(business?.company?.phone ?? "")}
                                onChange={(e) => {
                                    const rawValue = e.target.value.replace(/\D/g, "");
                                    const formattedRawValue = formatPhone(rawValue);
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            phone: formattedRawValue, // store only digits
                                        },
                                    }));
                                }}
                            />
                        </div>

                        <div className="col-span-1 md:col-span-2 space-y-2">
                            <Label className="text-xs">Branded Domain</Label>
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Input
                                    placeholder="alex"
                                    value={domain}
                                    onChange={(e) => setDomain(e.target.value)}
                                    className="placeholder:text-xs"
                                />
                                <Button variant="outline" className="sm:w-auto" onClick={handleAddDomain}>
                                    + Add Domain
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label className="text-xs">Business Website</Label>
                            <Input placeholder="riley" className="placeholder:text-xs"
                                value={business?.company?.business_website}
                                onChange={(e) =>
                                    setBusiness((prev: any) => ({
                                        ...prev,
                                        company: {
                                            ...prev.company,
                                            business_website: e.target.value,
                                        },
                                    }))
                                } />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Business Niche</Label>
                            <Input placeholder="smith" className="placeholder:text-xs"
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
            </Card>
            {/* Business Physical Address */}
            <div className="w-full p-6">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-[IBM Plex Sans] text-[#535862]">Business Physical Address</h3>

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2 md:col-span-1">
                            <Label className="text-xs">Street Address</Label>
                            <Input id="street" placeholder="Wasatch Wonders Inc." className="placeholder:text-xs"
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
                            <Label className="text-xs">Country</Label>
                            <Select
                                value={selectedCountry}
                                onValueChange={(value) => setSelectedCountry(value)}
                            >
                                <SelectTrigger className="w-full">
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

                        <div className="space-y-2">
                            <Label className="text-xs">State / Prov / Region</Label>
                            <Select
                                value={selectedState}
                                onValueChange={(value) => setSelectedState(value)}
                            >
                                <SelectTrigger className="w-full">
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

                        
                    </div>

                    {/* Row 2 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                        <div className="space-y-2">
                            <Label className="text-xs">City</Label>
                            <Select
                                value={selectedCity}
                                onValueChange={(value) => setSelectedCity(value)}
                            >
                                <SelectTrigger className="w-full">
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
                            <Label htmlFor="postal">Postal/Zip code</Label>
                            <Input id="postal" placeholder="84101" className="placeholder:text-xs"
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

                    {/* Row 3 */}
                    <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                        <div className="space-y-2 ">
                            <Label className="text-xs">Time Zone</Label>

                            <Select
                                value={selectedTimeZone}
                                onValueChange={(value) => {
                                    setSelectedTimeZone(value);
                                }}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="Choose Timezone" />
                                </SelectTrigger>
                                <SelectContent>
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
                {/* <Separator /> */}
            </div>
            {/* Authorized Representative */}
            <div className="w-full p-6 pt-0">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-[IBM Plex Sans] text-[#535862]">Authorized Representative</h3>

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">First Name</Label>

                            <Input
                                className="w-full"
                                placeholder="Enter First Name"
                                value={selectedFirstName}
                                onChange={(e) => setSelectedFirstName(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Last Name</Label>

                            <Input
                                className="w-full"
                                placeholder="Enter Last Name"
                                value={selectedLastName}
                                onChange={(e) => setSelectedLastName(e.target.value)}
                            />
                        </div>
                    </div>

                    {/* Row 2 */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Representative Email</Label>
                            <Input
                                className="w-full"
                                placeholder="Representative Email"
                                value={selectedResEmail}
                                onChange={(e) => setSelectedResEmail(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Job Position</Label>
                            <Input
                                className="w-full"
                                placeholder="Job Position"
                                value={selectedJobPosition}
                                onChange={(e) => setSelectedJobPosition(e.target.value)}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label className="text-xs">Phone Number (With Country Code)</Label>
                            <Input
                                className="w-full"
                                placeholder="Phone Number (With Country Code)"
                                value={formatPhone(selectedWorkPhone)}
                                onChange={(e) => setSelectedWorkPhone(e.target.value)}
                            />
                        </div>
                    </div>
                </div>
                {/* <Separator /> */}
            </div>
            {/* Business Information */}
            <div className="w-full p-6 pt-0">
                <Separator />
                <div className="py-6 space-y-6">
                    <h3 className="text-md font-[IBM Plex Sans] text-[#535862]">Business Information</h3>

                    {/* Row 1 */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2 md:col-span-1">
                            <Label className="text-xs">Business Type</Label>
                            <Select
                                value={selectedBusinessType}
                                onValueChange={(value) => setSelectedBusinessType(value)}
                            >
                                <SelectTrigger className="w-full">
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
                            <Label className="text-xs">Business Industry</Label>
                            <Select
                                value={selectedBusinessIndustry}
                                onValueChange={(value) => setSelectedBusinessIndustry(value)}
                            >
                                <SelectTrigger className="w-full">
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
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label className="text-xs">Business Registration ID Type</Label>
                            <Select
                                value={selectedBusinessReg}
                                onValueChange={(value) => setSelectedBusinessReg(value)}
                            >
                                <SelectTrigger className="w-full">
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
                            <Label className="text-xs">Business Registration Number</Label>
                            <Input id="country" placeholder="Korean" className="placeholder:text-xs"
                                value={businessRegistrationNo}
                                onChange={(e) => setBusinessRegistrationNo(e.target.value)}
                                />
                        </div>
                    </div>
                </div>
                {/* Business Regions of Operations */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                        <label className="text-sm font-medium text-gray-700">
                            Business Regions of Operations
                        </label>
                        <div className="flex flex-wrap gap-4 items-center mt-3">
                            {regions.map((region) => (
                                <label
                                    key={region.id}
                                    className="flex items-center gap-1 cursor-pointer"
                                >
                                    <input
                                        type="checkbox"
                                        checked={selectedRegions.includes((region.id).toString())}
                                        onChange={() => handleToggleRegion(region.id)}
                                        className="w-4 h-4"
                                    />
                                    <span className="text-sm text-gray-800">{region.name}</span>
                                </label>
                            ))}
                        </div>
                    </div>

                    <div>
                        {/* Extra Option */}
                        <label className="flex items-center gap-1 cursor-pointer">
                            <input type="checkbox" className="w-4 h-4" />
                            <span className="text-sm text-gray-800">
                                My Business is not registered
                            </span>
                        </label>
                    </div>
                </div>
            </div>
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
        </>
    )
}