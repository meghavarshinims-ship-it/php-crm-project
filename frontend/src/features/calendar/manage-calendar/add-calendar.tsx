import type React from 'react'
import { useState } from 'react'
import { Clock } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'

const daysOfWeek = [
  { id: 'saturday', label: 'Saturday' },
  { id: 'monday', label: 'Monday' },
  { id: 'tuesday', label: 'Tuesday' },
  { id: 'wednesday', label: 'Wednesday' },
  { id: 'thursday', label: 'Thursday' },
  { id: 'friday', label: 'Friday' },
]

const teamMembers = [
  'John Smith',
  'Sarah Johnson',
  'Michael Brown',
  'Emily Davis',
  'David Wilson',
]

export default function AddCalendar() {
  const [formData, setFormData] = useState({
    calendarName: '',
    teamMember: '',
    description: '',
    customUrl: '',
    meetingDuration: '',
    durationType: 'Minutes',
    selectedDays: [] as string[],
    startTime: '08:00AM',
    endTime: '09:00AM',
  })

  const handleDayToggle = (dayId: string, checked: boolean) => {
    if (checked) {
      setFormData((prev) => ({
        ...prev,
        selectedDays: [...prev.selectedDays, dayId],
      }))
    } else {
      setFormData((prev) => ({
        ...prev,
        selectedDays: prev.selectedDays.filter((id) => id !== dayId),
      }))
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
  }

  const handleCancel = () => {
    setFormData({
      calendarName: '',
      teamMember: '',
      description: '',
      customUrl: '',
      meetingDuration: '',
      durationType: 'Minutes',
      selectedDays: [],
      startTime: '08:00AM',
      endTime: '09:00AM',
    })
  }

  return (
    <div className='p-4 sm:p-6'>
      <form onSubmit={handleSubmit} className='space-y-8'>
        {/* Calendar Name and Team Member Row */}
        <div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
          <div className='space-y-2'>
            <Label
              htmlFor='calendarName'
              className='text-sm font-medium text-gray-900'
            >
              Calendar Name
            </Label>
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
              className='w-full'
            />
          </div>
          <div className='space-y-2'>
            <Label
              htmlFor='teamMember'
              className='text-sm font-medium text-gray-900'
            >
              Team Member
            </Label>
            <Select
              value={formData.teamMember}
              onValueChange={(value) =>
                setFormData((prev) => ({ ...prev, teamMember: value }))
              }
            >
              <SelectTrigger className='w-full'>
                <SelectValue placeholder='Select Team Member' />
              </SelectTrigger>
              <SelectContent>
                {teamMembers.map((member) => (
                  <SelectItem key={member} value={member}>
                    {member}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Description */}
        <div className='space-y-2'>
          <Label
            htmlFor='description'
            className='text-sm font-medium text-gray-900'
          >
            Description
          </Label>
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
            <Label
              htmlFor='customUrl'
              className='text-sm font-medium text-gray-900'
            >
              Custom URL
            </Label>
            <div className='flex'>
              <div className='flex items-center rounded-l-md border border-r-0 border-gray-300 bg-gray-50 px-3 text-sm text-gray-500'>
                /widget/bookings/
              </div>
              <Input
                id='customUrl'
                placeholder='Enter Email'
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
            <Label
              htmlFor='meetingDuration'
              className='text-sm font-medium text-gray-900'
            >
              Meeting Duration
            </Label>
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
            <p className='text-sm text-[#64748B]'>Asia/ Dubai (UTC +4:00)</p>
          </div>

          {/* Days Selection */}
          <div className='space-y-4'>
            <div className='flex flex-wrap items-center justify-between gap-4'>
              {/* Days of Week */}
              <div className='flex flex-1 flex-wrap justify-around gap-4'>
                {daysOfWeek.map((day) => (
                  <div key={day.id} className='flex items-center space-x-2'>
                    <Checkbox
                      id={day.id}
                      checked={formData.selectedDays.includes(day.id)}
                      onCheckedChange={(checked) =>
                        handleDayToggle(day.id, checked as boolean)
                      }
                    />
                    <Label
                      htmlFor={day.id}
                      className='text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70'
                    >
                      {day.label}
                    </Label>
                  </div>
                ))}
              </div>

              {/* Time Range */}
              <div className='flex items-center gap-2'>
                <div className='relative'>
                  <Input
                    value={formData.startTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        startTime: e.target.value,
                      }))
                    }
                    className='w-28 pr-8'
                  />
                  <Clock className='absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                </div>
                <span className='text-sm text-gray-500'>to</span>
                <div className='relative'>
                  <Input
                    value={formData.endTime}
                    onChange={(e) =>
                      setFormData((prev) => ({
                        ...prev,
                        endTime: e.target.value,
                      }))
                    }
                    className='w-28 pr-8'
                  />
                  <Clock className='absolute top-1/2 right-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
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
            size={'lg'}
            onClick={handleCancel}
            className='w-full bg-transparent sm:w-auto'
          >
            Cancel
          </Button>
          <Button type='submit' size={'lg'}>
            Submit
          </Button>
        </div>
      </form>
    </div>
  )
}
