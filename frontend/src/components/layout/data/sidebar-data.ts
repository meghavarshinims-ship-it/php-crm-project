import { CalendarIcon, Command } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  AddEmployeeIcon,
  // CalendarIcon,
  DashboardIcon,
  // DocumentIcon,
  // EmailManagementIcon,
  // EmployeeListIcon,
  ManageEmployeeIcon,
  ManageHomeDesignIcon,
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
} from '@/components/icons/custom-icons'
import { type SidebarData } from '../types'

export function getSidebarData(identifier: any): SidebarData {
  const { user } = useAuth()
  return {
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
        title: 'General',
        items: [
          {
            title: 'Dashboard',
            url: `/${identifier}/`,
            icon: DashboardIcon,
          },
          // {
          //   title: "Document",
          //   url: `/${identifier}/coming-soon?page=document`,
          //   icon: DocumentIcon,
          // },
          {
            title: 'Calendar',
            url: `/${identifier}/calendar-view`,
            icon: CalendarIcon,
          },
          {
            title: 'Media Storage',
            url: `/${identifier}/media-storage`,
            icon: MediaStorageIcon,
          },
          {
            title: 'Contact',
            url: `/${identifier}/contacts`,
            icon: ContactIcon,
          },
          {
            title: 'Employee',
            url: `/${identifier}/employees`,
            icon: ManageEmployeeIcon,
          },
          {
            title: 'Community',
            url: `/${identifier}/Community-Creations`,
            icon: ManageEmployeeIcon,
          },
          {
            title: 'Home Design',
            url: `/${identifier}/Home-design`,
            icon: ManageEmployeeIcon,
          },
          {
            title: 'Sites',
            url: `/${identifier}/Sites`,
            icon: SitesIcon,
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
          {
            title: 'Opportunity',
            url: `/${identifier}/opportunities`,
            icon: OpportunityIcon,
          },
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
            title: 'Model Homes',
            url: `/${identifier}/model-homes`,
            icon: ManageHomeDesignIcon,
          },
          {
            title: 'QMI Brochure',
            url: `/${identifier}/qmi`,
            icon: ManageHomeDesignIcon,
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
                      icon: AddEmployeeIcon,
                    },
                  ]
                : []),
              {
                title: 'Software Integration',
                url: `/${identifier}/software-integration`,
                icon: AddEmployeeIcon,
              },
              {
                title: 'WhatsApp Business',
                url: `/${identifier}/whatsapp-business`,
                icon: AddEmployeeIcon,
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
}
