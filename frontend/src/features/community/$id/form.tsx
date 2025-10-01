
import { useEffect, useState } from 'react'
import * as z from 'zod'
import { useForm,Controller } from 'react-hook-form'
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
import { getCountries,getStatesByCountry,getCitiesByState } from '@/api/contact'
import { toast } from 'sonner'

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
  country: z.string().optional(),
  state: z.string().optional(),
  city: z.string().optional(),
   zip_code: z.string().optional().nullable(),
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
          country: "",
        state: "",
        city: "",
        zip_code:null,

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

  const [countries, setCountries] = useState<{ label: string; value: string }[]>([]);
  const [states, setStates] = useState<{ label: string; value: string }[]>([]);
  const [cities, setCities] = useState<{ label: string; value: string }[]>([]);

  const [countrySearch, setCountrySearch] = useState("");
  const [stateSearch, setStateSearch] = useState("");
  const [citySearch, setCitySearch] = useState("");



  const selectedCountryId = form.watch("country");
  const selectedStateId = form.watch("state");

    useEffect(() => {
    const fetchCountries = async () => {
      try {
        const res = await getCountries();
        setCountries(res.map((c: any) => ({ label: c.name, value: String(c.id) })));
      } catch {
        toast.error("Failed to load countries.");
      }
    };
    fetchCountries();
  }, []);

  // ------------------ Fetch States when country changes ------------------
  useEffect(() => {
    if (!selectedCountryId) {
      setStates([]);
      setCities([]);
      setValue("state", "");
      setValue("city", "");
      return;
    }

    const fetchStates = async () => {
      try {
        const res = await getStatesByCountry(Number(selectedCountryId));
        const statesData = res.map((s: any) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        const currentState = form.getValues("state");
        if (currentState && !statesData.some((s:any) => s.value === currentState)) {
          setValue("state", "");
          setValue("city", "");
          setCities([]);
        }
      } catch {
        toast.error("Failed to load states.");
      }
    };
    fetchStates();
  }, [selectedCountryId, setValue, form]);

  // ------------------ Fetch Cities when state changes ------------------
  useEffect(() => {
    if (!selectedStateId) {
      setCities([]);
      setValue("city", "");
      return;
    }

    const fetchCities = async () => {
      try {
        const res = await getCitiesByState(Number(selectedStateId));
        const citiesData = res.map((c: any) => ({ label: c.name, value: String(c.id) }));
        setCities(citiesData);

        const currentCity = form.getValues("city");
        if (currentCity && !citiesData.some((c: any) => c.value === currentCity)) {
          setValue("city", "");
        }
      } catch {
        toast.error("Failed to load cities.");
      }
    };
    fetchCities();
  }, [selectedStateId, setValue, form]);


  const filteredCountries = countries.filter((c) =>
    c.label.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const filteredStates = states.filter((s) =>
    s.label.toLowerCase().includes(stateSearch.toLowerCase())
  );
  const filteredCities = cities.filter((c) =>
    c.label.toLowerCase().includes(citySearch.toLowerCase())
  );

   useEffect(() => {
         if (!communityId) return

           const loadCommunity = async () => {
    try {
    
        const res = await getIndividualCommunity(communityId);
    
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
          setValue('zip_code', res.zip_code || '')

            setValue("country", res.country_id?.toString() || "");
        setValue("state", ""); // temporarily clear state
        setValue("city", "");  // temporarily clear city

       if (res.country_id) {
        const statesRes = await getStatesByCountry(res.country_id);
        const statesData = statesRes.map((s: any) => ({ label: s.name, value: String(s.id) }));
        setStates(statesData);

        if (res.state_id && statesData.some((s:any) => s.value === String(res.state_id))) {
          setValue("state", String(res.state_id));

          // Load cities
          const citiesRes = await getCitiesByState(res.state_id);
          const citiesData = citiesRes.map((c: any) => ({ label: c.name, value: String(c.id) }));
          setCities(citiesData);

          if (res.city_id && citiesData.some((c:any) => c.value === String(res.city_id))) {
            setValue("city", String(res.city_id));
          }
        }
      }

      
          if (Array.isArray(res.modelHomes) && res.modelHomes.length > 0) {
            setValue('homesLinked', String(res.modelHomes[0].id))
          }
    
           } catch {
      toast.error("Failed to load community data.");
    }
  };

         loadCommunity();

      }, [communityId, setValue])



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
        if (data.city) formData.append('city_id', data.city)
        if (data.country) formData.append('country_id', data.country)
        if (data.state) formData.append('state_id', data.state)
        if (data.zip_code) formData.append('zip_code', data.zip_code)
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
    
    
     
    

  return (

     <form onSubmit={handleSubmit(onSubmit)} className='w-full space-y-12 m-4'>
          {/* Basic Information */}
          <div className='space-y-6'>
            <h3 className='text-md font-semibold text-[#111322]'>
              Basic Information
            </h3>
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
    
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
              <div className='space-y-2'>
                <Label>Address</Label>
                <Input
                  placeholder='Enter Site Address'
                  {...register('address')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>
            


 <div className="space-y-2">
        <Label>Country</Label>
        <Controller
          name="country"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
              onValueChange={(val) => {
                field.onChange(val);
              }}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select Country" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={countrySearch}
                    onChange={(e) => setCountrySearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredCountries.length
                  ? filteredCountries.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {/* State */}
      <div className="space-y-2">
        <Label>State</Label>
        <Controller
          name="state"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
            //  disabled={!selectedCountryId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select State" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={stateSearch}
                    onChange={(e) => setStateSearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredStates.length
                  ? filteredStates.map((s) => (
                      <SelectItem key={s.value} value={s.value}>
                        {s.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>

      {/* City */}
      <div className="space-y-2">
        <Label>City</Label>
        <Controller
          name="city"
          control={form.control}
          render={({ field }) => (
            <Select
              {...field}
           //   disabled={!selectedStateId}
              onValueChange={(val) => field.onChange(val)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select City" />
              </SelectTrigger>
              <SelectContent>
                <div className="px-4 py-2 sticky top-0 bg-white z-10">
                  <input
                    placeholder="Search..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    className="w-full border rounded p-1 text-sm"
                  />
                </div>
                {filteredCities.length
                  ? filteredCities.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))
                  : (
                    <div className="px-4 py-2 text-muted-foreground text-sm">
                      No data found
                    </div>
                  )}
              </SelectContent>
            </Select>
          )}
        />
      </div>


 <div className='space-y-2'>
                <Label>Zip Code</Label>
                <Input
                  placeholder='Enter Zip Code'
                  {...register('zip_code')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>





               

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

            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
              
                  <div className='space-y-2'>
                <Label>Phone number</Label>
                <Input
                  placeholder='Enter phoneNumber'
                  {...register('phoneNumber')}
                  className='font-funnel w-full focus-visible:border-blue-500 focus-visible:bg-blue-50 focus-visible:ring-2 focus-visible:ring-blue-500'
                />
              </div>
              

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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-1'>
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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
            <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3'>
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
          <div className='space-y-2'>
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
