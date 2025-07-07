import { createFileRoute,redirect} from '@tanstack/react-router'
import SignIn from '@/features/auth/sign-in'
import { isSubdomain } from "@/utils/isSubdomain"
export const Route = createFileRoute('/(auth)/sign-in')({
    beforeLoad: () => {
        if (!isSubdomain()) {
          throw redirect({ to: `/sign-up` as any })
        }
      },
  component: SignIn,
})
