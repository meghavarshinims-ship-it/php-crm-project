import EmailProviderModal from '@/features/compaign'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/$identifier/_authenticated/campaign/')({
  component: RouteComponent,
})

function RouteComponent() {
  return <EmailProviderModal />
}
