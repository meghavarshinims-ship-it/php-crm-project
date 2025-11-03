'use client'

interface EventBlockProps {
  event: {
    id: number
    title: string
    startTime: string
    endTime: string
    color: string
    category: string
  }
  top: number
  height: number
  fullWidth?: boolean
}

export default function EventBlock({
  event,
  top,
  height,
  fullWidth,
}: EventBlockProps) {
  return (
    <div
      className={`absolute min-h-10 ${event.color} pointer-events-auto cursor-pointer overflow-hidden rounded px-2 py-1 text-xs font-medium text-white transition-shadow hover:shadow-lg ${
        fullWidth ? 'right-0 left-0 mx-4' : 'right-1 left-1'
      }`}
      style={{
        top: `${top}px`,
        height: `${height}px`,
      }}
    >
      <div className='truncate font-semibold'>{event.title}</div>
      <div className='text-xs opacity-90'>
        {event.startTime} - {event.endTime}
      </div>
    </div>
  )
}
