import { Lead, RoutePlan, UserLocation } from '../types'
import { calculateEuclideanDistance } from './distance-calculator'

export type UrgencyLevel = 'urgent' | 'soon' | 'ok'

export interface TimeWindowInfo {
  urgency: UrgencyLevel
  minutesUntilStart: number
  canReachOnTime: boolean
  estimatedArrival: string
}

/**
 * Calculate time until appointment start
 */
export function calculateTimeUntilAppointment(
  timeString: string,
  currentTime: Date = new Date()
): number {
  const [hours, minutes] = timeString.split(':').map(Number)
  const appointmentTime = new Date(currentTime)
  appointmentTime.setHours(hours, minutes, 0, 0)

  // If appointment time is earlier today, assume it's tomorrow
  if (appointmentTime < currentTime) {
    appointmentTime.setDate(appointmentTime.getDate() + 1)
  }

  const diffMs = appointmentTime.getTime() - currentTime.getTime()
  return Math.floor(diffMs / (1000 * 60)) // Convert to minutes
}

/**
 * Determine urgency level based on time until appointment
 */
export function getUrgencyLevel(minutesUntilStart: number): UrgencyLevel {
  if (minutesUntilStart < 30) return 'urgent'
  if (minutesUntilStart < 60) return 'soon'
  return 'ok'
}

/**
 * Calculate estimated arrival time at a lead location
 */
export function calculateEstimatedArrival(
  userLocation: UserLocation,
  lead: Lead,
  route: RoutePlan,
  currentTime: Date = new Date()
): string {
  // Find position of this lead in route
  const leadIndex = route.order.indexOf(lead.id)
  if (leadIndex === -1) return 'N/A'

  // Calculate cumulative travel time to this lead
  let totalTravelTime = 0 // in hours
  let currentLat = userLocation.lat
  let currentLng = userLocation.lng

  // Travel through route up to this lead
  for (let i = 0; i <= leadIndex; i++) {
    const currentLeadId = route.order[i]
    const currentLead: any = route.leads.find((l) => l.id === currentLeadId)
    if (currentLead) {
      const distance = calculateEuclideanDistance(
        currentLat,
        currentLng,
        currentLead.lat,
        currentLead.lng
      )
      // Assume average speed of 50 km/h
      const travelTime = distance / 50
      totalTravelTime += travelTime

      // Add 30 minutes for stop time (except for last stop)
      if (i < leadIndex) {
        totalTravelTime += 0.5
      }

      currentLat = currentLead.lat
      currentLng = currentLead.lng
    }
  }

  // Calculate arrival time
  const arrivalTime = new Date(currentTime)
  arrivalTime.setHours(arrivalTime.getHours() + Math.floor(totalTravelTime))
  arrivalTime.setMinutes(arrivalTime.getMinutes() + Math.round((totalTravelTime % 1) * 60))

  return arrivalTime.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

/**
 * Check if estimated arrival is within time window
 */
export function canReachOnTime(
  estimatedArrival: string,
  timeWindow: { start: string; end: string }
): boolean {
  if (!estimatedArrival || estimatedArrival === 'N/A') return false

  const [arrivalHour, arrivalMinute, period] = estimatedArrival
    .replace(/:/g, ' ')
    .split(' ')
  
  if (!arrivalHour || !arrivalMinute) return false

  let arrival24 = parseInt(arrivalHour)
  if (period === 'PM' && arrival24 !== 12) arrival24 += 12
  if (period === 'AM' && arrival24 === 12) arrival24 = 0

  const [startHour, startMinute] = timeWindow.start.split(':').map(Number)
  const [endHour, endMinute] = timeWindow.end.split(':').map(Number)

  const arrivalMinutes = arrival24 * 60 + parseInt(arrivalMinute)
  const startMinutes = startHour * 60 + startMinute
  const endMinutes = endHour * 60 + endMinute

  return arrivalMinutes >= startMinutes && arrivalMinutes <= endMinutes
}

/**
 * Get time window information for a lead
 */
export function getTimeWindowInfo(
  lead: Lead,
  route: RoutePlan | null,
  userLocation: UserLocation,
  currentTime: Date = new Date()
): TimeWindowInfo {
  const minutesUntilStart = calculateTimeUntilAppointment(lead.timeAvailability.start, currentTime)
  const urgency = getUrgencyLevel(minutesUntilStart)

  let estimatedArrival = 'N/A'
  let canReach = true

  if (route) {
    estimatedArrival = calculateEstimatedArrival(userLocation, lead, route, currentTime)
    canReach = canReachOnTime(estimatedArrival, lead.timeAvailability)
  }

  return {
    urgency,
    minutesUntilStart,
    canReachOnTime: canReach,
    estimatedArrival,
  }
}

/**
 * Get urgency color classes
 */
export function getUrgencyColorClasses(urgency: UrgencyLevel): string {
  switch (urgency) {
    case 'urgent':
      return 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400'
    case 'soon':
      return 'border-amber-500 bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-400'
    case 'ok':
      return 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400'
  }
}

