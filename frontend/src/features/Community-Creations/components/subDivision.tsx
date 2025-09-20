"use client"

import { useState } from "react"
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import * as z from "zod"

import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"

const schema = z.object({
    subdivisionName: z.string().min(1, "Subdivision Name is required"),
    subdivisionCode: z.string().optional(),
    constructionCompany: z.string().optional(),
    propertyType: z.string().optional(),
    status: z.string().optional(),
    siteAddress: z.string().optional(),
    zone: z.string().optional(),
    highlights: z.string().optional(),
    coordinates: z.string().optional(),
    latitude: z.string().optional(),
    longitude: z.string().optional(),
    startingPrice: z.string().optional(),
    associationFees: z.string().optional(),
    floorPlanOptions: z.string().optional(),
    collection: z.string().optional(),
    amenitiesLifestyle: z.string().optional(),
    amenitiesGuarantee: z.string().optional(),
    amenitiesFeatures: z.string().optional(),
    pageUrl: z.string().url("Please enter a valid website URL").optional(),
    description: z.string().optional(),
})

type FormValues = z.infer<typeof schema>

const SubDivision = () => {
    const [geoCoordinates, setGeoCoordinates] = useState("")

    const form = useForm<FormValues>({
        resolver: zodResolver(schema),
        defaultValues: {
            subdivisionName: "",
            subdivisionCode: "",
            constructionCompany: "",
            propertyType: "",
            status: "",
            siteAddress: "",
            zone: "",
            highlights: "",
            coordinates: "",
            latitude: "",
            longitude: "",
            startingPrice: "",
            associationFees: "",
            floorPlanOptions: "",
            collection: "",
            amenitiesLifestyle: "",
            amenitiesGuarantee: "",
            amenitiesFeatures: "",
            pageUrl: "",
            description: "",
        },
    })

    const { register, handleSubmit, setValue, formState: { errors } } = form

    const onSubmit = (data: FormValues) => {
        console.log("Form Submitted: ", data)
    }

    const handleCoordinatesChange = (value: string) => {
        setGeoCoordinates(value)
        const parts = value.split(",").map((p) => parseFloat(p.trim()))
        if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
            setValue("latitude", parts[0].toString())
            setValue("longitude", parts[1].toString())
        }
        setValue("coordinates", value)
    }

    return (
        <form onSubmit={handleSubmit(onSubmit)} className="w-full space-y-8">

            {/* Community Information */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Community Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Subdivision Name</Label>
                        <Input placeholder="Enter Subdivision Name" {...register("subdivisionName")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                        {errors.subdivisionName && <p className="text-red-500 text-sm">{errors.subdivisionName.message}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label>Subdivision Code</Label>
                        <Input placeholder="Enter Subdivision Code" {...register("subdivisionCode")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <div className="space-y-2">
                        <Label>Construction Company</Label>
                        <Input placeholder="Enter Construction Company" {...register("constructionCompany")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>

                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Property Type</Label>
                        <Select onValueChange={(val) => setValue("propertyType", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Property Type" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="residential">Residential</SelectItem>
                                <SelectItem value="commercial">Commercial</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Status</Label>
                        <Select onValueChange={(val) => setValue("status", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Status" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="available">Available</SelectItem>
                                <SelectItem value="sold">Sold</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Location Details */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Location Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Site Address</Label>
                        <Input placeholder="Enter Site Address" {...register("siteAddress")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <div className="space-y-2">
                        <Label>Zone</Label>
                        <Input placeholder="Enter Zone" {...register("zone")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <div className="space-y-2">
                        <Label>Highlights</Label>
                        <Input placeholder="Enter Highlights" {...register("highlights")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Geo Coordinates (latitude, longitude)</Label>
                        <Input
                            placeholder="e.g. 40.7608, -111.8910"
                            value={geoCoordinates}
                            onChange={(e) => handleCoordinatesChange(e.target.value)}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-4">
                    <Card className="w-full">
                        <iframe
                            width="100%"
                            height="200"
                            style={{ border: 0 }}
                            src={`https://www.google.com/maps?q=${form.getValues("latitude")},${form.getValues("longitude")}&hl=es;z=14&output=embed`}
                            allowFullScreen
                        />
                    </Card>
                </div>
            </div>

            {/* Pricing & Availability */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Pricing & Availability</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Starting Price</Label>
                        <Input type="number" placeholder="Enter price" {...register("startingPrice")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <div className="space-y-2">
                        <Label>Association Fees</Label>
                        <Input type="number" placeholder="Enter amount" {...register("associationFees")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                    </div>
                    <div className="space-y-2">
                        <Label>Floor Plan Options</Label>
                        <Select onValueChange={(val) => setValue("floorPlanOptions", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Floor Plan Options" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="option1">Option 1</SelectItem>
                                <SelectItem value="option2">Option 2</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Collection</Label>
                        <Select onValueChange={(val) => setValue("collection", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Collection" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="collection1">Collection 1</SelectItem>
                                <SelectItem value="collection2">Collection 2</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Property Type</Label>
                        <Select onValueChange={(val) => setValue("propertyType", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select propertyType" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="propertyType1">propertyType 1</SelectItem>
                                <SelectItem value="propertyType2">propertyType 2</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Amenities */}
            <div className="space-y-6">
                <h3 className="text-md font-semibold text-[#111322]">Amenities</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="space-y-2">
                        <Label>Lifestyle Features</Label>
                        <Select onValueChange={(val) => setValue("amenitiesLifestyle", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Lifestyle Features" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="pool">Pool</SelectItem>
                                <SelectItem value="gym">Gym</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>Guarantee</Label>
                        <Select onValueChange={(val) => setValue("amenitiesGuarantee", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select Guarantee" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="10yr">10 Year</SelectItem>
                                <SelectItem value="5yr">5 Year</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label>FeaturEco es </Label>
                        <Select onValueChange={(val) => setValue("amenitiesFeatures", val)}>
                            <SelectTrigger className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50"><SelectValue placeholder="Select FeaturEco es" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="eco">Eco Friendly</SelectItem>
                                <SelectItem value="luxury">Luxury</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-6">
                    <h3 className="text-md font-semibold text-[#111322]">Details</h3>
                    <div className="space-y-2">
                        <Label>Page URL</Label>
                        <Input placeholder="Enter Page URL" {...register("pageUrl")}
                            className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
                        {errors.pageUrl && <p className="text-red-500 text-sm">{errors.pageUrl.message}</p>}
                    </div>
                </div>
            </div>

            {/* Description */}
            <div className="space-y-4">
                <Label>Description</Label>
                <Textarea placeholder="Description" {...register("description")}
                    className="w-full font-funnel focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500 focus-visible:bg-blue-50" />
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <Button type="reset" variant="outline" className="w-full sm:w-auto">Discard</Button>
                <Button type="submit" className="w-full sm:w-auto bg-blue-600 hover:bg-blue-700">
                    Apply Changes
                </Button>
            </div>
        </form>
    )
}

export default SubDivision
