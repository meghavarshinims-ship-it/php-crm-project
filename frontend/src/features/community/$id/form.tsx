
import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import {  useNavigate, useParams } from '@tanstack/react-router'
import {
  getAllCommunityHomeDesigns,
  getAllCommunityModalHome,
  getAllCommunityRegions,
  getAllCommunityStatus,
  getAllPropertyTypeCategory,
  getIndividualCommunity,
  saveCommunity,
  updateCommunity,
} from '@/api/Community'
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

interface FormProps {
  id: string;
}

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
    .optional(),
  description: z.string().optional(),
  imageGallery: z.any().optional(),
})

type FormValues = z.infer<typeof schema>



const Form: React.FC<FormProps> = ({ id }) => {


      let communityId: any
      if (id !== 'add') {
        communityId = id
      }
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
        watch,
        formState: { errors },
      } = form
    
      const navigate = useNavigate()
      const { identifier } = useParams({ strict: false })
    
      const onSubmit = (data: any) => {
    
        
    
        const formData = new FormData()
    
        // Required
        formData.append('name', data.communityName)
        formData.append('status_id', data.status)
    
        // Optional Fields
        if (data.logoFile) {
          formData.append('logo', data.logoFile) // File object
        }
    
        if (data.builderName) {
          formData.append('marketing_name', data.builderName)
        }
    
        if (data.pageUrl) {
          formData.append('seo_keywords', data.pageUrl)
          formData.append('hoa_due', data.pageUrl) // reused pageUrl
        }
    
        if (data.propertyType)
          formData.append('product_type_category_id', data.propertyType)
        if (data.floorPlanOptions)
          formData.append('plan_style', data.floorPlanOptions)
        if (data.communityCode) formData.append('code', data.communityCode)
        if (data.startPrice) formData.append('starting_price', data.startPrice)
        if (data.priceRangeId) formData.append('price_range_id', data.priceRangeId)
        if (data.overview) formData.append('overview', data.overview)
        if (data.description) formData.append('description', data.description)
        if (data.phoneNumber) formData.append('phone', data.phoneNumber)
        if (data.fax) formData.append('fax', data.fax)
        if (data.address) formData.append('address', data.address)
        if (data.cityId) formData.append('city_id', data.cityId)
        if (data.countryId) formData.append('country_id', data.countryId)
        if (data.stateId) formData.append('state_id', data.stateId)
        if (data.zipCode) formData.append('zip_code', data.zipCode)
        if (data.region) formData.append('region_id', data.region)
        if (data.latitude) formData.append('latitude', data.latitude)
        if (data.longitude) formData.append('longitude', data.longitude)
        if (data.drivingDirections)
          formData.append('driving_directions', data.drivingDirections)
        if (data.keySellingPoints)
          formData.append('key_selling_points', data.keySellingPoints)
        if (data.amenities) formData.append('community_amenities', data.amenities)
        if (data.hoaCompany) formData.append('hoa_company', data.hoaCompany)
        if (data.hoaCoverage) formData.append('hoa_coverage', data.hoaCoverage)
        if (data.educationZone)
          formData.append('nearest_school', data.educationZone)
        if (data.supermarket)
          formData.append('nearest_supermarket', data.supermarket)
        if (data.hospital) formData.append('hospitals', data.hospital)
        if (data.propertyTaxRate)
          formData.append('property_tax_rate', data.propertyTaxRate)
        if (data.propertyConditionsDescription)
          formData.append(
            'property_conditions_description',
            data.propertyConditionsDescription
          )
        if (data.communityTermsDescription)
          formData.append(
            'community_terms_description',
            data.communityTermsDescription
          )
    
        // File if you have a file for property_conditions_file
        if (data.propertyConditionsFile) {
          formData.append('property_conditions_file', data.propertyConditionsFile)
        }
        if (communityId) formData.append('_method', 'PUT')
        // Arrays
        if (Array.isArray(data.other_communities)) {
          data.other_communities.forEach((item: string | Blob, index: any) => {
            formData.append(`other_communities[${index}]`, item)
          })
        }
    
        if (Array.isArray(data.community_types)) {
          data.community_types.forEach((item: string | Blob, index: any) => {
            formData.append(`community_types[${index}]`, item)
          })
        }
    
        if (data.homesLinked) {
          const modelHomesArray = data.homesLinked
            .split(',')
            .map((id: string) => id.trim())
    
          modelHomesArray.forEach((item: string, index: number) => {
            formData.append(`model_homes[${index}]`, item)
          })
        }
    
    
        if (communityId) {
          updateCommunity(communityId, formData, 'form-data').then((res:any)=>{
            if(res){
               navigate({ to: `/${identifier}/community` })
            }
          })
        } else {
          saveCommunity(formData, 'form-data').then((res: any) => {
            if (res) {
              navigate({ to: `/${identifier}/community` })
            }
          })
        }
    
       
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
      const [propertyTypeOptions, setPropertyTypeOptions] = useState([])
      const [communityStatus, setCommunityStatus] = useState([])
      const [communityModalHome, setCommunityModalHome] = useState([])
      const [communityHomeDesign, setCommunityHomeDesign] = useState([])
      const [communityRegion, setCommunityRegion] = useState([])
    
      useEffect(() => {
        getAllPropertyTypeCategory().then((res: any) => {
          setPropertyTypeOptions(res)
        })
    
        getAllCommunityStatus().then((res: any) => {
          setCommunityStatus(res)
        })
    
        getAllCommunityModalHome().then((res: any) => {
          setCommunityModalHome(res)
        })
        getAllCommunityHomeDesigns().then((res: any) => {
          setCommunityHomeDesign(res)
        })
        getAllCommunityRegions().then((res: any) => {
          setCommunityRegion(res)
        })
      }, [])
    
    
      useEffect(() => {
        // if (!communityId) return
    
        getIndividualCommunity(communityId).then((res: any) => {
    
          setValue('communityName', res.name || '')
          setValue('communityCode', res.code || '')
          setValue('builderName', res.marketing_name || '')
          setValue('status', res.status_id?.toString() || '')
          setValue('startPrice', res.starting_price || '')
          setValue('propertyType', res.product_type_category_id?.toString() || '')
          setValue('floorPlanOptions', res.plan_style || '')
    
          setValue('description', res.description || '')
          setValue('phoneNumber', res.phone || '')
          setValue('address', res.address || '')
          setValue('region', res.region_id?.toString() || '')
          setValue('latitude', res.latitude || '')
          setValue('longitude', res.longitude || '')
          setValue('amenities', res.community_amenities || '')
          setValue('hoaCompany', res.hoa_company || '')
          setValue('hoaCoverage', res.hoa_coverage || '')
          setValue('educationZone', res.nearest_school || '')
          setValue('supermarket', res.nearest_supermarket || '')
          setValue('hospital', res.hospitals || '')
    
      
          if (Array.isArray(res.modelHomes) && res.modelHomes.length > 0) {
            setValue('homesLinked', String(res.modelHomes[0].id))
          }
    
        })
      }, [communityId, setValue])
    

  return (

     <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-8 m-4'>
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
                <Select
                  value={watch('propertyType')}
                  onValueChange={(val) => setValue('propertyType', val)}
                >
                  <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                    <SelectValue placeholder='Select Property Type' />
                  </SelectTrigger>
                  <SelectContent>
                    {propertyTypeOptions.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>Status</Label>
                <Select
                  value={watch('status')}
                  onValueChange={(val) => setValue('status', val)}
                >
                  <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                    <SelectValue placeholder='Select Status' />
                  </SelectTrigger>
                  <SelectContent>
                    {communityStatus.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.status}
                      </SelectItem>
                    ))}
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
              {/* <div className='space-y-2'>
                <Label>Region</Label>
                <Input
                type="number"
                  placeholder='Enter Region'
                  {...register('region')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div> */}
              <div className='space-y-2'>
                <Label>Region</Label>
                <Select
                  value={watch('region')}
                  onValueChange={(val) => setValue('region', val)}
                >
                  <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                    <SelectValue placeholder='Select Region' />
                  </SelectTrigger>
                  <SelectContent>
                    {communityRegion.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Select
                  value={watch('floorPlanOptions')}
                  onValueChange={(val) => setValue('floorPlanOptions', val)}
                >
                  <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                    <SelectValue placeholder='Select Floor Plan Options' />
                  </SelectTrigger>
                  <SelectContent>
                    {communityHomeDesign.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.name)}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4'>
              <div className='space-y-2'>
                <Label>Model Homes Linked</Label>
                <Select
                  value={watch('homesLinked')}
                  onValueChange={(val) => setValue('homesLinked', val)}
                >
                  <SelectTrigger className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'>
                    <SelectValue placeholder='Select homesLinked' />
                  </SelectTrigger>
                  <SelectContent>
                    {communityModalHome.map((item: any) => (
                      <SelectItem key={item.id} value={String(item.id)}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className='space-y-2'>
                <Label>HOA Coverage</Label>
                <Input
                  type='text'
                  placeholder='Enter HOA Coverage'
                  {...register('hoaCoverage')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>
              <div className='space-y-2'>
                <Label>HOA Company</Label>
                <Input
                  type='text'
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
                  type='text'
                  placeholder='Enter Amenities'
                  {...register('amenities')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>
              <div className='space-y-2'>
                <Label>Education Zone</Label>
                <Input
                  type='text'
                  placeholder='Enter Education Zone'
                  {...register('educationZone')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>
              <div className='space-y-2'>
                <Label>Hospital</Label>
                <Input
                  type='text'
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
                  type='text'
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
                  className=' w-full '
                />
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

  );
};

export default Form;
