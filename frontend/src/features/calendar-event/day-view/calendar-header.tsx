import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface CalendarHeaderProps {
  currentDate: Date
  onPreviousDay: () => void
  onNextDay: () => void
  onToday: () => void
}

export function CalendarHeader({
  currentDate,
  onPreviousDay,
  onNextDay,
  onToday,
}: CalendarHeaderProps) {
  const dayName = currentDate
    .toLocaleDateString('en-US', { weekday: 'short' })
    .toUpperCase()
  const dayNumber = currentDate.getDate()

  return (
    <header className='border-border bg-background border-b'>
      <div className='flex items-center justify-between px-4 py-3'>
        <div className='flex items-center gap-4'>
          <Button variant='outline' size='sm' onClick={onToday}>
            Today
          </Button>
          <div className='flex items-center gap-1'>
            <Button variant='ghost' size='icon' onClick={onPreviousDay}>
              <ChevronLeft className='h-5 w-5' />
            </Button>
            <Button variant='ghost' size='icon' onClick={onNextDay}>
              <ChevronRight className='h-5 w-5' />
            </Button>
          </div>
          <div className='flex-1 px-0 py-3'>
            <div className='flex items-center'>
              <div className='flex h-12 w-12 items-center justify-center'>
                <span className='text-2xl font-medium'>{dayNumber}</span>
              </div>
              <div className='text-muted-foreground text-sm font-medium'>
                {dayName}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
