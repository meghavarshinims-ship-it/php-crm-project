import Index from '@/features/opportunities/add'
import { AddPipeline } from '@/features/opportunities/add/addPipeline'
import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'


export const Route = createFileRoute(
  '/$identifier/_authenticated/opportunities/add/pipeline',
)({
  component: RouteComponent,
})

function RouteComponent() {
  const { t } = useTranslation();
  return (
    <Index component={<AddPipeline />} title={t("common.add_pipeline")} />
  )
}
