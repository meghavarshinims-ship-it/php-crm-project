import { useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectGroup,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { AlertCircle, Pencil } from "lucide-react";
import { Avatar, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";

interface DatePickerFieldProps {
    label: string;
    value: string; // stored as YYYY-MM-DD
    onChange: (value: string) => void;
    error?: string;
    placeholder?: string;
}

// type FormDataType = {
//     [key: string]: string;
// };
export function DatePickerField({
    label,
    value,
    onChange,
    error,
    placeholder = "Pick a date",
}: DatePickerFieldProps) {
    const dateValue = value ? new Date(value) : undefined;

    return (
        <div className="space-y-2">
            <Label>{label}</Label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button
                        variant="outline"
                        className={cn(
                            "w-full pl-3 text-left font-normal",
                            !dateValue && "text-muted-foreground"
                        )}
                    >
                        {dateValue ? (
                            format(dateValue, "PPP")
                        ) : (
                            <span>{placeholder}</span>
                        )}
                        <img
                            src="/images/clientdetail/calenderIcon.svg"
                            alt="calendar icon"
                            className="ml-auto h-4 w-4 opacity-50"
                        />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={dateValue}
                        onSelect={(date) => {
                            if (date) {
                                onChange(date.toISOString().split("T")[0]); // store YYYY-MM-DD
                            }
                        }}
                        initialFocus
                    />
                </PopoverContent>
            </Popover>
            {error && (
                <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                    <AlertCircle className="w-4 h-4" />
                    {error}
                </p>
            )}
        </div>
    );
}
export default function AddNewEmployee() {
    const [formData, setFormData] = useState({
        user_name: "",
        password: "",
        first_name: "",
        last_name: "",
        work_email: "",
        personal_email: "",
        mobile_no: "",
        work_phone_no: "",
        employee_id: "",
        country: "",
        state: "",
        city: "",
        address: "",
        dob: "",
        job_title: "",
        employee_role: "",
        salary_type: "",
        current_pay: "",
        salary_effective_date: "",
        emergency_first_name: "",
        emergency_last_name: "",
        emergency_email: "",
        emergency_mobile_no: "",
        emergency_relationship: ""
    });

    // const [errors, setErrors] = useState({});
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onloadend = () => {
            setFormData((prev) => ({
                ...prev,
                profile_picture: reader.result as string,
            }));
        };
        reader.readAsDataURL(file);
    };
    // remove image
    // const removeProfilePicture = () => {
    //     setFormData((prev) => ({ ...prev, profile_picture: "" }));
    //     if (fileInputRef.current) fileInputRef.current.value = "";
    // };
    // Validation
    const validateField = (field: string, value: string): boolean => {
        let error = "";
        if (
            [
                "user_name", "first_name", "last_name", "work_email",
                "personal_email", "employee_id", "country", "state", "city"
            ].includes(field) && !value.trim()
        ) {
            error = "Required.";
        }
        if (field.endsWith("email") && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            error = "Enter a valid email.";
        }
        if ((field.endsWith("mobile_no") || field === "work_phone_no") && value && value.replace(/\D/g, "").length !== 10) {
            error = "Enter 10 digit number.";
        }
        // setErrors(prev => ({ ...prev, [field]: error }));
        return !error;
    };

    const handleChange = (field: string, value: string): void => {
        setFormData(prev => ({ ...prev, [field]: value }));
        validateField(field, value);
    };

    const resetForm = () => {
        setFormData({
            user_name: "",
            password: "",
            first_name: "",
            last_name: "",
            work_email: "",
            personal_email: "",
            mobile_no: "",
            work_phone_no: "",
            employee_id: "",
            country: "",
            state: "",
            city: "",
            address: "",
            dob: "",
            job_title: "",
            employee_role: "",
            salary_type: "",
            current_pay: "",
            salary_effective_date: "",
            emergency_first_name: "",
            emergency_last_name: "",
            emergency_email: "",
            emergency_mobile_no: "",
            emergency_relationship: ""
        });
        // setErrors({});
    };

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
        e.preventDefault();
        let isValid = true;
        Object.entries(formData).forEach(([field, value]) => {
            if (!validateField(field, value)) isValid = false;
        });
        if (!isValid) return;
        setLoading(true);
        // Simulate API call, handle response...
        setLoading(false);
        resetForm();
        // Optionally, show success toast or redirect.
    };
    // const getDateValue = (dateStr: string) => {
    //     return dateStr ? new Date(dateStr) : undefined;
    // };
    return (
        <form className="space-y-6 py-4" onSubmit={handleSubmit}>
            {/* <h1 className="text-2xl font-bold ">Add Employee</h1> */}

            <section className=" px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">Login Details</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>User Name<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter User Name" value={formData.user_name} onChange={e => handleChange("user_name", e.target.value)} />
                        {/* {errors.user_name && 
                        <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                        {errors.user_name}
                        </p>
                        }  */}
                    </div>
                    <div className="space-y-2">
                        <Label>Password</Label>
                        <Input type="password" placeholder="Enter Password Name" value={formData.password} onChange={e => handleChange("password", e.target.value)} />
                        {/* {errors.password &&  */}
                        {/* <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.password}
                        </p> */}
                        {/* } */}
                    </div>
                </div>
            </section>

            <section className="  px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">Personal Details</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="flex flex-col md:flex-row gap-4 items-center md:items-start">
                        {/* Avatar with overlay icons */}
                        <div className="relative w-16 h-16">
                            <Avatar className="w-16 h-16 rounded-full border bg-[#FFCC8A]">
                                <AvatarImage
                                    src={"/images/formAvatar.png"}
                                    alt="Profile"
                                />
                            </Avatar>

                            {/* {!formData.profile_picture ? ( */}
                            {/* Edit (pencil) icon → upload */}
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="absolute bottom-0 right-0 bg-white rounded-full p-1 shadow"
                            >
                                <Pencil className="w-4 h-4 text-gray-600" />
                            </button>
                            {/* ) : ( */}
                            {/* Cancel (X) icon → remove */}
                            {/* <button
                                    type="button"
                                    onClick={removeProfilePicture}
                                    className="absolute -top-1 -right-1 bg-white rounded-full p-1 shadow"
                                >
                                    <X className="w-4 h-4 text-gray-600" />
                                </button>
                            )} */}
                        </div>

                        {/* Name + Email */}
                        <div className="text-center md:text-left">
                            <p className="text-sm font-medium">Stephanie Sharkey</p>
                            <p className="text-xs text-muted-foreground">
                                s.t.sharkey@outlook.com
                            </p>
                        </div>

                        {/* Hidden File Input */}
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/jpeg,image/png"
                            onChange={handleFileUpload}
                            className="hidden"
                        />
                    </div>
                    <div className="space-y-2">
                        <Label>Employee ID</Label>
                        <Input placeholder="Enter Employee ID" value={formData.employee_id} onChange={e => handleChange("employee_id", e.target.value)} />
                        {/* {errors.employee_id &&  */}
                        {/* <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.employee_id}
                        </p> */}
                        {/* } */}
                    </div>
                    <div className="space-y-2">
                        <Label>First Name<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter First Name" value={formData.first_name} onChange={e => handleChange("first_name", e.target.value)} />
                        {/* {errors.first_name &&  */}
                        {/* <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.first_name}
                        </p> */}
                        {/* } */}
                    </div>
                    <div className="space-y-2">
                        <Label>Last Name<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter Last Name" value={formData.last_name} onChange={e => handleChange("last_name", e.target.value)} />
                        {/* {errors.last_name &&
                        <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.last_name}
                        </p>
                        } */}
                    </div>
                    <div className="space-y-2">
                        <Label>Work Email<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter Work Email" value={formData.work_email} onChange={e => handleChange("work_email", e.target.value)} />
                        {/* {errors.work_email && 
                        <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.work_email}
                        </p>
                         }  */}
                    </div>
                    <div className="space-y-2">
                        <Label>Personal Email<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter Personal Email" value={formData.personal_email} onChange={e => handleChange("personal_email", e.target.value)} />
                        {/* {errors.personal_email 
                        && <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.personal_email}
                        </p>
                        } */}
                    </div>
                    <div className="space-y-2">
                        <Label>Mobile No<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter Mobile No" value={formData.mobile_no} onChange={e => handleChange("mobile_no", e.target.value)} />
                        {/* {errors.mobile_no && 
                        <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.mobile_no}
                        </p>
                         }  */}
                    </div>
                    <div className="space-y-2">
                        <Label>Work Phone No</Label>
                        <Input placeholder="Enter Work Phone No" value={formData.work_phone_no} onChange={e => handleChange("work_phone_no", e.target.value)} />
                        {/* {errors.work_phone_no && 
                        <p className="flex items-center gap-1 text-xs text-destructive mt-1"><AlertCircle className="w-4 h-4" />
                            {errors.work_phone_no}
                        </p>
                        } */}
                    </div>
                    <div className="space-y-2">
                        <Label>Country<span className="text-destructive">*</span></Label>
                        <Select onValueChange={val => handleChange("country", val)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Country" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="India">India</SelectItem>
                                    <SelectItem value="USA">USA</SelectItem>
                                    <SelectItem value="UK">UK</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>State<span className="text-destructive">*</span></Label>
                        <Select onValueChange={val => handleChange("state", val)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select State" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="Tamil Nadu">Tamil Nadu</SelectItem>
                                    <SelectItem value="California">California</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>City<span className="text-destructive">*</span></Label>
                        <Select onValueChange={val => handleChange("city", val)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select City" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="Chennai">Chennai</SelectItem>
                                    <SelectItem value="San Francisco">San Francisco</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <DatePickerField
                        placeholder="Select Date of Birth"
                        label="Date of Birth"
                        value={formData.dob}
                        onChange={(val) => handleChange("dob", val)}
                    // error={errors.dob}
                    />
                    {/* <div className="space-y-2">
                        <Label>Date of Birth</Label>
                        <Input type="date" placeholder="Select Date of Birth" value={formData.dob} onChange={e => handleChange("dob", e.target.value)} />
                    </div> */}
                    <div className="space-y-2">
                        <Label>Address<span className="text-destructive">*</span></Label>
                        <Textarea placeholder="Enter Address" value={formData.address} className="resize-none rounded-md " onChange={e => handleChange("address", e.target.value)} />
                    </div>
                </div>
            </section>

            <section className="  px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">Work Details</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Job Title<span className="text-destructive">*</span></Label>
                        <Input placeholder="Enter Job Title" value={formData.job_title} onChange={e => handleChange("job_title", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Employee Role</Label>
                        <Select onValueChange={val => handleChange("employee_role", val)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Employee Role" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="Designer">Designer</SelectItem>
                                    <SelectItem value="Developer">Developer</SelectItem>
                                    <SelectItem value="Manager">Manager</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </section>

            <section className=" px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">Pay Details</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>Salary Type</Label>
                        <Select onValueChange={val => handleChange("salary_type", val)}>
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select Salary Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectGroup>
                                    <SelectItem value="Monthly">Monthly</SelectItem>
                                    <SelectItem value="Hourly">Hourly</SelectItem>
                                </SelectGroup>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Current Pay</Label>
                        <Input placeholder="Enter Current Pay" value={formData.current_pay} onChange={e => handleChange("current_pay", e.target.value)} />
                    </div>
                    {/* <div className="space-y-2">
                        <Label>Salary Effective Date</Label>
                        <Input type="date" placeholder="Select Salary Effective Date" value={formData.salary_effective_date} onChange={e => handleChange("salary_effective_date", e.target.value)} />
                    </div> */}
                    <DatePickerField
                        placeholder="Select Salary Effective Date"
                        label="Salary Effective Date"
                        value={formData.salary_effective_date}
                        onChange={(val) => handleChange("salary_effective_date", val)}
                    // error={errors.salary_effective_date}
                    />
                </div>
            </section>

            <section className=" px-2">
                <h2 className="text-lg font-semibold mb-4 border-b-1 border-[#D5D7DA] pb-2">Emergency Contact</h2>
                <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <Label>First Name</Label>
                        <Input placeholder="Enter First Name" value={formData.emergency_first_name} onChange={e => handleChange("emergency_first_name", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Last Name</Label>
                        <Input placeholder="Enter Last Name" value={formData.emergency_last_name} onChange={e => handleChange("emergency_last_name", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Email</Label>
                        <Input placeholder="Enter Email" value={formData.emergency_email} onChange={e => handleChange("emergency_email", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Mobile No</Label>
                        <Input placeholder="Enter Mobile No" value={formData.emergency_mobile_no} onChange={e => handleChange("emergency_mobile_no", e.target.value)} />
                    </div>
                    <div className="space-y-2">
                        <Label>Relationship</Label>
                        <Input placeholder="Enter Relationship" value={formData.emergency_relationship} onChange={e => handleChange("emergency_relationship", e.target.value)} />
                    </div>
                </div>
            </section>

            <div className="flex justify-end gap-4">
                <Button type="button" variant="outline" className="px-6" onClick={resetForm}>Cancel</Button>
                <Button type="submit" className="px-4 py-2 bg-primary text-white rounded-md" disabled={loading}>Submit</Button>
            </div>
        </form>
    );
}
