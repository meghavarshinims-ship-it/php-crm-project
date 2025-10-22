//import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import fallbackLogo from '@/assets/Logo_ACRM.svg'
import { getBusinessLogo } from '@/api/businessProfile'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar'
import { NavGroup } from '@/components/layout/nav-group'
import { getSidebarData } from './data/sidebar-data'

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  business?: any
}

export const useGetLogo = () => {
  const { identifier } = useParams({ strict: false })

  return useQuery({
    queryKey: ['businessLogo', identifier], // ✅ cache per business
    queryFn: async () => {
      const res = await getBusinessLogo()
      return res?.logo || fallbackLogo
    },
    staleTime: 60 * 1000, // ✅ 1 minute: prevents re-fetch
    gcTime: 5 * 60 * 1000, // optional: keep cache 5 mins
    refetchOnWindowFocus: false, // ✅ no auto refresh
    refetchOnMount: false, // ✅ skip re-fetch if cache exists
  })
}

export function AppSidebar({ business, ...props }: AppSidebarProps) {
  const { identifier } = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  const { data: businessLogo } = useGetLogo()
  const { state } = useSidebar()
  // const [businessLogo, setBusinessLogo] = useState<any>(fallbackLogo)

  // useEffect(() => {
  //   getBusinessLogo().then((res) => {
  //     if (res?.logo) {
  //       setBusinessLogo(res.logo)
  //     } else {
  //       setBusinessLogo(fallbackLogo)
  //     }
  //   })
  // })
  // useEffect(() => {
  //   let ignore = false
  //   const cachedLogo = localStorage.getItem(identifier + '_' + 'businessLogo')
  //   if (cachedLogo) {
  //     setBusinessLogo(cachedLogo)
  //   }
  //   const fetchBusinessDetails = async () => {
  //     try {
  //       const res = await getBusinessLogo()
  //       if (!ignore && res?.logo) {
  //         setBusinessLogo(res.logo)
  //         localStorage.setItem(identifier + '_' + 'businessLogo', res.logo)
  //       } else {
  //         setBusinessLogo(fallbackLogo)
  //         localStorage.removeItem(identifier + '_' + 'businessLogo')
  //       }
  //     } catch (error) {
  //       console.error('Failed to fetch business logo', error)
  //       setBusinessLogo(fallbackLogo)
  //     }
  //   }
  //   if (business?.company?.logo) {
  //     setBusinessLogo(business.company.logo)
  //     localStorage.setItem('businessLogo', business.company.logo)
  //   } else if (!cachedLogo) {
  //     fetchBusinessDetails()
  //   }
  //   return () => {
  //     ignore = true
  //   }
  // }, [business])
  return (
    <Sidebar collapsible='icon' variant='floating' {...props}>
      <SidebarHeader>
        <div className='items-center justify-center'>
          <Link to={`/${identifier}/` as any}>
            <div className='bg-background flex h-12 w-full items-center justify-center overflow-hidden rounded-md'>
              <div className='bg-background flex h-32 w-full items-center justify-center overflow-hidden rounded-md'>
                <img
                  src={
                    state === "collapsed"
                      ? businessLogo ?? "/images/logo-img-small.svg"
                      : businessLogo ?? "/images/logo-img.svg"
                  }
                  alt="Business Logo"
                  className={`h-auto w-auto object-contain mx-auto ${state === "collapsed" ? "max-h-[40px] max-w-[40px]" : "max-h-[60px] max-w-[180px]"
                    }`}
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
