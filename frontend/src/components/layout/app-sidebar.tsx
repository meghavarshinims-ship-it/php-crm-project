//import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from '@tanstack/react-router'
import fallbackLogo from '/images/logo-img.png'
import { useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Sidebar,
  SidebarContent,
  // SidebarFooter,
  SidebarHeader,
  SidebarRail,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar'
import { NavGroup } from '@/components/layout/nav-group'
import { getSidebarData } from './data/sidebar-data'
// import { ProfileDropdown } from '../profile-dropdown';
import { setFavicon } from '@/utils/setFavicon';
import { useSubdomain } from '@/hooks/useSubdomain';
// import GoBuildSiteLogo from '/images/goBuildIcon.png';
import GoBuildFavIcon from '/images/goBuildFav.png';
// import { getSubdomainIcons } from '@/features/auth/auth-layout';
import { getBusinessLogo } from '@/api/businessProfile';
import { getDomainLogoBySubdomain } from '@/api/Dashboard';
import { useAuth } from '@/context/AuthContext';

interface AppSidebarProps extends React.ComponentProps<typeof Sidebar> {
  business?: any
}

export const useGetLogo = () => {
  
  const { identifier }: any = useParams({ strict: false })

  return useQuery({
    queryKey: ['businessLogo', identifier], // ✅ cache per business
    queryFn: async () => {
      // const res = await getBusinessLogo()
      const CompanyLogo = localStorage.getItem('companyLogo')
      return CompanyLogo || fallbackLogo
    },
    staleTime: 60 * 1000, // ✅ 1 minute: prevents re-fetch
    gcTime: 5 * 60 * 1000, // optional: keep cache 5 mins
    refetchOnWindowFocus: false, // ✅ no auto refresh
    refetchOnMount: false, // ✅ skip re-fetch if cache exists
  })
}

export default function BusinessLogo({
  businessLogo,
  state,
}: {
  businessLogo?: string;
  state: "collapsed" | "expanded";
}) {
  
  const [isImageLoaded, setIsImageLoaded] = useState(false);
  const [hasError, setHasError] = useState(false);
  const subdomain = useSubdomain();

  const sizeClass =
    state === "collapsed"
      ? "max-h-[40px]"
      : "max-h-[60px] max-w-full w-[130px]";

  // 🔄 Reset state when new image URL is received
  useEffect(() => {
    if (businessLogo) {
      setIsImageLoaded(false);
      setHasError(false);
      setFavicon(subdomain === 'gobuild' ? GoBuildFavIcon : businessLogo);
    }
  }, [businessLogo]);

  const showSkeleton = !isImageLoaded && !hasError;

  return (
    <div className="relative flex justify-center items-center">
      {/* 🟡 Show Skeleton while image is loading */}
      {showSkeleton && (
        <Skeleton
          className={`${state === "collapsed" ? "h-10 w-10" : "h-[60px] w-[150px]"} rounded-md`}
        />
      )}

      {/* 🖼️ Show actual logo once loaded */}
      {!hasError && businessLogo && (
        <img
          src={businessLogo}
          alt="Business Logo"
          className={`object-contain mx-auto transition-opacity duration-300 ${sizeClass} ${isImageLoaded ? "opacity-100" : "opacity-0 absolute"
            }`}
          onLoad={() => setIsImageLoaded(true)}
          onError={() => setHasError(true)}
        />
      )}

      {/* ❌ Show fallback only if failed */}
      {hasError && (
        <img
          src="/images/logo-img.png"
          alt="Fallback Logo"
          className={`object-contain mx-auto ${sizeClass}`}
        />
      )}
    </div>
  );
}



export function AppSidebar({ business, ...props }: AppSidebarProps) {
  const { identifier }: any = useParams({ strict: false })
  const sidebarData = getSidebarData(identifier)
  const { state } = useSidebar()
  const subdomain = useSubdomain();
  const [businessLogo, setBusinessLogo] = useState<any>('');

  const { company } = useAuth()

  useEffect(() => {

    const fetchBusinessLogo = async () => {
        if (company?.crm_type == "admin") {
      setBusinessLogo(fallbackLogo);
      return;
    }


      try {
        const res = await getBusinessLogo();
        if (res?.logo) {
          setBusinessLogo(res.logo);
        //  console.log(res.favicon)
          setFavicon(res.favicon);
        } else {
          try {
            const company = await getDomainLogoBySubdomain(subdomain || '');
            setBusinessLogo(company?.logo || fallbackLogo);
          } catch (error) {
            console.error("Failed to fetch company domain logo:", error);
            setBusinessLogo(fallbackLogo);
          }
        }
      } catch (error) {
        console.error("Failed to fetch business logo:", error);
        setBusinessLogo(fallbackLogo);
      }
      if(fallbackLogo ==''){
         setBusinessLogo(fallbackLogo);
      }
       
    };

    fetchBusinessLogo();
  }, []);


  return (
    <Sidebar collapsible='icon' variant='floating' {...props} className='w-[200px]'>
      <SidebarHeader>
        <div className='flex items-center justify-between gap-1'>
          <Link to={`/${identifier}/` as any} className=''>
            <div className=' flex h-12 w-full items-center justify-center overflow-hidden'>
              <div className='bg-background flex w-full items-center justify-between overflow-hidden mr-2 ml-1'>
                {(state === 'collapsed' && subdomain === 'gobuild') ? <BusinessLogo businessLogo={GoBuildFavIcon} state={state} /> : <BusinessLogo businessLogo={businessLogo} state={state} />}
              </div>
            </div>
          </Link>
          {state === 'expanded' && <SidebarTrigger variant='outline' className='scale-125 sm:scale-100' />}
        </div>
      </SidebarHeader>
      <SidebarContent>
        {sidebarData.navGroups.map((props) => (
          <NavGroup {...props} />
        ))}
      </SidebarContent>
      {/* <SidebarFooter>
        {state === 'expanded' && <ProfileDropdown />}
      </SidebarFooter> */}
      <SidebarRail />
    </Sidebar>
  )
}
