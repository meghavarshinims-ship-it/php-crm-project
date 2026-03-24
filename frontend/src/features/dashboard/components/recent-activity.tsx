import { useState, useEffect } from "react";
import { getRecentActivity } from "@/api/Dashboard";
import { toast } from '@/lib/toast-utils'
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState";
import showEmptyIconActivities from "@/assets/dashboard_emptyactivitites.svg"
import { useTranslation } from "react-i18next";

type ActivityItem = {
  id: number
  title: string
  model: string
};


export function RecentActivity() {

  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const { i18n } = useTranslation();

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const res = await getRecentActivity(i18n.language);
        const formatted: ActivityItem[] = res.map((item: any) => ({
          id: item.id,
          title: item.title ?? "",
          model: item.model,
        }));

        setActivities(formatted);
      } catch (error: unknown) {
        if (error instanceof Error) {
          toast.error(`Failed to fetch activities: ${error.message}`, { duration: 3000 });
        } else {
          toast.error("Failed to fetch activities: Unknown error", { duration: 3000 });
        }
      }
    }

    fetchActivities();
    const reload = () => {
      fetchActivities();
    };
    window.addEventListener("languageChanged", reload);
    return () => window.removeEventListener("languageChanged", reload);
  }, [i18n.language]);



  return (
    <div className={`flex flex-col ${activities?.length === 0 ? 'h-full' : ''}`}>

      {activities?.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <EmptyCardState
            imageSrc={showEmptyIconActivities}
            title="No activities found"
          />
        </div>
      ) : (
        <>
          {activities.filter(a => a.title !== '').map((activity, index) => {


            const getIcon = (model: string) => {
              switch (model) {
                case "Contact":
                  return (
                    // 
                    // <svg width="16" height="16" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                    //   <path d="M8.58979 4.15818C9.40221 4.29434 10.1402 4.67806 10.7294 5.26602C11.3185 5.85397 11.6999 6.59046 11.8395 7.40122M8.71384 1.5C10.1588 1.74447 11.4767 2.42835 12.5248 3.4712C13.5729 4.51714 14.255 5.8323 14.5 7.27434M13.3713 13.0115C13.3713 13.0115 12.5868 13.7821 12.3945 14.008C12.0813 14.3422 11.7123 14.5 11.2286 14.5C11.1821 14.5 11.1325 14.5 11.086 14.4969C10.165 14.4381 9.30918 14.0791 8.6673 13.7728C6.91223 12.9249 5.37111 11.7211 4.09047 10.1955C3.03308 8.92371 2.32609 7.7478 1.85786 6.48524C1.56949 5.71471 1.46406 5.11438 1.51057 4.54808C1.54158 4.18603 1.68112 3.88586 1.93849 3.62902L2.99587 2.57379C3.14781 2.43144 3.30906 2.35408 3.4672 2.35408C3.66255 2.35408 3.82069 2.47167 3.91992 2.5707C3.92302 2.57379 3.92612 2.57689 3.92922 2.57998C4.11837 2.75637 4.29822 2.93894 4.48737 3.1339C4.5835 3.23292 4.68273 3.33194 4.78195 3.43406L5.62848 4.27886C5.95717 4.60688 5.95717 4.91014 5.62848 5.23816C5.53856 5.3279 5.45173 5.41764 5.36181 5.50428C5.10134 5.77041 5.30595 5.56621 5.03618 5.80758C5.02998 5.81377 5.02378 5.81687 5.02068 5.82306C4.754 6.08918 4.80362 6.34912 4.85943 6.52551C4.86253 6.53479 4.86564 6.54408 4.86874 6.55336C5.0889 7.08561 5.39898 7.58692 5.87031 8.18416L5.87341 8.18726C6.72924 9.23939 7.63158 10.0594 8.62695 10.6876C8.75409 10.7681 8.88432 10.8331 9.00835 10.8949C9.11998 10.9506 9.22541 11.0033 9.31534 11.059C9.32774 11.0651 9.34014 11.0744 9.35255 11.0806C9.45798 11.1332 9.5572 11.158 9.65953 11.158C9.9169 11.158 10.0781 10.9971 10.1309 10.9445L10.7387 10.3379C10.8441 10.2327 11.0115 10.1058 11.2069 10.1058C11.3991 10.1058 11.5573 10.2265 11.6534 10.3317C11.6565 10.3348 11.6565 10.3348 11.6596 10.3379L13.3682 12.043C13.6876 12.3586 13.3713 13.0115 13.3713 13.0115Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    // </svg>

                    // NEW
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 15 15" fill="none">
                      <path d="M7.74018 3.30857C8.5526 3.44473 9.2906 3.82845 9.87976 4.41641C10.4689 5.00436 10.8503 5.74085 10.9899 6.55161M7.86423 0.650391C9.30922 0.894856 10.6271 1.57874 11.6752 2.62159C12.7232 3.66753 13.4054 4.98269 13.6504 6.42473M12.5217 12.1619C12.5217 12.1619 11.7372 12.9325 11.5449 13.1584C11.2317 13.4926 10.8627 13.6504 10.379 13.6504C10.3325 13.6504 10.2829 13.6504 10.2363 13.6473C9.3154 13.5885 8.45957 13.2295 7.81769 12.9232C6.06262 12.0753 4.5215 10.8715 3.24086 9.34594C2.18347 8.0741 1.47648 6.89819 1.00825 5.63563C0.719877 4.8651 0.614448 4.26477 0.660961 3.69847C0.691969 3.33642 0.831507 3.03625 1.08888 2.77941L2.14626 1.72418C2.2982 1.58183 2.45945 1.50447 2.61759 1.50447C2.81294 1.50447 2.97108 1.62206 3.07031 1.72109C3.07341 1.72418 3.07651 1.72728 3.07961 1.73037C3.26876 1.90676 3.44861 2.08933 3.63776 2.28429C3.73389 2.38331 3.83312 2.48233 3.93234 2.58445L4.77887 3.42925C5.10756 3.75727 5.10756 4.06053 4.77887 4.38855C4.68895 4.47829 4.60212 4.56803 4.5122 4.65467C4.25173 4.9208 4.45634 4.7166 4.18657 4.95798C4.18037 4.96416 4.17417 4.96726 4.17107 4.97345C3.9044 5.23957 3.95401 5.49951 4.00982 5.6759C4.01292 5.68518 4.01603 5.69447 4.01913 5.70375C4.23929 6.236 4.54937 6.73731 5.0207 7.33455L5.0238 7.33765C5.87963 8.38978 6.78197 9.20982 7.77734 9.838C7.90448 9.91846 8.03471 9.98345 8.15874 10.0453C8.27037 10.101 8.3758 10.1536 8.46573 10.2093C8.47813 10.2155 8.49053 10.2248 8.50294 10.231C8.60837 10.2836 8.70759 10.3084 8.80992 10.3084C9.06729 10.3084 9.22853 10.1475 9.28125 10.0948L9.88905 9.48829C9.99448 9.38307 10.1619 9.2562 10.3573 9.2562C10.5495 9.2562 10.7077 9.37688 10.8038 9.4821C10.8069 9.48519 10.8069 9.48519 10.81 9.48829L12.5186 11.1934C12.8379 11.509 12.5217 12.1619 12.5217 12.1619Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>

                  );
                case "Opportunity":
                  return (
                    <svg width="18" height="10" viewBox="0 0 18 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M1 9L5.48 4.69231L9.32 8.38461L17 1M17 1H11.24M17 1V6.53846" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>

                  );
                case "MessageLog":
                  return (
                    <svg width="18" height="14" viewBox="0 0 18 14" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M16.5002 6.54918L8.50016 1.25L8.50016 4.25C1.5 5.75 1.5 12.75 1.5 12.75C1.5 12.75 4.5 8.75 8.50016 9.25L8.50016 12.35L16.5002 6.54918Z" stroke="#444CE7" stroke-width="1.3" stroke-linejoin="round" />
                    </svg>

                  );
                case "EmailLog":
                  return (
                    // OLD
                    // <svg width="15" height="11" viewBox="0 0 15 11" fill="none" xmlns="http://www.w3.org/2000/svg">
                    //   <path d="M2.21875 2.125L7.03752 5.20445C7.31575 5.38226 7.68425 5.38226 7.96248 5.20445L12.7813 2.125M2.625 10H12.375C13.2725 10 14 9.32843 14 8.5V2.5C14 1.67157 13.2725 1 12.375 1H2.625C1.72754 1 1 1.67157 1 2.5V8.5C1 9.32843 1.72754 10 2.625 10Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    // </svg>

                    // NEW
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="11" viewBox="0 0 15 11" fill="none">
                      <path d="M1.86914 1.77539L6.68791 4.85484C6.96614 5.03265 7.33464 5.03265 7.61287 4.85484L12.4316 1.77539M2.27539 9.65039H12.0254C12.9229 9.65039 13.6504 8.97882 13.6504 8.15039V2.15039C13.6504 1.32196 12.9229 0.650391 12.0254 0.650391H2.27539C1.37793 0.650391 0.650391 1.32196 0.650391 2.15039V8.15039C0.650391 8.97882 1.37793 9.65039 2.27539 9.65039Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>

                  );
                default:
                  return (
                    // OLD
                    // <svg width="18" height="10" viewBox="0 0 18 10" fill="none" xmlns="http://www.w3.org/2000/svg">
                    //   <path d="M1 9L5.48 4.69231L9.32 8.38461L17 1M17 1H11.24M17 1V6.53846" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    // </svg>

                    // NEW
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="10" viewBox="0 0 18 10" fill="none">
                      <path d="M0.650391 8.65039L5.13039 4.3427L8.97039 8.03501L16.6504 0.650391M16.6504 0.650391H10.8904M16.6504 0.650391V6.18885" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round" />
                    </svg>

                  )
              }
            };


            return (


              <div key={`${activity.id}-${index}`}>
                {activity.title != '' ? (
                  <>
                    <div className='flex items-start gap-4 mb-4'>
                      <div className="col-span-2 pt-1">
                        {getIcon(activity?.model)}
                      </div>
                      <div className="col-span-10">
                        <div className='flex flex-1 flex-wrap items-start justify-between'>
                          <div className="space-y-1">
                            <p className='text-[13px] md:text-[14px] 2xl:text-[15px] font-medium leading-snug'>{activity.title.split('\n')[0]}</p>
                            {activity.title.includes('\n') && (
                              <p className='text-muted-foreground text-[11px]'>
                                {activity.title.split('\n').slice(1).join('\n')}
                              </p>
                            )}
                          </div>

                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div></div>
                )}
              </div>
            )
          })}
        </>
      )}




      {/*   <div className='flex items-center gap-4'>
        <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M3.69885 5.21427H10.2504M3.25176 1.5V2.61442M10.6115 1.5V2.61428M12.7782 5.61428L12.7782 11.5C12.7782 13.1569 11.4351 14.5 9.77821 14.5H4.22266C2.5658 14.5 1.22266 13.1569 1.22266 11.5V5.61428C1.22266 3.95743 2.56581 2.61428 4.22266 2.61428H9.77821C11.4351 2.61428 12.7782 3.95743 12.7782 5.61428Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>Meeting Scheduled with Acme Corp...</p>
            <p className='text-muted-foreground text-[11px]'>
             Sales call booked for Sep 18, 10:00 AM.
            </p>
          </div>
          
        </div>
      </div>
      <div className='flex items-center gap-4'>
        <svg width="18" height="14" viewBox="0 0 18 14" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M16.5002 6.54918L8.50016 1.25L8.50016 4.25C1.5 5.75 1.5 12.75 1.5 12.75C1.5 12.75 4.5 8.75 8.50016 9.25L8.50016 12.35L16.5002 6.54918Z" stroke="#444CE7" stroke-width="1.3" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>Proposal Sent to Bright Solutions...</p>
            <p className='text-muted-foreground text-[11px]'>
             $25K proposal shared by Sarah Johnson.
            </p>
          </div>
         
        </div>
      </div>
      <div className='flex items-center gap-4'>
       <svg width="15" height="11" viewBox="0 0 15 11" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M2.21875 2.125L7.03752 5.20445C7.31575 5.38226 7.68425 5.38226 7.96248 5.20445L12.7813 2.125M2.625 10H12.375C13.2725 10 14 9.32843 14 8.5V2.5C14 1.67157 13.2725 1 12.375 1H2.625C1.72754 1 1 1.67157 1 2.5V8.5C1 9.32843 1.72754 10 2.625 10Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>Lead Assigned: John Doe...</p>
            <p className='text-muted-foreground text-[11px]'>
             New inbound lead from website form, assigned to Priya.
            </p>
          </div>
         
        </div>
      </div>

      <div className='flex items-center gap-4'>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M2 14L6.48 9.69231L10.32 13.3846L18 6M18 6H12.24M18 6V11.5385" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>Deal Closed – Won</p>
            <p className='text-muted-foreground text-[11px]'>David closed $18K deal with TechVision Ltd.</p>
          </div>
         
        </div>
      </div>

      <div className='flex items-center gap-4'>
       <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M10.5898 6.15818C11.4022 6.29434 12.1402 6.67806 12.7294 7.26602C13.3185 7.85397 13.6999 8.59046 13.8395 9.40122M10.7138 3.5C12.1588 3.74447 13.4767 4.42835 14.5248 5.4712C15.5729 6.51714 16.255 7.8323 16.5 9.27434M15.3713 15.0115C15.3713 15.0115 14.5868 15.7821 14.3945 16.008C14.0813 16.3422 13.7123 16.5 13.2286 16.5C13.1821 16.5 13.1325 16.5 13.086 16.4969C12.165 16.4381 11.3092 16.0791 10.6673 15.7728C8.91223 14.9249 7.37111 13.7211 6.09047 12.1955C5.03308 10.9237 4.32609 9.7478 3.85786 8.48524C3.56949 7.71471 3.46406 7.11438 3.51057 6.54808C3.54158 6.18603 3.68112 5.88586 3.93849 5.62902L4.99587 4.57379C5.14781 4.43144 5.30906 4.35408 5.4672 4.35408C5.66255 4.35408 5.82069 4.47167 5.91992 4.5707C5.92302 4.57379 5.92612 4.57689 5.92922 4.57998C6.11837 4.75637 6.29822 4.93894 6.48737 5.1339C6.5835 5.23292 6.68273 5.33194 6.78195 5.43406L7.62848 6.27886C7.95717 6.60688 7.95717 6.91014 7.62848 7.23816C7.53856 7.3279 7.45173 7.41764 7.36181 7.50428C7.10134 7.77041 7.30595 7.56621 7.03618 7.80758C7.02998 7.81377 7.02378 7.81687 7.02068 7.82306C6.754 8.08918 6.80362 8.34912 6.85943 8.52551C6.86253 8.53479 6.86564 8.54408 6.86874 8.55336C7.0889 9.08561 7.39898 9.58692 7.87031 10.1842L7.87341 10.1873C8.72924 11.2394 9.63158 12.0594 10.627 12.6876C10.7541 12.7681 10.8843 12.8331 11.0084 12.8949C11.12 12.9506 11.2254 13.0033 11.3153 13.059C11.3277 13.0651 11.3401 13.0744 11.3525 13.0806C11.458 13.1332 11.5572 13.158 11.6595 13.158C11.9169 13.158 12.0781 12.9971 12.1309 12.9445L12.7387 12.3379C12.8441 12.2327 13.0115 12.1058 13.2069 12.1058C13.3991 12.1058 13.5573 12.2265 13.6534 12.3317C13.6565 12.3348 13.6565 12.3348 13.6596 12.3379L15.3682 14.043C15.6876 14.3586 15.3713 15.0115 15.3713 15.0115Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>Customer Support Case Resolved</p>
            <p className='text-muted-foreground text-[11px]'>
              Ticket #3482 closed by Ahmed – “Payment integration issue.”
            </p>
          </div>
          
        </div>
      </div>*/}



    </div>
  )
}
