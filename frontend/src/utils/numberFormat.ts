export function formatFloatValue(value?: number | null): string {
  if (value === undefined || value === null) return ''

  const truncated = Math.floor(value * 100) / 100
  let str = truncated.toString()

  if (str.includes('.') && str.endsWith('0')) {
    str = str.replace(/\.?0+$/, '')
  }

  return str
}
