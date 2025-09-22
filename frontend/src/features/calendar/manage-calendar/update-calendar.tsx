import { useEffect, useRef, useState } from 'react'
import { useParams, useRouter } from '@tanstack/react-router'
import { Loader, Loader2, Trash2, UploadCloudIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-dropdown'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { useDebounce } from '@/features/media-storage/hooks/useDebounce'
import { useGetCalendar } from '../hooks/useGetCalendar'
import { useListTeamMembers } from '../hooks/useListTeamMember'
import { useUpdateCalendar } from '../hooks/useUpdateCalendar'
import { useUploadCalendarLogo } from '../hooks/useUploadCalendarLogo'

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function UpdateCalendar() {
  const router = useRouter()
  const { id, identifier } = useParams({
    from: '/$identifier/_authenticated/calendar/$id/',
  })
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const { data: calendarData, isLoading: isLoadingCalendar } =
    useGetCalendar(id)

  const { mutateAsync: updateCalendar, isPending: isUpdating } =
    useUpdateCalendar()
  const { mutateAsync: uploadLogo, isPending: isUploading } =
    useUploadCalendarLogo()

  const [formData, setFormData] = useState({
    calendarName: '',
    teamMember: '',
    description: '',
    customUrl: '',
    meetingDuration: '',
    durationType: 'Minutes',
    selectedDays: [] as string[],
    startTime: '',
    endTime: '',
    type: '',
    logo: '',
  })

  useEffect(() => {
    if (!calendarData) return
    setFormData({
      calendarName: calendarData.name || '',
      teamMember: calendarData.team_member_id
        ? calendarData.team_member_id.toString()
        : '',
      description: calendarData.description || '',
      customUrl: calendarData.custom_url || '',
      meetingDuration: calendarData.meeting_duration
        ? calendarData.meeting_duration.split(' ')[0]
        : '',
      durationType: calendarData.meeting_duration
        ? calendarData.meeting_duration.split(' ')[1]
        : 'minute',
      selectedDays: Object.keys(calendarData.weekly_availability || {}),
      startTime:
        calendarData.weekly_availability &&
        Object.values(calendarData.weekly_availability)[0] &&
        calendarData.weekly_availability[
          Object.keys(calendarData.weekly_availability)[0]
        ][0]
          ? calendarData.weekly_availability[
              Object.keys(calendarData.weekly_availability)[0]
            ][0].start_time
          : '',
      endTime:
        calendarData.weekly_availability &&
        Object.values(calendarData.weekly_availability)[0] &&
        calendarData.weekly_availability[
          Object.keys(calendarData.weekly_availability)[0]
        ][0]
          ? calendarData.weekly_availability[
              Object.keys(calendarData.weekly_availability)[0]
            ][0].end_time
          : '',
      type: calendarData.type || '',
      logo: calendarData.logo || '',
    })
  }, [calendarData])

  const [searchValue, setSearchValue] = useState('')

  // Debounce search value to avoid too many API calls
  const debouncedSearchValue = useDebounce(searchValue, 500) // 300ms delay

  // Fetch team members using the debounced search value
  const { data: teamMember, isLoading: teamMemberLoading } = useListTeamMembers(
    {
      q: debouncedSearchValue,
    }
  )

  const handleDayToggle = (dayId: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      selectedDays: checked
        ? [...prev.selectedDays, dayId]
        : prev.selectedDays.filter((d) => d !== dayId),
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const schedule: Record<string, any> = {}

      formData.selectedDays.forEach((day) => {
        if (!schedule[day]) {
          schedule[day] = []
        }
        schedule[day].push({
          start_time: formData.startTime,
          end_time: formData.endTime,
        })
      })

      const payload: any = {
        type: formData.type,
        name: formData.calendarName,
        custom_url: formData?.customUrl,
        meeting_duration: `${formData.meetingDuration} ${formData.durationType}`,
        description: formData.description,
        team_member_id: parseInt(formData.teamMember, 10),
        weekly_availability: schedule,
      }

      await updateCalendar({ calendarId: id, updatedData: payload })

      toast.success(`Calendar updated successfully!`, { duration: 2000 })
      router.navigate({
        to: '/$identifier/calendar',
        params: {
          identifier,
        },
      })
    } catch (error) {
      toast.error(`Calendar update failed!`, { duration: 2000 })
    }
  }

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      await uploadLogo({ calendarId: id, file, isRemove: 0 })
      const reader = new FileReader()
      reader.onloadend = () => {
        setFormData((prev) => ({
          ...prev,
          logo: reader.result as string,
        }))
      }
      reader.readAsDataURL(file)
    }
  }

  const deleteLogo = async () => {
    await uploadLogo({ calendarId: id, file: new File([], ''), isRemove: 1 })
    setFormData((prev) => ({ ...prev, logo: '' }))
    if (fileInputRef.current) fileInputRef.current.value = ''
  }

  if (isLoadingCalendar) {
    return (
      <div className='flex h-60 w-full items-center justify-center'>
        <Loader className='h-8 w-8 animate-spin' />
      </div>
    )
  }

  return (
    <div className='p-4 sm:p-6'>
      <form onSubmit={handleSubmit} className='space-y-8'>
        {/* Calendar Name and Team Member Row */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
          <div className='space-y-2'>
            <Label htmlFor='calendarName'>Calendar Name</Label>
            <Input
              id='calendarName'
              placeholder='Enter Calendar Name'
              value={formData.calendarName}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  calendarName: e.target.value,
                }))
              }
            />
          </div>
          <div className='space-y-2'>
            <Label htmlFor='teamMember'>Team Member</Label>

            <SearchableSelect
              value={formData.teamMember}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, teamMember: value }))
              }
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
            />
          </div>

          <div className='space-y-2'>
            <Label htmlFor='teamMember'>Calendar Type</Label>
            <Select
              value={formData.type}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, type: value }))
              }
            >
              <SelectTrigger className='w-full rounded-l-none border-l-0'>
                <SelectValue placeholder='Select a type' />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value='Personal'>Personal</SelectItem>
                <SelectItem value='Event'>Event</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Description */}
        <div className='space-y-2'>
          <Label htmlFor='description'>Description</Label>
          <Textarea
            id='description'
            placeholder='Enter Description'
            value={formData.description}
            onChange={(e) =>
              setFormData((prev) => ({
                ...prev,
                description: e.target.value,
              }))
            }
            className='min-h-[120px] w-full resize-none'
          />
        </div>

        {/* Custom URL and Meeting Duration Row */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-3'>
          <div className='space-y-2'>
            <Label htmlFor='customUrl'>Custom URL</Label>
            <div className='flex'>
              <div className='flex items-center rounded-l-md border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500'>
                /widget/bookings/
              </div>
              <Input
                id='customUrl'
                placeholder='Enter URL'
                value={formData.customUrl}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    customUrl: e.target.value,
                  }))
                }
                className='rounded-l-none border-l-0 focus:border-l'
              />
            </div>
          </div>
          <div className='space-y-2'>
            <Label htmlFor='meetingDuration'>Meeting Duration</Label>
            <div className='flex'>
              <Input
                id='meetingDuration'
                placeholder='Enter Duration'
                value={formData.meetingDuration}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    meetingDuration: e.target.value,
                  }))
                }
                className='rounded-r-none border-r-0'
              />
              <Select
                value={formData.durationType}
                onValueChange={(value) =>
                  setFormData((prev) => ({ ...prev, durationType: value }))
                }
              >
                <SelectTrigger className='w-32 rounded-l-none border-l-0'>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value='minute'>Minutes</SelectItem>
                  <SelectItem value='hour'>Hours</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className='relative space-y-2'>
            <input
              ref={fileInputRef}
              type='file'
              accept='image/*'
              className='hidden'
              onChange={handleLogoChange}
            />
            <Button
              type='button'
              variant='outline'
              className='mt-6 flex w-full items-center justify-center'
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? (
                <Loader2 className='mr-2 h-4 w-4 animate-spin' />
              ) : (
                <UploadCloudIcon className='mr-2 h-4 w-4' />
              )}
              {formData.logo && fileInputRef.current?.files?.[0]
                ? fileInputRef.current.files[0].name
                : 'Upload Calendar Logo'}
            </Button>
            {formData.logo && (
              <div className='relative mt-2 inline-block'>
                {isUploading && (
                  <div className='absolute inset-0 z-10 flex items-center justify-center rounded-md bg-white/70'>
                    <Loader2 className='h-6 w-6 animate-spin text-gray-500' />
                  </div>
                )}
                <img
                  src={formData.logo}
                  alt='Calendar Logo'
                  className='mt-3 h-24 w-24 rounded-md border object-cover'
                />
                <Button
                  type='button'
                  size={'icon'}
                  variant={'destructive'}
                  className='absolute top-2 -right-9 h-7 w-7 rounded-full border bg-white shadow-md hover:bg-gray-100'
                  onClick={deleteLogo}
                  aria-label='Remove logo'
                >
                  <Trash2 className='text-destructive h-4 w-4' />
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Booking Availability */}
        <div className='space-y-4'>
          <div>
            <h3 className='text-primary text-lg font-medium'>
              Booking Availability
            </h3>
            <p className='text-sm text-[#64748B]'>Asia/ Dubai (UTC +4:00)</p>
          </div>

          <div className='space-y-4'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
              {/* Days of Week */}
              <div className='flex flex-1 flex-wrap justify-around gap-4'>
                {weekDays.map((day: any) => (
                  <div key={day.id} className='flex items-center space-x-2'>
                    <Checkbox
                      id={day}
                      checked={formData.selectedDays.includes(day)}
                      onCheckedChange={(checked) =>
                        handleDayToggle(day, checked as boolean)
                      }
                      disabled={['Sun', 'Sat'].includes(day)}
                    />
                    <Label
                      htmlFor={day}
                      className='text-sm leading-none font-medium'
                    >
                      {day}
                    </Label>
                  </div>
                ))}
              </div>

              {/* Time Range */}
              <div className='flex items-center gap-2'>
                <div className='relative'>
                  <Input
                    type='time'
                    value={formData.startTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                    className='w-28 pr-8'
                  />
                </div>
                <span className='text-sm text-gray-500'>to</span>
                <div className='relative'>
                  <Input
                    type='time'
                    value={formData.endTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        endTime: e.target.value,
                      }))
                    }
                    className='w-28 pr-8'
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className='flex flex-col gap-3 pt-6 sm:flex-row sm:justify-end'>
          <Button
            type='button'
            variant='outline'
            size='lg'
            onClick={() =>
              router.navigate({
                to: '/$identifier/calendar',
                params: {
                  identifier,
                },
              })
            }
          >
            Cancel
          </Button>
          <Button type='submit' size='lg' disabled={isUpdating}>
            {isUpdating && <Loader className='h-4 w-4 animate-spin' />}
            Update
          </Button>
        </div>
      </form>
    </div>
  )
}
