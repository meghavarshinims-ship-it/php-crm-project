import { Command } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  // AddEmployeeIcon,
  CalendarIcon,
  DashboardIcon,
  // DocumentIcon,
  // EmailManagementIcon,
  // EmployeeListIcon,
  // ManageEmployeeIcon,
  //ManageHomeDesignIcon,
  // ManageLotIcon,
  // ManageSubDivisionIcon,
  // ReportsIcon,
  SettingsIcon,
  OpportunityIcon,
  // EmailMarketingIcon,
  ContactIcon,
  // ContactDetailsIcon,
  // SiteIcon,
  MediaStorageIcon,
  SitesIcon,
  CommunityIcon,
  HomeSvgIcon,
  // UserSettingIcon,
  UserRoleIcon,
  ManageHomeDesignIcon,
  SurveyLinkIcon,
  EmployeeSideBarIcon,
  HomeBuilderIcon,
  BusinessProfileIcon,
  SoftwareIcon,
  WhatsAppBusinessIcon
  // AddEmployeeIcon,
  // EmployeeListIcon,
} from '@/components/icons/custom-icons'
import { type SidebarData } from '../types'
import { useSurveyURL } from '@/hooks/useSurveyURL'
import { usePermissionStore } from '@/stores/permissionStore'

export function getSidebarData(identifier: any): SidebarData {
  const { user } = useAuth()
  const surveyURL = useSurveyURL()
  const permissions = usePermissionStore((state) => state.industryType)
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
        title: '',
        items: [
          {
            title: 'Dashboard',
            url: `/${identifier}/`,
            icon: DashboardIcon,
          },
          {
            title: 'Contact',
            url: `/${identifier}/contacts`,
            icon: ContactIcon,
          },
          {
            title: 'Opportunity',
            url: `/${identifier}/opportunities`,
            icon: OpportunityIcon,
          },
          {
            title: 'Calendar',
            url: `/${identifier}/calendar-view`,
            icon: CalendarIcon,
          },
          // {
          //   title: "Document",
          //   url: `/${identifier}/coming-soon?page=document`,
          //   icon: DocumentIcon,
          // },
          {
            title: 'Media Storage',
            url: `/${identifier}/media-storage`,
            icon: MediaStorageIcon,
          },
          {
            title: 'Employee',
            url: `/${identifier}/employees`,
            icon: EmployeeSideBarIcon,
          },
          {
            title: 'Sites',
            url: `/${identifier}/Sites`,
            icon: SitesIcon,
          },
          {
            title: 'Survey',
            url: surveyURL || `/${identifier}/coming-soon?page=survey`,
            icon: SurveyLinkIcon,
          },
          // {
          //   title: "Employee",
          //   icon: ManageEmployeeIcon,
          //   items: [
          //     {
          //       title: "Add Employee",
          //       url: `/${identifier}/employees/add`,
          //       icon: AddEmployeeIcon,
          //     },
          //     {
          //       title: "Employee List",
          //       url: `/${identifier}/employees`,
          //       icon: EmployeeListIcon,
          //     },
          //   ],
          // },
          // {
          //   title: "Client Details",
          //   url: `/${identifier}/coming-soon?page=manage_sub_division`,
          //   icon: ContactDetailsIcon,
          // },
          // {
          //   title: "Sub Division",
          //   url: `/${identifier}/coming-soon?page=manage_sub_division`,
          //   icon: ManageSubDivisionIcon,
          // },
          // {
          //   title: "Lot",
          //   url: `/${identifier}/coming-soon?page=manage_lot`,
          //   icon: ManageLotIcon,
          // },

          {
            title: 'User Role',
            url: `/${identifier}/User-Role`,
            icon: UserRoleIcon,
          },
          // {
          //   title: "Reports",
          //   url: `/${identifier}/coming-soon?page=reports`,
          //   icon: ReportsIcon,
          // },
          // {
          //   title: "Sites",
          //   url: `/${identifier}/coming-soon?page=sites`,
          //   icon: SiteIcon,
          // },
          // {
          //   title: "Email Marketing",
          //   url: `/${identifier}/coming-soon?page=email_marketing`,
          //   icon: EmailMarketingIcon,
          // },
          // {
          //   title: "Email Management",
          //   url: `/${identifier}/coming-soon?page=email_management`,
          //   icon: EmailManagementIcon,
          // },
          //  {
          //   title: 'Home Builders',
          //   icon: HomeBuilderIcon,
          //   items: [

          //       {
          //         title: 'Community',
          //         url: `/${identifier}/community`,
          //         icon: CommunityIcon,
          //       },
          //       {
          //         title: 'Home Designs',
          //         url: `/${identifier}/home-designs`,
          //         icon: ManageHomeDesignIcon,
          //       },
          //        {
          //         title: 'Model Homes',
          //         url: `/${identifier}/model-homes`,
          //         icon: HomeSvgIcon,
          //       },
          //       {
          //         title: 'QMI Brochure',
          //         url: `/${identifier}/qmi`,
          //         icon: ManageHomeDesignIcon,
          //       },
          //   ],
          // },
          {
            title: 'Settings',
            icon: SettingsIcon,
            items: [
              ...(user?.role === 'super_admin' ||
                user?.role?.name === 'Super Administrator'
                ? [
                  {
                    title: 'Business Profile',
                    url: `/${identifier}/business-profile`,
                    icon: BusinessProfileIcon,
                  },
                ]
                : []),
              {
                title: 'Software Integration',
                url: `/${identifier}/software-integration`,
                icon: SoftwareIcon,
              },
              {
                title: 'WhatsApp Business',
                url: `/${identifier}/whatsapp-business`,
                icon: WhatsAppBusinessIcon,
              },
              {
                title: 'Calendar Master',
                url: `/${identifier}/calendar`,
                icon: CalendarIcon,
              },
            ],
          },
        ],
      },
    ],
  }
  if (permissions === "homeBuilder") {
    obj.navGroups.push({
      title: "Home Builders",
      icon: HomeBuilderIcon,
      items: [
        {
          title: "Community",
          url: `/${identifier}/community`,
          icon: CommunityIcon,
        },
        {
          title: "Home Designs",
          url: `/${identifier}/home-designs`,
          icon: ManageHomeDesignIcon,
        },
        {
          title: "Model Homes",
          url: `/${identifier}/model-homes`,
          icon: HomeSvgIcon,
        },
        {
          title: "QMI Brochure",
          url: `/${identifier}/qmi`,
          icon: ManageHomeDesignIcon,
        },
      ],
    })
  }

  return obj
}
