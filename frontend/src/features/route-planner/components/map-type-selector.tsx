import { MapPin, Globe, Navigation } from 'lucide-react'
import { MapType } from '../hooks/use-route-planner'
import { cn } from '@/lib/utils'
import { useTranslation } from 'react-i18next'

interface MapTypeSelectorProps {
  mapType: MapType
  onMapTypeChange: (type: MapType) => void
}

const mapTypes: { type: MapType; labelKey: string; icon: typeof MapPin }[] = [
  { type: 'standard', labelKey: 'route_planner.Standard', icon: MapPin },
  { type: 'satellite', labelKey: 'route_planner.Satellite', icon: Globe },
  { type: 'street', labelKey: 'route_planner.Street', icon: Navigation },
]

export function MapTypeSelector({ mapType, onMapTypeChange }: MapTypeSelectorProps) {
  const { t } = useTranslation()
  return (
    <div className='absolute top-2 right-2 sm:top-4 sm:right-4 z-[1000] bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 shadow-lg p-0.5 sm:p-1 flex gap-0.5 sm:gap-1'>
      {mapTypes.map(({ type, labelKey, icon: Icon }) => {
        const isActive = mapType === type
        return (
          <button
            key={type}
            onClick={() => onMapTypeChange(type)}
            className={cn(
              'flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm font-medium transition-all duration-200',
              isActive
                ? 'bg-primary text-white shadow-md'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200'
            )}
            title={t(labelKey)}
          >
            <Icon className='h-3.5 w-3.5 sm:h-4 sm:w-4' />
            <span className='hidden md:inline'>{t(labelKey)}</span>
          </button>
        )
      })}
    </div>
  )
}

