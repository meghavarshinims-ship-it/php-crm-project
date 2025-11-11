import DefaultEmailTemplatesList from '@/features/Default-template/DefaultEmailTemplatesList'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/$identifier/_authenticated/Default-template/',
)({
  component: DefaultEmailTemplatesList,
})