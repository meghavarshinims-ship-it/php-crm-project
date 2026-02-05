import jsPDF from 'jspdf'
import { RoutePlan, UserLocation, Lead } from '../types'
import { calculateEuclideanDistance } from './distance-calculator'

/**
 * Export route to PDF
 */
export async function exportRouteToPDF(
  route: RoutePlan,
  userLocation: UserLocation,
  _leads: Lead[]
): Promise<void> {
  const doc = new jsPDF()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 20
  let yPosition = margin

  // ===== CONFIG =====
  const LABEL_WIDTH = 38            // For Route Statistics
  const LABEL_WIDTH_DETAILS = 34    // Smaller width for Route Details

  // Helper: draw label + value with fixed alignment
  const drawLabelValue = (
  label: string,
  value: string | number | undefined,
  x: number,
  y: number,
  labelWidth: number = LABEL_WIDTH,
) => {
  doc.setFont('helvetica', 'normal')

  // Draw label text (without colon at the end)
  const cleanLabel = label.replace(':', '')
  doc.text(cleanLabel, x, y)

  // Draw colon centered between label and value
  doc.text(':', x + labelWidth - 4, y)

  // Draw value
  doc.text(value ? String(value) : '-', x + labelWidth, y)
}
const drawLabelValueWrapped = (
  label: string,
  value: string | number | undefined,
  x: number,
  y: number,
  labelWidth: number = LABEL_WIDTH,
  maxValueWidth: number = 140,
  lineHeight: number = 6
) => {
  doc.setFont('helvetica', 'normal')

  // Draw label
  const cleanLabel = label.replace(':', '')
  doc.text(cleanLabel, x, y)

  // Draw colon
  doc.text(':', x + labelWidth - 4, y)

  // Prepare value text
  const wrappedText = doc.splitTextToSize(value ? String(value) : '-', maxValueWidth)
  doc.text(wrappedText, x + labelWidth, y)

  return y + wrappedText.length * lineHeight
}

  // ===== TITLE =====
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Plan', margin, yPosition)
  yPosition += 8

  // Date
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Generated On : ${new Date().toLocaleDateString()}`, margin, yPosition)
  yPosition += 15

  // ===== ROUTE STATISTICS =====
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Statistics', margin, yPosition)
  yPosition += 9

  doc.setFontSize(10)

  const totalDistance = route.totalDistance || 0
  
  // Heuristic: Normalize estimatedTime to minutes
  // The backend likely returns decimal hours (e.g. 1.5 = 1h 30m) or minutes.
  // We check the ratio of distance to time.
  // If speed (dist/time) > 20, the time unit is likely HOURS (e.g. 100km / 2 = 50km/h).
  // If speed is < 2 (e.g. 100km / 120 = 0.8km/min), the unit is likely MINUTES.
  let rawTime = route.estimatedTime || 0
  let totalDurationMins = rawTime

  if (totalDistance > 0 && rawTime > 0) {
      const ratio = totalDistance / rawTime
      if (ratio > 20) {
          // Assume Hours -> convert to minutes
          totalDurationMins = rawTime * 60
      }
  }

  const hours = Math.floor(totalDurationMins / 60)
  const minutes = Math.round(totalDurationMins % 60)

  drawLabelValue('Total Distance :',`${totalDistance.toFixed(2)} km`,margin + 5, yPosition)
  yPosition += 6

  drawLabelValue(
    'Travel Time :',
    `${hours}h ${minutes}m`,
    margin + 5,
    yPosition
  )
  yPosition += 6
  drawLabelValue(
    'Number of Stops :',
    route.order.length,
    margin + 5,
    yPosition
  )
  yPosition += 15

  // Route Details
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Details', margin, yPosition)
  yPosition += 9

  doc.setFontSize(10)

  // Starting point
  doc.setFont('helvetica', 'bold')
  doc.text(`Start: Your Location`, margin + 5, yPosition)
  yPosition += 6
  drawLabelValue(
    'Coordinates :',
    `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`,
    margin + 10,
    yPosition,
    LABEL_WIDTH_DETAILS
  )
  yPosition += 10

  // Track previous location for distance calculation
  let prevLat: any = userLocation.lat
  let prevLng: any = userLocation.lng

  // Calculate average speed (km/min)
  // Default 40km/h (0.66 km/min) if validation fails
  let avgSpeedKmPerMin = 0.66
  if (route.totalDistance && totalDurationMins > 0) {
      avgSpeedKmPerMin = route.totalDistance / totalDurationMins
  }

  // Route stops
  route.order.forEach((leadId, index) => {
    const lead: any = route.leads.find((l) => l.id === leadId)
    if (!lead) return

    // Check if we need a new page
    if (yPosition > pageHeight - 60) {
      doc.addPage()
      yPosition = margin
    }

    // Calculate leg distance and time
    const legDistance = calculateEuclideanDistance(prevLat, prevLng, lead.lat, lead.lng)
    const legTimeMin = Math.round(legDistance / avgSpeedKmPerMin)
    
    // Update prev location
    prevLat = lead.lat
    prevLng = lead.lng

    doc.setFont('helvetica', 'bold')
    doc.text(`Stop ${index + 1} : ${lead.name || '-'}`, margin + 5, yPosition)
    yPosition += 6

    // Address
    drawLabelValue('Address :', lead.address, margin + 10, yPosition, LABEL_WIDTH_DETAILS)
    yPosition += 6

    // Distance
    drawLabelValue('Distance :', `${legDistance.toFixed(2)} km`, margin + 10, yPosition, LABEL_WIDTH_DETAILS)
    yPosition += 6

    // Travel Time
    const legHrs = Math.floor(legTimeMin / 60)
    const legMinsRes = legTimeMin % 60
    const timeStr = legHrs > 0 ? `${legHrs} hrs ${legMinsRes} mins` : `${legMinsRes} mins`
    
    drawLabelValue('Travel Time :', timeStr, margin + 10, yPosition, LABEL_WIDTH_DETAILS)
    yPosition += 6

    // Appointment Time (Conditional)
    if (lead.type === 'appointment') {
        drawLabelValue(
        'Time :',
        lead.timeAvailability
            ? `${lead.timeAvailability.start} - ${lead.timeAvailability.end}`
            : '-',
        margin + 10,
        yPosition,
        LABEL_WIDTH_DETAILS
        )
        yPosition += 6
    }
    
    drawLabelValue('Status :', lead.status, margin + 10, yPosition, LABEL_WIDTH_DETAILS)
    yPosition += 6

    drawLabelValueWrapped('Address :', lead.address, margin + 10, yPosition, LABEL_WIDTH_DETAILS )
    yPosition += 6

  })

  // Save PDF
  doc.save(`route-plan-${new Date().toISOString().split('T')[0]}.pdf`)
}

/**
 * Export route to Google Maps
 */
export function exportToGoogleMaps(
  route: RoutePlan,
  userLocation: UserLocation,
  _leads: Lead[]
): void {
  // Build waypoints
  const waypoints = route.order
    .map((leadId) => {
      const lead = route.leads.find((l) => l.id === leadId)
      return lead ? `${lead.lat},${lead.lng}` : null
    })
    .filter((wp): wp is string => wp !== null)

  // Build Google Maps URL
  const origin = `${userLocation.lat},${userLocation.lng}`
  const destination = waypoints[waypoints.length - 1] || origin
  const waypointsParam = waypoints.slice(0, -1).join('|')

  let url = `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`

  if (waypointsParam) {
    url += `&waypoints=${encodeURIComponent(waypointsParam)}`
  }

  window.open(url, '_blank')
}

/**
 * Export route to Apple Maps
 */
export function exportToAppleMaps(
  route: RoutePlan,
  userLocation: UserLocation,
  _leads: Lead[]
): void {
  // Build waypoints for Apple Maps
  const waypoints = route.order
    .map((leadId) => {
      const lead = route.leads.find((l) => l.id === leadId)
      return lead ? `${lead.lat},${lead.lng}` : null
    })
    .filter((wp): wp is string => wp !== null)

  // Apple Maps uses a different URL format
  // For multiple waypoints, we'll use the first as destination
  const destination = waypoints[waypoints.length - 1] || `${userLocation.lat},${userLocation.lng}`

  const url = `https://maps.apple.com/?dirflg=d&daddr=${encodeURIComponent(destination)}`

  window.open(url, '_blank')
}

