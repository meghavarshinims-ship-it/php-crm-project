import { createFileRoute,redirect } from '@tanstack/react-router'
import SignIn from '@/features/auth/sign-in'

export const Route = createFileRoute('/$identifier/(auth)/sign-in')({
  component: SignIn,
  beforeLoad: () => {
      // Redirect to sign-in if no identifier is present in the URL
      throw redirect({ to: '/sign-in' })
    },
})
