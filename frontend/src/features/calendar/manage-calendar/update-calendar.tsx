import { useEffect, useRef, useState } from 'react'
import * as z from 'zod'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useParams } from '@tanstack/react-router'
import clsx from 'clsx'
import { CircleX, Loader2, UploadCloudIcon } from 'lucide-react'
import { toast } from '@/lib/toast-utils'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { SearchableSelect } from '@/components/ui/searchable-dropdown'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { useGetCalendar } from '../hooks/useGetCalendar'
import { useListTeamMembers } from '../hooks/useListTeamMember'
import { useUpdateCalendar } from '../hooks/useUpdateCalendar'
import { useUploadCalendarLogo } from '../hooks/useUploadCalendarLogo'
import { ICalendar } from '../types'
import AvailabilityScheduler from './availability'

const calendarSchema = z.object({
  calendarName: z.string().min(1, 'Calendar name is required'),
  description: z.string().optional(),
  teamMember: z.string().min(1, 'Team member is required'),
  customUrl: z.string().min(1, 'Custom URL is required'),
  logo: z.string().optional(),
  meeting_colour: z.string().min(1, 'Please select a meeting colour'),
})

type CalendarForm = z.infer<typeof calendarSchema>

export default function UpdateCalendar() {
  const { id, identifier } = useParams({
    from: '/$identifier/_authenticated/calendar/$id/',
  })

  const { data: calendarData } = useGetCalendar(id)
  const { mutateAsync: updateCalendar, isPending: isUpdating } =
    useUpdateCalendar()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const [fileError, setFileError] = useState<string | null>(null)
  const [searchValue, setSearchValue] = useState('')

  const form = useForm<CalendarForm>({
    resolver: zodResolver(calendarSchema),
    defaultValues: {
      calendarName: '',
      description: '',
      teamMember: '',
      customUrl: '',
      logo: '',
      meeting_colour: '',
    },
  })

  const { setValue, watch } = form
  const logo = watch('logo')

  const { mutateAsync: uploadLogo, isPending: isUploading } =
    useUploadCalendarLogo()

  // Debounce search value to avoid too many API calls
  const debouncedSearchValue = useDebounce(searchValue, 500) // 300ms delay

  // Fetch team members using the debounced search value
  const { data: teamMember, isLoading: teamMemberLoading } = useListTeamMembers(
    {
      q: debouncedSearchValue,
    }
  )

  useEffect(() => {
    if (!calendarData) return
    setValue('calendarName', calendarData.name || '')
    setValue('description', calendarData.description || '')
    setValue('logo', calendarData.logo || '')
    setValue('teamMember', calendarData.team_member_id?.toString() || '')
    setValue(
      'customUrl',
      calendarData.name
        ? calendarData.name.toLowerCase().replace(/\s+/g, '-')
        : ''
    )
    setValue('meeting_colour', calendarData.meeting_colour || '')
  }, [calendarData, setValue])

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      setFileError(null)
      await uploadLogo({ calendarId: id, file, isRemove: 0 })
      const reader = new FileReader()
      reader.onloadend = () => {
        setValue('logo', reader.result as string)
      }
      reader.readAsDataURL(file)
    }
  }

  const deleteLogo = async () => {
    await uploadLogo({ calendarId: id, file: new File([], ''), isRemove: 1 })
    setValue('logo', '')
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  const onSubmit = async (data: CalendarForm) => {
    console.log('✅ Submit payload:', data)
    if (!logo) {
      setFileError('Please upload a logo')
      return
    }

    updateCalendar({
      calendarId: id,
      updatedData: {
        name: data.calendarName,
        description: data.description,
        team_member_id: parseInt(data.teamMember, 10),
        meeting_colour: data.meeting_colour,
        custom_url: `/${identifier}/widget/booking/${data.calendarName.replace(/\s+/g, '-').toLowerCase()}`,
      },
    })
      .then(() => {
        toast.success('Calendar updated successfully!', { duration: 3000 })
      })
      .catch((error) => {
        toast.error(`Failed to update calendar: ${error.message}`, {
          duration: 3000,
        })
      })
  }

  const calendarName = form.watch('calendarName')

  return (
    <div>
      <Form {...form}>
        <div>
          <h1 className='text-2xl font-semibold text-gray-900'>
            {calendarName}
          </h1>
          <p className='mt-1 text-sm text-gray-500'>
            ID: {calendarData?.unique_id}
          </p>
        </div>
        <div className='my-4 w-full border-b border-gray-200' />

        <div>
          <Tabs defaultValue='meeting-details'>
            <div className='w-full border-b border-gray-200'>
              <TabsList className='flex p-0'>
                <TabsTrigger
                  value='meeting-details'
                  className='data-[state=active]:border-primary data-[state=active]:text-primary rounded-none border-0 border-b-2 border-transparent bg-transparent p-2 px-4 py-2 font-medium text-gray-500 transition-colors'
                >
                  Meeting Details
                </TabsTrigger>
                <TabsTrigger
                  value='availability'
                  className='data-[state=active]:border-primary data-[state=active]:text-primary rounded-none border-0 border-b-2 border-transparent bg-transparent p-2 px-4 py-2 font-medium text-gray-500 transition-colors'
                >
                  Availability
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent value='meeting-details'>
              <form onSubmit={form.handleSubmit(onSubmit)}>
                <div className='grid grid-cols-2 gap-4'>
                  <div className='relative space-y-2'>
                    <div className='flex gap-2'>
                      <div>
                        {logo && (
                          <img
                            src={logo}
                            alt='Calendar Logo'
                            className='h-12 w-12 object-contain'
                          />
                        )}
                      </div>
                      <input
                        ref={fileInputRef}
                        type='file'
                        accept='image/*'
                        className='hidden'
                        onChange={handleLogoChange}
                      />
                      <div>
                        <div className='font-bold'>Calendar Logo</div>
                        <Button
                          type='button'
                          size='sm'
                          variant='outline'
                          className={clsx(
                            'mt-1',
                            logo && 'border-destructive text-destructive'
                          )}
                          onClick={async () =>
                            logo
                              ? await deleteLogo()
                              : fileInputRef.current?.click()
                          }
                          disabled={isUploading}
                        >
                          {isUploading ? (
                            <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                          ) : logo ? (
                            <CircleX className='mr-2 h-4 w-4' />
                          ) : (
                            <UploadCloudIcon className='mr-2 h-4 w-4' />
                          )}
                          {logo ? 'Remove' : 'Upload'}
                        </Button>
                      </div>
                    </div>
                    <span className='text-destructive'>{fileError}</span>
                  </div>
                  <div className='relative space-y-2'>
                    <div className='space-y-2'>
                      <FormField
                        control={form.control}
                        name='calendarName'
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Calendar Name</FormLabel>
                            <FormControl>
                              <Input
                                placeholder='Enter Calendar Name'
                                {...field}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>

                  <div className='col-span-2 space-y-2'>
                    <FormField
                      control={form.control}
                      name='description'
                      render={({ field }) => (
                        <FormItem className='col-span-2'>
                          <FormLabel>Description</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder='Enter Description'
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className='col-span-2 my-4 border-b border-gray-200' />

                  <div className='relative space-y-2'>
                    <FormField
                      control={form.control}
                      name='teamMember'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Team Member</FormLabel>
                          <FormControl>
                            <SearchableSelect
                              value={field.value}
                              onValueChange={field.onChange}
                              placeholder='Select Team Member'
                              searchPlaceholder='Search team members...'
                              emptyMessage='No team member found.'
                              className='w-full'
                              onSearch={async (value) => {
                                setSearchValue(value)
                                return []
                              }}
                              searchResults={
                                teamMember?.data?.map((el) => ({
                                  label: `${el.first_name ?? 'Unknown'} ${el.last_name ?? ''}`,
                                  value: el.id?.toString(),
                                })) ?? []
                              }
                              isLoading={teamMemberLoading}
                              debounceMs={300}
                              // reuse your teamMember + search logic
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className='relative space-y-2'>
                    <FormField
                      control={form.control}
                      name='customUrl'
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Custom URL</FormLabel>
                          <FormControl>
                            <div className='flex'>
                              <div className='flex items-center rounded-l-md border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500'>
                                /{identifier}/widget/booking/
                              </div>
                              <Input
                                {...field}
                                className='rounded-l-none border-l-0'
                                disabled
                              />
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className='col-span-2 mt-4'>
                    <FormField
                      control={form.control}
                      name='meeting_colour'
                      render={({ field }) => (
                        <FormItem className='col-span-2'>
                          <FormLabel>Meeting Color</FormLabel>
                          <FormControl>
                            <div className='flex items-center gap-3'>
                              {[
                                '#ef4444',
                                '#22c55e',
                                '#3b82f6',
                                '#f59e0b',
                                '#8b5cf6',
                                '#fb923c',
                                '#4d7c0f',
                              ].map((color) => (
                                <Button
                                  key={color}
                                  type='button'
                                  size='icon'
                                  onClick={() => field.onChange(color)}
                                  className={cn(
                                    'rounded-md transition-all',
                                    field.value === color
                                      ? 'ring-2 ring-black'
                                      : 'ring-0'
                                  )}
                                  style={{ backgroundColor: color }}
                                />
                              ))}
                            </div>
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className='col-span-2 mt-4 text-right'>
                    <Button
                      size={'lg'}
                      className='w-[150px]'
                      disabled={isUpdating}
                      type='submit'
                    >
                      {isUpdating ? (
                        <Loader2 className='h-4 w-4 animate-spin' />
                      ) : null}
                      Save
                    </Button>
                  </div>
                </div>
              </form>
            </TabsContent>
            <TabsContent value='availability'>
              <AvailabilityScheduler
                id={id}
                availability={
                  calendarData?.weekly_availability as ICalendar['weekly_availability']
                }
                slot_interval={calendarData?.slot_interval}
                slot_interval_type='minutes'
                meeting_duration={calendarData?.meeting_duration}
                timezone={calendarData?.timezone_details?.name}
              />
            </TabsContent>
          </Tabs>
        </div>
      </Form>
    </div>
  )
}
