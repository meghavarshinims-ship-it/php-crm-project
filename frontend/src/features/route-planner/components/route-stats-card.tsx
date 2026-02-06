import { Card, CardContent } from '@/components/ui/card'
import { MapPin, Clock, Users, TrendingUp, FileText, Map, ExternalLink } from 'lucide-react'
import { RoutePlan, UserLocation, Lead } from '../types'
import { useState } from 'react'
import { exportRouteToPDF, exportToGoogleMaps, exportToAppleMaps } from '../utils/route-export'
import { calculateEuclideanDistance } from '../utils/distance-calculator'
import { useTranslation } from 'react-i18next'

interface RouteStatsCardProps {
  route: RoutePlan
  userLocation: UserLocation
  leads: Lead[]
}

export function RouteStatsCard({ route, userLocation, leads }: RouteStatsCardProps) {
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
  const { t } = useTranslation()
  // Number of stops
  const numberOfStops = route.order.length

  // Average time per stop (assuming 30 minutes per stop)
  const avgTimePerStop = numberOfStops > 0 ? Math.round(30 / numberOfStops) : 0

  // Route efficiency score (0-100%)
  // Based on how optimized the route is compared to straight-line distance
  const calculateEfficiencyScore = (): number => {
    if (numberOfStops <= 1) return 100

    // Calculate straight-line distance (sum of all direct distances using haversine)
    let straightLineDistance = 0
    let currentLat: any = userLocation.lat
    let currentLng: any = userLocation.lng

    for (const leadId of route.order) {
      const lead: any = route.leads.find((l) => l.id === leadId)
      if (lead) {
        const distance = calculateEuclideanDistance(currentLat, currentLng, lead.lat, lead.lng)
        straightLineDistance += distance
        currentLat = lead.lat
        currentLng = lead.lng
      }
    }

    // Efficiency = (straight-line / actual) * 100, capped at 100%
    // Higher efficiency means the route is closer to the optimal straight-line path
    const efficiency = totalDistance > 0 
      ? Math.min(100, Math.round((straightLineDistance / totalDistance) * 100))
      : 100
    return efficiency
  }

  const efficiencyScore = calculateEfficiencyScore()

  const getEfficiencyColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400'
    if (score >= 60) return 'text-amber-600 dark:text-amber-400'
    return 'text-red-600 dark:text-red-400'
  }

  const [isExporting, setIsExporting] = useState(false)

  const handleExportPDF = async () => {
    setIsExporting(true)
    try {
      await exportRouteToPDF(route, userLocation, leads)
    } catch (error) {
      console.error('Error exporting PDF:', error)
      alert('Failed to export PDF. Please try again.')
    } finally {
      setIsExporting(false)
    }
  }

  const handleExportGoogleMaps = () => {
    exportToGoogleMaps(route, userLocation, leads)
  }

  const handleExportAppleMaps = () => {
    exportToAppleMaps(route, userLocation, leads)
  }

  return (
    <Card className='mb-4 border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-lg rounded-xl overflow-hidden relative'>
      {/* Decorative gradient overlay */}
      <div className='absolute top-0 right-0 w-40 h-40 bg-gradient-to-br from-primary/5 to-transparent rounded-bl-full -z-0'></div>

      <CardContent className='p-5 space-y-4 relative z-10'>
        {/* Header with Export Icons */}
        <div className='flex items-center justify-between mb-3'>
          <h3 className='text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2.5'>
            <div className='h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center'>
              <Users className='h-3.5 w-3.5 text-primary' />
            </div>
            {t("route_planner.route_statistics")}
          </h3>
          <div className='flex items-center gap-2'>
            <button
              onClick={handleExportPDF}
              disabled={isExporting}
              className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors disabled:opacity-50'
              title='Export to PDF'
            >
              <FileText className='h-4 w-4 text-primary' />
            </button>
            <button
              onClick={handleExportGoogleMaps}
              className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors'
              title='Open in Google Maps'
            >
              <Map className='h-4 w-4 text-primary' />
            </button>
            <button
              onClick={handleExportAppleMaps}
              className='p-1.5 rounded-lg hover:bg-primary/10 transition-colors'
              title='Open in Apple Maps'
            >
              <ExternalLink className='h-4 w-4 text-primary' />
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className='grid grid-cols-2 gap-3'>
          {/* Total Distance */}
          <div className='bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
            <div className='flex items-center justify-between mb-2'>
              <div className='flex items-center gap-2'>
                <MapPin className='h-4 w-4 text-primary' />
                <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t("route_planner.distance")}</span>
              </div>
              <button
                onClick={() => setDistanceUnit(distanceUnit === 'km' ? 'miles' : 'km')}
                className='text-xs text-primary hover:text-primary/80 font-medium px-1.5 py-0.5 rounded hover:bg-primary/5 transition-colors'
              >
                {distanceUnit === 'km' ? 'mi' : 'km'}
              </button>
            </div>
            <p className='text-2xl font-bold text-slate-900 dark:text-slate-100'>
              {displayDistance.toFixed(1)} <span className='text-base text-slate-500'>{distanceUnitLabel}</span>
            </p>
          </div>

          {/* Travel Time */}
          <div className='bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
            <div className='flex items-center gap-2 mb-2'>
              <Clock className='h-4 w-4 text-primary' />
              <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t("route_planner.travel_time")}</span>
            </div>
            <p className='text-2xl font-bold text-slate-900 dark:text-slate-100'>{timeDisplay}</p>
          </div>

          {/* Number of Stops */}
          <div className='bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
            <div className='flex items-center gap-2 mb-2'>
              <Users className='h-4 w-4 text-primary' />
              <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t("route_planner.stops")}</span>
            </div>
            <p className='text-2xl font-bold text-slate-900 dark:text-slate-100'>{numberOfStops}</p>
          </div>

          {/* Average Time per Stop */}
          <div className='bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
            <div className='flex items-center gap-2 mb-2'>
              <Clock className='h-4 w-4 text-primary' />
              <span className='text-xs font-medium text-slate-600 dark:text-slate-400'>{t("route_planner.avg_per_stop")}</span>
            </div>
            <p className='text-2xl font-bold text-slate-900 dark:text-slate-100'>{avgTimePerStop}m</p>
          </div>
        </div>

        {/* Efficiency Score */}
        <div className='bg-white dark:bg-slate-800 rounded-lg p-4 border border-slate-200 dark:border-slate-700 shadow-sm'>
          <div className='flex items-center justify-between mb-2'>
            <div className='flex items-center gap-2'>
              <TrendingUp className='h-4 w-4 text-primary' />
              <span className='text-sm font-medium text-slate-700 dark:text-slate-300'>{t("route_planner.efficiency_score")}</span>
            </div>
            <span className={`text-2xl font-bold ${getEfficiencyColor(efficiencyScore)}`}>
              {efficiencyScore}%
            </span>
          </div>
          <div className='h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden'>
            <div
              className='h-full bg-gradient-to-r from-primary via-primary/90 to-primary/80 rounded-full transition-all duration-500'
              style={{ width: `${efficiencyScore}%` }}
            ></div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

