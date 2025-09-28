import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { NavGroup } from '@/components/layout/nav-group'
//import { NavUser } from '@/components/layout/nav-user'
//import { TeamSwitcher } from '@/components/layout/team-switcher'
import { getSidebarData } from './data/sidebar-data'
import { Link, useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { getBusinessLogo } from '@/api/businessProfile'
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar'

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  business?: any;
}

export function AppSidebar({ business, ...props }: AppSidebarProps) {

  const { identifier } = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  const [businessLogo, setBusinessLogo] = useState<any>("")
  useEffect(() => {
    let ignore = false;


    const fetchBusinessDetails = async () => {
      const res = await getBusinessLogo();
      if (!ignore) {
        setBusinessLogo(res?.logo);
      }
    };

    if (!businessLogo) {
      fetchBusinessDetails();
    }

    if (business?.company?.logo) {
      setBusinessLogo(business?.company?.logo)
    }

    return () => {
      ignore = true;
    };
  }, [businessLogo, business]);
  return (
    <Sidebar collapsible='icon' variant='floating' {...props}>
      <SidebarHeader>
        {/* <TeamSwitcher teams={sidebarData.teams} /> */}
        <div className="flex items-center justify-center px-3 py-2">
          <Link to={`/${identifier}/` as any}>
            {/* <img
              src={businessLogo}
              alt="Company Logo"
              className="w-full max-w-[120px] h-auto object-contain rounded-md"
            /> */}
            <Avatar className="w-full max-w-[120px] h-auto rounded-md">
              <AvatarImage src={businessLogo} alt="Company Logo" className="object-contain" />
              <AvatarFallback className="text-sm font-medium bg-muted text-muted-foreground">
                CL
              </AvatarFallback>
            </Avatar>
          </Link>
        </div>

      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>
        {/* <NavUser /> */}
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
