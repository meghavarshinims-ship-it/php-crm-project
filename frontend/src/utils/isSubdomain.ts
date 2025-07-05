// utils/isSubdomain.ts
export function isSubdomain() {
  // const host = window.location.host // e.g. tenant1.example.com

  // // Ignore localhost (with or without port)
  // if (host.startsWith('localhost')) {
  //   return false
  // }

  // // Ignore archescrm.local
  // if (host === 'archescrm.local') {
  //   return false
  // }
  
  // const parts = host.split('.')
  // return parts[0] !== 'crm'

  const path = window.location.pathname
  const segments = path.split('/').filter(Boolean)
  // Returns true if the first segment (identifier) exists and is not a reserved route
  const reserved = ['sign-in', 'sign-up', 'forgot-password', 'reset-password']
  
  return !!segments[0] && !reserved.includes(segments[0])

}