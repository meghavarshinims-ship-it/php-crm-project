import { createFileRoute } from '@tanstack/react-router'
import UnauthorisedError from '@/features/errors/unauthorized-error'

export const Route = createFileRoute('/$identifier/(errors)/401')({
  component: UnauthorisedError,
})
