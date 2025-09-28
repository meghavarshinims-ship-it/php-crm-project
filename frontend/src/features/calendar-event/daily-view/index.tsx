import { useState } from 'react'
import CalendarHeader from './calendar-header'

//import DayCalendar from './timeline-view'

export default function DailyView({ currentDate }: { currentDate: Date }) {
  const [selectedDay, setSelectedDay] = useState(currentDate)
  return (
    <div>
      <CalendarHeader onSelectDay={setSelectedDay} selectedDay={selectedDay} />
      {/*  <DayCalendar /> */}
    </div>
  )
}
