import { createFileRoute,redirect } from '@tanstack/react-router'
import SignUp from '@/features/auth/sign-up'
import { isSubdomain } from "@/utils/isSubdomain"
export const Route = createFileRoute('/$identifier/(auth)/sign-up')({
  beforeLoad: ({params}) => {
    const { identifier } = params
    if (isSubdomain()) {
      throw redirect({ to: `/${identifier}/sign-in` as any })
    }
  },
  component: SignUp,
})
