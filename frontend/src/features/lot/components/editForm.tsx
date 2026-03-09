import React, { useState, useEffect, useRef, useMemo } from 'react'
import { useForm, Controller } from 'react-hook-form'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import {
  getHomeDesign,
  getHomeDesignStories,
  getLotStatus,
  getLotInfo,
  updateLot,
  getSalesAgent,
} from '@/api/lot'
import { toast } from '@/lib/toast-utils'
import { formatFloatValue } from '@/utils/numberFormat'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Form, FormItem, FormLabel, FormControl } from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { DatePickerDOBForm } from '@/components/DatePickerDOBForm'
import { z } from "zod"
import { zodResolver } from "@hookform/resolvers/zod"
import { Separator } from '@/components/ui/separator'
import { AlertCircle } from 'lucide-react'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'


const FormSkeleton = () => {
  return (
    <Card className="w-full rounded-xl bg-white shadow-sm">
      <CardContent className="grid grid-cols-12 gap-6 p-6">
        {[...Array(12)].map((_, i) => (
          <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
            <div className="h-5 w-24 rounded bg-gray-300 animate-pulse" />
            <div className="h-10 w-full rounded-md bg-gray-200 animate-pulse" />
          </div>
        ))}

        <div className="col-span-12 mt-6 flex justify-end gap-4">
          <div className="h-10 w-24 rounded-md bg-gray-200 animate-pulse" />
          <div className="h-10 w-24 rounded-md bg-gray-200 animate-pulse" />
        </div>
      </CardContent>
    </Card>
    // <Card className='w-full rounded-xl bg-white shadow-sm'>
    //   <CardContent className='space-y-6 p-6'>
    //     <div>
    //       <Skeleton className='mb-2 h-6 w-48' />
    //       <Skeleton className='h-10 w-full rounded-md' />
    //     </div>

    //     <div>
    //       <Skeleton className='mb-2 h-6 w-48' />
    //       <Skeleton className='h-10 w-full rounded-md' />
    //     </div>

    //     <div>
    //       <Skeleton className='mb-2 h-6 w-48' />
    //       <Skeleton className='h-10 w-full rounded-md' />
    //     </div>

    //     <div>
    //       <Skeleton className='mb-2 h-6 w-48' />
    //       <Skeleton className='h-10 w-full rounded-md' />
    //     </div>

    //     <div>
    //       <Skeleton className='mb-2 h-6 w-48' />
    //       <Skeleton className='h-10 w-full rounded-md' />
    //     </div>

    //     <div className='mt-4 flex justify-end'>
    //       <Skeleton className='h-10 w-24 rounded-md' />
    //       <Skeleton className='ml-4 h-10 w-24 rounded-md' />
    //     </div>
    //   </CardContent>
    // </Card>
  )
}


interface HomeDesign {
  id: number
  name: string
  number_of_bedrooms: number | null
  number_of_bathrooms: number | null
  garage_capacity: number | null
  home_design_story_id: number | null
  square_footage: number | null
}



const schema = z.object({
  lot_number: z
    .string({
      required_error: "Lot number is required",
    })
    .trim() // removes leading/trailing spaces before validation
    .min(1, { message: "Lot number is required" }) // no empty string
    .max(10, { message: "Lot number must be at most 10 characters" })
    .refine((val) => !/^0+(\.0+)?$/.test(val), {
      message: "Lot number cannot be zero",
    })
    .refine((val) => !/\s/.test(val), {
      message: "Lot number cannot contain spaces",
    }),
  community_id: z.number().optional(),
  community_name: z.string().optional(),
  home_design_id: z.string().optional(),
  lot_status_id: z.string().optional(),
  address: z.string().optional(),
  lot_size: z
    .string()
    .regex(/^\d{1,5}(\.\d{1,2})?$/, 'Square footage must be a valid number')
    .or(z.literal('')) // allow empty string
    .optional(),

  lot_facing: z.string().nullable().optional(),

  ct_st_city: z.string().optional(),

  bedrooms: z
    .string()
    .regex(/^\d{1,2}(\.5)?$/, 'Bedrooms must be a valid number')
    .or(z.literal('')) // allow empty string
    .optional(),

  bathrooms: z
    .string()
    .regex(/^\d{1,2}(\.5)?$/, 'Bathrooms must be a valid number')
    .or(z.literal('')) // allow empty string
    .optional(),

  garage_capacity: z
    .string()
    .regex(/^\d{1,2}$/, 'Garage capacity must be a valid number')
    .or(z.literal('')) // allow empty string
    .optional(),
  home_design_story_id: z.string().nullable().optional(),
  base_price: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || /^[0-9]*\.?[0-9]+$/.test(val), {
      message: 'Base price must be a valid number',
    }),
  sales_agent_id: z.string().nullable().optional(),
  contract_date: z.any().optional(),
  closing_date: z.any().optional(),
  is_qmi: z.coerce.number().optional(),
  visiting_hours: z.string().optional(),
  marketing_description: z.string().optional(),
  virtual_tour_url: z
    .string()
    .optional()
    .refine((val) => !val || val.trim().length === 0 || /^https?:\/\/.+$/.test(val), 'Enter a valid URL'),
  video_url: z
    .string()
    .optional()
    .refine((val) => !val || val.trim().length === 0 || /^https?:\/\/.+$/.test(val), 'Enter a valid URL'),
  is_model_home: z.coerce.number().optional(),
}).refine((data) => {
  if (data.contract_date && data.closing_date) {
    return new Date(data.closing_date) >= new Date(data.contract_date);
  }
  return true; // skip check if one of the dates is missing
}, {
  message: "Closing date must be after contract date",
  path: ["closing_date"], // attach error to closing_date field
});

type FormValues = z.infer<typeof schema>

interface Option {
  label: string
  value: string
}

const lotFacingOptions = [
  { label: 'North', value: 'north' },
  { label: 'South', value: 'south' },
  { label: 'East', value: 'east' },
  { label: 'West', value: 'west' },
]

const EditForm: React.FC = () => {
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const { id, community_id }: any = useSearch({
    from: '/$identifier/_authenticated/lot/editLot',
  })

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    mode: 'onChange',
    defaultValues: {
      lot_number: '',
      community_id: community_id,
      community_name: '',
      home_design_id: '',

      lot_status_id: '',
      address: '',
      lot_size: '',
      lot_facing: null,
      ct_st_city: '',
      bedrooms: '',
      bathrooms: '',
      garage_capacity: '',
      home_design_story_id: null,
      base_price: '',
      sales_agent_id: '',
      contract_date: null,
      closing_date: null,
      is_qmi: 0,

      visiting_hours: '',
      marketing_description: '',
      virtual_tour_url: '',
      video_url: '',
      is_model_home: 0,
    },
  })



  const [homeDesignOptions, setHomeDesignOptions] = useState<Option[]>([])
  const [homeDesignOptionsStories, setHomeDesignOptionsStories] = useState<
    Option[]
  >([])
  const [lotStatusOptions, setLotStatusOptions] = useState<Option[]>([])

  const [homeDesigns, setHomeDesigns] = useState<HomeDesign[]>([])
  const [loadingStatic, setLoadingStatic] = useState(true)
  const [agents, setAgents] = useState<Option[]>([])
  const [searchAgent, setAgentSearch] = useState('')
  const [searchAgentChanged, setSearchAgentChanged] = useState(false)
  const [searchHomeDesign, setSearchHomeDesign] = useState('')



  const userInteractedRef = useRef(false);


  const toApiDate = (date?: Date | string | null) => {
    if (!date) return null
    const d = typeof date === 'string' ? new Date(date) : date
    if (isNaN(d.getTime())) return null

    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}` // ✅ YYYY-MM-DD format
  }

  const normalizeNumber = (value: string | number | undefined): number =>
    value === '' || value === undefined ? 0 : Number(value)

  const onSubmit = async (data: any) => {
    const payload = {
      ...data,
      home_design_story_id: data.home_design_story_id
        ? parseInt(data.home_design_story_id as unknown as string, 10)
        : null,
      sales_agent_id: data.sales_agent_id
        ? parseInt(data.sales_agent_id as unknown as string, 10)
        : null,
      is_qmi: data.is_qmi === 1 ? 1 : 0,
      is_model_home: data.is_model_home === 1 ? 1 : 0,
      lot_facing: data.lot_facing === '' ? null : data.lot_facing,
      home_design_id: data.home_design_id === '' ? null : data.home_design_id,
      bedrooms: normalizeNumber(data.bedrooms),
      lot_size: normalizeNumber(data.lot_size),
      bathrooms: normalizeNumber(data.bathrooms),
      garage_capacity: normalizeNumber(data.garage_capacity),
      base_price: normalizeNumber(data.base_price),
      contract_date: toApiDate(data.contract_date),
      closing_date: toApiDate(data.closing_date),
    }

    try {
      await updateLot(id, payload)
      toast.success('Lot updated successfully', { duration: 3000 })
      navigate({ to: `/${identifier}/community/${community_id}?tab=lot` })
    } catch (err: any) {

      const errorData = err?.response?.data
      if (errorData?.message) {
        toast.error(errorData.message, { duration: 3000 })
      } else {
        toast.error('Something went wrong', { duration: 3000 })
      }

    }
  }

  const handleApiError = (error: unknown, message: string) => {
    if (error instanceof Error) {
      toast.error(`${message}: ${error.message}`, { duration: 3000 })
    } else {
      toast.error(`${message}: Unknown error`, { duration: 3000 })
    }
  }

  useEffect(() => {

    const fetchAll = async () => {
      try {

        // Fetch dropdowns in parallel
        const [homeDesignData, homeDesignStoriesData, lotStatusData, agentsData] =
          await Promise.all([
            getHomeDesign(),
            getHomeDesignStories(),
            getLotStatus(),
            getSalesAgent(''),

          ])

        // Format and set Home Designs
        const formattedHomeDesigns = [
          { label: 'Select Home Design', value: null },
          ...homeDesignData.map((item: any) => ({
            label: item.name,
            value: String(item.id),
          })),
        ]
        setHomeDesigns(homeDesignData)
        setHomeDesignOptions(formattedHomeDesigns)

        // Format and set Home Design Stories
        const formattedStories = [
          { label: 'Choose Stories', value: null },
          ...homeDesignStoriesData.map((item: any) => ({
            label: item.title,
            value: String(item.id),
          })),
        ]
        setHomeDesignOptionsStories(formattedStories)

        // Format and set Lot Status
        const formattedLotStatus = lotStatusData.map((item: any) => ({
          label: item.name,
          value: String(item.id),
        }));
        setLotStatusOptions(formattedLotStatus)

        setAgents([
          { label: 'Select Sales Agent', value: null },
          ...agentsData.map((item: any) => ({
            label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
            value: String(item.id),
          })),
        ])


        await loadLotData()


        //  setLoadingStatic(false)
      } catch (error) {
        handleApiError(error, 'Failed to fetch lot data')
      }
    }

    fetchAll()
  }, [id])


  const loadLotData = async () => {

    try {

      const lotInfoData = await getLotInfo(id)

      // Set Lot Info values in the form
      form.setValue('lot_number', lotInfoData.lot_number || '')
      form.setValue('community_name', lotInfoData.community?.name || '')
      form.setValue('home_design_id', lotInfoData.home_design_id || '')
      form.setValue('lot_status_id', lotInfoData.lot_status_id || '')
      form.setValue('sales_agent_id', lotInfoData.sales_agent_id || '')

      form.setValue('address', lotInfoData.address || '')

      form.setValue('lot_size', lotInfoData.lot_size == 0 ? "" : formatFloatValue(lotInfoData.lot_size) || '')


      const bedrooms = parseFloat(lotInfoData.bedrooms as any) || 0;
      if (bedrooms > 0) {
        // Allow 0.1, 1, 2.5, etc.
        form.setValue('bedrooms', formatFloatValue(bedrooms));
      } else {
        // bathrooms is exactly zero
        if (lotInfoData.home_design) {
          form.setValue('bedrooms', formatFloatValue(lotInfoData.home_design.number_of_bedrooms));
        } else {
          form.setValue('bedrooms', ''); // fallback
        }
      }

      const bathrooms = parseFloat(lotInfoData.bathrooms as any) || 0;
      if (bathrooms > 0) {
        // Allow 0.1, 1, 2.5, etc.
        form.setValue('bathrooms', formatFloatValue(bathrooms));
      } else {
        // bathrooms is exactly zero
        if (lotInfoData.home_design) {
          form.setValue('bathrooms', formatFloatValue(lotInfoData.home_design.number_of_bathrooms));
        } else {
          form.setValue('bathrooms', ''); // fallback
        }
      }

      const garageCapacity = parseFloat(lotInfoData.garage_capacity as any) || 0;
      if (garageCapacity > 0) {
        // Allow 0.1, 1, 2.5, etc.
        form.setValue('garage_capacity', formatFloatValue(garageCapacity));
      } else {
        // bathrooms is exactly zero
        if (lotInfoData.home_design) {
          form.setValue('garage_capacity', formatFloatValue(lotInfoData.home_design.garage_capacity));
        } else {
          form.setValue('garage_capacity', ''); // fallback
        }
      }




      form.setValue(
        'home_design_story_id',
        lotInfoData.home_design_story_id || ''
      )
      form.setValue('contract_date', lotInfoData.contract_date || '')
      form.setValue('closing_date', lotInfoData.closing_date || '')
      form.setValue('base_price', lotInfoData.base_price == 0 ? "" : formatFloatValue(lotInfoData.base_price))
      form.setValue('lot_facing', lotInfoData.lot_facing || '')
      form.setValue('is_qmi', lotInfoData.is_qmi || 0)
      form.setValue('visiting_hours', lotInfoData.visiting_hours || '')
      form.setValue(
        'marketing_description',
        lotInfoData.marketing_description || ''
      )
      form.setValue('virtual_tour_url', lotInfoData.virtual_tour_url || '')
      form.setValue('video_url', lotInfoData.video_url || '')
      form.setValue('is_model_home', lotInfoData.is_model_home || 0)
      form.setValue(
        'ct_st_city',
        [
          lotInfoData.community?.city?.name,
          lotInfoData.community?.state?.name,
          lotInfoData.community?.zip_code,
        ]
          .filter(Boolean)
          .join(', ')
      )

    } catch (error) {
      toast.error('Failed to load community data.', { duration: 3000 })
    } finally {

      setLoadingStatic(false)
    }

  }




  useEffect(() => {
    if (searchAgentChanged)
      fetchAgents(searchAgent)
  }, [searchAgent])


  const fetchAgents = async (search = '') => {
    try {
      const data = await getSalesAgent(search)
      setAgents([
        { label: 'Select Sales Agent', value: null },
        ...data.map((item: any) => ({
          label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
          value: String(item.id),
        })),
      ])
    } catch (error) {
      handleApiError(error, 'Failed to fetch agent')
    }
  }

  const filteredHomeOptions = useMemo(() => {
    return homeDesignOptions.filter(option =>
      option.label.toLowerCase().includes(searchHomeDesign.trim().toLowerCase())
    )
  }, [homeDesignOptions, searchHomeDesign])

  //  if (loadingStatic) return <FormSkeleton />


  return (
    <Form {...form}>
      <div style={{ display: loadingStatic ? 'none' : 'block' }}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className='grid grid-cols-12 gap-4 mt-5'
        >
          <div className="col-span-12">
            <h2 className="text-md font-semibold text-[#111322] my-3">General Information</h2>
            <Separator />
          </div>


          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Lot No.<span className='text-destructive'>*</span></FormLabel>
              <FormControl>
                <Controller
                  name='lot_number'
                  control={form.control}
                  //rules={{ required: 'Lot number is required' }}
                  render={({ field }) => (
                    <Input
                      {...field}
                      placeholder='Enter Lot No.'
                      onChange={(e) => {
                        const value = e.target.value.replace(/^\s+/, '');
                        field.onChange(value);
                      }}
                      className={` w-full outline-none ${form.formState.errors.lot_number
                        ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                        : ""
                        }`}
                    />
                  )}
                />
              </FormControl>
              {form.formState.errors.lot_number && (
                <p className='text-destructive mt-1 flex items-center gap-1 text-xs'>
                  <AlertCircle className='h-4 w-4' />
                  {form.formState.errors.lot_number.message}
                </p>
              )}
            </FormItem>
          </div>

          {/*<div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Community Name</FormLabel>
            <FormControl>
              <Controller
                name='community_name'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder='Enter Community Name'
                    className='cursor-not-allowed bg-gray-100 text-gray-700'
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div> */}

          {/* Home Design */}
          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Home Design</FormLabel>
              <FormControl>
                <Controller
                  name='home_design_id'
                  control={form.control}
                  //  rules={{ required: 'Please choose a home design' }}
                  render={({ field }) => (
                    <Select
                      {...field}

                      value={field.value || ''}
                      onOpenChange={(isOpen) => {
                        if (isOpen) userInteractedRef.current = true;
                      }}
                      onValueChange={(value) => {
                        field.onChange(value);
                        if (!userInteractedRef.current) return;
                        const selectedId = Number(value);
                        const selectedDesign = homeDesigns.find(d => d.id === selectedId);
                        if (selectedDesign) {
                          form.setValue('bedrooms', formatFloatValue(selectedDesign.number_of_bedrooms));
                          form.setValue('bathrooms', formatFloatValue(selectedDesign.number_of_bathrooms));
                          form.setValue('garage_capacity', formatFloatValue(selectedDesign.garage_capacity));
                        }
                      }}
                    >
                      <SelectTrigger className='w-[100%] [&>svg]:!text-black [&>svg]:opacity-100'>
                        <SelectValue placeholder='Select Home Design' />
                      </SelectTrigger>
                      <SelectContent>
                        <div className='p-2'>
                          <input
                            placeholder='Search Home Designs...'
                            value={searchHomeDesign}
                            onChange={(e) => setSearchHomeDesign(e.target.value)}
                            className='w-full rounded border p-1 text-sm'
                          />
                        </div>


                        {filteredHomeOptions.length > 0 ? (
                          filteredHomeOptions?.map((option: any) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))
                        ) : (
                          <div className='text-muted-foreground px-4 py-2 text-sm'>
                            No data found
                          </div>
                        )}

                      </SelectContent>
                    </Select>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Base Price</FormLabel>
              <FormControl>
                <Controller
                  name='base_price'
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.base_price
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        type='number'
                        onKeyDown={(e) => {
                          if (['e', 'E', '+', '-',].includes(e.key)) {
                            e.preventDefault();
                          }
                        }}
                        placeholder="Enter Base Price"
                      />
                      {form.formState.errors.base_price && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.base_price.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Status</FormLabel>
              <FormControl>
                <Controller
                  name='lot_status_id'
                  control={form.control}
                  rules={{ required: 'Please choose a lot status' }}
                  render={({ field, fieldState }) => (
                    <>
                      <Select
                        {...field}
                        onValueChange={field.onChange}
                        value={field.value || ''}
                      >
                        <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                          <SelectValue placeholder='Choose Status' />
                        </SelectTrigger>
                        <SelectContent>
                          {lotStatusOptions?.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {fieldState?.error && (
                        <p className='text-sm text-red-500'>
                          {fieldState.error.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>



          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Sales Agent</FormLabel>
              <FormControl>
                <Controller
                  name='sales_agent_id'
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      onValueChange={field.onChange}
                      value={field.value || ''}
                    >
                      <SelectTrigger className='w-full [&>svg]:!text-black [&>svg]:opacity-100'>
                        <SelectValue placeholder='Select Sales Agent' />
                      </SelectTrigger>

                      <SelectContent>
                        <div className='p-2'>
                          <input
                            placeholder='Search Agents...'
                            value={searchAgent}
                            onChange={(e) => {
                              setAgentSearch(e.target.value)
                              setSearchAgentChanged(true)
                            }
                            }
                            className='w-full rounded border p-1 text-sm'
                          />
                        </div>


                        {
                          agents.length > 1 ? (
                            agents.map((option) => (
                              <SelectItem key={option.value} value={option.value}>
                                {option.label}
                              </SelectItem>
                            ))
                          ) : (
                            <div className='text-muted-foreground px-4 py-2 text-sm'>
                              No data found
                            </div>
                          )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className="col-span-12 sm:col-span-12 md:col-span-4 lg:col-span-4">
            <FormItem>
              <FormLabel>Home Types</FormLabel>
              <div className="flex items-center space-x-6 mt-2">
                {/* Available Home */}
                <FormControl className="flex items-center space-x-2">
                  <Controller
                    name="is_qmi"
                    control={form.control}
                    render={({ field }) => (
                      <>
                        <Checkbox className='me-2'
                          checked={field.value === 1}
                          onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                          id='available_home'
                        />
                        <Label htmlFor='available_home' className="text-sm cursor-pointer">Available Home</Label>
                      </>
                    )}
                  />
                </FormControl>

                {/* Model Home */}
                <FormControl className="flex items-center space-x-2">
                  <Controller
                    name="is_model_home"
                    control={form.control}
                    render={({ field }) => (
                      <>
                        <Checkbox className='me-2'
                          checked={field.value === 1}
                          onCheckedChange={(checked) => field.onChange(checked ? 1 : 0)}
                          id='model_home'
                        />
                        <Label htmlFor='model_home' className="text-sm cursor-pointer">Model Home</Label>
                      </>
                    )}
                  />
                </FormControl>
              </div>
            </FormItem>
          </div>



          <div className="col-span-12">
            <h2 className="text-md font-semibold text-[#111322] my-3">Lot Attributes</h2>
            <Separator />
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <DatePickerDOBForm
              name='contract_date'
              label='Contract Date'
              placeholder='Choose a Date'
              control={form.control}
              usecase="page"
            />
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <DatePickerDOBForm
              name='closing_date'
              label='Closing Date'
              placeholder='Choose a Date'
              control={form.control}
              usecase="page"
            />
          </div>


          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Square Footage</FormLabel>
              <FormControl>
                <Controller
                  name='lot_size'
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.lot_size
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        type='number'
                        placeholder='Enter Square Footage'
                      />
                      {form.formState.errors.lot_size && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.lot_size.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Bedrooms</FormLabel>
              <FormControl>
                <Controller
                  name='bedrooms'
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.bedrooms
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        type='number'
                        placeholder='Enter Bedrooms'
                      />
                      {form.formState.errors.bedrooms && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.bedrooms.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Bathrooms</FormLabel>
              <FormControl>
                <Controller
                  name='bathrooms'
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.bathrooms
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        type='number'
                        placeholder='Enter Bathrooms'
                      />
                      {form.formState.errors.bathrooms && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.bathrooms.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Garage Capacity</FormLabel>
              <FormControl>
                <Controller
                  name='garage_capacity'
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.garage_capacity
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        type='number'
                        placeholder='Enter Garage Capacity'
                      />
                      {form.formState.errors.garage_capacity && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.garage_capacity.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Stories</FormLabel>
              <FormControl>
                <Controller
                  name='home_design_story_id'
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      onValueChange={field.onChange}
                      value={field.value || ''}
                    >
                      <SelectTrigger className='w-[100%] [&>svg]:!text-black [&>svg]:opacity-100'>
                        <SelectValue placeholder='Choose Stories' />
                      </SelectTrigger>
                      <SelectContent>
                        {homeDesignOptionsStories?.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>



          <div className="col-span-12">
            <h2 className="text-md font-semibold text-[#111322] my-3">Location Info</h2>
            <Separator />
          </div>



          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>
                <span>Street Address</span>
                <span>&nbsp;</span>
                <span className="text-xs text-gray-500">
                  (Max 500 characters)
                </span>
              </FormLabel>
              <FormControl>
                <Controller
                  name='address'
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      className=' w-full'
                      {...field}
                      placeholder='Enter Street Address'
                      maxLength={500}
                      onChange={(e) => {
                        const value = e.target.value.replace(/^\s+/, '');
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>City / State / Zip</FormLabel>
              <FormControl>
                <Controller
                  name='ct_st_city'
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      placeholder='Enter City/ State/ Zip'
                      className="
                        bg-gray-100 text-gray-700 cursor-not-allowed
                        disabled:bg-gray-100 disabled:text-gray-700 disabled:cursor-not-allowed
                      "
                      disabled
                    />
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Lot Facing</FormLabel>
              <FormControl>
                <Controller
                  name='lot_facing'
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      {...field}
                      onValueChange={field.onChange}
                      value={field.value || ''}
                    >
                      <SelectTrigger className='w-[100%] [&>svg]:!text-black [&>svg]:opacity-100'>
                        <SelectValue placeholder='Choose Lot Facing' />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value='null'>Choose Lot Facing</SelectItem>
                        {lotFacingOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>


          <div className="col-span-12">
            <h2 className="text-md font-semibold text-[#111322] my-3">Sales & Marketing</h2>
            <Separator />
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Visiting Hours</FormLabel>
              <FormControl>
                <Controller
                  name='visiting_hours'
                  control={form.control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      className=' w-full'
                      placeholder='Mon - 10 AM to 4 PM, Tue - 10 AM to 4 PM'
                      onChange={(e) => {
                        const value = e.target.value.replace(/^\s+/, '');
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Virtual Tour URL</FormLabel>
              <FormControl>
                <Controller
                  name="virtual_tour_url"
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.virtual_tour_url
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        placeholder="Paste the Virtual Tour URL"
                        onChange={(e) => {
                          const value = e.target.value.replace(/^\s+/, '');
                          field.onChange(value);
                        }}
                      />
                      {form.formState.errors.virtual_tour_url && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.virtual_tour_url.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
            <FormItem>
              <FormLabel>Video URL</FormLabel>
              <FormControl>
                <Controller
                  name="video_url"
                  control={form.control}
                  render={({ field }) => (
                    <>
                      <Input
                        {...field}
                        className={` w-full outline-none ${form.formState.errors.video_url
                          ? "border-red-500 focus-visible:border-red-500 focus-visible:ring-red-500/20"
                          : ""
                          }`}
                        placeholder="Paste the video URL"
                        onChange={(e) => {
                          const value = e.target.value.replace(/^\s+/, '');
                          field.onChange(value);
                        }}
                      />
                      {form.formState.errors.video_url && (
                        <p className='text-destructive mt-1 flex items-center gap-1 text-xs'><AlertCircle className='h-4 w-4' />
                          {form.formState.errors.video_url.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 sm:col-span-12 md:col-span-12 lg:col-span-12'>
            <FormItem>
              <FormLabel>
                <span>Marketing Description</span>
                <span>&nbsp;</span>
                <span className="text-xs text-gray-500">
                  (Max 1500-2000 characters)
                </span>
              </FormLabel>
              <FormControl>
                <Controller
                  name='marketing_description'
                  control={form.control}
                  render={({ field }) => (
                    <Textarea
                      {...field}
                      maxLength={2000}
                      className=' w-full'
                      placeholder='Enter Marketing Description'
                      onChange={(e) => {
                        const value = e.target.value.replace(/^\s+/, '');
                        field.onChange(value);
                      }}
                    />
                  )}
                />
              </FormControl>
            </FormItem>
          </div>

          <div className='col-span-12 mt-4 text-right'>
            <div className='mt-5 flex flex-col items-center justify-end gap-3 pt-2 sm:flex-row'>
              <Button
                type='reset'
                variant='outline'
                className='w-full sm:w-auto'
                onClick={() =>
                  navigate({
                    to: `/${identifier}/community/${community_id}?tab=lot`,
                  })
                }
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={form.formState.isSubmitting}

              >
                {form.formState.isSubmitting
                  ? id
                    ? 'Updating...'
                    : 'Submitting...'
                  : id
                    ? 'Update'
                    : 'Submit'}
              </Button>
            </div>
          </div>
        </form>
      </div>
      {loadingStatic && <FormSkeleton />}
    </Form>
  )
}

export default EditForm
