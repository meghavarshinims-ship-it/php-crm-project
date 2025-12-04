import { Command } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useSurveyURL } from '@/hooks/useSurveyURL'
import { useTicketsURL } from '@/hooks/useTicketsURL'
import {
  CalendarIcon,
  DashboardIcon,
  SettingsIcon,
  // OpportunityIcon,
  OpportunityNewIcon,
  // ContactIcon,
  ContactNewIcon,
  MediaStorageIcon,
  // SitesIcon,
  SitesNewsidebarIcon,
  CommunityIcon,
  // HomeSvgIcon,
  UserRoleIcon,
  ManageHomeDesignIcon,
  SurveyLinkIcon,
  TicketIcon,
  // PhoneIcon,
  EmployeeSideBarIcon,
  HomeBuilderIcon,
  BusinessProfileIcon,
  SoftwareIcon,
  WhatsAppBusinessIcon,
  Emailsidebaricon,
  Reportssidebaricon,
  PhonesidebarIcon,
  EmailMarketingsidebaricon,
  Helpicon,
  QMIIcon,
  LeadConversionsidebarIcon,
  SalesmonthreportsidebarIcon,
  AutomationsidebarIcon,
  SequencesidebarIcon,
  LostDealsReportsidebarIcon,
  DollorIcon,
  ProductHubIcon,
  RoutePlannerIcon,
} from '@/components/icons/custom-icons'
import { useDriveStatus } from '@/features/media-storage/hooks/useDriveStatus'
import { STORAGE_PROVIDERS } from '@/features/media-storage/types'
import { type SidebarData } from '../types'

//import { permission } from 'process'

export function getSidebarData(identifier: any): SidebarData {
  const { user, company } = useAuth()

  
  const surveyURL = company?.crm_type ==='admin' ? "" : useSurveyURL()
  const ticketsURL =  company?.crm_type ==='admin' ? "" : useTicketsURL()

  let provider 
  if(company?.crm_type !=='admin') {
  const { data } = useDriveStatus()
    provider = 
    data?.connected && data?.provider === STORAGE_PROVIDERS.GOOGLE_DRIVE
      ? STORAGE_PROVIDERS.GOOGLE_DRIVE.toLowerCase().replace('_', '-')
      : STORAGE_PROVIDERS.FILESENTRY.toLowerCase()
      console.log('@sidebar-provider:', provider)
  } else {
    provider =''
  }

  // ✅ Helper to check permission
  const hasPermission = (perm?: string) => {
    if (!perm) return true // if no permission required
    return user?.permissions?.includes(perm)
  }

  if (user?.is_master_admin || company?.crm_type === 'admin') {
  return {
    user: {
      name: user?.name || 'Admin',
      email: user?.email || '',
      avatar: '/avatars/shadcn.jpg',
    },
    teams: [
      {
        name: 'Arches CRM',
        logo: Command,
        plan: 'Vite + ShadcnUI',
      },
    ],
    navGroups: [
      {
        title: '',
        items: [
          {
            title: 'Client Settings',
            icon: SettingsIcon, // you can replace with a settings or folder icon
            items: [
              {
                title: 'Companies',
                url: `/${identifier}/company`,
                icon: ManageHomeDesignIcon,
                permission: 'company.view',
              },
              {
                title: 'Reseller',
                url: `/${identifier}/reseller`,
                icon: BusinessProfileIcon,
                permission: 'reseller.view',
              },
            ],
          },
          {
            title: 'Billing',
            url: `/${identifier}/billing`,
            icon: DollorIcon,
            permission: 'billing.view',
            badge: 'Beta',
          },
          {
            title: 'Invoice',
            url: `/${identifier}/invoice`,
            icon: SurveyLinkIcon,
            permission: 'invoice.view',
          },
        ],
      },
    ],
  }
}


  const obj: any = {
    user: {
      name: 'satnaing',
      email: 'satnaingdev@gmail.com',
      avatar: '/avatars/shadcn.jpg',
    },
    teams: [
      {
        name: 'Arches CRM',
        logo: Command,
        plan: 'Vite + ShadcnUI',
      },
    ],
    navGroups: [
      {
        title: 'MAIN MENU',
        items: [
          {
            title: 'Dashboard',
            url: `/${identifier}`,
            icon: DashboardIcon,
            permission: 'dashboard.view',
          },
          ...(company?.is_reseller
            ? [
                {
                  title: "Companies",
                  url: `/${identifier}/company`,
                  icon: ManageHomeDesignIcon,
                  permission: "dashboard.view",
                },
              ]
            : []),
           
          {
            title: company?.crm_type === 'homeBuilder' ? 'Buyer' : 'Contact',
            url: `/${identifier}/contacts`,
            icon: ContactNewIcon,
            permission: 'contacts.view',
          },
          {
            title: 'Opportunity',
            url: `/${identifier}/opportunities`,
            icon: OpportunityNewIcon,
            permission: 'opportunities.view',
          },
          {
            title: 'Calendar',
            url: `/${identifier}/calendar-view`,
            icon: CalendarIcon,
            permission: 'calendar.view',
          },
          {
            title: 'Assets',
            url: `/${identifier}/media-storage/${provider}/`,
            icon: MediaStorageIcon,
            permission: 'media_storage.view',
          },
          {
            title: 'Employee',
            url: `/${identifier}/employees`,
            icon: EmployeeSideBarIcon,
            permission: 'employees.view',
          },
          {
            title: 'Survey',
            url: surveyURL || `/${identifier}/coming-soon?page=survey`,
            icon: SurveyLinkIcon,
            permission: 'survey.view',
          },
          {
            title: 'Inbox',
            url: `/${identifier}/email`,
            icon: EmailMarketingsidebaricon,
            permission: 'email.view',
          },
          {
            title: 'Route Planner',
            url: `/${identifier}/route`,
            icon: RoutePlannerIcon,
          },
          {
            title: 'Product Hub',
            url: `/${identifier}/products`,
            icon: ProductHubIcon,
          },
          {
            title: 'Sites',
            url: `/${identifier}/Sites`,
            icon: SitesNewsidebarIcon,
            permission: 'settings.sites.view',
          },
          // {
          //   title: 'Automation',
          //   url: `/${identifier}/sequence`,
          //   icon: SurveyLinkIcon,
          //   permission: 'employees.view',
          // },
          {
            title: 'Automation',
            icon: AutomationsidebarIcon,
            items: [
              {
                title: 'Sequence',
                url: `/${identifier}/sequence`,
                icon: SequencesidebarIcon,
                permission: 'employees.view',
              },
              {
                title: 'Email Templates',
                url: `/${identifier}/email-marketing`,
                icon: Emailsidebaricon,
              },
            ],
          },
          // {
          // title: 'Tickets',
          // url: ticketsURL || `/${identifier}/coming-soon?page=tickets`,
          // icon: TicketIcon,
          // permission: 'tickets.view',
          // },
          {
            title: 'Reports',
            icon: Reportssidebaricon,
            items: [
              {
                title: 'Lead Conversion',
                url: `/${identifier}/lead-conversion-report`,
                icon: LeadConversionsidebarIcon,
                permission: 'settings.business_profile.view',
              },
              {
                title: 'Sales Month Report',
                url: `/${identifier}/sales-month-report`,
                icon: SalesmonthreportsidebarIcon,
                permission: 'settings.business_profile.view',
              },
              {
                title: 'Lost Deals Report',
                url: `/${identifier}/lostDealsReport`,
                icon: LostDealsReportsidebarIcon,
                permission: 'settings.business_profile.view',
              },
              {
                title: 'Contact to Opportunity Conversion Report',
                url: `/${identifier}/opportunity-conversion-report`,
                icon: SalesmonthreportsidebarIcon,
                permission: 'settings.business_profile.view',
              },
            ],
          },
          {
            title: 'Settings',
            icon: SettingsIcon,
            items: [
              // ...(user?.role === 'super_admin' || user?.role?.name === "Super Admin"||
              //   user?.role?.name === 'Super Administrator'
              //   ? [
              //       {
              //         title: 'Company Setup',
              //         url: `/${identifier}/company-profile`,
              //         icon: BusinessProfileIcon,
              //         permission: 'settings.business_profile.view',
              //       },
              //     ]
              //   : []),

              {
                title: 'Company',
                url: `/${identifier}/company-profile`,
                icon: BusinessProfileIcon,
                permission: 'settings.business_profile.view',
              },
              {
                title: 'User Role',
                // url: `/${identifier}/User-Role`,
                url: `/${identifier}/user-role`,
                icon: UserRoleIcon,
                permission: 'settings.user_role.view',
              },
              {
                title: 'Integrations',
                url: `/${identifier}/integrations`,
                icon: SoftwareIcon,
                permission: 'settings.software_integration.view',
              },
              {
                title: 'Phone',
                url: `/${identifier}/phone`,
                icon: PhonesidebarIcon,
              },
              {
                title: 'WhatsApp',
                url: `/${identifier}/whatsapp-setup`,
                icon: WhatsAppBusinessIcon,
                permission: 'settings.whatsapp_setup.view',
              },
              {
                title: 'Default-Template',
                url: `/${identifier}/default-template`,
                icon: Emailsidebaricon,
                permission: 'settings.whatsapp_setup.view',
              },
              {
                title: 'Calendar',
                url: `/${identifier}/calendar`,
                icon: CalendarIcon,
                permission: 'settings.calendar_master.view',
              },
              {
                title: 'Billing',
                url: `/${identifier}/billingAccount`,
                icon: DollorIcon,
                permission: 'settings.calendar_master.view',
              },
            ],
          },
          {
            title: 'Help',
            icon: Helpicon,
            items: [
              {
                title: 'Report a Bug',
                url: ticketsURL || `/${identifier}/coming-soon?page=tickets`,
                icon: TicketIcon,
                permission: 'help.bug_reporting.view',
              },
            ],
          },
        ],
      },
    ],
  }

  // ✅ Add Home Builder menu (if applicable)
  if (company?.crm_type === 'homeBuilder') {
    obj.navGroups?.[0].items?.splice(obj.navGroups?.[0].items?.length - 1, 0, {
      title: 'Home Builders',
      icon: HomeBuilderIcon,
      items: [
        {
          title: 'Community',
          url: `/${identifier}/community`,
          icon: CommunityIcon,
          permission: 'home_builders.community.view',
        },
        {
          title: 'Home Designs',
          url: `/${identifier}/home-designs`,
          icon: ManageHomeDesignIcon,
          permission: 'home_builders.home_designs.view',
        },
        /* {
           title: 'Model Homes',
           url: `/${identifier}/model-homes`,
           icon: HomeSvgIcon,     
           permission: 'home_builders.model_homes.view',      
         },*/
        {
          title: 'QMI Brochure',
          url: `/${identifier}/qmi`,
          icon: QMIIcon, 
          permission: 'home_builders.qmi_brochure.view',
        },
        {
          title: 'Builder Options',
          url: `/${identifier}/builder-options`,
          icon: SettingsIcon,
          permission: 'home_builders.settings.view',
        },
      ],
    })
  }

  type NavItem = {
    title: string
    url?: string
    icon?: any
    permission?: string
    items?: NavItem[]
  }

  const filterByPermission = (items: NavItem[]): NavItem[] => {
    return items
      .map((item) => {
        const filteredChildren = item.items
          ? filterByPermission(item.items)
          : undefined
        const hasChildVisible = filteredChildren && filteredChildren.length > 0
        const canShowSelf = hasPermission(item.permission)

        if (canShowSelf && (!item.items || hasChildVisible)) {
          return { ...item, items: filteredChildren }
        }
        return null
      })
      .filter((item) => item !== null)
  }

  obj.navGroups = obj.navGroups.map((group: any) => ({
    ...group,
    items: filterByPermission(group.items),
  }))

  return obj
}
