import { Card, CardContent } from '@/components/ui/card'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { MapPin, Clock, Users, FileText, Sparkles, RotateCcw } from 'lucide-react'
import { RoutePlan, UserLocation, Lead } from '../types'
import { useState } from 'react'
import { exportRouteToPDF, exportToGoogleMaps, exportToAppleMaps } from '../utils/route-export'
import googleMapIcon from '@/assets/google-map.png'
import appleMapIcon from '@/assets/apple-map.png'
import { useTranslation } from 'react-i18next'
import { toast } from '@/lib/toast-utils'

interface RouteSummaryCardProps {
  route: RoutePlan
  userLocation: UserLocation | null
  leads: Lead[]
  aiInsight: string | null
  onReOptimize: () => void
}

export function RouteSummaryCard({ route, userLocation, leads, aiInsight, onReOptimize }: RouteSummaryCardProps) {
  const { t } = useTranslation()
  const [distanceUnit, setDistanceUnit] = useState<'km' | 'miles'>('km')

  // Calculate total distance
  const totalDistance = route.totalDistance || 0
  const distanceInMiles = totalDistance * 0.621371
  const displayDistance = distanceUnit === 'km' ? totalDistance : distanceInMiles
  const distanceUnitLabel = distanceUnit === 'km' ? 'km' : 'mi'

  // Calculate estimated travel time
  const estimatedTimeHours = route.estimatedTime || 0
  const hours = Math.floor(estimatedTimeHours)
  const minutes = Math.round((estimatedTimeHours - hours) * 60)
  const timeDisplay = hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`

  // Number of stops
  const numberOfStops = route.order.length

  // Average time per stop (assuming 30 minutes per stop)
  const avgTimePerStop = numberOfStops > 0 ? Math.round(30 / numberOfStops) : 0


  const [isExporting, setIsExporting] = useState(false)

  const handleExportPDF = async () => {
    if (!userLocation) {
      toast.error(t('route_planner.location_required_for_export'), { duration: 3000 })
      return
    }
    setIsExporting(true)
    try {
      await exportRouteToPDF(route, userLocation, leads)
    } catch (error) {
      console.error('Error exporting PDF:', error)
      toast.error(t('route_planner.export_pdf_failed'), { duration: 3000 })
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportGoogleMaps = () => {
    if (!userLocation) return
    exportToGoogleMaps(route, userLocation, leads)
  }

  const handleExportAppleMaps = () => {
    if (!userLocation) return
    exportToAppleMaps(route, userLocation, leads)
  }

  return (
    <Card className='mb-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg rounded-xl overflow-hidden relative'>
      {/* Decorative gradient overlay */}
      <div className='absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-full -z-0'></div>

      <CardContent className='p-4 sm:p-5 space-y-4 sm:space-y-5 relative z-10'>
        {/* Re-optimize Button - Top with 2px margin */}
        {aiInsight && (
          <div style={{ marginTop: '2px' }}>
            <button
              onClick={onReOptimize}
              className='flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary/80 transition-all duration-200 group px-3 py-2 rounded-lg hover:bg-primary/5 w-fit'
            >
              <div className='h-6 w-6 rounded-lg bg-primary/10 group-hover:bg-primary/20 flex items-center justify-center transition-colors'>
                <RotateCcw className='h-3.5 w-3.5 group-hover:rotate-180 transition-transform duration-500' />
              </div>
              <span>{t('route_planner.re_optimize')}</span>
            </button>
          </div>
        )}

        {/* Smart Schedule Section - First */}
        {aiInsight && (
          <div className='pb-4 border-b border-slate-200 dark:border-slate-700'>
            <div className='flex items-center gap-2.5 mb-3'>
              <div className='h-6 w-6 rounded-lg bg-primary/10 flex items-center justify-center'>
                <Sparkles className='h-3.5 w-3.5 text-primary' />
              </div>
              <h4 className='text-base font-bold text-slate-900 dark:text-slate-100'>{t('route_planner.smart_schedule')}</h4>
            </div>
            <div className='flex items-start gap-2'>
              <div className='h-1.5 w-1.5 rounded-full bg-primary mt-1.5 flex-shrink-0'></div>
              <p className='text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex-1'>{aiInsight}</p>
            </div>
          </div>
        )}

        {/* Route Statistics Section - Second */}
        <div>
          <div className='flex items-center justify-between mb-3'>
            <h3 className='text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5'>
              <div className='h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center'>
                <Users className='h-3.5 w-3.5 text-primary' />
              </div>
              {t('route_planner.route_statistics')}
            </h3>
            <div className='flex items-center gap-2'>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleExportPDF}
                      disabled={isExporting || !userLocation}
                      className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50'
                    >
                      <FileText className='h-4 w-4 text-primary' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('route_planner.export_to_pdf')}</p>
                  </TooltipContent>
                </Tooltip>



                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleExportGoogleMaps}
                      className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors'
                    >
                      <img src={googleMapIcon} alt='Google Maps' className='h-4 w-4' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('route_planner.open_in_google_maps')}</p>
                  </TooltipContent>
                </Tooltip>

                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      onClick={handleExportAppleMaps}
                      className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors'
                    >
                      <img src={appleMapIcon} alt='Apple Maps' className='h-4 w-4' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>{t('route_planner.open_in_apple_maps')}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>

          {/* Stats Grid */}
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3'>
            {/* Total Distance */}
            <div className='bg-white dark:bg-slate-800 rounded-lg p-3 sm:p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
              <div className='flex items-center justify-between mb-2'>
                <div className='flex items-center gap-2'>
                  <MapPin className='h-4 w-4 text-primary' />
                  <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t('route_planner.distance')}</span>
                </div>
                <button
                  onClick={() => setDistanceUnit(distanceUnit === 'km' ? 'miles' : 'km')}
                  className='text-xs text-primary hover:text-primary/80 font-medium px-1.5 py-0.5 rounded hover:bg-primary/5 transition-colors'
                >
                  {distanceUnit === 'km' ? 'mi' : 'km'}
                </button>
              </div>
              <p className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100'>
                {displayDistance.toFixed(1)} <span className='text-sm sm:text-base text-slate-500'>{distanceUnitLabel}</span>
              </p>
            </div>

            {/* Travel Time */}
            <div className='bg-white dark:bg-slate-800 rounded-lg p-3 sm:p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
              <div className='flex items-center gap-2 mb-2'>
                <Clock className='h-4 w-4 text-primary' />
                <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t('route_planner.travel_time')}</span>
              </div>
              <p className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100'>{timeDisplay}</p>
            </div>

            {/* Number of Stops */}
            <div className='bg-white dark:bg-slate-800 rounded-lg p-3 sm:p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
              <div className='flex items-center gap-2 mb-2'>
                <Users className='h-4 w-4 text-primary' />
                <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t('route_planner.stops')}</span>
              </div>
              <p className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100'>{numberOfStops}</p>
            </div>

            {/* Average Time per Stop */}
            <div className='bg-white dark:bg-slate-800 rounded-lg p-3 sm:p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
              <div className='flex items-center gap-2 mb-2'>
                <Clock className='h-4 w-4 text-primary' />
                <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t('route_planner.avg_per_stop')}</span>
              </div>
              <p className='text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100'>{avgTimePerStop}m</p>
            </div>
          </div>

        </div>
      </CardContent>
    </Card>
  )
}

