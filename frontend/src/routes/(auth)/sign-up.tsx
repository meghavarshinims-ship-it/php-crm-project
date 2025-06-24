import { createFileRoute,redirect } from '@tanstack/react-router'
import SignUp from '@/features/auth/sign-up'
import { isSubdomain } from "@/utils/isSubdomain"
export const Route = createFileRoute('/(auth)/sign-up')({
  beforeLoad: () => {
    if (isSubdomain()) {
      throw redirect({ to: '/sign-in' })
    }
  },
  component: SignUp,
})
