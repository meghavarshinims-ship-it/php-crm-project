import { Command} from 'lucide-react'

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


export const sidebarData: SidebarData = {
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
          url: "/",
          icon: DashboardIcon,
        },
        {
          title: "Document",
          url: "/coming-soon?page=document",
          icon: DocumentIcon,
        },
        {
          title: "Calendar",
          url: "/coming-soon?page=calendar",
          icon: CalendarIcon,
        },
        {
          title: "Contact",
          url: "/coming-soon?page=contact",
          icon: ContactIcon,
        },
        {
          title: "Manage Employee",
          icon: ManageEmployeeIcon,
          items: [
            {
              title: "Add Employee",
              url: "/coming-soon?page=add_employee",
              icon: AddEmployeeIcon,
            },
            {
              title: "Employee List",
              url: "/coming-soon?page=employee_list",
              icon: EmployeeListIcon,
            },
          ],
        },
        {
          title: "Manage Sub Division",
          url: "/coming-soon?page=manage_sub_division",
          icon: ManageSubDivisionIcon,
        },
        {
          title: "Manage Lot",
          url: "/coming-soon?page=manage_lot",
          icon: ManageLotIcon,
        },
        {
          title: "Manage Home Design",
          url: "/coming-soon?page=manage_home_design",
          icon: ManageHomeDesignIcon,
        },
        {
          title: "Manage Model Homes",
          url: "/coming-soon?page=manage_model_homes",
          icon: ManageModelHomesIcon,
        },
        {
          title: "Manage Role",
          url: "/coming-soon?page=manage_role",
          icon: ManageRoleIcon,
        },
        {
          title: "Settings",
          url: "/coming-soon?page=settings",
          icon: SettingsIcon,
        },
        {
          title: "Reports",
          url: "/coming-soon?page=reports",
          icon: ReportsIcon,
        },
        {
          title: "Email Management",
          url: "/coming-soon?page=email_management",
          icon: EmailManagementIcon,
        },
      ],
    },

  ],
}
