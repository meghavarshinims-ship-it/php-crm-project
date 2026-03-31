// src/components/contact/ClientActivity.tsx (REFACTORED)

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { format, addMinutes, parseISO, parse } from 'date-fns';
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
import { Trash2, Edit2, Download, CalendarIcon, X, Eye, Flag, Loader, User, NotepadText } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useInfiniteTasks } from '@/hooks/queries/useContactQueries';
import CreationModel, { getFileIcons } from './common/CreationModel';
import axios from 'axios';
import { toast } from 'sonner';
import { useOpportunitiesStore } from '@/stores/opportunitiesStore';

let lastAutoOpenedTaskInfo = { id: '', timestamp: 0 };
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import ConfirmDeleteTask from './dialogs/ConfirmDeleteTask';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// Import TanStack Query hooks
import { useContactAppointments, useRecentActivities, useInvalidateContactQueries } from '@/hooks/queries/useContactQueries';
import { useTranslation } from "react-i18next"
import { getTaskStatusClass, getTaskPriorityClass } from "@/lib/task-badge-utils"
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
    if (!activity.title || activity.title.trim() === '') {
      return acc;
    }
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
    // Modified to match Image 2 format: "Jan, 2025"
    const monthYear = dateObj.toLocaleString("en-US", {
      month: "short",
      year: "numeric",
    }).replace(' ', ', ');

    const formattedTask = {
      id: task.id,
      title: task.title,
      user: `${task.agent?.first_name || ""}`.trim(),
      startDate: task.formatted_start_date,
      dueDate: task.formatted_due_date,
      status: task.status || "Upcoming",
      description: task.description,
      attachments: task.attachments,
      avatar: task.agent?.profile || "",
      assigned_to_name: task.contact ? `${task.contact.first_name} ${task.contact.last_name}` : 'Unassigned',
      priority: task.priority || 'low',
      startTime: task.start_time,
      endTime: task.end_time,
      created_at: task.created_at,
      start_date: task.start_date,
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
    if (searchParams?.type?.toLowerCase() === 'appointment' && searchParams.id && !isLoading && !isFetching && appointmentData.length > 0) {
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
  }, [searchParams, isLoading, isFetching, appointmentData]);

  if (isLoading || isFetching) {
    return <AppointmentsSkeleton />;
  }

  return (
    <Card className='w-full h-1/2 overflow-y-auto border-[#D0D5DD] px-0 pb-4 pt-0 shadow-none block'>
      <CardContent className={`px-4  ${appointmentData.length === 0 ? 'h-full' : ''}`}>
        <div className='sticky top-0 z-1 bg-white pt-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <img src={calendar} alt='' />
            <CardTitle>{t("common.appointments")}</CardTitle>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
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
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>{t("common.add") + " " + t("common.appointment")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div
          className={`overflow-y-auto ${appointmentData.length === 0 ? 'h-[calc(100%-28px)]' : ''}`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {appointmentData.length === 0 ? (
            <div className='py-6 text-center text-sm text-gray-500 h-full flex items-center justify-center'>
              {t("calendar.no_appointment_found")}
            </div>
          ) : (
            appointmentData.map((item: any) => {
              const meetingPlatformIcon = identifyMeetingPlatform(item.meeting_url);
              return (
                <div
                  key={item.id}
                  id={`appointment-${item.id}`}
                  className={cn(
                    "py-3",
                    appointmentData.length !== 1 && "border-b-[1px] border-[#D0D5DD]"
                  )}
                >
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

                      {item.meeting_location === 'Online' ? (<div className='flex items-center gap-1'>
                        <img src={locationIcon} alt='' className='h-4 w-4' />
                        <p className='text-[10px]'>{item.meeting_location}</p>
                      </div>) : (
                        <div className='flex items-center gap-1'>
                          <User className='h-4 w-4 text-muted-foreground' />
                          <p className='text-[10px]'>{item.meeting_location}</p>
                        </div>
                      )}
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

function TasksCards({ contactId, openedTaskIdRef }: { contactId: number, openedTaskIdRef: React.RefObject<string | null> }) {
  const { t, i18n } = useTranslation();
  const [showCreationModel, setShowCreationModel] = useState(false);
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [editMode, setEditMode] = useState(false);
  const [showPreviewDialog, setShowPreviewDialog] = useState(false);
  const [previewTask, setPreviewTask] = useState<any>(null);
  const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false);
  const [deleteTaskId, setDeleteTaskId] = useState<number | null>(null);
  const setFetchingUpdatedTask = useOpportunitiesStore((state) => state.setFetchingUpdatedTask);
  const invalidateQueries = useInvalidateContactQueries();

  const { data: tasksPages, isLoading, isFetching } = useInfiniteTasks(contactId, i18n.language, true);
  const tasks = tasksPages?.pages.flatMap(page => page.data) ?? [];
  const groupedTasks = useMemo(() => transformTasks(tasks), [tasks]);

  const searchParams: any = useSearch({ strict: false });
  const [highlightedTaskId, setHighlightedTaskId] = useState<string | number | null>(null);
  const fetchingUpdatedTask = useOpportunitiesStore((state) => state.fetchingUpdatedTask);

  const prevShowCreationModelRef = useRef(showCreationModel);
  const [shouldScrollToHighlighted, setShouldScrollToHighlighted] = useState(false);
  const [isCardHighlighted, setIsCardHighlighted] = useState(false);

  useEffect(() => {
    const handleHighlight = () => {
      setIsCardHighlighted(true);
      setTimeout(() => setIsCardHighlighted(false), 3000);
    };
    window.addEventListener('highlight-tasks-card', handleHighlight);
    return () => window.removeEventListener('highlight-tasks-card', handleHighlight);
  }, []);

  useEffect(() => {
    if (prevShowCreationModelRef.current && !showCreationModel && highlightedTaskId) {
      setShouldScrollToHighlighted(true);
    }
    prevShowCreationModelRef.current = showCreationModel;
  }, [showCreationModel, highlightedTaskId]);

  useEffect(() => {
    if (shouldScrollToHighlighted && !isLoading && !isFetching && tasks.length > 0) {
      setShouldScrollToHighlighted(false);
      let retryCount = 0;
      const maxRetries = 10;
      const attemptScroll = () => {
        const element = document.getElementById(`task-${highlightedTaskId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (retryCount < maxRetries) {
          retryCount++;
          setTimeout(attemptScroll, 100 * retryCount);
        }
      };
      setTimeout(attemptScroll, 100);
    }
  }, [shouldScrollToHighlighted, isLoading, isFetching, tasks, highlightedTaskId]);

  useEffect(() => {
    invalidateQueries(contactId);
  }, [contactId]);

  const handleEditTask = async (task: any) => {
    // Unhighlight if a different task is being edited
    // if (highlightedTaskId && highlightedTaskId != task.id) {
    //   setHighlightedTaskId(null);
    // }
    // Always highlight the task being edited
    setHighlightedTaskId(task.id);

    // Close preview if open
    setShowPreviewDialog(false);

    // Open dialog immediately to show loading if it takes time
    setEditMode(true);
    setShowCreationModel(true);
    try {
      setFetchingUpdatedTask(true);
      const res = await axios.get(`/tasks/${task.id}`);
      setSelectedTask(res.data.data);
    } catch (err) {
      toast.error("Failed to fetch task details", { duration: 3000 });
      setShowCreationModel(false);
      console.log(err);
    } finally {
      setFetchingUpdatedTask(false);
    }
  };

  const handleTaskClick = (e: React.MouseEvent | undefined, task: any) => {
    e?.stopPropagation();
    setPreviewTask(task);
    setShowPreviewDialog(true);
  };

  const handleAddTask = () => {
    setHighlightedTaskId(null);
    setSelectedTask(null);
    setEditMode(false);
    setShowCreationModel(true);
  };

  useEffect(() => {
    if (searchParams?.type?.toLowerCase() === 'task' && searchParams.id && !isLoading && !isFetching && tasks.length > 0) {
      if (openedTaskIdRef.current === String(searchParams.id)) return;
      openedTaskIdRef.current = String(searchParams.id);
      setHighlightedTaskId(searchParams.id);

      const targetTask = Object.values(groupedTasks).flat().find((t: any) => String(t.id) === String(searchParams.id)) as any;
      if (targetTask) {
        const now = Date.now();
        const { id, timestamp } = lastAutoOpenedTaskInfo;

        // Only auto-open if it's a different task, or it has been more than 2 seconds since the last auto-open.
        if (id !== String(targetTask.id) || (now - timestamp) > 2000) {
          lastAutoOpenedTaskInfo = { id: String(targetTask.id), timestamp: now };

          // Small timeout to let React finish its render phase before triggering dialog state
          setTimeout(() => {
            handleTaskClick(undefined, targetTask);
          }, 10);
        }
      }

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
  }, [searchParams, isLoading, isFetching, tasks, groupedTasks]);

  const refreshData = () => {
    invalidateQueries(contactId);
  };

  if (isLoading || isFetching) {
    return <AppointmentsSkeleton />;
  }

  return (
    <Card className={`w-full h-1/2 overflow-y-auto border-[#D0D5DD] px-0 pb-4 pt-0 block transition-all duration-700 ease-in-out ${isCardHighlighted ? 'shadow-[0_0_5px_rgba(69,93,228,0.5)] border-[#455DE4] scale-[1.001]' : 'shadow-none'}`}>
      <CardContent className={`px-4 ${tasks.length === 0 ? 'h-full' : ''}`}>
        <div className='sticky top-0 z-1 bg-white pt-3 flex items-center justify-between'>
          <div className='flex items-center gap-2'>
            <NotepadText className="w-4 h-4 text-gray-500" />
            <CardTitle className="font-semibold">{t("common.tasks", "Tasks")}</CardTitle>
          </div>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className='flex items-center'
                  variant='ghost'
                  onClick={handleAddTask}
                >
                  <img
                    src={addIcon}
                    alt='Add Tasks'
                    className='h-5 w-5 cursor-pointer'
                  />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="top">
                <p>{t("common.add") + " " + t("common.task")}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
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
          className={`overflow-y-auto ${tasks.length === 0 ? 'h-[calc(100%-32px)]' : ''}`}
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          {tasks.length === 0 ? (
            <div className='py-6 text-center text-sm text-gray-500 h-full flex items-center justify-center'>
              No tasks found
            </div>
          ) : (
            Object.entries(groupedTasks).map(([monthYear, monthTasks]: any) => (
              <div key={monthYear} className="mb-6">
                <p className="text-xs font-medium text-[#62748e] mb-2">{monthYear}</p>
                <div className="space-y-0">
                  {monthTasks.map((task: any) => (
                    <TaskItem
                      key={task.id}
                      task={task}
                      isHighlighted={highlightedTaskId == task.id}
                      hideBorder={monthTasks.length === 1}
                      onClick={(e) => handleTaskClick(e, task)}
                      onDelete={(id) => {
                        setDeleteTaskId(id);
                        setOpenConfirmDeleteTask(true);
                      }}
                    />
                  ))}
                </div>
              </div>
            ))
          )}

          <TaskPreviewDialog
            task={previewTask}
            open={showPreviewDialog}
            onOpenChange={setShowPreviewDialog}
            onEdit={handleEditTask}
            onDelete={(id: number) => {
              setDeleteTaskId(id);
              setOpenConfirmDeleteTask(true);
              setShowPreviewDialog(false);
            }}
          />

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

// ============================================
// STATUS CIRCLE ICON COMPONENT
// ============================================
/** Renders a colored circular Loader icon representing the task status */
function StatusCircleIcon({ status }: { status: string }) {
  const s = status.toLowerCase();
  let color = '#64748B';
  if (s === 'done' || s === 'completed') color = '#02AA27';
  else if (s === 'in_progress' || s === 'in progress') color = '#6500A4';
  else if (s === 'todo' || s === 'to_do') color = '#9B0000';
  else if (s === 'upcoming') color = '#444CE7';

  return (
    <div
      className="w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0"
      style={{ backgroundColor: `${color}14` }}
    >
      <Loader className="w-4 h-4" style={{ color }} />
    </div>
  );
}


function TaskItem({
  task,
  onClick,
  onDelete,
  isHighlighted = false,
  hideBorder = false
}: {
  task: any,
  onClick: (e: React.MouseEvent) => void,
  onDelete: (id: number) => void,
  isHighlighted?: boolean,
  hideBorder?: boolean
}) {
  const { t } = useTranslation();

  const statusLabelMap: any = {
    todo: t('common.to_do', 'To Do'),
    in_progress: t('common.inprogress', 'In Progress'),
    done: t('common.done', 'Completed'),
    upcoming: t('common.upcoming', 'Upcoming'),
  };
  const statusLabel = statusLabelMap[task.status] ?? task.status;

  // Priority: use icon color from shared utility
  const priorityClass = getTaskPriorityClass(task.priority ?? 'low');
  // Extract text color for the flag icon
  const priorityIconColor = priorityClass.split(' ').find((c: string) => c.startsWith('text-')) ?? 'text-gray-400';

  return (
    <div
      id={`task-${task.id}`}
      className={cn(
        "flex justify-between items-center py-3 hover:bg-gray-50 transition-colors px-2",
        !hideBorder && "border-b",
        isHighlighted && "bg-blue-50"
      )}
    >
      <div className="flex flex-col gap-1.5 flex-1 min-w-0 pr-4">
        <p className="font-semibold text-[14px] text-[#1D2939] truncate capitalize">{task.title}</p>
        <div className="flex items-center gap-2">
          <Avatar className="w-8 h-8">
            <AvatarImage src={task.avatar} />
            <AvatarFallback className="text-md bg-[#F2F4F7]">{task.user?.charAt(0)}</AvatarFallback>
          </Avatar>
          <p className="truncate">{task.user}</p>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-shrink-0">
        {/* Status circle icon — replaces text badge */}
        <Tooltip>
          <TooltipTrigger asChild>
            <span>
              <StatusCircleIcon status={task.status} />
            </span>
          </TooltipTrigger>
          <TooltipContent className='capitalize'>
            {statusLabel}
          </TooltipContent>
        </Tooltip>

        {/* Priority flag icon */}
        <Tooltip>
          <TooltipTrigger asChild>
            <div className={cn("flex items-center justify-center w-7 h-7 rounded-md", priorityClass.split(' ').find((c: string) => c.startsWith('bg-')))}>
              <Flag className={cn("w-4 h-4", priorityIconColor)} />
            </div>
          </TooltipTrigger>
          <TooltipContent className='capitalize'>
            {task.priority}
          </TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger asChild>
            <Eye className="w-4 h-4 cursor-pointer text-[#98A2B3] hover:text-primary" onClick={(e) => onClick(e)} />
          </TooltipTrigger>
          <TooltipContent>
            {t("common.quick_preview", "Quick Preview")}
          </TooltipContent>
        </Tooltip>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete(task.id);
          }}
          className="text-[#98A2B3] hover:text-red-600 transition-colors p-1"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

function TaskPreviewDialog({ task, open, onOpenChange, onEdit }: any) {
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

  if (!task) return null;
  const statusColor = getTaskStatusClass(task.status);
  const statusLabelMap: any = {
    todo: t('common.to_do', 'To Do'),
    in_progress: t('common.inprogress', 'In Progress'),
    done: t('common.done', 'Completed'),
    upcoming: t('common.upcoming', 'Upcoming'),
  };
  const statusLabel = statusLabelMap[task.status] ?? task.status;

  // Formatting logic for date and time
  let formattedDate = 'N/A';
  let startTimeStr = 'N/A';
  let endTimeStr = 'N/A';

  try {
    if (task.created_at) {
      formattedDate = format(parseISO(task.created_at), "MM/dd/yyyy");
    }
    if (task.startTime) {
      const startDate = parse(task.startTime, "HH:mm:ss", new Date());

      startTimeStr = format(startDate, "hh:mm aa");
      endTimeStr = format(addMinutes(startDate, 30), "hh:mm aa");
    }
  } catch (error) {
    console.error("Error formatting task dates:", error);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="sm:max-w-[650px] sm:max-h-[580px] p-0 overflow-hidden bg-white border-none rounded-[24px] shadow-2xl [&>button.absolute.top-4.right-4]:hidden"
        onOpenAutoFocus={(e) => e.preventDefault()}
      >
        <div className="p-6">
          {/* Header */}
          <div className="flex justify-between items-start mb-4">
            <div className="flex gap-3 items-center">
              <NotepadText className="w-6 h-6 text-gray-400 stroke-[1.5px]" />
              <DialogTitle className="text-lg font-semibold text-[#101828] capitalize">{task.title}</DialogTitle>
            </div>
            <div className="flex items-center gap-1">
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#667085] hover:bg-blue-50 hover:text-blue-500 rounded-full transition-colors"
                    onClick={(e) => { e.stopPropagation(); onEdit(task); }}
                  >
                    <Edit2 className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>{t("common.edit_task", "Edit Task")}</p>
                </TooltipContent>
              </Tooltip>

              {/* <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#667085] hover:bg-red-50 hover:text-red-500 rounded-full transition-colors"
                    onClick={() => onDelete(task.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>{t("common.delete_task", "Delete Task")}</p>
                </TooltipContent>
              </Tooltip> */}

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-[#101828] hover:bg-gray-100 rounded-full flex items-center justify-center p-0 ml-1 border border-gray-200"
                    onClick={(e) => { e.stopPropagation(); onOpenChange(false); }}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">
                  <p>{t("common.close", "Close")}</p>
                </TooltipContent>
              </Tooltip>
            </div>
          </div>

          <div className="space-y-3">
            {/* Description */}
            <div className="text-sm leading-relaxed max-h-[100px] overflow-y-auto pr-2 custom-scrollbar">
              <span className="text-[#62748e] font-normal">{t("common.description", "Description")}: </span>
              <span className="text-[#101828] font-semibold text-xs" dangerouslySetInnerHTML={{ __html: task.description || t("common.no_description_provided", "No description provided.") }} />
            </div>

            {/* Schedule Section */}
            <div className="flex items-center justify-between flex-wrap gap-x-6 gap-y-3 py-1 border-[#EAECF0]">
              <div className="flex items-center gap-1.5">
                <CalendarIcon className="w-5 h-5 text-[#98A2B3] stroke-[1.5px]" />
                <span className="text-[#62748e] text-xs font-normal">{t("common.date", "Date")}:</span>
                <span className="text-[#101828] text-xs font-semibold ml-1">{formattedDate}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[#62748e] text-xs">{t("common.start_time", "Start Time")}:</span>
                <span className="text-[#101828] text-xs font-semibold ml-1">{startTimeStr}</span>
                <span className="text-[#62748e] text-xs ml-2">{t("common.end_time", "End Time")}:</span>
                <span className="text-[#101828] text-xs font-semibold ml-1">{endTimeStr}</span>
              </div>
            </div>

            {/* Assignee */}
            <div className="flex items-center gap-2">
              <Avatar className="w-8 h-8">
                <AvatarImage src={task.avatar} />
                <AvatarFallback className="font-normal bg-[#F2F4F7] text-[#101828] text-md">{task.user?.charAt(0)}</AvatarFallback>
              </Avatar>
              <span className="text-base font-semibold text-[#101828]">{task.user}</span>
            </div>

            {/* Badges Section */}
            <div className="flex items-center justify-between py-1">
              <div className="flex items-center gap-3">
                <span className="text-[#62748e] font-normal text-sm">{t("common.priority", "Priority")}</span>
                <span className={cn(
                  "inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md font-medium text-xs capitalize",
                  getTaskPriorityClass(task.priority ?? 'low')
                )}>
                  <Flag className="w-3 h-3" />
                  {task.priority || t("common.low", "Low")}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[#62748e] font-normal text-sm">{t("common.status", "Status")}</span>
                <span className={cn(
                  "px-4 py-1.5 rounded-md font-medium text-xs capitalize",
                  statusColor
                )}>
                  {statusLabel || t("common.upcoming", "Upcoming")}
                </span>
              </div>
            </div>

            {/* Attachments Section */}
            {task.attachments && task.attachments.length > 0 && (
              <div className="space-y-3">
                <p className="text-[#62748e] text-sm font-normal">{t("common.attachments", "Attachments")}:</p>
                <div className="space-y-2 max-h-[180px] overflow-y-auto pr-2 custom-scrollbar">
                  {task.attachments.map((file: any, i: number) => (
                    <div key={i} className="flex justify-between items-center bg-white border border-[#D0D5DD] rounded-[12px] p-3 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="p-1 bg-white border border-gray-100 rounded-lg">
                          <img src={getFileIcons(file.file_name || 'document.pdf')} className="w-8 h-8 object-contain" />
                        </div>
                        <div>
                          <p className="font-bold text-xs text-[#101828]">{file.file_name || 'Site_report.pdf'}</p>
                          {/* <p className="text-xs text-[#667085]">{file.size || '300 KB'}</p> */}
                        </div>
                      </div>
                      <Button variant="ghost" size="icon" onClick={(e) => handleDownload(e, file.url, file.file_name)} className="h-8 w-8 text-[#98A2B3] hover:text-[#444CE7]">
                        <Download className="w-5 h-5" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


// ============================================
// RECENT ACTIVITIES COMPONENT
// ============================================

function RecentActivities({ contactId }: { contactId: number }) {
  const { t, i18n } = useTranslation();
  // ✅ Use TanStack Query hook - no useEffect needed!
  const { data: activities = [], isLoading, isFetching } = useRecentActivities(contactId, i18n.language);
  // Filter out activities with no meaningful title (backend returns null for phantom-change audits)
  const meaningfulActivities = activities.filter((a: any) => a.title && String(a.title).trim() !== '');
  const groupedActivities = groupByDate(meaningfulActivities);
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
        <h2 className='text-sm md:text-[14px] font-medium sticky top-0 z-1 bg-white pt-3 pb-1'>{t("contact.details.activities.heading")}</h2>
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
                      <p className='text-xs 2xl:text-sm font-medium whitespace-pre-line'>{event.message}</p>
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
  const openedTaskIdRef = useRef<string | null>(null);
  return (
    <div
      className='flex h-[calc(100vh-95px)] flex-col gap-4'
      style={{
        scrollbarWidth: 'none',
        msOverflowStyle: 'none',
      }}
    >
      <AppointmentsCards contactId={contactId} />
      <TasksCards contactId={contactId} openedTaskIdRef={openedTaskIdRef} />
      <RecentActivities contactId={contactId} />
    </div>
  );
}

export default ClientActivity;