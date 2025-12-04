import jsPDF from 'jspdf'
import { RoutePlan, UserLocation, Lead } from '../types'

/**
 * Export route to PDF
 */
export async function exportRouteToPDF(
  route: RoutePlan,
  userLocation: UserLocation,
  leads: Lead[]
): Promise<void> {
  const doc = new jsPDF()
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const margin = 20
  let yPosition = margin

  // Title
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Plan', margin, yPosition)
  yPosition += 10

  // Date
  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, margin, yPosition)
  yPosition += 15

  // Route Statistics
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Statistics', margin, yPosition)
  yPosition += 8

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')
  const totalDistance = route.totalDistance || 0
  const estimatedTime = route.estimatedTime || 0
  const hours = Math.floor(estimatedTime)
  const minutes = Math.round((estimatedTime - hours) * 60)

  doc.text(`Total Distance: ${totalDistance.toFixed(2)} km`, margin + 5, yPosition)
  yPosition += 6
  doc.text(`Travel Time: ${hours}h ${minutes}m`, margin + 5, yPosition)
  yPosition += 6
  doc.text(`Number of Stops: ${route.order.length}`, margin + 5, yPosition)
  yPosition += 15

  // Route Details
  doc.setFontSize(14)
  doc.setFont('helvetica', 'bold')
  doc.text('Route Details', margin, yPosition)
  yPosition += 8

  doc.setFontSize(10)
  doc.setFont('helvetica', 'normal')

  // Starting point
  doc.setFont('helvetica', 'bold')
  doc.text(`Start: Your Location`, margin + 5, yPosition)
  yPosition += 6
  doc.text(`Coordinates: ${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}`, margin + 10, yPosition)
  yPosition += 10

  // Route stops
  route.order.forEach((leadId, index) => {
    const lead = route.leads.find((l) => l.id === leadId)
    if (!lead) return

    // Check if we need a new page
    if (yPosition > pageHeight - 40) {
      doc.addPage()
      yPosition = margin
    }

    doc.setFont('helvetica', 'bold')
    doc.text(`Stop ${index + 1}: ${lead.name}`, margin + 5, yPosition)
    yPosition += 6

    doc.setFont('helvetica', 'normal')
    doc.text(`Company: ${lead.company}`, margin + 10, yPosition)
    yPosition += 6
    doc.text(`Address: ${lead.address}`, margin + 10, yPosition)
    yPosition += 6
    doc.text(
      `Time Window: ${lead.timeAvailability.start} - ${lead.timeAvailability.end}`,
      margin + 10,
      yPosition
    )
    yPosition += 6
    doc.text(`Status: ${lead.status}`, margin + 10, yPosition)
    yPosition += 10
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
  leads: Lead[]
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
  leads: Lead[]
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

