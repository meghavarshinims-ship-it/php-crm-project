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
}

export default function EventBlock({
  event,
  top,
  height,
  fullWidth,
  viewType = 'day',
}: EventBlockProps) {
  const colors = getEventColors(event.color)

  const parseTime = (timeStr: string) => {
    const time = parse(timeStr, 'HH:mm', new Date())

    return format(time, 'h:mm a')
  }

  return (
    <div
      className={`pointer-events-auto absolute min-h-10 cursor-pointer overflow-hidden rounded px-2 py-1 text-xs font-medium text-white transition-shadow hover:shadow-lg ${
        fullWidth ? 'right-0 left-0 mx-4' : 'right-1 left-1'
      }`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
        background: `${colors.bg}`,
        color: colors.text,
        border: `1px solid ${colors.border}`,
      }}
    >
      {viewType === 'day' && (
        <>
          <div className='truncate font-semibold'>{event.title}</div>
          <div className='text-xs opacity-90'>
            {parseTime(event.startTime)} - {parseTime(event.endTime)}
          </div>
        </>
      )}

      {viewType === 'week' && (
        <>
          <div className='truncate font-semibold'>{event.title}</div>
          <div className='text-xs opacity-90'>
            {parseTime(event.startTime)} - {parseTime(event.endTime)}
          </div>
        </>
      )}
    </div>
  )
}
