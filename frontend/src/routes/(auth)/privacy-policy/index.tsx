import { createFileRoute } from '@tanstack/react-router'
import PrivacyPolicy from '@/features/privacy-policy'

export const Route = createFileRoute('/(auth)/privacy-policy/')({
  component: PrivacyPolicy,
})
