'use client'

import { useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

// import { saveCommunity } from "@/api/Community"

const schema = z.object({
  communityName: z.string().min(1, 'communityPage Name is required'),
  communityCode: z.string().optional(),
  builderName: z.string().optional(),
  propertyType: z.string().optional(),
  status: z.string().optional(),
  address: z.string().optional(),
  phoneNumber: z.string().optional(),
  region: z.string().optional(),
  nearbyLandmarks: z.string().optional(),
  coordinates: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  startPrice: z.string().optional(),
  hoaFees: z.string().optional(),
  hoaCoverage: z.string().optional(),
  amenities: z.string().optional(),
  educationZone: z.string().optional(),
  hospital: z.string().optional(),
  supermarket: z.string().optional(),
  parks: z.string().optional(),
  hoaCompanyContact: z.string().optional(),
  hoaCompany: z.string().optional(),
  availableSpecs: z.string().optional(),
  floorPlanOptions: z.string().optional(),
  homesLinked: z.string().optional(),
  amenitiesLifestyle: z.string().optional(),
  amenitiesGuarantee: z.string().optional(),
  amenitiesFeatures: z.string().optional(),
  communityWebsite: z
    .string()
    .url('Please enter a valid website URL')
    .optional(),
  description: z.string().optional(),
  imageGallery: z.any().optional(),
})

type FormValues = z.infer<typeof schema>

const CommunityPage = () => {
  const [geoCoordinates, setGeoCoordinates] = useState('')

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      communityName: '',
      communityCode: '',
      builderName: '',
      propertyType: '',
      status: '',
      address: '',
      phoneNumber: '',
      region: '',
      nearbyLandmarks: '',
      coordinates: '',
      latitude: '',
      longitude: '',
      startPrice: '',
      hoaFees: '',
      hoaCoverage: '',
      amenities: '',
      educationZone: '',
      hospital: '',
      supermarket: '',
      parks: '',
      hoaCompanyContact: '',
      hoaCompany: '',
      availableSpecs: '',
      floorPlanOptions: '',
      homesLinked: '',
      amenitiesLifestyle: '',
      amenitiesGuarantee: '',
      amenitiesFeatures: '',
      communityWebsite: '',
      description: '',
      imageGallery: undefined,
    },
  })

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = form

  const onSubmit = (data: FormValues) => {
    // const formData = {
    //     name: data.communityName,
    //     code: data.communityCode,
    //     status_id: 1,
    //     marketing_name: data.builderName,
    //     video_url: data.pageUrl,
    // }
    // saveCommunity(formData);
  }

  const handleCoordinatesChange = (value: string) => {
    setGeoCoordinates(value)
    const parts = value.split(',').map((p) => parseFloat(p.trim()))
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      setValue('latitude', parts[0].toString())
      setValue('longitude', parts[1].toString())
    }
    setValue('coordinates', value)
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8'>
      {/* Basic Information */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Basic Information
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Community Name</Label>
            <Input
              placeholder='Enter Community Name'
              {...register('communityName')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
            {errors.communityName && (
              <p className='text-sm text-red-500'>
                {errors.communityName.message}
              </p>
            )}
          </div>
          <div className='space-y-2'>
            <Label>Community Code</Label>
            <Input
              placeholder='Enter Community Code'
              {...register('communityCode')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Builder Name</Label>
            <Input
              placeholder='Enter Builder Name'
              {...register('builderName')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>

        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Property Type</Label>
            <Select onValueChange={(val) => setValue('propertyType', val)}>
              <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                <SelectValue placeholder='Select Property Type' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='Townhomes'>Townhomes</SelectItem>
                <SelectItem value='Condos/Apartments'>
                  Condos/Apartments
                </SelectItem>
                <SelectItem value='Villas'>Villas</SelectItem>
                <SelectItem value='Duplex / Twin Homes'>
                  Duplex / Twin Homes
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-2'>
            <Label>Status</Label>
            <Select onValueChange={(val) => setValue('status', val)}>
              <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                <SelectValue placeholder='Select Status' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='released'>released</SelectItem>
                <SelectItem value='coming soon'>coming soon</SelectItem>
                <SelectItem value='development'>development</SelectItem>
                <SelectItem value='released'>Completed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Location Details */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Location Details
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Address</Label>
            <Input
              placeholder='Enter Site Address'
              {...register('address')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Phone number</Label>
            <Input
              placeholder='Enter phoneNumber'
              {...register('phoneNumber')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Region</Label>
            <Input
              placeholder='Enter Region'
              {...register('region')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>latitude, longitude</Label>
            <Input
              placeholder='e.g. 40.7608, -111.8910'
              value={geoCoordinates}
              onChange={(e) => handleCoordinatesChange(e.target.value)}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Nearby Landmarks</Label>
            <Input
              placeholder='Enter Nearby Landmarks'
              {...register('nearbyLandmarks')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-2'>
          <Card className='w-full'>
            <iframe
              width='100%'
              height='200'
              style={{ border: 0 }}
              src={`https://www.google.com/maps?q=${form.getValues('latitude')},${form.getValues('longitude')}&hl=es;z=14&output=embed`}
              allowFullScreen
            />
          </Card>
        </div>
      </div>

      {/* Pricing & Availability */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Pricing & Availability
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Start Price</Label>
            <Input
              type='number'
              placeholder='Enter price'
              {...register('startPrice')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>HOA Fees</Label>
            <Input
              type='number'
              placeholder='Enter HOA Fees'
              {...register('hoaFees')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Available Plans</Label>
            <Select onValueChange={(val) => setValue('floorPlanOptions', val)}>
              <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                <SelectValue placeholder='Select Floor Plan Options' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='option1'>Option 1</SelectItem>
                <SelectItem value='option2'>Option 2</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Model Homes Linked</Label>
            <Select onValueChange={(val) => setValue('homesLinked', val)}>
              <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                <SelectValue placeholder='Select homesLinked' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='homesLinked1'>homesLinked 1</SelectItem>
                <SelectItem value='homesLinked2'>homesLinked 2</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className='space-y-2'>
            <Label>HOA Coverage</Label>
            <Input
              type='number'
              placeholder='Enter HOA Coverage'
              {...register('hoaCoverage')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>HOA Company</Label>
            <Input
              type='number'
              placeholder='Enter HOA Company'
              {...register('hoaCompany')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>HOA Company Contact</Label>
            <Input
              type='number'
              placeholder='Enter HOA Company Contact'
              {...register('hoaCompanyContact')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Available Specs</Label>
            <Input
              type='number'
              placeholder='Enter Available Specs'
              {...register('availableSpecs')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
      </div>

      {/* Community Features */}
      <div className='space-y-6'>
        <h3 className='text-md font-semibold text-[#111322]'>
          Community Features
        </h3>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Amenities</Label>
            <Input
              type='number'
              placeholder='Enter Amenities'
              {...register('amenities')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Education Zone</Label>
            <Input
              type='number'
              placeholder='Enter Education Zone'
              {...register('educationZone')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Hospital</Label>
            <Input
              type='number'
              placeholder='Enter Hospital'
              {...register('hospital')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
          <div className='space-y-2'>
            <Label>Supermarket</Label>
            <Input
              type='number'
              placeholder='Enter Supermarket'
              {...register('supermarket')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
          <div className='space-y-2'>
            <Label>Parks</Label>
            <Input
              type='number'
              placeholder='Enter Available Specs'
              {...register('parks')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
          </div>
        </div>
      </div>

      {/* Sales & Marketing */}
      <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
        <div className='space-y-6'>
          <h3 className='text-md font-semibold text-[#111322]'>
            Sales & Marketing
          </h3>
          <div className='space-y-2'>
            <Label>Community Website</Label>
            <Input
              placeholder='Enter Page URL'
              {...register('communityWebsite')}
              className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
            />
            {errors.communityWebsite && (
              <p className='text-sm text-red-500'>
                {errors.communityWebsite.message}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Description */}
      <div className='space-y-4'>
        <Label>Description</Label>
        <Textarea
          placeholder='Description'
          {...register('description')}
          className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
        />
      </div>

      {/* Actions */}
      <div className='flex flex-col items-center justify-between gap-3 pt-2 sm:flex-row'>
        <Button type='reset' variant='outline' className='w-full sm:w-auto'>
          Discard
        </Button>
        <Button
          type='submit'
          className='w-full bg-blue-600 hover:bg-blue-700 sm:w-auto'
        >
          Apply Changes
        </Button>
      </div>
    </form>
  )
}

export default CommunityPage
