import Index from '@/features/opportunities/edit'
import EditPipeline from '@/features/opportunities/edit/editPipeline'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/edit/pipeline',
)({
  component: RouteComponent,
})

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <Index component={<EditPipeline refreshData={() => {}} />} title={t('common.edit_pipeline')} />
  )
}
