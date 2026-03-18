import { useEffect, useState } from 'react';
import Clientdetailform from './ClientDetailform';
import ClientAdditionalInfo from './ClientAdditionalInfo';
import ClientActivity from './ClientActivity';
import { X } from 'lucide-react';
import { useParams, useSearch } from '@tanstack/react-router';
import { Main } from '@/components/layout/main';
import { Header } from '@/components/layout/header';
import { ProfileDropdown } from '@/components/profile-dropdown';
import { getContactEditById } from '@/api/contact';
import { useContactStore } from '@/stores/contactStore';
import { FormattedContact, RawContact } from '@/types/contact';
import { transformContactData } from '../components/ContactTable/table';
import { PageHeader } from '@/components/ui/page-header';
import { usePermissionStore } from '@/stores/permissionStore';
import { useTranslation } from "react-i18next";
import { useIsFetching } from '@tanstack/react-query';
import CommonLoader from '@/components/common-table/commonLoader/CommonLoader';
import { useContactDetail } from '@/hooks/queries/useContactQueries';
type TabKey = "call" | "chat" | "email" | "notes" | "opportunity" | "tags" | "document" | "task";

function ClientDetail() {
  // const { id }: any = useSearch({ from: '/$identifier/_authenticated/contacts/clientDetail' })
  const { id }: any = useParams({ from: "/$identifier/_authenticated/contacts/edit/$id" })
  const { identifier } = useParams({ strict: false })

  const contactId = Number(id)
  const isValidContactId = Number.isFinite(contactId)

  const { data: contact } = useContactDetail(contactId);

  const [showActivity, setShowActivity] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>("call");
  const setSelectedRowsState = useContactStore((state) => state.setSelectedRows)
  const { t, i18n } = useTranslation();
  const [profileData, setProfileData] = useState<{ name: string, profileUrl: string }>({
    name: '',
    profileUrl: ''
  });

  const industryType = usePermissionStore((state) => state.industryType)
  const isFetching = useIsFetching();
  const [isContactLoaded, setIsContactLoaded] = useState(false);


  const toggleActivity = () => setShowActivity(!showActivity);

  useEffect(() => {
    if (!isValidContactId) return;

    const fetchContactById = async () => {
      try {
        const response = await getContactEditById(contactId, i18n.language);
        const data: FormattedContact[] = transformContactData([response] as unknown as RawContact[]);
        setSelectedRowsState(data)
      } finally {
        setIsContactLoaded(true)
      }
    }
    fetchContactById()
  }, [contactId, isValidContactId, setSelectedRowsState, i18n.language]);

  const searchParams: any = useSearch({ strict: false });
  const isRedirection = searchParams?.type?.toLowerCase() === 'task' || searchParams?.type?.toLowerCase() === 'appointment';
  const [showInitialLoader, setShowInitialLoader] = useState(isRedirection);

  useEffect(() => {
    if (isRedirection) {
      setShowActivity(true);
    }
  }, [isRedirection]);

  useEffect(() => {
    if (showInitialLoader && isContactLoaded && isFetching === 0) {
      setShowInitialLoader(false);
    }
  }, [isContactLoaded, isFetching, showInitialLoader]);

  const showPageLoader = showInitialLoader;
  // const navigate = useNavigate();

  // useEffect(() => {
  //   if (isContactLoaded && !contact && isFetching === 0) {
  //     const timer = setTimeout(() => {
  //       navigate({ to: `/${identifier}/contacts` });
  //     }, 3000);
  //     return () => clearTimeout(timer);
  //   }
  // }, [contact, isContactLoaded, isFetching, navigate, identifier]);

  if (!isValidContactId) {
    return (
      <>
        <Header fixed>
          <h2 className='text-2xl font-bold tracking-tight'>{t("contact.details.page_title")}</h2>
          <div className='ml-auto flex items-center space-x-4'>
            <ProfileDropdown />
          </div>
        </Header>
        <Main className='pt-0 pb-0 bg-white pl-5'>
          <div className="flex items-center justify-center h-full py-20">
            <p className="text-muted-foreground">{t("contact.details.invalid_contact")}</p>
          </div>
        </Main>
      </>
    );
  }

  return (
    <>
      {showPageLoader && <CommonLoader message={t("contact.details.task_tab.locating_task")} />}
      <Header fixed>
        <h2 className='text-2xl font-bold tracking-tight'>{t("contact.details.page_title")}</h2>
        <div className='ml-auto flex items-center space-x-4'>
          <ProfileDropdown />
        </div>
      </Header>
      <PageHeader className="z-[50] border-b" showBackButton backTo={`/${identifier}/contacts/`}>
        <p className="text-lg font-semibold">{industryType === 'homeBuilder' ? t("common.buyer") : t("common.contact")} {t('common.details')}</p>
      </PageHeader>
      <Main className='pt-0 pb-0 bg-white pl-3 sm:pl-5'>
        <div className="flex flex-col items-center justify-start relative w-full lg:overflow-hidden">
          <div className={`grid grid-cols-1 md:grid-cols-8 lg:grid-cols-12 xl:grid-cols-14 gap-4 pl-0 pr-1 sm:pl-2 sm:pr-2 lg:pl-0 lg:pr-1 sm:p-4 text-sm w-full lg:overflow-hidden ${!contact ? 'lg:h-[calc(100%-45px)]' : 'lg:h-full'}`}>

            <div className="col-span-full flex justify-between items-center mb-0 lg:hidden">
              {/* <AlignJustify /> */}
              <div></div>
              <div className="flex justify-between items-center gap-4 w-full pt-2">
                <div className='pl-0 pr-4 pb-0 block sm:hidden'>
                  <h1 className="text-lg md:text-lg lg:text-xl font-bold">{industryType === 'homeBuilder' ? t("common.buyer") : t("common.contact")} {t('common.details')} </h1>
                </div>
                {/* <img src="/images/ClientInfoIcons/calendar06.svg" alt="calendar" className="cursor-pointer transition-colors" /> */}
                <img src="/images/ClientInfoIcons/clockforward.svg" alt="clock" className="cursor-pointer hover:text-blue-600 transition-colors" onClick={toggleActivity} />
              </div>
            </div>

            {contact && (
              <div className={`col-span-1 md:col-span-8 lg:col-span-6 h-auto overflow-visible lg:overflow-hidden mb-4 lg:mb-0 flex flex-col bg-white rounded-xl ${!contact ? 'col-span-1 md:col-span-8 lg:col-span-12 xl:col-span-14 lg:h-[calc(100%-45px)]' : 'col-span-1 md:col-span-8 lg:col-span-6 xl:col-span-4 lg:h-full'}`}>
                <Clientdetailform contactId={contactId} setActiveTab={setActiveTab} setProfileData={setProfileData} />
              </div>
            )}

            {contact && (
              <div className="col-span-1 md:col-span-8 lg:col-span-6 xl:col-span-6 h-auto lg:h-full overflow-visible lg:overflow-hidden flex flex-col mb-4 lg:mb-0 bg-white rounded-xl">
                <ClientAdditionalInfo contactId={contactId} activeTab={activeTab} setActiveTab={setActiveTab} profileData={profileData} />
              </div>
            )}

            {contact && (
              <div className="hidden lg:flex col-span-3 xl:col-span-4 lg:col-span-12 h-full overflow-hidden flex-col space-y-4 rounded-xl">
                <ClientActivity contactId={contactId} />
              </div>
            )}
          </div>

          {showActivity && (
            <div className="fixed inset-0 bg-black/40 bg-opacity-30 z-50 lg:hidden">
              <div className="absolute inset-4 bg-white rounded-lg shadow-xl flex flex-col">
                <div className="flex justify-end p-4 border-b">
                  <X className="cursor-pointer hover:text-red-600" onClick={toggleActivity} />
                </div>
                <div className="flex-1 overflow-y-auto p-4 h-[calc(100vh-100px)]">
                  <ClientActivity contactId={contactId} />
                </div>
              </div>
            </div>
          )}
        </div>
      </Main>
    </>
  );
}

export default ClientDetail;
