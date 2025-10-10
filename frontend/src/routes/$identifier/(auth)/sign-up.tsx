import { createFileRoute,redirect } from '@tanstack/react-router'
import SignUp from '@/features/auth/sign-up'
export const Route = createFileRoute('/$identifier/(auth)/sign-up')({
  beforeLoad: ({}) => {
    throw redirect({ to: `/sign-up` as any })
  },
  component: SignUp,
})
