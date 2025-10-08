import { Command } from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import {
  CalendarIcon,
  DashboardIcon,
  SettingsIcon,
  OpportunityIcon,
  ContactIcon,
  MediaStorageIcon,
  SitesIcon,
  CommunityIcon,
  HomeSvgIcon,
  UserRoleIcon,
  ManageHomeDesignIcon,
  SurveyLinkIcon,
  EmployeeSideBarIcon,
  HomeBuilderIcon,
  BusinessProfileIcon,
  SoftwareIcon,
  WhatsAppBusinessIcon,
  Emailsidebaricon

} from '@/components/icons/custom-icons'
import { type SidebarData } from '../types'
import { useSurveyURL } from '@/hooks/useSurveyURL'

export function getSidebarData(identifier: any): SidebarData {
  const { user,company } = useAuth()
  const surveyURL = useSurveyURL()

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
            url: `/${identifier}`,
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
            title: 'Survey',
            url: surveyURL || `/${identifier}/coming-soon?page=survey`,
            icon: SurveyLinkIcon,
          },
          {
            title: 'Email',
            url: `/${identifier}/email`,
            icon: Emailsidebaricon,
          },

        
          {
            title: 'Settings',
            icon: SettingsIcon,
            items: [
              ...(user?.role === 'super_admin' || user?.role?.name === "Super Admin"||
                user?.role?.name === 'Super Administrator'
                ? [
                  {
                    title: 'Company Setup',
                    url: `/${identifier}/company-profile`,
                    icon: BusinessProfileIcon,
                  },
                ]
                : []),
              {
                title: 'User Role',
                url: `/${identifier}/User-Role`,
                icon: UserRoleIcon,
              },
              {
                title: 'Integrations',
                url: `/${identifier}/integrations`,
                icon: SoftwareIcon,
              },
              {
                title: 'Sites',
                url: `/${identifier}/Sites`,
                icon: SitesIcon,
              },
              {
                title: 'WhatsApp Setup',
                url: `/${identifier}/whatsapp-setup`,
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
  if (company?.crm_type === "homeBuilder") {
    obj.navGroups?.[0].items?.splice(obj.navGroups?.[0].items?.length - 1, 0,{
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
