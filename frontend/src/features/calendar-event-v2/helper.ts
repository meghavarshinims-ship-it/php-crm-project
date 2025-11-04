export function getEventColors(colorHex: string) {
  // Remove "#" if present
  const base = colorHex.replace('#', '')

  // Add transparency for background (10%) and border (20%)
  return {
    bg: `#${base}1A`, // 10% opacity background
    border: `#${base}33`, // 20% opacity border
    text: `#${base}`, // main text color
  }
}
