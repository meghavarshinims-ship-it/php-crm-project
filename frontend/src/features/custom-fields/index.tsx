import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { CustomFieldsList } from './components/CustomFieldsList'
import { useTranslation } from 'react-i18next';

const index = () => {
    const { t } = useTranslation();
    return (
        <>
            <PageHeader>
                {t("custom_fields.title")}
                <p className="text-gray-500 text-xs mt-1">
                    {t("custom_fields.description")}
                </p>
            </PageHeader>
            <Main className={`pl-2 pr-2 lg:pl-0 lg:pr-1 h-auto bg-white pt-0`}>
                <CustomFieldsList />
            </Main>
        </>
    )
}

export default index