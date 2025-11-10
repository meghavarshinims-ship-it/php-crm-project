import { createFileRoute } from '@tanstack/react-router'
import PaymentSuccess from '@/features/invoice/payment-succes'

export const Route = createFileRoute('/(auth)/payment-success/')({
  component: PaymentSuccess,
})

