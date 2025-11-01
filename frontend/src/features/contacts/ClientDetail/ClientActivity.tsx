import { useEffect, useMemo, useState } from 'react'
import GMeet from '@/assets/GMeet.svg'
import zoomIcon from "@/assets/zoomIcon.svg"
import teamsIcon from "@/assets/teamsIcon.svg"
import addIcon from '@/assets/addAppointmentIcon.svg'
import calendar from '@/assets/appointmentCalendar.svg'
import locationIcon from '@/assets/appointmentLocation.svg'
import selectCalendar from '@/assets/appointmentSelectCalendar.svg'
// import propertyHistoryIcon from '@/assets/propertyHistoryIcon.svg'
import timerIcon from '@/assets/timer.svg'
import { getAppointments, getRecentActivities } from '@/api/contact'
import { useContactStore } from '@/stores/contactStore'
// import { usePermissionStore } from '@/stores/permissionStore'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { BookAppointmentDialog } from '@/features/calendar/manage-calendar/add-appointment-dialog'

export function identifyMeetingPlatform(url: string): any {
  if (!url) return "Unknown";

  try {
    const { hostname } = new URL(url.toLowerCase());

    // Platform matchers
    const patterns: Record<string, RegExp> = {
      "Zoom": /zoom\.us$/,
      "Google Meet": /meet\.google\.com$/,
      "Microsoft Teams": /teams\.microsoft\.com$/,
      "Webex": /webex\.com$/,
      "BlueJeans": /bluejeans\.com$/,
      "GoTo Meeting": /gotomeet\.me|gotomeeting\.com$/,
      "RingCentral": /ringcentral\.com$/,
      "Slack": /slack\.com$/,
      "Discord": /discord\.gg|discord\.com$/,
      "Skype": /join\.skype\.com$/,
      "Jitsi Meet": /meet\.jit\.si$/,
      "Whereby": /whereby\.com$/,
      "Facebook Rooms": /facebook\.com$/,
      "WhatsApp": /whatsapp\.com$/,
      "Telegram": /t\.me$/,
      "BigBlueButton": /bigbluebutton\.org$/,
      "Livestorm": /livestorm\.co$/,
      "Demio": /demio\.com$/,
    };

    for (const [platform, regex] of Object.entries(patterns)) {
      if (regex.test(hostname)) {
        switch (platform) {
          case "Zoom":
            return zoomIcon
          case "Google Meet":
            return GMeet
          case "Microsoft Teams":
            return teamsIcon
        }
      }
    }
  } catch {
    return "Invalid URL";
  }
}

// const propertyData = [
  // {
  //   price: '$350,000',
  //   title: 'Sunset Villa',
  //   image:
  //     'https://images.unsplash.com/photo-1570129477492-45c003edd2be?w=600&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8Mnx8aG91c2V8ZW58MHx8MHx8fDA%3D',
  // },
  // {
  //   price: '$420,000',
  //   title: 'Maplewood Cottage',
  //   image:
  //     'https://images.unsplash.com/photo-1572120360610-d971b9d7767c?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8M3x8aG91c2V8ZW58MHx8MHx8fDA%3D',
  // },
  // {
  //   price: '$275,000',
  //   title: 'Oakridge Apartment',
  //   image:
  //     'https://images.unsplash.com/photo-1583608205776-bfd35f0d9f83?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTR8fGhvdXNlfGVufDB8fDB8fHww',
  // },
  // {
  //   price: '$600,000',
  //   title: 'Hilltop Mansion',
  //   image:
  //     'https://plus.unsplash.com/premium_photo-1661915661139-5b6a4e4a6fcc?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8NXx8aG91c2V8ZW58MHx8MHx8fDA%3D',
  // },
  // {
  //   price: '$310,000',
  //   title: 'Gardenview Townhouse',
  //   image:
  //     'https://plus.unsplash.com/premium_photo-1661883964999-c1bcb57a7357?w=500&auto=format&fit=crop&q=60&ixlib=rb-4.1.0&ixid=M3wxMjA3fDB8MHxzZWFyY2h8MTN8fGhvdXNlfGVufDB8fDB8fHww',
  // },
// ]

const groupByDate = (activities: any) => {
  return activities.reduce((acc: any, activity: any) => {
    const date = activity.date_time // keep as-is for grouping
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push({
      time: activity.time || '', // you can split time if you have it separately
      message: activity.title,
    })
    return acc
  }, {})
}

function AppointmentsSkeleton() {
  return (
    <Card className='w-full border-[#E2E4E9] px-0 shadow-none'>
      <CardContent>
        {/* Header */}
        <div className='mb-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <Skeleton className='h-5 w-5 rounded' /> {/* calendar icon */}
            <Skeleton className='h-5 w-32' /> {/* title */}
          </div>
          <Button variant='ghost' size='sm' disabled>
            <Skeleton className='h-5 w-5 rounded' /> {/* add icon */}
          </Button>
        </div>

        {/* List of appointments */}
        <div className='max-h-64 space-y-4 overflow-y-auto'>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className='space-y-3 border-b border-[#E2E4E9] pb-3'>
              {/* Title + description */}
              <div className='space-y-2'>
                <Skeleton className='h-4 w-40' /> {/* title */}
                <Skeleton className='h-3 w-60' /> {/* description */}
              </div>

              {/* Contact info */}
              <div className='flex flex-col gap-2'>
                <div className='flex items-center gap-2'>
                  <Skeleton className='h-8 w-8 rounded-full' /> {/* avatar */}
                  <Skeleton className='h-4 w-24' /> {/* name */}
                </div>
                <div className='flex items-center gap-2'>
                  <Skeleton className='h-6 w-6 rounded-md' /> {/* meet icon */}
                  <Skeleton className='h-3 w-40' /> {/* meeting link */}
                </div>
              </div>

              {/* Date, time, location */}
              <div className='flex flex-wrap items-center gap-4'>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' /> {/* calendar icon */}
                  <Skeleton className='h-3 w-20' /> {/* date */}
                </div>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' /> {/* time icon */}
                  <Skeleton className='h-3 w-16' /> {/* time */}
                </div>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' /> {/* location icon */}
                  <Skeleton className='h-3 w-28' /> {/* location */}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
function AppointmentsCards({ contactId }: any) {
  const [isLoading, setLoading] = useState(true)
  const [openAddAppointment, setOpenAddAppointment] = useState(false)
  const [appointmentData, setAppointmentData] = useState([])
  const isNewAppointmentAdded = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  )
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )
  async function fetchAppointments() {
    setLoading(true)
    try {
      const res = await getAppointments(contactId)
      setAppointmentData(res)
      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
    } catch (error) {
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    fetchAppointments()
  }, [])
  useMemo(() => {
    if (isNewAppointmentAdded) {
      fetchAppointments()
    }
  }, [isNewAppointmentAdded])

  if (isLoading) {
    return <AppointmentsSkeleton />
  }

  return (
    <Card className='w-full border-[#E2E4E9] px-0 shadow-none'>
      <CardContent>
        <div className='mb-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <img src={calendar} alt='' />
            <CardTitle>Appointments</CardTitle>
          </div>
          <Button
            className='flex items-center'
            variant='ghost'
            size={'sm'}
            onClick={() => {
              setOpenAddAppointment(true)
            }}
          >
            <img
              src={addIcon}
              alt='Add Appointment'
              className='h-5 w-5 cursor-pointer'
            />
          </Button>
        </div>
        <div
          className='max-h-64 overflow-y-auto'
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {Object.keys(appointmentData).length === 0 ? (
            <div className='py-6 text-center text-sm text-gray-500'>
              No appointments available
            </div>
          ) : (
            appointmentData.map((item: any) => {
              const meetingPlatformIcon = identifyMeetingPlatform(item.meeting_url)
              return (
                <div className='border-b-[1px] border-[#E2E4E9] py-3'>
                  <div className='mb-3'>
                    <p className='font-semibold'>{item.appointment_title}</p>
                    <p className='text-xs'>
                      <span className='text-[#8E8E8E]'>Description: </span>
                      {/* {item.additional_info} */}
                      <p dangerouslySetInnerHTML={{ __html: item.additional_info || '' }}></p>
                    </p>
                  </div>
                  <div className='mb-3 flex flex-col gap-2'>
                    <div className='flex items-center gap-2'>
                      <Avatar className='h-8 w-8'>
                        <AvatarImage
                          src={item?.contact?.profile}
                          alt={item?.contact?.profile}
                        />
                        <AvatarFallback>
                          {item?.contact?.first_name
                            ? item?.contact?.first_name.charAt(0).toUpperCase()
                            : 'U'}
                        </AvatarFallback>
                      </Avatar>
                      <p>{item?.contact?.first_name}</p>
                    </div>
                    {item.meeting_url &&
                      <div className='flex items-center gap-2'>
                        <img src={meetingPlatformIcon} alt='' className='h-6 w-6' />
                        <p className='text-xs text-blue-600'>{item.meeting_url}</p>
                      </div>
                    }
                  </div>
                  <div className='flex items-center justify-start'>
                    <div className='flex flex-wrap items-center justify-start gap-3'>
                      {item.date_updated &&
                        <div className='flex items-center gap-1'>
                          <img src={selectCalendar} alt='' className='h-4 w-4' />
                          <p>{item.date_updated}</p>
                        </div>
                      }
                      {item.start_time &&
                        <div className='flex items-center gap-1'>
                          <img src={timerIcon} alt='' className='h-4 w-4' />
                          <p className='whitespace-nowrap'>{item.start_time} - {item.end_time}</p>
                        </div>
                      }

                      <div className='flex items-center gap-1'>
                        <img src={locationIcon} alt='' className='h-4 w-4' />
                        <p>{item.meeting_location}</p>
                      </div>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>
        <BookAppointmentDialog
          open={openAddAppointment}
          onOpenChange={setOpenAddAppointment}
          data={undefined}
          contactId={contactId}
        />
        {/* <AddAppointment open={openAddAppointment} setOpen={setOpenAddAppointment} contactId={contactId} /> */}
      </CardContent>
    </Card>
  )
}

function RecentActivitiesSkeleton() {
  return (
    <Card
      className='min-h-1/2 max-w-full overflow-y-auto rounded-lg border p-4 bg-[#F1F1F1] shadow-none border-none'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <CardContent className='p-0'>
        <h2 className='mb-4 text-lg font-medium'>Recent Updates</h2>
        <div className='sticky top-10 space-y-6'>
          {[...Array(3)].map((_, i) => (
            <div key={i}>
              <Skeleton className='mb-4 h-4 w-24' />

              <div
                className='relative max-h-60 space-y-6 overflow-y-auto'
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {[...Array(2)].map((_, j) => (
                  <div key={j} className='relative pl-6'>
                    {/* Vertical line (not for last one) */}
                    {j !== 1 && (
                      <div className='absolute top-9 left-4 z-0 h-full w-px bg-[#455DE44D]'></div>
                    )}

                    {/* Timeline dot */}
                    <div className='absolute top-1.5 left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#455DE44D]'>
                      <span className='h-2 w-2 rounded-full bg-[#455DE4]'></span>
                    </div>

                    {/* Skeleton content */}
                    <div className='relative z-20 flex flex-col gap-2 pl-6'>
                      <Skeleton className='h-3 w-16' />
                      <Skeleton className='h-4 w-40' />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
function RecentActivities({ contactId }: any) {
  const [isLoading, setLoading] = useState(false)
  const [activities, setActivities] = useState([])
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )
  async function fetchRecentActivities() {
    setLoading(true)
    try {
      const res = await getRecentActivities(contactId)
      setActivities(res)
    } catch (error) {
      // console.log("New Error")
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    fetchRecentActivities()
  }, [])
  useMemo(() => {
    if (isAnyThingChangedInContactDetails) {
      fetchRecentActivities()
    }
  }, [isAnyThingChangedInContactDetails])
  const groupedActivities = groupByDate(activities)

  if (isLoading) {
    return <RecentActivitiesSkeleton />
  }
  return (
    <Card
      className='min-h-1/2 max-w-full overflow-y-auto rounded-lg p-4 bg-[#F1F1F1] shadow-none border-none'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <CardContent className='p-0'>
        <h2 className='mb-4 text-lg font-medium'>Recent Updates</h2>
        <div className='sticky top-10 max-h-80 space-y-6 overflow-y-auto'>
          {Object.entries(groupedActivities).map(([date, events]: any) => (
            <div key={date}>
              <p className='mb-4 text-sm text-[#455DE4]'>{date}</p>
              <div
                className='relative space-y-6'
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {events.map((event: any, index: number) => (
                  <div key={index} className='relative pl-6'>
                    {/* Vertical line only if not last */}
                    {index !== events.length - 1 && (
                      <div className='absolute top-6 left-4 z-0 h-full w-px bg-[#455DE44D]'></div>
                    )}

                    {/* Timeline dot */}
                    <div className='absolute top-0 left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#E6E8FD]'>
                      <span className='h-2 w-2 rounded-full bg-[#455DE4]'></span>
                    </div>

                    {/* Content */}
                    <div className='relative z-20 flex flex-col gap-2 pl-6'>
                      <p className='text-muted-foreground text-xs'>
                        {date} {event.time}
                      </p>
                      <p className='text-sm font-medium'>{event.message}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

// function PropertyHistory() {
//   return (
//     <Card className='min-h-96 rounded-lg border p-4'>
//       <CardContent className='p-0'>
//         <div className='mb-4 flex items-center gap-2'>
//           <img src={propertyHistoryIcon} alt='' className='h-6 w-6' />
//           <h2 className='text-sm font-medium'>Property History</h2>
//         </div>

//         <div
//           className='max-h-72 space-y-4 overflow-y-auto'
//           style={{
//             scrollbarWidth: 'none',
//             msOverflowStyle: 'none',
//           }}
//         >
//           {propertyData.map((item, idx) => (
//             <div key={idx} className='flex items-center gap-4'>
//               <img
//                 src={item.image}
//                 alt={item.title}
//                 className='h-16 w-24 rounded-md object-cover'
//               />
//               <div className='flex flex-col'>
//                 <span className='text-sm font-semibold'>{item.price}</span>
//                 <span className='text-muted-foreground text-sm'>
//                   {item.title}
//                 </span>
//               </div>
//             </div>
//           ))}
//         </div>
//       </CardContent>
//     </Card>
//   )
// }

export function ClientActivitySkeleton() {
  return (
    <div
      className='flex h-[calc(100vh-100px)] flex-col gap-4 overflow-y-auto p-2'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      {/* Appointments section */}
      <div className='space-y-3'>
        <Skeleton className='h-5 w-32' /> {/* Section title */}
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className='space-y-2 rounded-lg border p-3 shadow-sm'>
            <Skeleton className='h-4 w-28' /> {/* date/time */}
            <Skeleton className='h-4 w-40' /> {/* appointment title */}
            <Skeleton className='h-4 w-full' /> {/* details */}
          </div>
        ))}
      </div>

      {/* Recent Activities */}
      <div className='space-y-3'>
        <Skeleton className='h-5 w-40' /> {/* Section title */}
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className='flex items-start gap-3 rounded-lg border p-3 shadow-sm'
          >
            <Skeleton className='h-10 w-10 rounded-full' /> {/* avatar/icon */}
            <div className='flex w-full flex-col gap-2'>
              <Skeleton className='h-4 w-32' /> {/* activity title */}
              <Skeleton className='h-3 w-24' /> {/* timestamp */}
            </div>
          </div>
        ))}
      </div>

      {/* Property History */}
      <div className='space-y-3'>
        <Skeleton className='h-5 w-44' /> {/* Section title */}
        {Array.from({ length: 2 }).map((_, i) => (
          <div key={i} className='space-y-2 rounded-lg border p-3 shadow-sm'>
            <Skeleton className='h-4 w-36' /> {/* property name */}
            <Skeleton className='h-4 w-28' /> {/* status/date */}
            <Skeleton className='h-4 w-full' /> {/* extra details */}
          </div>
        ))}
      </div>
    </div>
  )
}

function ClientActivity({ contactId }: any) {
  // const permissions = usePermissionStore((state) => state.industryType)
  return (
    <div
      className='flex h-[calc(100vh-100px)] flex-col gap-4 overflow-y-auto'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <AppointmentsCards contactId={contactId} />
      <RecentActivities contactId={contactId} />
      {/* {permissions === 'homeBuilder' && <PropertyHistory />} */}
    </div>
  )
}

export default ClientActivity
