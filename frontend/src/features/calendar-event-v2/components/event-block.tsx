'use client'

import { format, parse } from 'date-fns'
import { getEventColors } from '../helper'

interface EventBlockProps {
  event: {
    id: string
    title: string
    startTime: string
    endTime: string
    color: string
    category: string
  }
  top: number
  height: number
  fullWidth?: boolean
  viewType?: 'day' | 'week' | 'month'
  onClick?: (eventId: string) => void // ✅ New: click handler for modal
}

export default function EventBlock({
  event,
  top,
  height,
  fullWidth,
  viewType = 'day',
  onClick, // ✅
}: EventBlockProps) {
  const colors = getEventColors(event.color)

  const parseTime = (timeStr: string) => {
    try {
      const time = parse(timeStr, 'HH:mm', new Date())
      return format(time, 'h:mm a')
    } catch {
      return timeStr
    }
  }

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onClick?.(event.id)} // ✅ Opens view dialog
      onKeyDown={(e) => e.key === 'Enter' && onClick?.(event.id)} // accessibility
      className={`flex items-center gap-3 pointer-events-auto absolute w-fit !min-h-[25px] !h-[25px] cursor-pointer overflow-hidden rounded-[6px] px-2 py-1 text-xs font-medium transition-all duration-150 hover:scale-[1.02] hover:shadow-md focus:outline-none focus:ring-2 focus:ring-offset-1 focus:ring-primary ${fullWidth ? 'right-0 left-0 mx-4' : 'right-1 left-1'
        }`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        background: colors.bg,
        color: colors.text,
        border: `1px solid ${colors.border}`,
      }}
    >
      {/* ✅ Consistent Layout Across Views */}
      <div className="truncate font-medium">{event.title}</div>
      {(viewType === 'day' || viewType === 'week') && (
        <div className="font-bold">
          {parseTime(event.startTime)} – {parseTime(event.endTime)}
        </div>
      )}
      {viewType === 'month' && (
        <div className="text-[11px] opacity-80 truncate">
          {parseTime(event.startTime)}
        </div>
      )}
    </div>
  )
}
