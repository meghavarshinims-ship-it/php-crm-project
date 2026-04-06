import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { useParams } from '@tanstack/react-router'
import React from 'react'
import AddReportSchedule from './AddReportSchedule'
import { useTranslation } from 'react-i18next'

interface AddEditScheduleProps {
  type?: 'add' | 'edit';
}

function AddEditReportSchedule({ type = 'add' }: AddEditScheduleProps): React.ReactElement {
  const { t } = useTranslation();
  const { identifier } = useParams({ strict: false }) as any

  return (
    <>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/report-schedules`}>
        <p className="text-lg font-semibold">
          {type === 'edit' ? t('common.edit') + ' ' + t('report_schedule.title', 'Report Schedule') : t('report_schedule.add_new', 'Add New Schedule')}
        </p>
      </PageHeader>
      <Main className="px-4 pt-3 bg-white h-full relative">
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
          <h1 className="text-lg md:text-lg lg:text-xl font-bold">
            {type === 'edit' ? t('common.edit') + ' ' + t('report_schedule.title', 'Report Schedule') : t('report_schedule.add_new', 'Add New Schedule')} 
          </h1>
        </div>
        <AddReportSchedule type={type} />
      </Main>
    </>
  )
}

export default AddEditReportSchedule
