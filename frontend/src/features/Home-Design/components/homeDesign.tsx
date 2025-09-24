"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

import {
    Select,
    SelectTrigger,
    SelectValue,
    SelectContent,
    SelectItem,
} from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

const schema = z.object({
    fileManagementName: z.string().min(1, "Design Name is required"),
    fileManagementCode: z
        .string()
        .regex(/^[a-zA-Z0-9]+$/, "Only alphanumeric values allowed")
        .optional(),
    propertyType: z.string().optional(),
    status: z.enum(["active", "inactive", "comingSoon"], {
        required_error: "Status is required",
    }),

    // Dimensions & Specs
    squareFootage: z.string().regex(/^\d+(\.\d+)?$/, "Must be decimal").optional(),
    bedrooms: z.string().regex(/^\d+(\.\d+)?$/, "Must be decimal").optional(),
    bathrooms: z.string().regex(/^\d+(\.\d+)?$/, "Must be decimal").optional(),
    garageCapacity: z.string().regex(/^\d+$/, "Must be a tiny integer").optional(),
    stories: z.enum(["one", "two", "multi"], {
        required_error: "Stories selection is required",
    }),

    // Pricing
    startingPrice: z.string().optional(),
    endPrice: z.string().optional(),

    // Marketing & Media
    description: z.string().optional(),
    brochure: z
        .any()
        .refine((file) => !file || (file instanceof File && file.type === "application/pdf"), {
            message: "Only PDF files are allowed",
        })
        .optional(),
    imageGallery: z.any().optional(), // multiple files
    virtualWalkthrough: z.string().url("Enter a valid URL").optional(),
    videoUrl: z.string().url("Enter a valid video URL").optional(),

    // Availability
    communitiesAvailableIn: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

export const HomeDesign = () => {
    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            fileManagementName: "",
            fileManagementCode: "",
            propertyType: "",
            status: undefined,
            squareFootage: "",
            bedrooms: "",
            bathrooms: "",
            garageCapacity: "",
            stories: undefined,
            startingPrice: "",
            endPrice: "",
            description: "",
            brochure: undefined,
            imageGallery: undefined,
            virtualWalkthrough: "",
            videoUrl: "",
            communitiesAvailableIn: "",
        },
    })

    const {
        register,
        handleSubmit,
        setValue,
        formState: { errors },
    } = form

    const onSubmit = (data: FormValues) => {
        console.log("Form Submitted: ", data)
    }

    const InputWithLabel = ({
        label,
        name,
        register,
        error,
        className,
    }: {
        label: string
        name: keyof FormValues
        register: any
        error?: string
        className?: string
    }) => (
        <div className="space-y-2">
            <Label htmlFor={name}>{label}</Label>
            <Input
                id={name}
                {...register(name)}
                placeholder={label}
                className={className}
            />
            {error && <p className="text-red-500 text-sm">{error}</p>}
        </div>
    )

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-8">
            {/* Basic Information */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Basic Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Design Name *</Label>
                        <Input
                            className="w-full md:placeholder-xs font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                            placeholder="Enter Design Name"
                            {...register("fileManagementName")}
                        />
                        {errors.fileManagementName && (
                            <p className="text-red-500 text-sm">
                                {errors.fileManagementName.message}
                            </p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label>Design Code / ID</Label>
                        <Input
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                            placeholder="Enter Design Code / ID"
                            {...register("fileManagementCode")}
                        />
                        {errors.fileManagementCode && (
                            <p className="text-red-500 text-sm">
                                {errors.fileManagementCode.message}
                            </p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label>Property Type</Label>
                        <Select onValueChange={(val) => setValue("propertyType", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50">
                                <SelectValue placeholder="Select Property Type" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="residential">Residential</SelectItem>
                                <SelectItem value="commercial">Commercial</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Status *</Label>
                        <Select onValueChange={(val) => setValue("status", val as "active" | "inactive" | "comingSoon")}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50">
                                <SelectValue placeholder="Select Status" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="active">Active</SelectItem>
                                <SelectItem value="inactive">Inactive</SelectItem>
                                <SelectItem value="comingSoon">Coming Soon</SelectItem>
                            </SelectContent>
                        </Select>
                        {errors.status && (
                            <p className="text-red-500 text-sm">{errors.status.message}</p>
                        )}
                    </div>
                </div>
            </div>

            {/* Dimensions & Specs */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Dimensions & Specs</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InputWithLabel
                        label="Square Footage"
                        name="squareFootage"
                        register={register}
                        error={errors.squareFootage?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                    <InputWithLabel
                        label="Number of Bedrooms"
                        name="bedrooms"
                        register={register}
                        error={errors.bedrooms?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                    <InputWithLabel
                        label="Number of Bathrooms"
                        name="bathrooms"
                        register={register}
                        error={errors.bathrooms?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InputWithLabel
                        label="Garage Capacity"
                        name="garageCapacity"
                        register={register}
                        error={errors.garageCapacity?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                    <div className="space-y-2">
                        <Label>Stories</Label>
                        <Select onValueChange={(val) => setValue("stories", val as "one" | "two" | "multi")}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50">
                                <SelectValue placeholder="Select Stories" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="one">One Story</SelectItem>
                                <SelectItem value="two">Two Story</SelectItem>
                                <SelectItem value="multi">Multi-level</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Pricing */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Pricing</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InputWithLabel
                        label="Starting Price"
                        name="startingPrice"
                        register={register}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                    <InputWithLabel
                        label="End Price"
                        name="endPrice"
                        register={register}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                </div>
            </div>

            {/* Marketing & Media */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Marketing & Media</h3>
                <div className="space-y-4">
                    <Label>Plan Description</Label>
                    <Textarea {...register("description")} placeholder="Enter description..." className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Brochure Upload (PDF only)</Label>
                        <Input type="file" accept=".pdf" {...register("brochure")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                        {errors.brochure?.message && (
                            <p className="text-red-500 text-sm">Error formate</p>
                        )}
                    </div>
                    <div className="space-y-2">
                        <Label>Image Gallery (Multiple Files)</Label>
                        <Input type="file" multiple {...register("imageGallery")} className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <InputWithLabel
                        label="Virtual Walkthrough (URL)"
                        name="virtualWalkthrough"
                        register={register}
                        error={errors.virtualWalkthrough?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />

                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <InputWithLabel
                        label="Video URL"
                        name="videoUrl"
                        register={register}
                        error={errors.videoUrl?.message}
                        className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                    />
                </div>
            </div>

            {/* Availability */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Availability & Linking</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Communities Available In</Label>
                        <Select onValueChange={(val) => setValue("communitiesAvailableIn", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50">
                                <SelectValue placeholder="Select Community" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="community1">Community 1</SelectItem>
                                <SelectItem value="community2">Community 2</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <Button type="reset" variant="outline" className="w-full sm:w-auto">
                    Discard
                </Button>
                <Button type="submit" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700">
                    Apply Changes
                </Button>
            </div>
        </form>
    )
}

export default HomeDesign
