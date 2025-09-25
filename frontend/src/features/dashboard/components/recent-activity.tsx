
import { useState, useEffect } from "react";
import { getRecentActivity } from "@/api/Dashboard";
import { toast } from 'sonner'

type ActivityItem = {
  id:number
  title: string;
  module: string | null;
  by:string
  date: string; 
};


export function RecentActivity() {

  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    async function fetchActivities() {
      try {
        const res = await getRecentActivity();
        const formatted: ActivityItem[] = res.map((item: any) => ({
          id: item.id,
          title: item.title ?? "Untitled",
          module: item.module, // can be null
          by: item.by ?? "Unknown",
          date: item.date_time ?? "",
        }));

        setActivities(formatted);
      } catch (error: unknown) {
            if (error instanceof Error) {
              toast.error(`Failed to fetch activities: ${error.message}`);
            } else {
              toast.error("Failed to fetch activities: Unknown error");
            }
      }
    }

    fetchActivities();
  }, []);




  return (
    <div className='space-y-8'>

 {activities?.length === 0 ? (
        <p>No activities found.</p>
      ) : (
<>
{activities.map((activity) => (
<div className='flex items-center gap-4'>
        <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M3.69885 5.21427H10.2504M3.25176 1.5V2.61442M10.6115 1.5V2.61428M12.7782 5.61428L12.7782 11.5C12.7782 13.1569 11.4351 14.5 9.77821 14.5H4.22266C2.5658 14.5 1.22266 13.1569 1.22266 11.5V5.61428C1.22266 3.95743 2.56581 2.61428 4.22266 2.61428H9.77821C11.4351 2.61428 12.7782 3.95743 12.7782 5.61428Z" stroke="#444CE7" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

        <div className='flex flex-1 flex-wrap items-center justify-between'>
          <div className='space-y-1'>
            <p className='text-sm leading-none font-medium text-[16px]'>{activity.title}</p>
            <p className='text-muted-foreground text-[11px] hidden'>
             Sales call booked for Sep 18, 10:00 AM.
            </p>
          </div>
          
        </div>
      </div>

       ))}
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
