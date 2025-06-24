// utils/isSubdomain.ts
export function isSubdomain() {
  const host = window.location.host // e.g. tenant1.example.com

  // Ignore localhost (with or without port)
  if (host.startsWith('localhost')) {
    return false
  }

  // Ignore archescrm.local
  if (host === 'archescrm.local') {
    return false
  }
  
  const parts = host.split('.')
  return parts[0] !== 'crm'

}