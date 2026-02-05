import { useEffect } from 'react';
import { Main } from '@/components/layout/main'
import { PageHeader } from '@/components/ui/page-header'
import { CustomFieldsList } from './components/CustomFieldsList'
import { useTranslation } from 'react-i18next';
import { useCustomFieldsStore } from './store/custom-fields.store';

const index = () => {
    const { t } = useTranslation();
    const { reset } = useCustomFieldsStore();

    useEffect(() => {
        return () => {
            // Reset the store when the user navigates away from this module.
            // We use a small timeout to distinguish between a page reload and SPA navigation.
            // On reload, the JS environment is destroyed and the timeout won't fire or will be irrelevant.
            setTimeout(() => {
                if (!window.location.pathname.includes('/custom-fields')) {
                    reset();
                }
            }, 100);
        };
    }, [reset]);

    return (
        <>
            <PageHeader className='border-b'>
                {t("custom_fields.title")}
            </PageHeader>
            <Main className={`pl-2 pr-2 lg:pl-0 lg:pr-1 h-auto bg-white pt-3`}>
                <CustomFieldsList />
            </Main>
        </>
    )
}

export default index