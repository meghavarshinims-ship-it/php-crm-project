import { Command } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
//import { useSurveyURL } from '@/hooks/useSurveyURL'
//import { useTicketsURL } from '@/hooks/useTicketsURL'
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
  // ProductHubIcon,
  RoutePlannerIcon,
  CustomFieldsIcon,
  AttendanceIcon,
  ExpenseIcon
} from '@/components/icons/custom-icons'
import { type SidebarData } from '../types'
import { useTranslation } from "react-i18next"
//import { permission } from 'process'

export function getSidebarData(identifier: any): SidebarData {
  const { user, company } = useAuth()
  const { t } = useTranslation();
  
  const surveyURL = company?.crm_type ==='admin' ? "" : company?.survey_url || ""
  const ticketsURL =  company?.crm_type ==='admin' ? "" : company?.tickets_url || ""

  // Get cached provider from localStorage (set when user visits media storage)
  // This prevents API calls on every sidebar render
  const provider = localStorage.getItem('media_storage_provider') || 'none';

  const encrptedEmail = btoa(JSON.stringify({email: user?.email}));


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
            title: t("menu.client_settings"),
            icon: SettingsIcon, // you can replace with a settings or folder icon
            items: [
              {
                title: t("menu.companies"),
                url: `/${identifier}/company`,
                icon: ManageHomeDesignIcon,
                permission: 'company.view',
              },
              {
                title: t("menu.reseller"),
                url: `/${identifier}/reseller`,
                icon: BusinessProfileIcon,
                permission: 'reseller.view',
              },
            ],
          },
          {
            title: t("menu.reseller_billing"),
            url: `/${identifier}/billing`,
            icon: DollorIcon,
            permission: 'billing.view',
            badge: 'Beta',
          },
          {
            title: t("menu.reseller_invoice"),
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
        title: t("dashboard.main_menu"),
        items: [
          {
            title: t("menu.dashboard"),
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
          title: company?.crm_type === 'homeBuilder' ? t("menu.buyer") : t("menu.contact"),         
           url: `/${identifier}/contacts`,
            icon: ContactNewIcon,
            permission: 'contacts.view',
          },
          {
            title: t("menu.opportunity"),
            url: `/${identifier}/opportunities`,
            icon: OpportunityNewIcon,
            permission: 'opportunities.view',
          },
          {
            title: t("menu.calendar"),
            url: `/${identifier}/calendar-view`,
            icon: CalendarIcon,
            permission: 'calendar.view',
          },
          {
            title: t("assets.files"),
            url: `/${identifier}/media-storage/${provider}/home`,
            icon: MediaStorageIcon,
            permission: 'media_storage.view',
          },
           {
            title: t("menu.archestimely"),
            url: `https://demo.archestimely.com/loginCrm?token=${encrptedEmail}`,
            icon: AttendanceIcon,
            permission: 'media_storage.view',
          },
          // {
          //   title: t("menu.service_request"),
          //   url: `/${identifier}/service-request`,
          //   icon: TicketIcon,
          //   permission: 'help.bug_reporting.view',
          // },
          {
            title: t("menu.spendio"),
            url: `https://spendio.hexagon.tools/#/auto-login?token=${user?.spendio_token || ''}&email=${encodeURIComponent(user?.email || '')}&name=${encodeURIComponent(user?.name || '')}`,
            icon: ExpenseIcon,
            permission: 'media_storage.view',
          },
          {
            title: t("menu.employee"),
            url: `/${identifier}/employees`,
            icon: EmployeeSideBarIcon,
            permission: 'employees.view',
          },
          {
            title: t("menu.survey"),
            url: surveyURL || `/${identifier}/coming-soon?page=survey`,
            icon: SurveyLinkIcon,
            permission: 'survey.view',
          },
          {
            title: t("menu.inbox"),
            url: `/${identifier}/email`,
            icon: EmailMarketingsidebaricon,
            permission: 'email.view',
          },
          {
            title: t("menu.route_planner"),
            url: `/${identifier}/route/`,
            icon: RoutePlannerIcon,
            permission: 'route_planner.view',
          },
          // {
          //   title: t("menu.products"),
          //   url: `/${identifier}/products`,
          //   icon: ProductHubIcon,
          //   permission: 'products.view',
          // },
          {
            title: t("menu.sites"),
            url: `https://edificecms.com/`,
            //url: `/${identifier}/Sites`,
            icon: SitesNewsidebarIcon,
            permission: 'sites.view',
          },
          // {
          //   title: t("menu.marketing"),
          //   url: `/${identifier}/marketing`,
          //   icon: SitesNewsidebarIcon,
          //   // permission: 'sites.view',
          // },
          // {
          //   title: 'Automation',
          //   url: `/${identifier}/sequence`,
          //   icon: SurveyLinkIcon,
          //   permission: 'employees.view',
          // },
          {
            title: t("menu.automation"),
            icon: AutomationsidebarIcon,
            items: [
              {
                title: t("menu.sequence"),
                url: `/${identifier}/sequence`,
                icon: SequencesidebarIcon,
                permission: 'automation.sequence.view',
              },
              {
                title: t("menu.emailtemplates"),
                url: `/${identifier}/email-marketing`,
                icon: Emailsidebaricon,
                permission: 'automation.email_templates.view',
              },
              // {
              //   title: t("menu.campaign"),
              //   url: `/${identifier}/Campaign`,
              //   icon: Emailsidebaricon,
              // },
            ],
          },
          // {
          // title: 'Tickets',
          // url: ticketsURL || `/${identifier}/coming-soon?page=tickets`,
          // icon: TicketIcon,
          // permission: 'tickets.view',
          // },
          {
            title: t("menu.reports"),
            icon: Reportssidebaricon,
            items: [
              {
                title: t("menu.leadconversion"),
                url: `/${identifier}/lead-conversion-report`,
                icon: LeadConversionsidebarIcon,
                permission: 'reports.lead_conversion.view',
              },
              {
                title: t("menu.salesmonthreport"),
                url: `/${identifier}/sales-month-report`,
                icon: SalesmonthreportsidebarIcon,
                permission: 'reports.sales_month.view',
              },
              {
                title: t("menu.lostdealsreport"),
                url: `/${identifier}/lostDealsReport`,
                icon: LostDealsReportsidebarIcon,
                permission: 'reports.lost_deals.view',
              },
              {
                title: t("menu.convertionreport"),
                url: `/${identifier}/opportunity-conversion-report`,
                icon: SalesmonthreportsidebarIcon,
                permission: 'reports.opportunity_conversion.view',
              },
              {
                title: t("menu.report_schedule", "Report Schedule"),
                url: `/${identifier}/report-schedules`,
                icon: AutomationsidebarIcon,
                // permission: 'reports.report_schedule.view',
              },
            ],
          },
          {
            title: t("menu.settings"),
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
                title: t("menu.company"),
                url: `/${identifier}/company-profile`,
                icon: BusinessProfileIcon,
                permission: 'settings.business_profile.view',
              },
              {
                title: t("menu.roles&permission"),
                // url: `/${identifier}/User-Role`,
                url: `/${identifier}/user-role`,
                icon: UserRoleIcon,
                permission: 'settings.user_role.view',
              },
              {
                title: t("menu.integration"),
                url: `/${identifier}/integrations`,
                icon: SoftwareIcon,
                permission: 'settings.software_integration.view',
              },
              {
                title: t("menu.phone"),
                url: `/${identifier}/phone`,
                icon: PhonesidebarIcon,
                permission: 'settings.phone.view',
              },
              {
                title: t("menu.whatsapp"),
                url: `/${identifier}/whatsapp-setup`,
                icon: WhatsAppBusinessIcon,
                permission: 'settings.whatsapp_setup.view',
              },
              
              {
                title: t("menu.calendar"),
                url: `/${identifier}/calendar`,
                icon: CalendarIcon,
                permission: 'settings.calendar_master.view',
              },
              {
                title: t("menu.billing"),
                url: `/${identifier}/billingAccount`,
                icon: DollorIcon,
                permission: 'settings.billing.view',
              },
              {
                title: t("menu.customFields"),
                url: `/${identifier}/custom-fields`,
                icon: CustomFieldsIcon,
                permission: 'settings.custom_fields.view',
              },
              {
                title: t("menu.notification_trigger"),
                url: `/${identifier}/notification-triggers`,
                icon: AutomationsidebarIcon,
                // fallback to a generic permission or no permission requirement if wait, the task didn't specify. I'll use settings.notification_trigger.view
                // permission: 'settings.notification_trigger.view',
              }
            ],
          },
          {
            title: t("menu.help"),
            icon: Helpicon,
            items: [
              {
                title: t("menu.bug"),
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

  // if (company?.crm_type === 'homeBuilder') {
  //   obj.navGroups?.[0].items?.splice(obj.navGroups?.[0].items?.length - 4, 0, {
  //     title: t("menu.home_builder"),
  //     icon: HomeBuilderIcon,
  //     url: `/${identifier}/employees/home-builder-login`,
  //   })
  // }

  // ✅ Add Home Builder menu (if applicable)
  if (company?.crm_type === 'homeBuilder') {
    obj.navGroups?.[0].items?.splice(obj.navGroups?.[0].items?.length - 1, 0, {
      title: t("menu.home_builder"),
      icon: HomeBuilderIcon,
      items: [
        {
          title: t("menu.community"),
          url: `/${identifier}/community`,
          icon: CommunityIcon,
          permission: 'home_builders.community.view',
        },
        {
          title: t("menu.home_designs"),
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
          title: t("menu.qni"),
          url: `/${identifier}/qmi`,
          icon: QMIIcon, 
          permission: 'home_builders.qmi_brochure.view',
        },
        {
          title: t("menu.builder_options"),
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
