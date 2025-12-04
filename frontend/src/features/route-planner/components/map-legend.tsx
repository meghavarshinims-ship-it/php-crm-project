export function MapLegend() {
  return (
    <div className='absolute bottom-2 right-2 sm:bottom-4 sm:right-4 z-[1000] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-lg rounded-lg p-3 sm:p-4 min-w-[140px] sm:min-w-[180px]'>
      <div className='space-y-3'>
        {/* Current Location - Red pin */}
        <div className='flex items-center gap-3'>
          <div className='flex-shrink-0'>
            <svg width="20" height="26" viewBox="0 0 20 26" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 0C6.686 0 4 2.686 4 6C4 11 10 22 10 22C10 22 16 11 16 6C16 2.686 13.314 0 10 0Z" fill="#ed0202" stroke="white" strokeWidth="1.5"/>
              <circle cx="10" cy="6" r="2.5" fill="white"/>
            </svg>
          </div>
          <span className='text-sm font-medium text-slate-700 dark:text-slate-300'>
            Current Location
          </span>
        </div>

        {/* Scheduled Appointments - Lighter blue pin */}
        <div className='flex items-center gap-3'>
          <div className='flex-shrink-0'>
            <svg width="20" height="26" viewBox="0 0 20 26" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M10 0C6.686 0 4 2.686 4 6C4 11 10 22 10 22C10 22 16 11 16 6C16 2.686 13.314 0 10 0Z" fill="#3b82f6" stroke="white" strokeWidth="1.5"/>
              <circle cx="10" cy="6" r="2.5" fill="white"/>
            </svg>
          </div>
          <span className='text-sm font-medium text-slate-700 dark:text-slate-300'>
            Scheduled Appointments
          </span>
        </div>
      </div>
    </div>
  )
}

