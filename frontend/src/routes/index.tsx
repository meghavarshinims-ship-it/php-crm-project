import { createFileRoute, redirect } from '@tanstack/react-router'

export const Route = createFileRoute('/')({
  beforeLoad: () => {
    // Redirect to sign-in if no identifier is present in the URL
    throw redirect({ to: '/sign-up' })
  },
  component: () => null, // Optionally, you can show a loading spinner here
})