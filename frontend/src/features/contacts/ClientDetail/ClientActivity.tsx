// src/components/contact/ClientActivity.tsx (REFACTORED)

import { useState } from 'react';
import GMeet from '@/assets/GMeet.svg';
import zoomIcon from "@/assets/zoomIcon.svg";
import teamsIcon from "@/assets/teamsIcon.svg";
import addIcon from '@/assets/addAppointmentIcon.svg';
import calendar from '@/assets/appointmentCalendar.svg';
import locationIcon from '@/assets/appointmentLocation.svg';
import selectCalendar from '@/assets/appointmentSelectCalendar.svg';
import timerIcon from '@/assets/timer.svg';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { BookAppointmentDialog } from '@/features/calendar/manage-calendar/add-appointment-dialog';

// Import TanStack Query hooks
import { useContactAppointments, useRecentActivities } from '@/hooks/queries/useContactQueries';
import { useTranslation } from "react-i18next"
// ============================================
// UTILITY FUNCTIONS
// ============================================

export function identifyMeetingPlatform(url: string): any {
  if (!url) return "Unknown";

  try {
    const { hostname } = new URL(url.toLowerCase());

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
            return zoomIcon;
          case "Google Meet":
            return GMeet;
          case "Microsoft Teams":
            return teamsIcon;
        }
      }
    }
  } catch {
    return "Invalid URL";
  }
}

const groupByDate = (activities: any) => {
  return activities.reduce((acc: any, activity: any) => {
    const date = activity.date_time;
    if (!acc[date]) {
      acc[date] = [];
    }
    acc[date].push({
      time: activity.time || '',
      message: activity.title,
    });
    return acc;
  }, {});
};

// ============================================
// SKELETON COMPONENTS
// ============================================

function AppointmentsSkeleton() {
  return (
    <Card className='w-full border-[#E2E4E9] px-0 shadow-none'>
      <CardContent>
        <div className='mb-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <Skeleton className='h-5 w-5 rounded' />
            <Skeleton className='h-5 w-32' />
          </div>
          <Button variant='ghost' size='sm' disabled>
            <Skeleton className='h-5 w-5 rounded' />
          </Button>
        </div>

        <div className='max-h-64 space-y-4 overflow-y-auto'>
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className='space-y-3 border-b border-[#E2E4E9] pb-3'>
              <div className='space-y-2'>
                <Skeleton className='h-4 w-40' />
                <Skeleton className='h-3 w-60' />
              </div>
              <div className='flex flex-col gap-2'>
                <div className='flex items-center gap-2'>
                  <Skeleton className='h-8 w-8 rounded-full' />
                  <Skeleton className='h-4 w-24' />
                </div>
                <div className='flex items-center gap-2'>
                  <Skeleton className='h-6 w-6 rounded-md' />
                  <Skeleton className='h-3 w-40' />
                </div>
              </div>
              <div className='flex flex-wrap items-center gap-4'>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' />
                  <Skeleton className='h-3 w-20' />
                </div>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' />
                  <Skeleton className='h-3 w-16' />
                </div>
                <div className='flex items-center gap-1'>
                  <Skeleton className='h-4 w-4 rounded' />
                  <Skeleton className='h-3 w-28' />
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function RecentActivitiesSkeleton() {
  const { t } = useTranslation();
  return (
    <Card
      className='min-h-1/2 max-w-full overflow-y-auto rounded-xl border p-0 bg-white shadow-none border-none'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <CardContent className='p-0'>

        <h2 className='mb-4 text-lg font-medium'>{t("contact.details.activities.heading")}</h2>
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
                    {j !== 1 && (
                      <div className='absolute top-9 left-4 z-0 h-full w-px bg-[#455DE44D]'></div>
                    )}
                    <div className='absolute top-1.5 left-0 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-[#455DE44D]'>
                      <span className='h-2 w-2 rounded-full bg-[#455DE4]'></span>
                    </div>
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
  );
}

export function ClientActivitySkeleton() {
  return (
    <div
      className='flex h-auto flex-col gap-4 overflow-y-auto p-2'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <div className='space-y-3'>
        <Skeleton className='h-5 w-32' />
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className='space-y-2 rounded-lg border p-3 shadow-sm'>
            <Skeleton className='h-4 w-28' />
            <Skeleton className='h-4 w-40' />
            <Skeleton className='h-4 w-full' />
          </div>
        ))}
      </div>
      <div className='space-y-3'>
        <Skeleton className='h-5 w-40' />
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            className='flex items-start gap-3 rounded-lg border p-3 shadow-sm'
          >
            <Skeleton className='h-10 w-10 rounded-full' />
            <div className='flex w-full flex-col gap-2'>
              <Skeleton className='h-4 w-32' />
              <Skeleton className='h-3 w-24' />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ============================================
// APPOINTMENTS COMPONENT
// ============================================

function AppointmentsCards({ contactId }: { contactId: number }) {
  const [openAddAppointment, setOpenAddAppointment] = useState(false);
  const { t, i18n } = useTranslation();
  // ✅ Use TanStack Query hook - no useEffect needed!
  const { data: appointmentData = [], isLoading } = useContactAppointments(contactId, i18n.language);

  if (isLoading) {
    return <AppointmentsSkeleton />;
  }

  return (
    <Card className='w-full h-1/2 overflow-y-auto border-[#E2E4E9] px-0 pb-4 pt-0 shadow-none block'>
      <CardContent className='px-4 sm:px-6'>
        <div className='sticky top-0 z-1 bg-white py-4 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <img src={calendar} alt='' />
            <CardTitle>{t("common.appointments")}</CardTitle>
          </div>
          <Button
            className='flex items-center'
            variant='ghost'
            size={'sm'}
            onClick={() => setOpenAddAppointment(true)}
          >
            <img
              src={addIcon}
              alt='Add Appointment'
              className='h-5 w-5 cursor-pointer'
            />
          </Button>
        </div>

        <div
          className='overflow-y-auto'
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {appointmentData.length === 0 ? (
            <div className='py-6 text-center text-sm text-gray-500'>
              {t("calendar.no_appointment_found")}
            </div>
          ) : (
            appointmentData.map((item: any) => {
              const meetingPlatformIcon = identifyMeetingPlatform(item.meeting_url);
              return (
                <div key={item.id} className='border-b-[1px] border-[#E2E4E9] py-3'>
                  <div className='mb-3'>
                    <p className='font-semibold'>{item.appointment_title}</p>
                    {item.additional_info && <p className='text-xs'>
                      <span className='text-[#8E8E8E]'>{t("common.description")}: </span>
                      <span dangerouslySetInnerHTML={{ __html: item.additional_info || '' }} />
                    </p>}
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

                    {item.meeting_url && (
                      <div className='flex items-center gap-2'>
                        <img src={meetingPlatformIcon} alt='' className='h-6 w-6' />
                        <p className='text-xs text-blue-600'>{item.meeting_url}</p>
                      </div>
                    )}
                  </div>

                  <div className='flex items-center justify-start'>
                    <div className='flex flex-wrap items-center justify-start gap-3'>
                      {item.date_updated && (
                        <div className='flex items-center gap-1'>
                          <img src={selectCalendar} alt='' className='h-4 w-4' />
                          <p>{item.date_updated}</p>
                        </div>
                      )}

                      {item.start_time && (
                        <div className='flex items-center gap-1'>
                          <img src={timerIcon} alt='' className='h-4 w-4' />
                          <p className='whitespace-nowrap text-[10px]'>
                            {item.start_time} - {item.end_time}
                          </p>
                        </div>
                      )}

                      {item.meeting_location === 'Online' && <div className='flex items-center gap-1'>
                        <img src={locationIcon} alt='' className='h-4 w-4' />
                        <p>{item.meeting_location}</p>
                      </div>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <BookAppointmentDialog
          open={openAddAppointment}
          onOpenChange={setOpenAddAppointment}
          data={undefined}
          contactId={contactId as any}
        />
      </CardContent>
    </Card>
  );
}

// ============================================
// RECENT ACTIVITIES COMPONENT
// ============================================

function RecentActivities({ contactId }: { contactId: number }) {
  const { t, i18n } = useTranslation();
  // ✅ Use TanStack Query hook - no useEffect needed!
  const { data: activities = [], isLoading } = useRecentActivities(contactId, i18n.language);
  const groupedActivities = groupByDate(activities);

  if (isLoading) {
    return <RecentActivitiesSkeleton />;
  }

  return (
    <Card
      className='max-w-full h-1/2 overflow-y-auto rounded-xl px-4 pb-4 pt-0 bg-white shadow-none border'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <CardContent className='p-0'>
        <h2 className='text-lg font-medium sticky top-0 z-1 bg-white py-4'>{t("contact.details.activities.heading")}</h2>
        <div className='sticky top-10 space-y-6 overflow-y-auto'>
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
  );
}

// ============================================
// MAIN COMPONENT
// ============================================

function ClientActivity({ contactId }: { contactId: number }) {
  return (
    <div
      className='flex h-[calc(100vh-95px)] flex-col gap-4'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <AppointmentsCards contactId={contactId} />
      <RecentActivities contactId={contactId} />
    </div>
  );
}

export default ClientActivity;