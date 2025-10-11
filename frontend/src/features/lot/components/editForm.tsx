import React, { useState, useEffect, useRef } from 'react'
import { useForm, Controller, SubmitHandler, useWatch } from 'react-hook-form'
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
import { Separator } from '@/components/ui/separator'
import { Textarea } from '@/components/ui/textarea'
import { FormDatePicker } from './FormDatePicker'

interface HomeDesign {
  id: number
  name: string
  number_of_bedrooms: number | null
  number_of_bathrooms: number | null
  garage_capacity: number | null
  home_design_story_id: number | null
  square_footage: number | null
}

interface IFormInput {
  lot_number: string
  community_name: string
  home_design_id: string
  lot_status_id: string
  base_price: string
  sales_agent_id: string
  contract_date: Date | null
  closing_date: Date | null
  is_qmi: number
  address: string
  lot_size: string
  ct_st_city: string
  lot_facing: string | null
  bedrooms: string
  bathrooms: string
  garage_capacity: string
  home_design_story_id: string | null
  community_id: string

  visiting_hours: string
  marketing_description: string
  virtual_tour_url: string
  video_url: string
  is_model_home: number
}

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

  const form = useForm<IFormInput>({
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
  const [lotID, setLotID] = useState<string>(id)
  const [homeDesigns, setHomeDesigns] = useState<HomeDesign[]>([])

  const [agents, setAgents] = useState<Option[]>([])
  const [searchAgent, setAgentSearch] = useState('')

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

  const onSubmit: SubmitHandler<IFormInput> = async (data) => {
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
      bathrooms: normalizeNumber(data.bathrooms),
      garage_capacity: normalizeNumber(data.garage_capacity),
      base_price: normalizeNumber(data.base_price),
      contract_date: toApiDate(data.contract_date),
      closing_date: toApiDate(data.closing_date),
    }

    try {
      await updateLot(lotID, payload)
      toast.success('Homes updated successfully!', { duration: 3000 })
      navigate({ to: `/${identifier}/community/${community_id}?tab=lot` })
    } catch (error) {
      handleApiError(error, 'Failed to update lot')
    }
  }

  const handleApiError = (error: unknown, message: string) => {
    if (error instanceof Error) {
      toast.error(`${message}: ${error.message}`, { duration: 3000 })
    } else {
      toast.error(`${message}: Unknown error`, { duration: 3000 })
    }
  }

  const fetchHomeDesign = async () => {
    try {
      const data = await getHomeDesign()
      const formattedOptions = [
        { label: 'Choose Home Design', value: null },
        ...data.map((item: any) => ({
          label: item.name,
          value: String(item.id),
        })),
      ]
      setHomeDesigns(data)
      setHomeDesignOptions(formattedOptions)
    } catch (error) {
      handleApiError(error, 'Failed to fetch matrix')
    }
  }

  const fetchHomeDesignStories = async () => {
    try {
      const data = await getHomeDesignStories()

      const formattedOptions = [
        { label: 'Choose Stories', value: null },
        ...data.map((item: any) => ({
          label: item.title,
          value: String(item.id),
        })),
      ]

      setHomeDesignOptionsStories(formattedOptions)
    } catch (error) {
      handleApiError(error, 'Failed to fetch matrix')
    }
  }

  const fetchLotStatus = async () => {
    try {
      const data = await getLotStatus()

      const formattedOptions = [
        { label: 'Choose Status', value: null },
        ...data.map((item: any) => ({
          label: item.name,
          value: String(item.id),
        })),
      ]

      setLotStatusOptions(formattedOptions)
    } catch (error) {
      handleApiError(error, 'Failed to fetch Lot status')
    }
  }

  const fetchLotInfo = async () => {
    try {
      const data = await getLotInfo(lotID)

      form.setValue('lot_number', data.lot_number || '')
      form.setValue('community_name', data.community?.name || '')
      form.setValue('home_design_id', data.home_design_id || '')
      form.setValue('lot_status_id', data.lot_status_id || '')

      form.setValue('sales_agent_id', data.sales_agent_id || '')
      form.setValue('lot_size', formatFloatValue(data.lot_size) || '')
      form.setValue('address', data.address || '')
      form.setValue('bedrooms', formatFloatValue(data.bedrooms) || '')
      form.setValue('bathrooms', formatFloatValue(data.bathrooms) || '')
      form.setValue(
        'garage_capacity',
        formatFloatValue(data.garage_capacity) || ''
      )
      form.setValue('home_design_story_id', data.home_design_story_id || '')
      form.setValue('contract_date', data.contract_date || '')
      form.setValue('closing_date', data.closing_date || '')
      form.setValue('base_price', formatFloatValue(data.base_price) || '')

      form.setValue('lot_facing', data.lot_facing || '')
      form.setValue('is_qmi', data.is_qmi || '')
      form.setValue('is_qmi', data.is_qmi || '')

      form.setValue('visiting_hours', data.visiting_hours || '')
      form.setValue('marketing_description', data.marketing_description || '')
      form.setValue('virtual_tour_url', data.virtual_tour_url || '')
      form.setValue('video_url', data.video_url || '')
      form.setValue('is_model_home', data.is_model_home || '')


      form.setValue(
        'ct_st_city',
        [
          data.community?.city?.name,
          data.community?.state?.name,
          data.community?.zip_code,
        ]
          .filter(Boolean)
          .join(', ')
      )
    } catch (error) {
      handleApiError(error, 'Failed to fetch Lot Info')
    }
  }

  const fetchAgents = async () => {
    try {
      const data = await getSalesAgent(searchAgent)
      const formattedOptions = [
        { label: 'Choose Sales Agent', value: null },
        ...data.map((item: any) => ({
          label: `${item.first_name}${item.last_name ? ' ' + item.last_name : ''}`,
          value: String(item.id),
        })),
      ]
      setAgents(formattedOptions)
    } catch (error) {
      handleApiError(error, 'Failed to fetch agent')
    }
  }
  useEffect(() => {
    fetchAgents()
  }, [searchAgent])

  useEffect(() => {
    setLotID(id)
    fetchHomeDesign()
    fetchHomeDesignStories()
    fetchLotStatus()
    fetchLotInfo()
  }, [])

  const homeDesignId = useWatch({
    control: form.control,
    name: 'home_design_id',
  })
  const appliedForIdRef = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    if (!homeDesigns || homeDesigns.length === 0) return
    const idStr = homeDesignId ? String(homeDesignId) : null
    if (appliedForIdRef.current === idStr) return
    appliedForIdRef.current = idStr
    if (!idStr) {
      const currBed = form.getValues('bedrooms')
      const currBath = form.getValues('bathrooms')
      const currGarage = form.getValues('garage_capacity')
      if (!currBed && !currBath && !currGarage) {
        form.setValue('bedrooms', '')
        form.setValue('bathrooms', '')
        form.setValue('garage_capacity', '')
      }
      return
    }
    const selectedId = Number(idStr)
    const selectedDesign = homeDesigns.find((d) => d.id === selectedId)
    if (!selectedDesign) return
    const newBedrooms = formatFloatValue(selectedDesign.number_of_bedrooms)
    const newBathrooms = formatFloatValue(selectedDesign.number_of_bathrooms)
    const newGarage = formatFloatValue(selectedDesign.garage_capacity)
    if (form.getValues('bedrooms') !== newBedrooms) {
      form.setValue('bedrooms', newBedrooms)
    }
    if (form.getValues('bathrooms') !== newBathrooms) {
      form.setValue('bathrooms', newBathrooms)
    }
    if (form.getValues('garage_capacity') !== newGarage) {
      form.setValue('garage_capacity', newGarage)
    }
  }, [homeDesignId, homeDesigns, form])

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className='grid grid-cols-12 gap-4'
      >
        <div className='col-span-12'>
          <h2 className='text-md my-3 font-semibold text-[#111322]'>
            Community Information
          </h2>
          <Separator />
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Lot No.</FormLabel>
            <FormControl>
              <Controller
                name='lot_number'
                control={form.control}
                //rules={{ required: 'Lot number is required' }}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder='Enter Lot No.'
                    readOnly
                    className='cursor-not-allowed bg-gray-100 text-gray-700'
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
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
        </div>

        {/* Home Design */}
        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Home Design Name</FormLabel>
            <FormControl>
              <Controller
                name='home_design_id'
                control={form.control}
                //  rules={{ required: 'Please choose a home design' }}
                render={({ field }) => (
                  <Select
                    {...field}
                    onValueChange={field.onChange}
                    value={field.value || ''}
                  >
                    <SelectTrigger className='w-[100%]'>
                      <SelectValue placeholder='Choose Home Design' />
                    </SelectTrigger>
                    <SelectContent>
                      {homeDesignOptions?.map((option) => (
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

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Base Price</FormLabel>
            <FormControl>
              <Controller
                name='base_price'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    type='number'
                    placeholder='Enter Base Price'
                  />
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
                      <SelectTrigger className='w-full'>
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

        {/* Sales & Tracking */}
        <div className='col-span-12'>
          <h2 className='text-md mt-4 mb-3 font-semibold text-[#111322]'>
            Sales & Tracking
          </h2>
          <Separator />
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
                    <SelectTrigger className='w-full'>
                      <SelectValue placeholder='Choose Sales Agent' />
                    </SelectTrigger>

                    <SelectContent>
                      {/* Search input inside dropdown */}
                      <div className='p-2'>
                        <Input
                          placeholder='Search Agents...'
                          value={searchAgent}
                          onChange={(e) => setAgentSearch(e.target.value)}
                          className='mb-2 w-full'
                        />
                      </div>

                      {/* Filtered options */}
                      {agents.map((option) => (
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

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormDatePicker
            name='contract_date'
            label='Contract Date'
            placeholder='Choose a Date'
            control={form.control}
          />
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormDatePicker
            name='closing_date'
            label='Closing Date'
            placeholder='Choose a Date'
            control={form.control}
          />
        </div>

        <div className='col-span-12 sm:col-span-1 md:col-span-1 lg:col-span-1'>
          <FormItem>
            <FormLabel>Availabile Home</FormLabel>
            <FormControl>
              <Controller
                name='is_qmi'
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value === 1} // true if value is 1
                    onCheckedChange={
                      (checked) => field.onChange(checked ? 1 : 0) // store 1 or 0
                    }
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className='col-span-12 sm:col-span-1 md:col-span-1 lg:col-span-1'>
          <FormItem>
            <FormLabel>Model Home</FormLabel>
            <FormControl>
              <Controller
                name='is_model_home'
                control={form.control}
                render={({ field }) => (
                  <Checkbox
                    checked={field.value === 1} // true if value is 1
                    onCheckedChange={
                      (checked) => field.onChange(checked ? 1 : 0) // store 1 or 0
                    }
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div>

        {/* Location Details */}
        <div className='col-span-12'>
          <h2 className='text-md mt-4 mb-3 font-semibold text-[#111322]'>
            Location Details
          </h2>
          <Separator />
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Street Address</FormLabel>
            <FormControl>
              <Controller
                name='address'
                control={form.control}
                render={({ field }) => (
                  <Input
                    className='font-funnel w-full'
                    {...field}
                    placeholder='Enter address'
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>City/ State/ Zip</FormLabel>
            <FormControl>
              <Controller
                name='ct_st_city'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    placeholder='Enter City/ State/ Zip'
                    className='cursor-not-allowed bg-gray-100 text-gray-700'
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
                    <SelectTrigger className='w-[100%]'>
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

        <div className='col-span-12'>
          <h2 className='text-md mt-4 mb-3 font-semibold text-[#111322]'>
            Specifications
          </h2>
          <Separator />
        </div>

        <div className='col-span-12 sm:col-span-4 md:col-span-4 lg:col-span-4'>
          <FormItem>
            <FormLabel>Square Footage</FormLabel>
            <FormControl>
              <Controller
                name='lot_size'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    type='number'
                    placeholder='Enter Lot Size'
                  />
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
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    type='number'
                    placeholder='Enter Bedroom quantity'
                  />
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
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    type='number'
                    placeholder='Enter Bathroom quantity'
                  />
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
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    type='number'
                    placeholder='Enter Garage Capacity'
                  />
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
                    <SelectTrigger className='w-[100%]'>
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

        <div className='col-span-12'>
          <h2 className='text-md mt-4 mb-3 font-semibold text-[#111322]'>
            Sales & Marketing
          </h2>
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
                    className='font-funnel w-full'
                    placeholder='Mon - 10 AM to 4 PM, Tue - 10 AM to 4 PM'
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
                name='virtual_tour_url'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    placeholder='Paste the Virtual Tour URL'
                  />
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
                name='video_url'
                control={form.control}
                render={({ field }) => (
                  <Input
                    {...field}
                    className='font-funnel w-full'
                    placeholder='paste the video url'
                  />
                )}
              />
            </FormControl>
          </FormItem>
        </div>

        <div className='col-span-12 sm:col-span-12 md:col-span-12 lg:col-span-12'>
          <FormItem>
            <FormLabel>Marketing Description</FormLabel>
            <FormControl>
              <Controller
                name='marketing_description'
                control={form.control}
                render={({ field }) => (
                  <Textarea
                    {...field}
                    className='font-funnel w-full'
                    placeholder='Enter Marketing Description'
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
            <Button type='submit'>Submit</Button>
          </div>
        </div>
      </form>
    </Form>
  )
}

export default EditForm
