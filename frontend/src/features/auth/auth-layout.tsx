import { useEffect, useState } from 'react';
import { useRouter } from '@tanstack/react-router';
import SiteLogo from '/images/logo-img.png';
// import GoBuildSiteLogo from '/images/goBuildIcon.png';
// import adamselectricIcon from '/images/adamselectricIcon.jpg';
import { useSubdomain } from '@/hooks/useSubdomain';
import { getDomainLogoBySubdomain } from '@/api/Dashboard';

interface Props {
  children: React.ReactNode;
}

export default function AuthLayout({ children }: Props) {
  const router = useRouter();
  const [company, setCompany] = useState<any>(null);
  const pathname = router.state.location.pathname;
  const isSignup = pathname === '/sign-up';
  const subdomain = useSubdomain();

  useEffect(() => {
    const link: any = document.querySelector("link[rel~='icon']");
    const fetchData = async () => {
      try {
        const data = await getDomainLogoBySubdomain(subdomain || '');
        //console.log(data)
        if (data?.logo) {
          setCompany(data);
        } else {
          setCompany({ logo: SiteLogo });
        }
        if (data?.fav_icon) {
          link.href = data.fav_icon;
        }
        if (data?.company_name) {
          document.title = data?.company_name;
        } else {
          document.title = "Arches CRM";
          //link.href = SiteLogo;
          link.href = '/images/logo-favicon.png';
        }
      } catch (error) {
        //console.log(error)
        document.title = "Arches CRM";
        link.href = SiteLogo;
        setCompany({ logo: SiteLogo });
      }
    };
    fetchData();
  }, [subdomain]);


  return (
    <div className="flex flex-col [@media(min-width:1250px)]:flex-row w-full min-h-screen bg-white">
      <div className={`flex w-full flex-col px-6 py-6 sm:px-8 sm:py-8 [@media(min-width:1250px)]:w-[40%] [@media(min-width:1250px)]:h-screen ${isSignup ? 'overflow-y-auto scrollbar-hide' : ''}`}>
        {company?.logo && <img src={company?.logo} alt="Logo" className="w-[150px] sm:w-[200px] mb-6" />}
        {children}
      </div>
      <div
        className={`hidden 
          [@media(min-width:1250px)]:block 
          [@media(min-width:1250px)]:w-[60%] 
          bg-no-repeat bg-cover
          ${isSignup
            ? '[@media(min-width:1250px)]:h-screen [@media(min-width:1400px)]:h-screen'
            : '[@media(min-width:1250px)]:h-screen'
          }`}
        style={{ backgroundImage: "url('/images/login-img.png')" }}
      ></div>
      <div className="block [@media(min-width:1250px)]:hidden w-full h-full flex-shrink-0">
        <img
          src="/images/login-img.png"
          alt="Banner"
          className="w-full h-full object-cover"
        />
      </div>
    </div>
  );
}
