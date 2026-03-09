import { toast } from '@/lib/toast-utils'
import { useNavigate } from '@tanstack/react-router'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  LogOut,
  ChevronDown,
  Headset,
  Mail,
  CalendarDays
} from 'lucide-react'
import { useAuth } from '@/context/AuthContext'
import { useParams } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { getEmployeeProfile } from '@/api/profile'
import { useIsMobile } from '@/hooks/use-mobile'
import { useTranslation } from 'react-i18next'
import { getLoginEmployee } from '@/api/profile'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'

export function ProfileDropdown() {
  const { identifier } = useParams({ strict: false })
  const { user, logout, company } = useAuth()
  const { t } = useTranslation()
  const isReseller = !!(company?.is_reseller || company?.reseller_id)



  // const { role } = user as any
  const navigate = useNavigate()

  const handleLogout = async () => {
    try {
      await logout()

      // Navigate to sign-in page
      navigate({ to: `/sign-in` })
      useOpportunitiesStore.getState().setSelectedPipeline(null);
    } catch (error) {
      console.error('Logout error:', error)
      toast.error('Logout failed', {
        description: 'There was an error signing you out. Please try again.',
        duration: 3000,
      })
    }
  }

  // If user is null, don't render the dropdown
  if (!user) {
    return null
  }

  const handleProfile = async () => {

    try {
      navigate({ to: `/${identifier}/my-profile` })

    } catch (error) {
      console.error('Profile error:', error)
    }
  }
  if (!user) {
    return null
  }

  const [profile, setProfile] = useState<any | null>(() => {
    const stored = localStorage.getItem("profile_picture");
    if (stored && stored !== 'undefined' && stored !== 'null') {
      return stored;
    }
    return null;
  });
  const ismobile = useIsMobile();
  const [companyName, setCompanyName] = useState<string | null>(() => {
    if (isReseller) {
      return company?.name ?? null;
    }
    const stored = localStorage.getItem("user_display_name");
    if (stored && stored !== 'undefined' && stored !== 'null') {
      return stored;
    }
    return null;
  });

  // const fetchFavicon = async () => {
  //   try {
  //     // localStorage.removeItem('favicon'); // Clear previous favicon
  //     const res = await getFaviconLogo();
  //     const arrayBuffer = res;
  //     console.log("array buffer----->>", arrayBuffer);
  //     const blob = new Blob([arrayBuffer], { type: 'image/png' });
  //     console.log('Favicon blob:', blob);
  //     const reader = new FileReader();
  //     reader.onloadend = () => {
  //       const base64data = reader.result as string;
  //       localStorage.setItem('favicon', base64data);
  //       console.log('Favicon stored in localStorage:', base64data);
  //       // Apply favicon immediately
  //       let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  //       if (!link) {
  //         link = document.createElement('link');
  //         link.rel = 'icon';
  //         document.head.appendChild(link);
  //       }
  //       link.href = base64data;
  //     };
  //     reader.readAsDataURL(blob);
  //   } catch (err) {
  //     console.error('Failed to fetch favicon:', err);
  //   }
  // };
  // const fetchFavicon = async () => {
  //   try {
  //     const res = await getFaviconLogo(); // This should return ArrayBuffer or Blob data
  //     const blob = new Blob([res], { type: "image/png" });
  //     const reader = new FileReader();
  //     // reader.onloadend = () => {
  //     //   const base64data = reader.result as string;
  //     //   console.log("bs64=========>", base64data);

  //     //   // Apply favicon immediately (no localStorage)
  //     //   let link = document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  //     //   if (!link) {
  //     //     link = document.createElement("link");
  //     //     link.rel = "icon";
  //     //     document.head.appendChild(link);
  //     //   }
  //     //   link.href = base64data;
  //     // };
  //     reader.readAsDataURL(blob);
  //   } catch (err) {
  //     console.error("Failed to fetch favicon:", err);
  //   }
  // };
  // useEffect(() => {
  //   getEmployeeProfile().then((data) => {
  //     setProfile(data.profile_picture)
  //   })
  //   fetchFavicon();
  // })
  // useEffect(() => {
  //   getEmployeeProfile().then((data) => {
  //     console.log("dataaaaa===========>",data);

  //     setProfile(data.profile_picture)
  //   })  
  // })

  useEffect(() => {
    if (isReseller) {
      // For reseller we display company details; skip employee fetch
      setProfile(null);
      return;
    }
    // Load from API if not found in state (which is init from localStorage)
    if (!profile && company?.crm_type !== 'admin') {
      getEmployeeProfile().then((data) => {
        // Handle cases where data might be the URL string or an object
        const pic = data?.profile_picture || (typeof data === 'string' ? data : null);

        if (pic) {
          setProfile(pic);
          localStorage.setItem("profile_picture", pic);
        }
      }).catch(console.error);
    }

    const handleProfileChange = () => {
      const updatedPic = localStorage.getItem("profile_picture");
      setProfile(updatedPic);
    };

    window.addEventListener("profile-updated", handleProfileChange);

    return () => {
      window.removeEventListener("profile-updated", handleProfileChange);
    };
  }, [profile, company?.crm_type, isReseller]);


  useEffect(() => {
    // If the user changes (e.g. re-login with different account), ensure we don't show stale data
    if (isReseller) {
      setCompanyName(company?.name ?? null);
      return;
    }

    const storedName = localStorage.getItem("user_display_name");
    const storedProfile = localStorage.getItem("profile_picture");

    console.log('ProfileDropdown: user changed', { id: user?.id, storedName, companyName });

    setCompanyName(storedName ?? null);
    setProfile(storedProfile ?? null);
  }, [user?.id, isReseller, company?.name]);

  useEffect(() => {
    console.log('ProfileDropdown: Name Effect Running. Current companyName:', companyName);
    if (isReseller) {
      setCompanyName(company?.name ?? null);
      if (company?.name) {
        localStorage.setItem("user_display_name", company.name);
      }
      return;
    }

    if (!companyName && company?.crm_type !== 'admin') {
      console.log('ProfileDropdown: fetching employee profile for name');
      getLoginEmployee()
        .then((data) => {
          console.log('ProfileDropdown: FULL API DATA', data);
          // User requested to use 'first_name' from employee profile
          const name = data?.first_name || data?.username || '';
          console.log('ProfileDropdown: extracted name', name);

          setCompanyName(name);
          localStorage.setItem("user_display_name", name);
        })
        .catch((error) => {
          console.error('ProfileDropdown: fetch error', error);
        });
    }

  }, [companyName, user?.id, isReseller, company?.name]);

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant='ghost' className='flex items-center gap-2 px-0 py-2 h-auto has-[>svg]:px-0 lg:has-[>svg]:px-3'>
          <Avatar className="h-8 w-8">
            <AvatarImage src={profile} alt={companyName || t('common.user', 'User')} />
            <AvatarFallback>
              {companyName ? companyName.charAt(0).toUpperCase() : (company?.name ? company.name.charAt(0).toUpperCase() : 'U')}
            </AvatarFallback>
          </Avatar>
          {!ismobile && (
            <span className="text-sm font-medium capitalize">{companyName}</span>
          )}
          <ChevronDown className="h-4 w-4 opacity-100" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-60' align='end' forceMount>
        <DropdownMenuLabel className='font-normal'>
          <div className='flex flex-col space-y-1'>
            <p className='text-sm leading-none font-medium capitalize'>{companyName}</p>
            <p className='text-muted-foreground text-xs leading-none'>
              {user.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuGroup>
          {/* Commented out menu items */}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          onClick={handleProfile}
          className="text-dark-600 focus:text-dark-600 focus:bg-gray-100 cursor-pointer"
        >
          {t('common.my_profile')}
        </DropdownMenuItem>
        <DropdownMenuSeparator className='hidden' />
        <DropdownMenuItem className='hidden'>
          <div className=''>
            <div className='text-[14px] text-black font-semibold'>
              Subscription
            </div>
            <div className='flex gap-2 items-center pt-1'>
              <div className='text-[12px] text-muted-foreground'>
                Free Trail <span className='trail_plan'>(15 days left)</span>
              </div>
              <div>
                <span className='w-1.5 h-1.5 bg-gray-400 rounded-full block'></span>
              </div>
              <div>
                <Button variant='link' className='text-[12px] px-0 py-0 hover:no-underline h-auto'>Upgrade</Button>
              </div>
            </div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuSeparator className='hidden' />
        <DropdownMenuItem className='hidden'>
          <div className=''>
            <div className='text-[14px] text-black font-semibold'>
              Need Help?
            </div>
            <div className='flex flex-col gap-2 items-start pt-2'>
              <a href="tel:+1801-259-4800" target='_blank' className='text-[12px] flex gap-1'>
                <Headset className="w-5 h-5 text-muted-foreground" />
                Talk to us
              </a>
              <a href="mailto:sales@hexagonitsolutions.com" target='_blank' className='text-[12px] flex gap-1'>
                <Mail className="w-5 h-5 text-muted-foreground" />
                sales@hexagonitsolutions.com
              </a>
              <a href="https://archescrm.com/#c176252785961643285" target='_blank' className='text-[12px] flex gap-1'>
                <CalendarDays className="w-5 h-5 text-muted-foreground" />
                Book a demo
              </a>
            </div>
          </div>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onClick={handleLogout}
          className="text-red-600 focus:text-red-600 focus:bg-red-50 cursor-pointer"
        >
          <LogOut />
          {t('common.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}