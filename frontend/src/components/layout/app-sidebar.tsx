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
import fallbackLogo from '@/assets/Logo_ACRM.png'


interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  business?: any
}

export function AppSidebar({ business, ...props }: AppSidebarProps) {
  const { identifier } = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  const [businessLogo, setBusinessLogo] = useState<any>(fallbackLogo)

  useEffect(() => {
    let ignore = false

    const cachedLogo = localStorage.getItem('businessLogo')
    if (cachedLogo) {
      setBusinessLogo(cachedLogo)
    }

    const fetchBusinessDetails = async () => {
      try {
        const res = await getBusinessLogo()
        if (!ignore && res?.logo) {
          setBusinessLogo(res.logo)
          localStorage.setItem('businessLogo', res.logo)
        } else {
          setBusinessLogo(fallbackLogo) 
          localStorage.removeItem('businessLogo')
        }
      } catch (error) {
        console.error('Failed to fetch business logo', error)
        setBusinessLogo(fallbackLogo)
      }
    }

    if (business?.company?.logo) {
      setBusinessLogo(business.company.logo)
      localStorage.setItem('businessLogo', business.company.logo)
    } else if (!cachedLogo) {
      fetchBusinessDetails()
    }

    return () => {
      ignore = true
    }
  }, [business])

  return (
    <Sidebar collapsible='icon' variant='floating' {...props}>
      <SidebarHeader>
        <div className='items-center justify-center'>
          <Link to={`/${identifier}/` as any}>
            <div className='bg-background flex h-12 w-full items-center justify-center overflow-hidden rounded-md'>
              <div className='bg-background flex h-32 w-full items-center justify-center overflow-hidden rounded-md'>
                <img
                  src={businessLogo}
                  alt=""
                  className="max-w-full object-contain max-h-[50px]"
                />

              </div>
            </div>
          </Link>
        </div>
      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup {...props} />
        ))}
      </SidebarContent>
      <SidebarFooter>{/* <NavUser /> */}</SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}