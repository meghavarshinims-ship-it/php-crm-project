'use client'

import { useState } from 'react'
import { CirclePlus, Loader } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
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
import { useCreateCalendar } from '../hooks/useCreateCalendar'
import { useListTeamMembers } from '../hooks/useListTeamMember'

const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function AddCalendarModal() {
  const { mutateAsync: createCalendar, isPending: isCreating } =
    useCreateCalendar()
  const [open, setOpen] = useState(false)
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
  })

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

      const payload = {
        type: formData.type,
        name: formData.calendarName,
        custom_url: formData?.customUrl,
        meeting_duration: `${formData.meetingDuration} ${formData.durationType}`,
        description: formData.description,
        team_member_id: parseInt(formData.teamMember, 10),
        weekly_availability: schedule,
      }
      await createCalendar(payload)

      toast.success(`Calendar created successfully!`, { duration: 2000 })
    } catch (error) {
      toast.error(`Calendar creation failed!`, { duration: 2000 })
    } finally {
      setOpen(false) // close
    }
  }

  const handleCancel = () => {
    setOpen(false)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CirclePlus className='h-4 w-4' />
          Add Calendar
        </Button>
      </DialogTrigger>
      <DialogContent className='max-h-[90vh] w-4xl !max-w-none overflow-y-auto'>
        <DialogHeader>
          <DialogTitle>Create Calendar</DialogTitle>
        </DialogHeader>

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
                <Label htmlFor='teamMember'>Team Member</Label>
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
            <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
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
                      <SelectItem value='Minutes'>Minutes</SelectItem>
                      <SelectItem value='Hours'>Hours</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Booking Availability */}
            <div className='space-y-4'>
              <div>
                <h3 className='text-primary text-lg font-medium'>
                  Booking Availability
                </h3>
                <p className='text-sm text-[#64748B]'>
                  Asia/ Dubai (UTC +4:00)
                </p>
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
                onClick={handleCancel}
              >
                Cancel
              </Button>
              <Button type='submit' size='lg' disabled={isCreating}>
                {isCreating && <Loader className='h-4 w-4 animate-spin' />}
                Submit
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  )
}
