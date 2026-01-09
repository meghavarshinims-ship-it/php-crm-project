import { MapPin, Clock, GripVertical, MessageSquare, Navigation } from 'lucide-react'
import { ContactNotePopover } from './contact-note-popover'
import { calculateEuclideanDistance } from '../utils/distance-calculator'
import { Lead } from '../types'
import { cn } from '@/lib/utils'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { getTimeWindowInfo, getUrgencyColorClasses } from '../utils/time-window-calculator'
import { RoutePlan, UserLocation } from '../types'
import { useTranslation } from 'react-i18next'

interface LeadCardProps {
  lead: Lead
  isSelected: boolean
  routePosition?: number // If in route, show number
  onSelect: () => void
  onFindNearby: () => void

  isHovered: boolean
  route?: RoutePlan | null
  userLocation?: UserLocation | null
  isDragging?: boolean
  dragHandleProps?: any
}

export function LeadCard({
  lead,
  isSelected,
  routePosition,
  onSelect,
  onFindNearby,

  isHovered,
  route,
  userLocation,
  isDragging,
  dragHandleProps,
}: LeadCardProps) {
  // Calculate time window info if route exists
  const { t } = useTranslation()
  const timeWindowInfo =
    route && userLocation
      ? getTimeWindowInfo(lead, route, userLocation)
      : null

  const urgencyBorderClass = timeWindowInfo
    ? getUrgencyColorClasses(timeWindowInfo.urgency)
    : ''
  /* 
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
  */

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
              {lead.company && lead.company !== 'N/A' && (
                <p className='text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium truncate'>{lead.company}</p>
              )}
            </div>

            {/* Dynamic Status Badge (Inline) */}
            {(() => {
              // Check for valid coordinates
              const lat = Number(lead.lat)
              const lng = Number(lead.lng)
              const hasValidCoords = !isNaN(lat) && !isNaN(lng) && lat !== 0 && lng !== 0
              const isUnlocatable = !hasValidCoords

              if (isUnlocatable) {
                return (
                  <div className='flex items-center gap-1.5 bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border border-amber-200 dark:border-amber-900/50 shadow-sm shrink-0'>
                    <MapPin className='h-3 w-3' />
                    <span>{t('route_planner.unlocatable')}</span>
                  </div>
                )
              }

              if (lead.type === 'appointment') {
                return (
                  <div className='flex items-center gap-1.5 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border border-emerald-200 dark:border-emerald-900/50 shadow-sm shrink-0'>
                    <span>{t('route_planner.scheduled')}</span>
                  </div>
                )
              }

              // Display distance from user if available (for nearby results)
              if (userLocation && typeof userLocation.lat === 'number') {
                const dist = calculateEuclideanDistance(
                  userLocation.lat,
                  userLocation.lng,
                  lead.lat,
                  lead.lng
                )
                return (
                  <div className='flex items-center gap-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-[10px] font-bold tracking-wider border border-blue-200 dark:border-blue-900/50 shadow-sm shrink-0'>
                    <Navigation className="h-3 w-3" />
                    <span>{dist < 1 ? '< 1 km' : `${dist.toFixed(1)} km`} {t('route_planner.from_you')}</span>
                  </div>
                )
              }

              return (
                <div className='flex items-center gap-1.5 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 px-3 py-1 rounded-full text-[10px] uppercase font-bold tracking-wider border border-blue-200 dark:border-blue-900/50 shadow-sm shrink-0'>
                  <span>{t('route_planner.locatable')}</span>
                </div>
              )
            })()}
          </div>

          <div className='flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400 mt-2'>
            <MapPin className='h-3.5 w-3.5 text-primary' />
            <span className='line-clamp-1'>
              {[lead.address, lead.city, lead.state].filter(Boolean).join(', ')}
            </span>
          </div>

          {/* Time Window - Only ensure for appointments or if explicitly set */}
          {(lead.type === 'appointment' || (lead.timeAvailability.start !== '09:00' && lead.timeAvailability.end !== '17:00')) && (
            <div className='flex items-center gap-1.5 text-sm text-slate-600 dark:text-slate-400'>
              <Clock className='h-3.5 w-3.5 text-primary' />
              <span className='font-medium'>
                {/* Helper to format time to 12h */}
                {(() => {
                  const formatTime12h = (time: string) => {
                    if (!time) return ''
                    const [hoursStr, minutes] = time.split(':')
                    let hours = parseInt(hoursStr, 10)
                    const suffix = hours >= 12 ? 'PM' : 'AM'
                    hours = hours % 12 || 12
                    return `${hours}:${minutes} ${suffix}`
                  }

                  // Format Date if available
                  let dateStr = ''
                  if (lead.appointment_date) {
                    try {
                      // Handle "YYYY-MM-DD" string manually to avoid timezone issues or use format if parsed correctly
                      // Simple approach: parse date string
                      const dateObj = new Date(lead.appointment_date)
                      if (!isNaN(dateObj.getTime())) {
                        // Use Intl for simple "Jan 08" format to avoid adding date-fns import just for this if not already there
                        // But we should usually stick to project patterns. 
                        // Check imports first? I'll assume standard date handling or import format/parseISO if strictly needed.
                        // Let's use Intl.DateTimeFormat for "Jan 08" which is short 'MMM DD'
                        dateStr = dateObj.toLocaleDateString('en-US', { month: 'short', day: '2-digit' }) + ' '
                      }
                    } catch (e) {
                      // ignore error
                    }
                  }

                  return `${dateStr}${formatTime12h(lead.timeAvailability.start)} - ${formatTime12h(lead.timeAvailability.end)}`
                })()}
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
          )}

          {timeWindowInfo && route && (
            <div className='text-xs text-slate-500 dark:text-slate-400'>
              {t('route_planner.estimated_arrival')}: {timeWindowInfo.estimatedArrival}
            </div>
          )}

          {/* Action Buttons - Always visible now */}
          <div className='flex gap-2 pt-2 sm:pt-3 mt-2 border-t border-slate-200 dark:border-slate-700'>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      onFindNearby()
                    }}
                    className='flex items-center gap-1 sm:gap-1.5 rounded-lg border border-primary/20 bg-primary/5 hover:bg-primary/10 text-primary px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors'
                  >
                    <MapPin className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
                    <span className='hidden sm:inline'>{t('route_planner.find_nearby')}</span>
                  </button>
                </TooltipTrigger>
                <TooltipContent>
                  <p>{t('route_planner.find_nearby_description')}</p>
                </TooltipContent>
              </Tooltip>

              <ContactNotePopover contactId={lead.contactId}>
                <button
                  onClick={(e) => e.stopPropagation()}
                  className='flex items-center gap-1 sm:gap-1.5 rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-900/20 hover:bg-amber-100 dark:hover:bg-amber-900/40 text-amber-700 dark:text-amber-400 px-2 sm:px-3 py-1 sm:py-1.5 text-xs font-medium transition-colors'
                  title={t('route_planner.view_add_notes')}
                >
                  <MessageSquare className='h-3 w-3 sm:h-3.5 sm:w-3.5' />
                </button>
              </ContactNotePopover>

              {/* View Schedule button removed */}
            </TooltipProvider>
          </div>
        </div>
      </div>
    </div>
  )
}

