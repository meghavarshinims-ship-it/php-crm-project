import { MapPin, Calendar, Clock, AlertCircle, GripVertical } from 'lucide-react'
import { Lead } from '../types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { getTimeWindowInfo, getUrgencyColorClasses, UrgencyLevel } from '../utils/time-window-calculator'
import { RoutePlan, UserLocation } from '../types'

interface LeadCardProps {
  lead: Lead
  isSelected: boolean
  routePosition?: number // If in route, show number
  onSelect: () => void
  onFindNearby: () => void
  onCalendarClick: () => void
  isHovered: boolean
  route?: RoutePlan | null
  userLocation?: UserLocation
  isDragging?: boolean
  dragHandleProps?: any
}

export function LeadCard({
  lead,
  isSelected,
  routePosition,
  onSelect,
  onFindNearby,
  onCalendarClick,
  isHovered,
  route,
  userLocation,
  isDragging,
  dragHandleProps,
}: LeadCardProps) {
  // Calculate time window info if route exists
  const timeWindowInfo =
    route && userLocation
      ? getTimeWindowInfo(lead, route, userLocation)
      : null

  const urgencyBorderClass = timeWindowInfo
    ? getUrgencyColorClasses(timeWindowInfo.urgency)
    : ''
  const getStatusColor = (status: Lead['status']) => {
    switch (status) {
      case 'scheduled':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400'
      case 'pending':
        return 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-400'
      case 'completed':
        return 'bg-teal-50 text-teal-700 border-teal-200 dark:bg-teal-900/20 dark:text-teal-400'
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-slate-900/20 dark:text-slate-400'
    }
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div
      onClick={onSelect}
      className={cn(
        'cursor-pointer rounded-xl border p-3 sm:p-4 transition-all duration-200 bg-white dark:bg-slate-900 relative',
        isSelected
          ? 'border-primary border-2 shadow-sm'
          : urgencyBorderClass
          ? `border-l-4 ${urgencyBorderClass}`
          : 'border-slate-200 dark:border-slate-800 hover:border-primary/60',
        isHovered && 'border-primary/40',
        isDragging && 'opacity-50 scale-95'
      )}
    >
      {/* Drag Handle - Show when in route */}
      {routePosition !== undefined && dragHandleProps && (
        <div
          {...dragHandleProps}
          className='absolute left-2 top-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing text-slate-400 hover:text-primary transition-colors'
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className='h-5 w-5' />
        </div>
      )}

      {/* Urgency Warning Badge */}
      {timeWindowInfo && timeWindowInfo.urgency === 'urgent' && (
        <div className='absolute top-2 right-2'>
          <div className='flex items-center gap-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 px-2 py-1 rounded-full text-xs font-medium'>
            <AlertCircle className='h-3 w-3' />
            <span>Urgent</span>
          </div>
        </div>
      )}

      <div className={cn('flex items-start gap-3', routePosition !== undefined && 'ml-6')}>
        {/* Avatar or Route Number Badge */}
        {routePosition !== undefined ? (
          <div className='flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary/80 text-xs sm:text-sm font-bold text-white shadow-lg ring-2 ring-primary/20'>
            {routePosition}
          </div>
        ) : (
          <Avatar className='h-10 w-10 sm:h-12 sm:w-12 ring-2 ring-slate-200 dark:ring-slate-700'>
            <AvatarFallback className='bg-gradient-to-br from-primary/20 to-primary/10 text-primary font-semibold text-xs sm:text-sm'>
              {getInitials(lead.name)}
            </AvatarFallback>
          </Avatar>
        )}

        <div className='flex-1 space-y-1 min-w-0'>
          <div className='flex items-start justify-between gap-2'>
            <div className='flex-1 min-w-0'>
              <h3 className='font-semibold text-slate-900 dark:text-slate-100 text-sm sm:text-base mb-0.5 truncate'>{lead.name}</h3>
              <p className='text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium truncate'>{lead.company}</p>
            </div>
            <span
              className={cn(
                'rounded-full border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide shrink-0',
                getStatusColor(lead.status)
              )}
            >
              {lead.status}
            </span>
          </div>

          <div className='flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 mt-2'>
            <MapPin className='h-3.5 w-3.5 text-primary' />
            <span className='line-clamp-1'>{lead.address}</span>
          </div>

          <div className='flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400'>
            <Clock className='h-3.5 w-3.5 text-primary' />
            <span className='font-medium'>
              {lead.timeAvailability.start} - {lead.timeAvailability.end}
            </span>
            {timeWindowInfo && (
              <span
                className={cn(
                  'text-xs px-1.5 py-0.5 rounded-full font-medium',
                  timeWindowInfo.urgency === 'urgent'
                    ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                    : timeWindowInfo.urgency === 'soon'
                    ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                    : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                )}
              >
                {timeWindowInfo.minutesUntilStart < 60
                  ? `${timeWindowInfo.minutesUntilStart}m`
                  : `${Math.floor(timeWindowInfo.minutesUntilStart / 60)}h`}
              </span>
            )}
          </div>
          {timeWindowInfo && route && (
            <div className='text-xs text-slate-500 dark:text-slate-400'>
              Est. arrival: {timeWindowInfo.estimatedArrival}
            </div>
          )}

          {/* Action Buttons - Show on hover */}
          {isHovered && (
            <div className='flex gap-2 pt-2 sm:pt-3 mt-2 border-t border-slate-200 dark:border-slate-700'>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onFindNearby()
                }}
                className='flex items-center gap-1 sm:gap-1.5 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors'
              >
                <MapPin className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
                <span className='hidden sm:inline'>Find Nearby</span>
              </button>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  onCalendarClick()
                }}
                className='flex items-center gap-1 sm:gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors'
              >
                <Calendar className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

