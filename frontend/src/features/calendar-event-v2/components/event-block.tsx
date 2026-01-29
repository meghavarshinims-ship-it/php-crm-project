'use client'

import { format, parse } from 'date-fns'
import { getEventColors } from '../helper'
import MeetingIcon from './MeetingIcon'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

interface EventBlockProps {
  event: {
    id: string
    title: string
    startTime: string
    endTime: string
    color: string
    category: string
    appointment_color?: string
    appointment_source?: string
    showTime?: boolean
  }
  top: number
  className?: string
  height: number
  fullWidth?: boolean
  viewType?: 'day' | 'week' | 'month'
  onClick?: (eventId: string, e: React.MouseEvent) => void

  // ✅ these belong to the block itself, not inside event
  style?: React.CSSProperties
  onMouseEnter?: () => void
  onMouseLeave?: () => void
  showTime?: boolean
}

export default function EventBlock({
  event,
  top,
  height,
  fullWidth,
  viewType = 'day',
  className,
  onClick,
  style,
  onMouseEnter,
  onMouseLeave,
  showTime = true,
}: EventBlockProps) {
  const colors = getEventColors(
    event.appointment_color || event.color || '#4DB251',
  )

  const parseTime = (timeStr: string) => {
    try {
      // support both "HH:mm" and "YYYY-MM-DD HH:mm"
      const pure = timeStr.trim()
      const onlyTime = pure.includes(' ')
        ? pure.split(' ').find((p) => p.includes(':')) || pure
        : pure

      const time = parse(onlyTime, 'HH:mm', new Date())
      return format(time, 'h:mm a')
    } catch {
      return timeStr
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={(e) => onClick?.(event.id, e)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onClick?.(event.id, e as any);
      }}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      className={`flex flex-col items-start gap-1 ${className || ""} pointer-events-auto absolute truncate !min-h-[25px] cursor-pointer overflow-hidden rounded-md px-2 py-1 text-xs font-medium transition-all duration-150 hover:scale-[1.01] hover:shadow-md ${fullWidth ? 'right-0 left-0 mx-4' : 'right-1 left-1'
        }`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        background: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.border}`,
        // ⬇️ external positioning (left/width/boxShadow/filter) from DayView
        ...style,
      }}
    >
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="flex items-center gap-1 truncate w-full font-bold">
              <MeetingIcon
                type={event.category === "Online" ? "online" : "in-person"}
                color={event.appointment_color || event.color || "#4DB251"}
                source={event.appointment_source}
              />
              <span className="truncate">{event.title}</span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            {event.title}
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>


      {(viewType === 'day' || viewType === 'week') && showTime && (
        <div className="font-medium text-xs truncate w-full">
          {parseTime(event.startTime)} – {parseTime(event.endTime)}
        </div>
      )}

      {viewType === 'month' && showTime && (
        <div className="text-[11px] opacity-80 truncate w-full">
          {parseTime(event.startTime)}
        </div>
      )}
    </div>
  )
}