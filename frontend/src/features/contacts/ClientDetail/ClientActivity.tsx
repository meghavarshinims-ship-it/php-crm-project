// src/components/contact/ClientActivity.tsx (REFACTORED)

import { useState, useEffect, useRef } from 'react';
import { useSearch } from '@tanstack/react-router';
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
import { Trash2, Edit2, ChevronDown, ChevronUp, Paperclip, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInfiniteTasks } from '@/hooks/queries/useContactQueries';
import CreationModel from './common/CreationModel';
import axios from 'axios';
import { toast } from 'sonner';
import { useOpportunitiesStore } from '@/stores/opportunitiesStore';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDeleteTask from './dialogs/ConfirmDeleteTask';

// Import TanStack Query hooks
import { useContactAppointments, useRecentActivities, useInvalidateContactQueries } from '@/hooks/queries/useContactQueries';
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

function transformTasks(rawTasks: any[]) {
  const sorted = [...rawTasks].sort(
    (a, b) =>
      new Date(a.start_date ?? a.created_at).getTime() - new Date(b.start_date ?? b.created_at).getTime()
  );

  return sorted.reduce((acc, task) => {
    const dateObj = new Date(task.start_date ?? task.created_at);
    const monthYear = dateObj.toLocaleString("en-US", {
      month: "short",
      year: "numeric",
    });

    const formattedTask = {
      id: task.id,
      title: task.title,
      user: `${task.contact?.first_name || ""} ${task.contact?.last_name || ""}`.trim(),
      startDate: task.formatted_start_date,
      dueDate: task.formatted_due_date,
      status: task.status || "Upcoming",
      description: task.description,
      attachments: task.attachments,
      avatar: task.contact?.profile || "",
    };

    if (!acc[monthYear]) {
      acc[monthYear] = [];
    }
    acc[monthYear].push(formattedTask);

    return acc;
  }, {} as Record<string, any[]>);
}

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
  const { data: appointmentData = [], isLoading, isFetching } = useContactAppointments(contactId, i18n.language);

  const searchParams: any = useSearch({ strict: false });
  const openedApptIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (searchParams?.type?.toLowerCase() === 'appointment' && searchParams.id && !isLoading && appointmentData.length > 0) {
      if (openedApptIdRef.current === String(searchParams.id)) return;
      openedApptIdRef.current = String(searchParams.id);

      let retryCount = 0;
      const maxRetries = 10;

      const attemptScroll = () => {
        const element = document.getElementById(`appointment-${searchParams.id}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(attemptScroll, 100 * retryCount);
        }
      };

      setTimeout(attemptScroll, 100);
    }
  }, [searchParams, isLoading, appointmentData]);

  if (isLoading || isFetching) {
    return <AppointmentsSkeleton />;
  }

  return (
    <Card className='w-full h-1/2 overflow-y-auto border-[#E2E4E9] px-0 pb-4 pt-0 shadow-none block'>
      <CardContent className='px-4'>
        <div className='sticky top-0 z-1 bg-white pt-3 flex items-center justify-between'>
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
                <div key={item.id} id={`appointment-${item.id}`} className='border-b-[1px] border-[#E2E4E9] py-3'>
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
// TASKS COMPONENT
// ============================================

function TasksCards({ contactId }: { contactId: number }) {
  const { t, i18n } = useTranslation();
  const [showCreationModel, setShowCreationModel] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const setFetchingUpdatedTask = useOpportunitiesStore((state) => state.setFetchingUpdatedTask);
  const invalidateQueries = useInvalidateContactQueries();

  const { data: tasksPages, isLoading, isFetching } = useInfiniteTasks(contactId, i18n.language, true);
  const tasks = tasksPages?.pages.flatMap(page => page.data) ?? [];
  const groupedTasks = transformTasks(tasks);

  const searchParams: any = useSearch({ strict: false });
  const openedTaskIdRef = useRef<string | null>(null);
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | number | null>(null);
  const fetchingUpdatedTask = useOpportunitiesStore((state) => state.fetchingUpdatedTask);

  useEffect(() => {
    invalidateQueries(contactId);
  }, [contactId]);

  const handleEditTask = async (task: any) => {
    // Unhighlight if a different task is being edited
    if (highlightedTaskId && highlightedTaskId != task.id) {
      setHighlightedTaskId(null);
    }

    // Open dialog immediately to show loading if it takes time
    setEditMode(true);
    setShowCreationModel(true);
    // If we only have task ID, we need to fetch details. 
    // If we have full task object, we might still want to fetch for most up-to-date data.
    try {
      setFetchingUpdatedTask(true);
      const res = await axios.get(`/tasks/${task.id}`);
      setSelectedTask(res.data.data);
    } catch (err) {
      toast.error("Failed to fetch task details");
      setShowCreationModel(false);
      console.log(err);
    } finally {
      setFetchingUpdatedTask(false);
    }
  };

  const handleAddTask = () => {
    setHighlightedTaskId(null);
    setSelectedTask(null);
    setEditMode(false);
    setShowCreationModel(true);
  };

  useEffect(() => {
    if (searchParams?.type?.toLowerCase() === 'task' && searchParams.id && !isLoading && tasks.length > 0) {
      if (openedTaskIdRef.current === String(searchParams.id)) return;
      openedTaskIdRef.current = String(searchParams.id);
      setHighlightedTaskId(searchParams.id);

      // Robust auto scroll logic with retries
      let retryCount = 0;
      const maxRetries = 10;

      const attemptScroll = () => {
        const element = document.getElementById(`task-${searchParams.id}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(attemptScroll, 100 * retryCount); // Incremental backoff
        }
      };

      // Initial delay to allow list rendering
      setTimeout(attemptScroll, 100);
    }
  }, [searchParams, isLoading, tasks]);

  const refreshData = () => {
    invalidateQueries(contactId);
  };

  if (isLoading || isFetching) {
    return <AppointmentsSkeleton />;
  }

  return (
    <Card className='w-full h-1/2 overflow-y-auto border-[#E2E4E9] px-0 pb-4 pt-0 shadow-none block'>
      <CardContent className='px-4'>
        <div className='sticky top-0 z-1 bg-white pt-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <img src="/images/ClientInfoIcons/task.svg" alt='' className="w-4 h-4" />
            <CardTitle>{t("common.tasks", "Tasks")}</CardTitle>
          </div>
          <Button
            className='flex items-center'
            variant='ghost'
            size={'sm'}
            onClick={handleAddTask}
          >
            <img
              src={addIcon}
              alt='Add Task'
              className='h-5 w-5 cursor-pointer'
            />
          </Button>
        </div>

        <Dialog open={showCreationModel} onOpenChange={setShowCreationModel}>
          <DialogContent className='sm:max-w-[600px] max-h-[85vh] p-6 bg-white overflow-auto'>
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">
                {editMode ? t('contact.details.task_tab.edit_task_title', 'Edit Task') : t('contact.details.task_tab.add_task_title', 'Add Task')}
              </DialogTitle>
            </DialogHeader>
            {fetchingUpdatedTask ? (
              <div className="space-y-4 py-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-10 w-full" />
                <div className="flex justify-end gap-2">
                  <Skeleton className="h-10 w-24" />
                  <Skeleton className="h-10 w-24" />
                </div>
              </div>
            ) : (
              <CreationModel
                mode="task"
                contact_id={contactId}
                taskData={selectedTask}
                editMode={editMode}
                setEditMode={setEditMode}
                setSelectedTask={setSelectedTask}
                setShowCreationModel={setShowCreationModel}
              />
            )}
          </DialogContent>
        </Dialog>

        <div
          className='overflow-y-auto'
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {tasks.length === 0 ? (
            <div className='py-6 text-center text-sm text-gray-500'>
              No tasks found
            </div>
          ) : (
            Object.entries(groupedTasks).map(([monthYear, monthTasks]: any) => (
              <div key={monthYear} className="mb-4">
                <p className="text-xs text-[#455DE4] mb-3">{monthYear}</p>
                {monthTasks.map((task: any) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    isHighlighted={highlightedTaskId == task.id}
                    handleEditTask={handleEditTask}
                    onDelete={(id) => {
                      setDeleteTaskId(id);
                      setOpenConfirmDeleteTask(true);
                    }}
                  />
                ))}
              </div>
            ))
          )}

          <ConfirmDeleteTask
            open={openConfirmDeleteTask}
            setOpen={setOpenConfirmDeleteTask}
            deleteTaskId={deleteTaskId as any}
            refreshData={refreshData}
          />
        </div>
      </CardContent>
    </Card>
  );
}

function TaskItem({
  task,
  handleEditTask,
  onDelete,
  isHighlighted = false
}: {
  task: any,
  handleEditTask: (t: any) => void,
  onDelete: (id: number) => void,
  isHighlighted?: boolean
}) {
  const [expanded, setExpanded] = useState(false);
  const { t } = useTranslation();

  const handleDownload = (e: React.MouseEvent, url: string, name: string) => {
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'attachment';
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const statusColorMap: any = {
    todo: 'bg-yellow-100 text-yellow-600',
    in_progress: 'bg-purple-100 text-purple-600',
    done: 'bg-green-100 text-green-600',
  };
  const statusColor = statusColorMap[task.status] ?? 'bg-gray-100 text-gray-600';
  const statusLabelMap: any = {
    todo: t('common.to_do', 'Upcoming'),
    in_progress: t('common.inprogress', 'In Progress'),
    done: t('common.done', 'Completed'),
  };
  const statusLabel = statusLabelMap[task.status] ?? task.status;

  return (
    <div
      id={`task-${task.id}`}
      className={cn(
        "border rounded-xl p-3 mb-3 shadow-sm transition-all duration-300",
        isHighlighted ? "border-blue-500 bg-blue-50 ring-blue-200 ring-opacity-50" : "border-[#E2E4E9] bg-white"
      )}
      onClick={() => setExpanded(!expanded)}
    >
      <div className="flex justify-between items-start mb-2">
        <p className="font-semibold text-sm flex-1 truncate">{task.title}</p>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className={`text-[10px] px-2 py-0.5 rounded ${statusColor} font-semibold`}>
            {statusLabel}
          </span>
          <Edit2
            className="w-3 h-3 text-gray-400 cursor-pointer hover:text-blue-500"
            onClick={(e) => {
              e.stopPropagation();
              handleEditTask(task);
            }}
          />
          <Trash2
            className="w-3 h-3 text-gray-400 cursor-pointer hover:text-red-500"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(task.id);
            }}
          />
        </div>
      </div>
      <div className="flex items-center gap-2 mb-2">
        <Avatar className="w-6 h-6">
          <AvatarImage src={task.avatar} />
          <AvatarFallback className="text-[10px] font-bold">{task.user?.charAt(0)}</AvatarFallback>
        </Avatar>
        <p className="text-xs text-gray-500">{task.user}</p>
      </div>
      <div className="flex items-center gap-4 text-[10px] text-gray-500 mb-2">
        {task.startDate && (
          <div className="flex items-center gap-1">
            <img src="/images/ClientInfoIcons/calender.svg" alt="" className="w-3 h-3" />
            <span>Start: <span className="text-black">{task.startDate}</span></span>
          </div>
        )}
        {task.dueDate && (
          <div className="flex items-center gap-1">
            <img src="/images/ClientInfoIcons/calender.svg" alt="" className="w-3 h-3" />
            <span>Due: <span className="text-black">{task.dueDate}</span></span>
          </div>
        )}
      </div>

      {(task.description || (task.attachments && task.attachments.length > 0)) && (
        <div className="mt-2 border-t pt-2">
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-[10px] text-blue-500 font-medium flex items-center gap-1"
          >
            {expanded ? t('common.see_less', 'See less') : t('common.see_more', 'See more')}
            {expanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>

          {expanded && (
            <div className="mt-2 space-y-2">
              {task.description && (
                <div
                  className="text-[11px] text-gray-600 bg-gray-50 p-2 rounded prose max-w-none"
                  dangerouslySetInnerHTML={{ __html: task.description }}
                />
              )}
              {task.attachments && task.attachments.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {task.attachments.map((file: any, i: number) => (
                    <div key={i} className="flex items-center gap-2 bg-white border border-gray-200 rounded px-2 py-1 text-[10px] text-gray-600">
                      <Paperclip className="w-2.5 h-2.5" />
                      <span className="truncate max-w-[100px]">{file.name || 'Attachment'}</span>
                      <Download
                        className="w-3 h-3 cursor-pointer hover:text-blue-500"
                        onClick={(e) => handleDownload(e, file.url, file.name)}
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}


// ============================================
// RECENT ACTIVITIES COMPONENT
// ============================================

function RecentActivities({ contactId }: { contactId: number }) {
  const { t, i18n } = useTranslation();
  // ✅ Use TanStack Query hook - no useEffect needed!
  const { data: activities = [], isLoading, isFetching } = useRecentActivities(contactId, i18n.language);
  const groupedActivities = groupByDate(activities);

  if (isLoading || isFetching) {
    return <RecentActivitiesSkeleton />;
  }

  return (
    <Card
      className='max-w-full h-1/3 overflow-y-auto rounded-xl px-4 pb-4 pt-0 bg-white shadow-none border'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <CardContent className='p-0'>
        <h2 className='text-sm md:text-[16px] 2xl:text-lg font-medium sticky top-0 z-1 bg-white pt-3 pb-1'>{t("contact.details.activities.heading")}</h2>
        <div className='sticky top-10 space-y-6 overflow-y-auto'>
          {Object.entries(groupedActivities).map(([date, events]: any) => (
            <div key={date}>
              <p className='mb-4 text-xs 2xl:text-sm text-[#455DE4]'>{date}</p>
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
                      <p className='text-xs 2xl:text-sm font-medium'>{event.message}</p>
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
      <TasksCards contactId={contactId} />
      <RecentActivities contactId={contactId} />
    </div>
  );
}

export default ClientActivity;