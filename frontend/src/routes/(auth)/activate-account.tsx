import { createFileRoute } from '@tanstack/react-router'
import ActivateAccount from '@/features/auth/activate-account'

export const Route = createFileRoute('/(auth)/activate-account')({
  component: ActivateAccount,
})
