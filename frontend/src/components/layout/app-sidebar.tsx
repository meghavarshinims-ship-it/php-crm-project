import { useEffect, useState } from 'react'
import { Link, useParams } from '@tanstack/react-router'
import { getBusinessLogo } from '@/api/businessProfile'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
} from '@/components/ui/sidebar'
import { NavGroup } from '@/components/layout/nav-group'
import { getSidebarData } from './data/sidebar-data'

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  business?: any
}

export function AppSidebar({ business, ...props }: AppSidebarProps) {
  const { identifier } = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  const [businessLogo, setBusinessLogo] = useState<any>('')

  useEffect(() => {
    let ignore = false

    const fetchBusinessDetails = async () => {
      const res = await getBusinessLogo()
      if (!ignore) {
        setBusinessLogo(res?.logo)
      }
    }

    if (!businessLogo) {
      fetchBusinessDetails()
    }

    if (business?.company?.logo) {
      setBusinessLogo(business?.company?.logo)
    }

    return () => {
      ignore = true
    }
  }, [businessLogo, business])

  return (
    <Sidebar collapsible='icon' variant='floating' {...props}>
      <SidebarHeader>
        <div className='items-center justify-center'>
          <Link to={`/${identifier}/` as any}>
            <div className='bg-background flex h-12 w-full items-center justify-center overflow-hidden rounded-md'>
              <div className='bg-background flex h-32 w-full items-center justify-center overflow-hidden rounded-md'>
                <img
                  src={businessLogo}
                  alt='Company Logo'
                  className='h-full w-full object-cover'
                />
              </div>
            </div>
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup key={props.title} {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>{/* <NavUser /> */}</SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}