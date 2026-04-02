import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { useParams } from '@tanstack/react-router'
import React from 'react'
import AddNotificationTrigger from './AddNotificationTrigger'
import { useTranslation } from 'react-i18next'

interface AddEditTriggerProps {
  type?: 'add' | 'edit';
}

function AddEditNotificationTrigger({ type = 'add' }: AddEditTriggerProps): React.ReactElement {
  const { t } = useTranslation();
  const { identifier } = useParams({ strict: false })

  return (
    <>
      <PageHeader className='border-b' showBackButton backTo={`/${identifier}/notification-triggers`}>
        <p className="text-lg font-semibold">
          {type === 'edit' ? t('notification_trigger.edit_trigger') : t('notification_trigger.add_trigger')}
        </p>
      </PageHeader>
      <Main className="px-4 pt-3 bg-white h-full">
        <div className='pl-2 pr-4 pb-2 block sm:hidden'>
            <h1 className="text-lg md:text-lg lg:text-xl font-bold">{type === 'edit' ? t('notification_trigger.edit_trigger') : t('notification_trigger.add_trigger')} </h1>
        </div>
        <AddNotificationTrigger type={type} />
      </Main>
    </>
  )
}

export default AddEditNotificationTrigger
