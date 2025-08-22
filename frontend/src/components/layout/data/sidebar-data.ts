// import { Command, Users2 } from 'lucide-react'
import { Command } from 'lucide-react'

import { type SidebarData } from '../types'
import {
  AddEmployeeIcon,
  CalendarIcon,
  ContactIcon,
  DashboardIcon,
  DocumentIcon,
  EmailManagementIcon,
  EmployeeListIcon,
  ManageEmployeeIcon,
  ManageHomeDesignIcon,
  ManageLotIcon,
  ManageModelHomesIcon,
  ManageRoleIcon,
  ManageSubDivisionIcon,
  ReportsIcon,
  SettingsIcon,
} from '@/components/icons/custom-icons'


export function getSidebarData(identifier: any): SidebarData {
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
      }
    ],
    navGroups: [
      {
        title: 'General',
        items: [
          {
            title: "Dashboard",
            url: `/${identifier}/`,
            icon: DashboardIcon,
          },
          {
            title: "Document",
            url: `/${identifier}/coming-soon?page=document`,
            icon: DocumentIcon,
          },
          {
            title: "Calendar",
            url: `/${identifier}/coming-soon?page=calendar`,
            icon: CalendarIcon,
          },
          {
            title: "Contact",
            url: `/${identifier}/contacts`,
            icon: ContactIcon,
          },
          // {
          //   title: "Opportunities",
          //   url: `/${identifier}/opportunities`,
          //   icon: Users2,
          // },
          {
            title: "Manage Employee",
            icon: ManageEmployeeIcon,
            items: [
              {
                title: "Add Employee",
                url: `/${identifier}/employees/add`,
                icon: AddEmployeeIcon,
              },
              {
                title: "Employee List",
                url: `/${identifier}/employees`,
                icon: EmployeeListIcon,
              },
            ],
          },
          {
            title: "Manage Sub Division",
            url: `/${identifier}/coming-soon?page=manage_sub_division`,
            icon: ManageSubDivisionIcon,
          },
          {
            title: "Manage Lot",
            url: `/${identifier}/coming-soon?page=manage_lot`,
            icon: ManageLotIcon,
          },
          {
            title: "Manage Home Design",
            url: `/${identifier}/coming-soon?page=manage_home_design`,
            icon: ManageHomeDesignIcon,
          },
          {
            title: "Manage Model Homes",
            url: `/${identifier}/coming-soon?page=manage_model_homes`,
            icon: ManageModelHomesIcon,
          },
          {
            title: "Manage Role",
            url: `/${identifier}/coming-soon?page=manage_role`,
            icon: ManageRoleIcon,
          },
          {
            title: "Settings",
            url: `/${identifier}/coming-soon?page=settings`,
            icon: SettingsIcon,
          },
          {
            title: "Reports",
            url: `/${identifier}/coming-soon?page=reports`,
            icon: ReportsIcon,
          },
          {
            title: "Email Management",
            url: `/${identifier}/coming-soon?page=email_management`,
            icon: EmailManagementIcon,
          },
        ],
      },
    ],
  }
}