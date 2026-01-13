import { useEffect, useMemo, useRef, useState } from 'react'
import axios, { AxiosError } from 'axios'
import { format, isToday, isYesterday } from 'date-fns'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Check,
  CheckCheck,
  Edit,
  // Edit,
  // Download,
  Loader2,
  Mail,
  MessageSquareMore,
  Pencil,
  PhoneIcon,
  Search,
  Smile,
  Trash2,
  Videotape,
  X,
  XCircle,
} from 'lucide-react'
import PhoneInput from 'react-phone-input-2'
import 'react-phone-input-2/lib/style.css'
import { toast } from 'sonner'
import EmptyNoEmail from '@/assets/Contact/1email.png'
import EmptyNoTask from '@/assets/Contact/3notask.svg'
import EmptyNoCall from '@/assets/Contact/4nocall.svg'
import EmptyNoText from '@/assets/Contact/6notext.svg'
import EmptyNoNote from '@/assets/Contact/9nonotes.svg'
import EmailAttachedFile1 from '@/assets/Contact/EmailAttachedFile1.svg'
import EmailAttachedFile from '@/assets/Contact/EmailAttachedFile.svg'
//import EmptyMsgState from '@/assets/Contact/EmptyMsgState.svg'
// import blackReplayIcon from '@/assets/Contact/blackReplayIcon.svg'
import uploadIcon from '@/assets/Contact/uploadFolderInFormIconNew.svg'
import uploadFromDeviceIcon from '@/assets/uploadFromDeviceIcon.svg'
// import ConfirmDeleteTask from "./ConfirmDeleteTask";
import {
  getContact,
  getFollowUps,
  getIndustries,
  // getIndustryTypes,
  // getInterested,
  getOpportunityById,
  getOpportunityStages,
  getPipelines,
  getSources,
  getStatuses,
  updateOpportunity,
} from '@/api/Opportunity'
import {
  checkCanSendCustomMessage,
  getCallLogs,
  getContactById,
  getMailLogs,
  sendMessage,
  updateEmailLog,
} from '@/api/contact'
import {
  contactKeys,
  useInfiniteNotes,
  useInfiniteTasks,
  useInvalidateContactQueries,
} from '@/hooks/queries/useContactQueries'
import { useConnectionStatusStore } from '@/stores/connectionStatus'
import { useContactStore } from '@/stores/contactStore'
import { usePermissionStore } from '@/stores/permissionStore'
import { cn } from '@/lib/utils'
import { useTwilioClient } from '@/hooks/useTwilioClient'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Checkbox } from '@/components/ui/checkbox'
import {
  FormControl,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
// import { TagMultiSelectField } from '@/components/TagMultiSelect'
// import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
// import ConfirmDeleteNotes from "./ConfirmDeleteNotes";
// import CommonEmailCard from '@/components/commonEmailCard/CommonEmailCard'
import { TeamMemberMultiSelect, TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import {
  // downloadFile,
  MessageAttachments,
} from '@/features/contacts/ClientDetail/ClientAdditionalInfo'
import { getFileIcons } from '@/features/contacts/ClientDetail/common/CreationModel'
import { ReplyEditor } from '@/features/contacts/ClientDetail/common/ReplyEditor'
// import { getTwilioDetails } from "@/api/twilio";
import AudioPlayerPopup from '@/features/contacts/ClientDetail/dialogs/AudioPlayerPopup'
import ConfirmDeleteCallLog from '@/features/contacts/ClientDetail/dialogs/ConfirmDeleteCallLog'
// import uploadFromMediaIcon from "@/assets/uploadFromMediaIcon.svg"
import ConfirmDeleteMailLog from '@/features/contacts/ClientDetail/dialogs/ConfirmDeleteMailLog'
// import { getWhatsAppStatus } from "@/api/whatsapp";
import MediaPreview from '@/features/contacts/ClientDetail/dialogs/MediaPreview'
import { PhoneCallPopup } from '@/features/contacts/ClientDetail/dialogs/PhoneCallPopup'
import StartWithTemplateModal from '@/features/contacts/ClientDetail/dialogs/StartWithTemplateModal'
import { WhatsAppTemplatePopup } from '@/features/contacts/ClientDetail/dialogs/WhatsAppTemplatePopup'
import { EmptyCardState } from '@/features/contacts/components/EmptyCard/EmptyState'
// import { MultiSelectField } from '@/features/contacts/form/Multiselect'
import CreationModel from '../common/CreationModel'
import ConfirmDeleteNotes from '../dialogs/ConfirmDeleteNotes'
import ConfirmDeleteTask from '../dialogs/ConfirmDeleteTask'
import AddAppointment from './addAppointment'
import { useTranslation } from "react-i18next";


//import EmptyNoFile from "@/assets/Contact/5nofile.svg"

type Pipeline = {
  id: number
  name: string
  stages?: Stage[]
}

type Stage = {
  id: number
  name: string
}

type Status = {
  id: number
  status: string
}

type Tag = {
  id: number
  name: string
}

// type Employee = {
//   id: number
//   username: string
//   employee_id: string
//   first_name?: string
//   last_name?: string
// }

// type IndustryType = {
//   id: number
//   name: string
// }

interface Contact {
  id: number
  first_name: string
  last_name: string
}

const TABS_NAME: { [key: string]: string } = {
  "Opportunity Details": "opportunity.opportunity_tab.opportunity_details",
  'Manage Appointment': 'opportunity.opportunity_tab.manage_appointment',
  'Call': 'opportunity.opportunity_tab.calls',
  'Text': 'opportunity.opportunity_tab.text',
  'Email': 'opportunity.opportunity_tab.email',
  'Notes': 'opportunity.opportunity_tab.notes',
  'Tasks': 'opportunity.opportunity_tab.tasks',
}

type TabKey =
  | 'opportunity details'
  | 'manage appointment'
  | 'tasks'
  | 'notes'
  | 'calls'
  | 'text'
  | 'email'

const tabs: { value: TabKey; label: string }[] = [
  { value: 'opportunity details', label: 'Opportunity Details' },
  { value: 'manage appointment', label: 'Manage Appointment' },
  { value: 'calls', label: 'Call' },
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
  { value: 'notes', label: 'Notes' },
  { value: 'tasks', label: 'Tasks' },
]
// type Props = {
//     open: boolean;
//     setOpen: (open: boolean) => void
// }

type TaskCardProps = {
  avatar: string
  title: string
  user: string
  date: { startDate: string; dueDate: string }
  status: 'Overdue' | 'Completed' | 'Upcoming'
  onDelete?: () => void
  description: string
  attachments: any[]
  onEdit?: () => void
}

function transformTasks(rawTasks: any[], t: any) {
  // Step 1: sort by start_date
  const sorted = [...rawTasks].sort(
    (a, b) =>
      new Date(a.start_date ?? a.created_at).getTime() -
      new Date(b.start_date ?? b.created_at).getTime()
  );

  // Step 2: reduce into grouped structure
  return sorted.reduce(
    (acc, task) => {
      const dateObj = new Date(task.start_date ?? task.created_at);

      const year = dateObj.getFullYear();
      const monthKey = dateObj
        .toLocaleString('en-US', { month: 'short' })
        .toLowerCase();

      // Month-Year header (translated)
      const monthYear = `${t(`months.${monthKey}`)} ${year}`;

      // Translated due date (same format as notes)
      const dueDateObj = task.due_date
        ? new Date(task.due_date)
        : null;

      const formattedDueDate = dueDateObj
        ? `${dueDateObj.getDate()} ${t(
          `months.${dueDateObj
            .toLocaleString('en-US', { month: 'short' })
            .toLowerCase()}`
        )}, ${dueDateObj.getFullYear()}`
        : '';

      const formattedTask = {
        id: task.id,
        title: task.title,
        user: `${task.contact?.first_name || ''} ${task.contact?.last_name || ''
          }`.trim(),
        startDate: task.formatted_start_date,
        dueDate: formattedDueDate,
        status: task.status || 'Upcoming',
        description: task.description,
        attachments: task.attachments,
      };

      if (!acc[monthYear]) {
        acc[monthYear] = [];
      }

      acc[monthYear].push(formattedTask);

      return acc;
    },
    {} as Record<string, any[]>
  );
}



function TaskCard({
  avatar,
  title,
  user,
  date,
  status,
  onDelete,
  description,
  attachments,
  onEdit,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false)
  const descriptionElement = useRef<HTMLParagraphElement>(null);
  const { t } = useTranslation();
  useEffect(() => {
    if (descriptionElement.current) {
      descriptionElement.current.innerHTML = description;
    }
  }, [description]);

  const statusColorMap = {
    todo: 'bg-yellow-100 text-yellow-600',
    in_progress: 'bg-purple-100 text-purple-600',
    done: 'bg-green-100 text-green-600',
  } as const

  const statusColor = statusColorMap[status as keyof typeof statusColorMap] ?? 'bg-gray-100 text-gray-600'

  const statusLabelMap = {
    todo: t('opportunity.tasks.todo'),
    in_progress: t('opportunity.tasks.in_progress'),
    done: t('common.done'),
  } as const;

  const statusLabel = statusLabelMap[status as keyof typeof statusLabelMap] ?? status

  return (
    <div className='mb-4 flex flex-col gap-3 rounded-xl border p-3 shadow-sm'
      onClick={(e) => { setExpanded(!expanded); e.stopPropagation() }}
    >
      <div className='flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
        <div className='flex w-full flex-col gap-2'>
          <div className='flex w-full flex-col items-start justify-between gap-4 sm:flex-row sm:items-center'>
            <div className='flex flex-col gap-2'>
              <h5 className='text-sm font-semibold text-black'>{title}</h5>

              <div className='flex items-center gap-2'>
                <Avatar className='h-8 w-8'>
                  <AvatarImage src={avatar} alt={avatar || 'User'} />
                  <AvatarFallback>
                    {user ? user.charAt(0).toUpperCase() : 'U'}
                  </AvatarFallback>
                </Avatar>
                <p className='text-sm text-[#535862]'>{user}</p>
              </div>

              {date?.startDate?.length > 0 && (
                <div className='flex items-center gap-2 text-xs text-[#8E8E8E]'>
                  <img
                    src='/images/ClientInfoIcons/calender.svg'
                    alt='calendar'
                    className='h-4 w-4'
                  />
                  <span className='mt-[2px]'>{t("common.start_date")}:</span>
                  <span className='mt-[2px] font-medium text-black'>
                    {date.startDate}
                  </span>
                </div>
              )}
            </div>

            <div className='flex flex-col items-start gap-2 sm:items-end'>
              <span className={`rounded px-2 py-0.5 text-xs font-semibold ${statusColor}`}>
                {statusLabel}
              </span>

              {user && (
                <div className='hidden items-center gap-2 sm:invisible sm:flex'>
                  <Avatar className='h-6 w-6'>
                    <AvatarImage src={avatar} />
                    <AvatarFallback className='text-xs font-bold'>
                      {user?.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                  <p className='text-sm text-[#535862]'>{user}</p>
                </div>
              )}

              {/* {date?.dueDate?.length > 0 && (
                <div className='flex items-center gap-2 text-xs text-[#8E8E8E]'>
                  <img
                    src='/images/ClientInfoIcons/calender.svg'
                    alt='due date'
                    className='h-4 w-4'
                  />
                  <span>Due Date:</span>
                  <span className='font-medium text-black'>{date.dueDate}</span>
                </div>
              )} */}
            </div>
          </div>
        </div>

        <button className="text-gray-400 self-end sm:self-auto"
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.();
          }}
        >
          <Edit className="w-4 h-4" />
        </button>
        <button
          className='self-end text-gray-400 hover:text-red-500 sm:self-auto'
          onClick={onDelete}
        >
          <Trash2 className='h-4 w-4' />
        </button>
      </div>

      {/* 📝 Description Section */}
      {description && (
        <div
          className='cursor-pointer text-sm text-[#535862]'
        >
          <p
            ref={descriptionElement}
            className={`transition-all duration-300 ${expanded
              ? 'line-clamp-none'
              : 'overflow-hidden text-ellipsis whitespace-nowrap line-clamp-2'
              }`}
            title={!expanded ? description : ''}
          >
            <span className='font-semibold text-black'>Description: </span>
            {description}
          </p>
          {!expanded && (description.length > 280 || attachments.length > 0) && (
            <span className='ml-1 text-xs text-blue-600 underline'>Read more</span>
          )}
          {expanded && (
            <span className='ml-1 text-xs text-blue-600 underline'>Read less</span>
          )}
        </div>
      )}
      {attachments.length > 0 && expanded && (
        <div className='px-6 py-3'>
          <hr className='mb-2 w-full border-b-1 border-gray-300' />
          <div className='min-h-32 w-full bg-[#F9F9FF] p-4'>
            <p className='text-sm font-semibold text-black'>{t("common.attachments")}</p>
            <div className='flex flex-wrap gap-2'>
              {attachments.map((attachment, index) => (
                <div
                  key={index}
                  className='flex flex-col justify-between rounded-md border border-gray-300 bg-white p-2'
                >
                  <div className='flex items-center gap-2'>
                    <img
                      src={
                        attachment.type === 'image/jpeg'
                          ? EmailAttachedFile1
                          : EmailAttachedFile
                      }
                      alt={attachment.name}
                      className='h-4 w-4'
                    />
                    <span className='text-xs font-semibold'>
                      {attachment.file_name}
                    </span>
                  </div>
                  <p
                    className='cursor-pointer text-end text-xs text-[var(--crm-btn-color)] hover:text-[var(--crm-btnHover-color)] hover:underline'
                    onClick={(e) => {
                      e.stopPropagation()
                      downloadFile(attachment.url, attachment.file_name)
                    }}
                  >
                    Download
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

type Note = {
  id: string
  author: string
  avatar: string
  content: string
  date: string
  attachments: any[]
}

function transformNotes(rawData: any[], t: any) {
  return rawData.reduce(
    (acc, item) => {


      // Format month & year key ("Aug, 2025")
      const dateObj = new Date(item.date)

      const year = dateObj.getFullYear()
      const day = dateObj.getDate()
      const monthKey = dateObj
        .toLocaleString('en-US', { month: 'short' })
        .toLowerCase()

      const monthYear = `${t(`months.${monthKey}`)} ${year}`

      const formattedDate = `${day} ${t(`months.${monthKey}`)}, ${year}`

      // Construct transformed note
      const note = {
        id: String(item.id),
        author:
          `${item.contact?.first_name || ''} ${item.contact?.last_name || ''}`.trim(),
        avatar: item.contact?.profile || '',
        content: item.note,
        date: formattedDate,
        attachments: item.attachments,
      }

      // Push into grouped object
      if (!acc[monthYear]) {
        acc[monthYear] = []
      }
      acc[monthYear].push(note)

      return acc
    },
    {} as Record<string, any[]>
  )
}

type NoteCardProps = Note & {
  onDelete?: () => void
  onEdit?: () => void
}

function NoteCard({
  author,
  avatar,
  content,
  date,
  onDelete,
  onEdit,
  attachments,
}: NoteCardProps) {
  const [expanded, setExpanded] = useState(false)
  const contentElement = useRef<HTMLParagraphElement>(null);
  const { t } = useTranslation()

  const toggleExpanded = () => setExpanded((prev) => !prev)

  useEffect(() => {
    if (contentElement.current) {
      contentElement.current.innerHTML = content
    }
  }, [content]);

  return (
    <div className='flex flex-col gap-2 rounded-xl border bg-white p-4 shadow-sm'>
      <div className='flex w-full flex-col justify-between gap-4 sm:flex-row'>
        <div className='flex w-full flex-col gap-2'>
          <div className='flex flex-col justify-between gap-2 sm:flex-row sm:items-center'>
            <div className='flex min-w-0 flex-wrap items-center gap-2'>
              {(content.length > 100 || attachments.length > 0) && (
                <button
                  onClick={toggleExpanded}
                  className='w-fit shrink-0 text-xs underline'
                >
                  {expanded ? (
                    <img
                      src='/images/clientdetail/Uparrow.svg'
                      alt='Collapse content'
                      className='text-[#64748B]'
                    />
                  ) : (
                    <img
                      src='/images/clientdetail/Downarrow.svg'
                      alt='Expand content'
                      className=''
                    />
                  )}
                </button>
              )}
              {/* <img
                                src={avatar}
                                alt={author || "Author"}
                                className="w-6 h-6 rounded-full shrink-0"
                            /> */}
              <Avatar className='h-8 w-8'>
                <AvatarImage src={avatar} alt={avatar || 'User'} />
                <AvatarFallback>
                  {author ? author.charAt(0).toUpperCase() : 'U'}
                </AvatarFallback>
              </Avatar>
              <p className='truncate text-sm font-semibold text-black'>
                {author || 'User'}
              </p>
            </div>

            <p className='text-xs whitespace-nowrap text-[#535862]'>{date}</p>
          </div>

          <p
            className={`text-sm text-gray-700 ${!expanded ? 'line-clamp-2' : ''}`}
            ref={contentElement}
          >
            {content}
          </p>
          {attachments.length > 0 && expanded && (
            <div className='px-6 py-3'>
              <hr className='mb-2 w-full border-b-1 border-gray-300' />
              <div className='min-h-32 w-full bg-[#F9F9FF] p-4'>
                <p className='text-sm font-semibold text-black'>{t("common.attachments")}</p>
                <div className='flex flex-wrap gap-2'>
                  {attachments.map((attachment, index) => (
                    <div
                      key={index}
                      className='flex flex-col justify-between rounded-md border border-gray-300 bg-white p-2'
                    >
                      <div className='flex items-center gap-2'>
                        <img
                          src={
                            attachment.type === 'image/jpeg'
                              ? EmailAttachedFile1
                              : EmailAttachedFile
                          }
                          alt={attachment.name}
                          className='h-4 w-4'
                        />
                        <span className='text-xs font-semibold'>
                          {attachment.file_name}
                        </span>
                      </div>
                      <p
                        className='cursor-pointer text-end text-xs text-[var(--crm-btn-color)] hover:text-[var(--crm-btnHover-color)] hover:underline'
                        onClick={(e) => {
                          e.stopPropagation()
                          downloadFile(attachment.url, attachment.file_name)
                        }}
                      >
                        Download
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className='flex sm:items-start justify-end sm:justify-center mt-1 sm:mt-0 gap-3'>
          <button onClick={onEdit} className="text-gray-400 hover:text-blue-500">
            <Pencil className="w-4 h-4" />
          </button>
          <button
            onClick={onDelete}
            className='text-gray-400 hover:text-red-500'
          >
            <Trash2 className='h-4 w-4' />
          </button>
        </div>
      </div>
    </div>
  )
}

type CallRecord = {
  id: number
  contact: {
    phone_no: string | null
  }
  formatted_created_at: string
  formatted_duration: string
  recording_url?: string
}

type TransformedCall = {
  id: string
  number: string
  type: string
  date: string
  time: string
  duration: string
  recording_url?: string
}

function transformCalls(
  rawData: CallRecord[],
  contactDataById: Record<string, any>
) {
  return rawData.reduce(
    (acc, item) => {
      // Convert formatted_created_at into Date object
      const dateObj = new Date(item.formatted_created_at)

      // Group key like "Sep, 2025"
      const monthYear = dateObj.toLocaleString('en-US', {
        month: 'short',
        year: 'numeric',
      })

      // Format date like "Sep 02, 2025"
      const formattedDate = dateObj.toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })

      const time = dateObj.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })

      // Build transformed call object
      const call: TransformedCall = {
        id: String(item.id),
        number: item.contact?.phone_no || '',
        type:
          item.contact?.phone_no &&
            contactDataById?.phone_no === item.contact?.phone_no
            ? 'Personal No'
            : 'Work No',
        date: formattedDate,
        time: time,
        duration: item.formatted_duration,
      }
      if (item?.recording_url) {
        call.recording_url = item.recording_url
      }
      // Push into grouped object
      if (!acc[monthYear]) {
        acc[monthYear] = []
      }
      acc[monthYear].push(call)

      return acc
    },
    {} as Record<string, TransformedCall[]>
  )
}

type CallCardProps = {
  number: string
  type: string
  date: string
  time: string
  duration: string
  recording_url?: string
  onDelete?: () => void
}

function CallCard({
  number,
  type,
  date,
  time,
  duration,
  recording_url,
  onDelete,
}: CallCardProps) {
  return (
    <div className='flex w-full max-w-full flex-col items-start justify-between gap-4 rounded-xl border bg-white p-4 shadow-sm sm:flex-row sm:items-center'>
      <div className='flex flex-col gap-1'>
        <div className='flex items-center gap-2 text-[#455DE4]'>
          <img
            src='/images/ClientInfoIcons/callIn.svg'
            alt='call-in'
            className='h-4 w-4'
          />
          <p className='text-sm font-medium'>{number}</p>
        </div>
        {recording_url && recording_url !== '' && (
          <>
            <div className='flex items-center gap-2'>
              <Videotape className='h-4 w-4 text-red-300' />
              <p className='text-md text-[#8E8E8E]'>Recording</p>
              <AudioPlayerPopup recording_url={recording_url} />
            </div>
          </>
        )}
        <p className='text-xs text-[#8E8E8E]'>{type === 'Work No' ? 'Primary' : 'Primary'}</p>
      </div>

      <div className='flex w-full flex-col justify-between gap-2 sm:w-auto sm:flex-row sm:items-center sm:justify-end sm:gap-4'>
        <div className='flex flex-col items-start gap-1 sm:items-end'>
          <p className='text-xs text-[#535862]'>{date}</p>
          <p className='text-xs text-[#535862]'>{time}</p>
          <p className='text-xs text-gray-500'>
            <span className='text-[#8E8E8E]'>Duration: </span>
            <span className='font-semibold text-black'>{duration}</span>
          </p>
        </div>
        <button onClick={onDelete}>
          <Trash2 className='h-4 w-4 text-gray-400 hover:text-red-500' />
        </button>
      </div>
    </div>
  )
}

const getIndianTime = (date: string) => {
  const d = new Date(date)

  const istTime12 = d.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
  return istTime12
}

const formateMessageLog = (messages: any[]) => {
  const grouped: Record<string, any[]> = {}
  messages.forEach((message) => {
    const msgResponse = JSON.parse(message.response)
    let processedAt = msgResponse?.processed_at
    !processedAt ? (processedAt = message.formatted_created_at) : processedAt
    const time = getIndianTime(processedAt)

    // Extract only the date part (without time)
    const dateKey = format(new Date(processedAt), 'MMM dd, yyyy')

    const formattedMessage: any = {
      id: message.id,
      sender: message.direction === 'outgoing' ? 'me' : 'client',
      name: message.loggable.first_name,
      text: message.message,
      time,
      avatar: message.loggable.profile,
      status:
        msgResponse.hasOwnProperty('error') || message.status === 0
          ? 'failed'
          : 'sent',
    }

    if (!grouped[dateKey]) {
      grouped[dateKey] = []
    }
    if (
      message.hasOwnProperty('template_data') &&
      message.is_template_message
    ) {
      const btnText = message.template_data.components.find(
        (item: any) => item.type === 'BUTTONS'
      )
        ; (formattedMessage.isTemplate = true),
          (formattedMessage.templateData = message.template_data),
          (formattedMessage.templateData.button_text = btnText?.buttons[0].text),
          (formattedMessage.text =
            (message.status === 0 &&
              message.template_data?.preview_text + '\n\n' + message.message) ||
            message.template_data?.preview_text ||
            message.template_data.body ||
            'Template message'),
          (formattedMessage.headerImage = message.template_data?.header?.image
            ? `data:${message.template_data?.header.image.mimeType};base64,${message.template_data?.header.image.data}`
            : message.template_data?.media_urls)
    }
    if (message.attachments.length > 0) {
      formattedMessage.attachments = message.attachments
    }
    grouped[dateKey].push(formattedMessage)
  })

  // Convert object → array for easier rendering
  return Object.entries(grouped).map(([date, msgs]) => ({
    date,
    messages: msgs,
  }))
}

function LoaderComp() {
  return (
    <div className='flex h-full w-full items-center justify-center'>
      <div className='text-center'>
        <div className='mx-auto h-8 w-8 animate-spin rounded-full border-b-2 border-gray-900'></div>
        <p className='mt-2 text-gray-600'>Loading chats...</p>
      </div>
    </div>
  )
}

function MessagesList({
  messages,
  initialMessages,
  isWhatsApp,
  MessageStatusIcon,
}: any) {
  const { t } = useTranslation();
  const getDateLabel = (date: Date) => {
    if (isToday(date)) return t("common.today")
    if (isYesterday(date)) return t("common.yesterday")
    return format(date, 'dd MMM yyyy')
  }

  let lastDate = ''
  const downloadFileFromChat = (url: any, name: any) => {
    const link = document.createElement('a')
    link.href = url
    link.download = name
    link.target = '_blank'
    link.click()
  }
  return (
    <div className='space-y-4'>
      {messages.length === 0 && initialMessages.length > 0 ? (
        <LoaderComp />
      ) : (
        messages.map((msg: any) => {
          const msgDate = new Date(msg.timeStamp || msg.date)
          return msg.messages.map((msg: any) => {
            const isMe = msg.sender === 'me'
            const dateLabel = getDateLabel(msgDate)

            const showDate = dateLabel !== lastDate
            lastDate = dateLabel
            return (
              <div key={msg.id} className='space-y-2'>
                {showDate && (
                  <div className='my-2 flex justify-center text-xs text-gray-400'>
                    {dateLabel}
                  </div>
                )}

                <div
                  className={`flex ${isMe ? 'justify-end' : 'justify-start'
                    } items-start`}
                >
                  {!isMe && (
                    <Avatar className='w-8 h-8 rounded-full mr-2 flex-shrink-0'>
                      <AvatarImage src={msg.avatar} alt={msg.name} />
                      <AvatarFallback className={`font-bold text-xs`}>{msg.name[0]}</AvatarFallback>
                    </Avatar>
                  )}
                  <div
                    className={`max-w-[80%] sm:max-w-[75%] md:max-w-[70%] ${isMe ? 'text-right' : 'text-left'
                      }`}
                  >
                    {!isMe && (
                      <div className='mb-1 ml-1 text-xs break-words text-gray-500'>
                        {msg.name}
                      </div>
                    )}

                    <div
                      className={`inline-block rounded-2xl px-4 py-2 text-sm break-words ${isMe
                        ? isWhatsApp
                          ? msg.status === 'failed'
                            ? 'border border-red-300 bg-red-100 text-red-300'
                            : 'bg-[#25D366] text-white'
                          : msg.status === 'failed'
                            ? 'border border-red-300 bg-red-100 text-red-300'
                            : 'bg-[#007AFF] text-white'
                        : 'bg-[#F1F1F1] text-gray-900'
                        } ${msg.isTemplate ? 'border-l-2 border-l-[var(--crm-btn-color)]' : ''}`}
                    >
                      {/* Template Message with Header Image */}
                      {msg.isTemplate && msg.headerImage && (
                        <div className='mt-6 mb-2 flex w-full items-center justify-center'>
                          {(() => {
                            const data = msg.headerImage

                            if (data?.IMAGE) {
                              return (
                                <img
                                  src={data.IMAGE.url}
                                  alt='Template Header'
                                  className='h-40 w-full max-w-[300px] rounded-lg object-cover'
                                />
                              )
                            } else if (data?.VIDEO) {
                              return (
                                <video
                                  controls
                                  className='h-40 w-full max-w-[300px] rounded-lg object-cover'
                                >
                                  <source
                                    src={data.VIDEO.url}
                                    type='video/mp4'
                                  />
                                  Your browser does not support the video tag.
                                </video>
                              )
                            } else if (data?.PDF) {
                              return (
                                <a
                                  href={data.PDF.url}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  className='flex h-40 w-full max-w-[300px] items-center justify-center rounded-lg border bg-gray-100 font-medium text-blue-600 hover:underline'
                                >
                                  📄 View PDF
                                </a>
                              )
                            } else if (data?.LOCATION) {
                              const { latitude, longitude, name } =
                                data.LOCATION
                              return (
                                <iframe
                                  src={`https://maps.google.com/maps?q=${latitude},${longitude}&z=15&output=embed`}
                                  className='h-40 w-full max-w-[300px] rounded-lg'
                                  title={name || 'Location Preview'}
                                ></iframe>
                              )
                            } else {
                              return (
                                <div className='flex h-40 w-full max-w-[300px] items-center justify-center rounded-lg bg-gray-200 text-sm text-gray-500'>
                                  No Preview Available
                                </div>
                              )
                            }
                          })()}
                        </div>
                      )}
                      {/* Template Badge */}
                      {msg.isTemplate && (
                        <div className='mb-1 flex items-center gap-1 text-[10px] opacity-60'>
                          <span className='rounded bg-blue-500 px-1 py-0.5 text-[8px] text-white'>
                            TEMPLATE
                          </span>
                          {msg.templateData?.name && (
                            <span className='truncate'>
                              {msg.templateData.name}
                            </span>
                          )}
                        </div>
                      )}

                      {msg.text && (
                        <div className='whitespace-pre-line'>{msg.text}</div>
                      )}
                      {msg.attachments && msg.attachments.length > 0 && (
                        <MessageAttachments
                          msg={msg}
                          downloadFileFromChat={downloadFileFromChat}
                        />
                      )}
                      {/* Template Button Display */}
                      {msg.isTemplate && msg.templateData?.button_text && (
                        <Button className='mt-2 w-full rounded-lg bg-[var(--crm-btn-color)] p-2 hover:bg-[var(--crm-btnHover-color)]'>
                          <div className='flex items-center justify-center gap-1 text-xs opacity-80'>
                            <span>{msg.templateData.button_text}</span>
                          </div>
                        </Button>
                      )}

                      <div
                        className={`mt-1 flex items-center gap-1 text-[10px] ${isMe
                          ? msg.status === 'failed'
                            ? 'justify-end text-red-600'
                            : 'justify-end text-white opacity-70'
                          : 'justify-start text-gray-400'
                          }`}
                      >
                        <span>{msg.time}</span>
                        {isMe && MessageStatusIcon && (
                          <MessageStatusIcon status={msg.status} />
                        )}
                        {/* Fallback status icon if MessageStatusIcon is not provided */}
                        {isMe && !MessageStatusIcon && (
                          <>
                            {msg.status === 'failed' ? (
                              <X className='h-3 w-3 text-red-500' />
                            ) : msg.status === 'sending' ? (
                              <Loader2 className='h-3 w-3 animate-spin opacity-70' />
                            ) : msg.status === 'delivered' ? (
                              <CheckCheck className='h-3 w-3 opacity-70' />
                            ) : msg.status === 'sent' ? (
                              <Check className='h-3 w-3 opacity-70' />
                            ) : (
                              <CheckCheck className='h-3 w-3 opacity-70' />
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {/* Failed Message Retry Option */}
                    {/* {isMe && msg.status === 'failed' && (
                                            <div className="mt-1 text-right">
                                                <button
                                                    className="text-xs text-red-600 hover:text-red-800 underline"
                                                    onClick={() => {
                                                        // Add retry logic here
                                                        console.log('Retry message:', msg.id);
                                                    }}
                                                >
                                                    Retry
                                                </button>
                                            </div>
                                        )} */}
                  </div>
                </div>
              </div>
            )
          })
        })
      )}
    </div>
  )
}

interface Message {
  id: number
  sender: 'me' | 'other'
  name: string
  text: string
  time: string
  status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed'
  isTemplate?: boolean
  templateData?: any
  headerImage?: string
}

interface ChatSectionProps {
  isWhatsApp: boolean
  initialMessages: any[]
  contactId: number
  canSendCustomMessage: boolean
  contactData: any
}

function ChatSection({
  isWhatsApp,
  initialMessages,
  contactId,
  canSendCustomMessage,
  contactData,
}: ChatSectionProps) {
  const navigate = useNavigate()
  const { identifier }: any = useParams({ strict: false })
  const [messages, setMessages] = useState<any[]>([])
  const [input, setInput] = useState('')
  const [fromPopOverOpen, setFromPopOverOpen] = useState(false)
  const [toPopOverOpen, setToPopOverOpen] = useState(false)
  const [showEmojiPicker, setShowEmojiPicker] = useState(false)
  const [loading, setIsLoading] = useState(false)
  const [attachmentFileTrigger, setAttachmentFileTrigger] = useState(false)
  const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null)
  const [attachments, setAttachments] = useState<File[]>([])
  // const [twilioStatus, setTwilioStatus] = useState(false);
  const twilioStatus = useConnectionStatusStore(
    (state) => state.twilioConnectionStatus
  )
  // const [twilioConfig, setTwilioConfig] = useState<any>({});
  const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
  const whatsAppConfig = useConnectionStatusStore(
    (state) => state.whatsAppConfig
  )
  // const fileInputFromDeviceRef = useRef<HTMLInputElement | null>(null);
  const emojis = [
    '😀',
    '😃',
    '😄',
    '😁',
    '😅',
    '😂',
    '🤣',
    '😊',
    '😍',
    '🥰',
    '😘',
    '😎',
    '🤩',
    '🤔',
    '😏',
    '🙄',
    '😢',
    '😭',
    '😡',
    '🤯',
    '👍',
    '👎',
    '👏',
    '🙌',
    '🤝',
    '🙏',
    '👌',
    '✌️',
    '🤞',
    '👊',
    '❤️',
    '💔',
    '💕',
    '💖',
    '💯',
    '🔥',
    '⭐',
    '🌟',
    '⚡',
    '🌈',
    '🎉',
    '🥳',
    '🍀',
    '☀️',
    '🌙',
    '🌍',
    '📞',
    '💬',
    '✅',
    '❌',
  ]

  // Store states
  const isAnyThingChangedInContactDetails = useContactStore(
    (state) => state.isAnyThingChangedInContactDetails
  )
  const setIsAnyThingChangedInContactDetails = useContactStore(
    (state) => state.setIsAnyThingChangedInContactDetails
  )
  const selectedWhatsAppTemplate = useContactStore(
    (state) => state.selectedWhatsAppTemplate
  )
  const setSelectedWhatsAppTemplate = useContactStore(
    (state) => state.setSelectedWhatsAppTemplate
  )

  // Modal states
  const [openStartWithTemplateModal, setOpenStartWithTemplateModal] =
    useState(false)
  const [openStartWithTemplate, setOpenStartWithTemplate] = useState(false)
  const [templateList, setTemplateList] = useState([])
  const [templateSend, setTemplateSend] = useState(false)
  // const [whatsAppStatus, setWhatsAppStatus] = useState(false);
  const whatsAppStatus = useConnectionStatusStore(
    (state) => state.whatsAppConnectionStatus
  )


  // Phone numbers
  const SMSfromNumbersArray = twilioConfig
    ? [twilioConfig['TWILIO_FROM']]
    : ['']
  // const SMStoNumbersArray = ["+919019095749"]
  const WHATSAPPfromNumbersArray = whatsAppConfig
    ? [whatsAppConfig['whatsapp_from_number']]
    : ['']
  // const WHATSAPPtoNumbersArray = ["+918105231859"]

  const handleEmojiClick = (emoji: string) => {
    setInput(input + emoji)
  }

  // Enhanced payload validation for templates
  const isPayloadValid = (payload: any) => {
    return (
      payload.type?.trim() !== '' &&
      payload.contact_id !== null &&
      payload.contact_id !== undefined &&
      payload.contact_id !== 0 &&
      payload.phone_no !== null &&
      (payload.message?.trim() !== '' || payload.template_data)
    )
  }

  // Prepare WhatsApp template message payload
  const prepareTemplatePayload = (templateData: any) => {
    const payload: any = {
      type: 'WHATSAPP',
      contact_id: contactId,
      phone_no: contactData?.phone_no?.replace(/\D/g, ''),
      template_id: templateData.id,
      message: templateData.preview_text,
    }

    return payload
  }

  // Create message object for UI display
  const createMessageFromTemplate = (
    templateData: any,
    messageId: number
  ): Message => {
    const displayText =
      templateData.preview_text || templateData.body || 'Template message'
    return {
      id: messageId,
      sender: 'me',
      name: 'You',
      text: displayText,
      time: new Date().toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'sending',
      isTemplate: true,
      templateData: templateData,
      headerImage: templateData.header?.image
        ? `data:${templateData.header.image.mimeType};base64,${templateData.header.image.data}`
        : undefined,
    }
  }

  // Update message status
  const updateMessageStatus = (
    messageId: number,
    status: Message['status']
  ) => {
    setMessages((prev) => {
      return prev.map((group) => ({
        ...group,
        messages: group.messages.map((msg: Message) =>
          msg.id === messageId ? { ...msg, status } : msg
        ),
      }))
    })
  }

  // Add message to chat
  const addMessageToChat = (newMessage: Message) => {
    setMessages((prev) => {
      const today = new Date().toDateString()
      const existingDateGroup = prev.find(
        (group) => new Date(group.date).toDateString() === today
      )

      if (existingDateGroup) {
        return prev.map((group) =>
          new Date(group.date).toDateString() === today
            ? { ...group, messages: [...group.messages, newMessage] }
            : group
        )
      } else {
        return [
          ...prev,
          {
            date: new Date(),
            messages: [newMessage],
          },
        ]
      }
    })
  }

  // Handle template send
  const handleTemplateSend = async () => {
    if (!selectedWhatsAppTemplate) {
      toast.error(t('opportunity.edit_opportunity.validation_select_template'), { duration: 3000 })
      return
    }

    const messageId = Date.now()
    const templateMessage = createMessageFromTemplate(
      selectedWhatsAppTemplate,
      messageId
    )
    const templatePayload = prepareTemplatePayload(selectedWhatsAppTemplate)

    console.log('Sending template payload:', templatePayload)

    // Add message to UI immediately
    addMessageToChat(templateMessage)
    setIsLoading(true)

    try {
      // Validate payload
      if (!isPayloadValid(templatePayload)) {
        console.error('Invalid template payload:', templatePayload)
        throw new Error('Invalid template payload')
      }

      // Send template message
      await sendMessage(templatePayload)

      // Update message status to sent
      updateMessageStatus(messageId, 'sent')

      // Simulate delivery status (you can replace with actual webhook/polling)
      setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000)

      setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
      toast.success(t('opportunity.edit_opportunity.template_message_sent_successfully'), { duration: 3000 })

      // Clear selected template and close modals
      setSelectedWhatsAppTemplate(null as any)
      setOpenStartWithTemplate(false)
      setOpenStartWithTemplateModal(false)
    } catch (error) {
      console.error('Error sending template:', error)
      updateMessageStatus(messageId, 'failed')
      toast.error(t('opportunity.edit_opportunity.template_message_send_failed'), { duration: 3000 })
    } finally {
      setIsLoading(false)
    }
  }

  // Regular message send (existing functionality)
  const handleSend = async (number: string) => {
    if (!input.trim()) return

    const messageId = Date.now()
    const request = {
      type: isWhatsApp ? 'WHATSAPP' : 'SMS',
      contact_id: contactId,
      // phone_no: isWhatsApp ? '+918105231859' : '+919019095749',
      phone_no: number,
      message: input,
    }

    if (isPayloadValid(request)) {
      const newMessage: Message = {
        id: messageId,
        sender: 'me',
        name: 'You',
        text: input.trim(),
        time: new Date().toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        status: 'sending',
      }

      addMessageToChat(newMessage)
      setIsLoading(true)

      try {
        await sendMessage(request)
        updateMessageStatus(messageId, 'sent')

        // Simulate delivery status
        setTimeout(() => updateMessageStatus(messageId, 'delivered'), 2000)

        setIsAnyThingChangedInContactDetails(!isAnyThingChangedInContactDetails)
        toast.success(t('opportunity.edit_opportunity.message_sent_successfully'), { duration: 3000 })
      } catch (error) {
        console.error('Error sending message:', error)
        updateMessageStatus(messageId, 'failed')
        toast.error(t('opportunity.edit_opportunity.message_send_failed'), { duration: 3000 })
      } finally {
        setIsLoading(false)
      }

      setInput('')
    } else {
      toast.error(t('check_message_details'), { duration: 3000 })
    }
  }

  const handleDeviceUploadClick = () => {
    // Trigger hidden file input click
    fileInputFromDeviceRef.current?.click()
  }

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files
    if (files && files.length > 0) {
      setAttachmentFileTrigger(true)
      const newFiles = Array.from(files)
      setAttachments((prev) => [...prev, ...newFiles])
    }
  }

  // Message status icon component
  const MessageStatusIcon = ({ status }: { status?: Message['status'] }) => {
    switch (status) {
      case 'sending':
        return <Loader2 className='h-3 w-3 animate-spin opacity-70' />
      case 'sent':
        return <Check className='h-3 w-3 opacity-70' />
      case 'delivered':
        return <CheckCheck className='h-3 w-3 opacity-70' />
      case 'read':
        return <CheckCheck className='h-3 w-3 text-blue-500' />
      case 'failed':
        return <X className='h-3 w-3 text-red-500' />
      default:
        return null
    }
  }

  useEffect(() => {
    setMessages(
      [...initialMessages].reverse().map((group: any) => ({
        ...group,
        messages: [...group.messages].reverse(),
      }))
    )
  }, [initialMessages])

  // Listen for template selection and auto-send
  useEffect(() => {
    if (
      selectedWhatsAppTemplate &&
      openStartWithTemplate === false &&
      templateSend
    ) {
      // Template was prepared, now send it
      handleTemplateSend()
    }
  }, [selectedWhatsAppTemplate])
  const { t } = useTranslation();

  return (
    <>
      <div className='flex h-auto flex-col justify-between'>
        <div className='sticky top-0 flex flex-col items-start justify-between gap-2 border-b bg-white p-3 sm:flex-row sm:items-center'>
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8">
              <AvatarImage src={contactData?.profile} />
              <AvatarFallback>{contactData?.first_name?.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{contactData?.first_name}</span>
          </div>

          <div className='flex flex-wrap items-center gap-6 text-sm text-gray-500 lg:justify-end'>
            {/* From */}
            <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
              <PopoverTrigger asChild>
                <button className='flex items-center gap-2 hover:text-gray-700 min-w-30 justify-between'>
                  <div className='flex items-center gap-1'>
                    <span>{t("opportunity.text.from")}: </span>
                    <span className="font-medium text-gray-800">{isWhatsApp ? whatsAppConfig['whatsapp_from_number'] : twilioConfig['TWILIO_FROM'] && twilioConfig['TWILIO_FROM'].replace(/\D/g, "")}</span>
                  </div>
                </button>
              </PopoverTrigger>
              <PopoverContent className='flex w-40 flex-col gap-1'>
                {(isWhatsApp
                  ? WHATSAPPfromNumbersArray
                  : SMSfromNumbersArray
                ).map((num) => (
                  <span
                    key={num}
                    onClick={() => {
                      setFromPopOverOpen(false)
                    }}
                    className='hover:text-muted-foreground cursor-pointer border-b p-2 text-sm'
                  >
                    {num?.replace(/\D/g, "")}
                  </span>
                ))}
              </PopoverContent>
            </Popover>

            {/* To */}
            <Popover open={toPopOverOpen} onOpenChange={setToPopOverOpen}>
              <PopoverTrigger asChild>
                <button className='flex w-auto flex-wrap items-center justify-between gap-1 hover:text-gray-700'>
                  <div className='flex items-center gap-1'>
                    <span>{t("opportunity.text.to")}: </span>
                    <span className="font-medium text-gray-800">{isWhatsApp ? formatPhoneNumber(contactData?.phone_no?.replace(/\D/g, "") ?? t("common.na")) : formatPhoneNumber(contactData?.phone_no ?? t("common.na"))}</span>
                  </div>
                </button>
              </PopoverTrigger>
              <PopoverContent className='flex w-auto flex-col gap-1'>
                {[contactData?.phone_no?.replace(/\D/g, '')].map((num) => (
                  <span
                    key={num}
                    onClick={() => {
                      setToPopOverOpen(false)
                    }}
                    className='hover:text-muted-foreground cursor-pointer border-b p-2 text-sm'
                  >
                    {formatPhoneNumber(num)}
                  </span>
                ))}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className=''>
          <div className='flex-1 space-y-4 overflow-y-auto bg-white p-3 max-h-[calc(80vh-250px)]'>
            {messages.length === 0 ? (
              // <img src={EmptyMsgState} alt='' className='mx-auto' />
              <EmptyCardState
                imageSrc={EmptyNoText}
                title={t("opportunity.text.no_message")}
                description={t("opportunity.text.start_new_chat")}
              // secondaryButton={{ label: 'Refresh', onClick: () => {} }}
              />
            ) : (
              <MessagesList
                messages={messages}
                initialMessages={initialMessages}
                isWhatsApp={isWhatsApp}
                MessageStatusIcon={MessageStatusIcon}
              />
            )}
          </div>
          <div className=''>
            {attachmentFileTrigger ? (
              <MediaPreview
                setOpen={setAttachmentFileTrigger}
                setAttachments={setAttachments}
                attachments={attachments}
                callBack={handleSend}
                contactData={contactData}
              />
            ) : (
              <>
                {!isWhatsApp ||
                  (canSendCustomMessage &&
                    isWhatsApp &&
                    contactData.dnd_whatsapp !== 1) ? (
                  contactData.dnd_sms === 1 ? (
                    <div className='text-center text-sm text-gray-500'>
                      {t("common.do_not_complete_api")}
                    </div>
                  ) : twilioStatus ?
                    (!contactData?.phone_no) ? (
                      <div className='text-center text-sm text-gray-500'>
                        {t("contact.details.sms.phone_no_miss")}
                      </div>
                    ) :
                      (
                        <div className='sticky bottom-0 bg-white border-t p-3 flex flex-wrap sm:flex-nowrap items-center gap-2'>
                          <Popover
                            open={showEmojiPicker}
                            onOpenChange={setShowEmojiPicker}
                          >
                            <PopoverTrigger asChild>
                              <div data-popover-trigger>
                                <Button variant='ghost' size='icon'>
                                  <Smile className='h-5 w-5' />
                                </Button>
                              </div>
                            </PopoverTrigger>
                            <PopoverContent className='max-h-[345px] w-full overflow-y-scroll'>
                              <div className='grid grid-cols-5 gap-2 p-2'>
                                {emojis.map((emoji) => (
                                  <Button
                                    key={emoji}
                                    className='rounded p-2 text-lg transition-colors hover:bg-gray-100'
                                    variant='ghost'
                                    onClick={() => {
                                      handleEmojiClick(emoji)
                                      // setShowEmojiPicker(false);
                                    }}
                                  >
                                    {emoji}
                                  </Button>
                                ))}
                              </div>
                            </PopoverContent>
                          </Popover>

                          <input
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) =>
                              e.key === 'Enter' &&
                              handleSend(contactData?.phone_no?.replace(/\D/g, ''))
                            }
                            className='flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto'
                            placeholder={t("common.start_typing")}
                          />

                          {isWhatsApp && (
                            <Popover>
                              <PopoverTrigger asChild>
                                <img
                                  src='/images/ClientInfoIcons/linkIcon1.svg'
                                  alt='linkIcon'
                                  className='h-4 w-4 cursor-pointer'
                                />
                              </PopoverTrigger>
                              <PopoverContent
                                className='w-auto p-0'
                                side='top'
                                align='end'
                              >
                                <div className='flex flex-col gap-2'>
                                  <div
                                    className='flex h-full cursor-pointer items-center gap-2 px-4 py-4 hover:rounded-lg hover:bg-[#F3F4F8]'
                                    onClick={handleDeviceUploadClick}
                                  >
                                    <img
                                      src={uploadFromDeviceIcon}
                                      alt='Upload From Device'
                                    />
                                    <span className='text-xs font-semibold'>
                                      Upload from Device
                                    </span>
                                  </div>

                                  <input
                                    type='file'
                                    ref={fileInputFromDeviceRef}
                                    className='hidden'
                                    onChange={handleFileChange}
                                    accept='.jpg,.jpeg,.png,.pdf,.doc,.docx,.mp4'
                                  />

                                  {/* <div
                                                className="flex items-center gap-2 cursor-pointer hover:bg-[#F3F4F8] h-full py-2 px-4"
                                                onClick={() => {
                                                    console.log("Open media storage picker");
                                                }}
                                            >
                                                <img src={uploadFromMediaIcon} alt="Upload From Media" />
                                                <span className="text-xs font-semibold">Upload from Media Storage</span>
                                            </div> */}
                                </div>
                              </PopoverContent>
                            </Popover>
                          )}

                          <button
                            onClick={() =>
                              handleSend(contactData?.phone_no?.replace(/\D/g, ''))
                            }
                            disabled={input === ''}
                          >
                            {loading ? (
                              <Loader2 className='mr-2 h-4 w-4 animate-spin' />
                            ) : (
                              <>
                                {input.trim() === '' ? (
                                  <img
                                    src='/images/ClientInfoIcons/send.svg'
                                    alt='send'
                                    className='h-4 w-4'
                                  />
                                ) : (
                                  <img
                                    src='/images/ClientInfoIcons/papersend.svg'
                                    alt='send'
                                    className='h-4 w-4'
                                  />
                                )}
                              </>
                            )}
                          </button>
                        </div>
                      ) : (
                      <div className='sticky bottom-0 flex flex-wrap items-center justify-center gap-2 border-t bg-white p-3 sm:flex-nowrap'>
                        <Button
                          variant='default'
                          className=' rounded-md bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                          onClick={() =>
                            navigate({ to: `/${identifier}/integrations` })
                          }
                        >
                          {t("contact.details.calls.connect_twilio")}
                        </Button>
                      </div>
                    )
                ) : contactData.dnd_whatsapp === 1 ? (
                  <div className='text-center text-sm text-gray-500'>
                    {t("common.do_not_complete_api")}
                  </div>
                ) : contactData.dnd_whatsapp === 0 && whatsAppStatus ?
                  (!contactData?.phone_no) ? (
                    <div className='text-center text-sm text-gray-500'>
                      {t("contact.details.sms.phone_no_miss")}
                    </div>
                  ) :
                    (
                      <div className='sticky bottom-0 flex flex-wrap items-center gap-2 border-t bg-white p-3 sm:flex-nowrap'>
                        <div
                          className='flex w-full items-center justify-between'
                          onClick={() => setOpenStartWithTemplate(true)}
                        >
                          <p className='text-xs font-semibold'>
                            {t("contact.details.whatsapp_messanger.template_miss_msg")}
                          </p>
                          <p className='cursor-pointer text-xs font-semibold text-[var(--crm-btn-color)]'>
                            {t("contact.details.whatsapp_messanger.use_template")}
                          </p>
                        </div>
                      </div>
                    ) : (
                    <div className='sticky bottom-0 flex flex-wrap items-center justify-center gap-2 border-t bg-white p-3 sm:flex-nowrap'>
                      <Button
                        variant='default'
                        className=' rounded-md bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                        onClick={() => navigate({ to: `/${identifier}/integrations` })}
                      >
                        {t("contact.details.whatsapp_messanger.connect_whatsapp")}
                      </Button>
                    </div>
                  )}
              </>
            )}
          </div>

        </div>
      </div>



      <StartWithTemplateModal
        open={openStartWithTemplateModal}
        setOpen={setOpenStartWithTemplateModal}
        setOpenTemplateEdit={setOpenStartWithTemplate}
        setTemplateList={setTemplateList}
        templateList={templateList}
      />
      <WhatsAppTemplatePopup
        open={openStartWithTemplate}
        setOpen={setOpenStartWithTemplate}
        setTemplateSend={setTemplateSend}
        setTemplateList={setTemplateList}
        templateList={templateList}
      />
    </>
  )
}

// ðŸ"¥ Import from common component
import {
  EmailCard,
  // handlePrint, 
  createDownloadHandler
} from '@/components/EmailThreadComponent'
import { useOpportunitiesStore } from '@/stores/opportunitiesStore'
import { GroupedListRenderer } from '../common/GroupedListRenderer'
import { SourceSearch } from '@/components/searchable-dropdowns/source-search'
import { DocumentViewer } from '@/components/DocumentViewer'
import { TagMultiSelect } from '@/components/searchable-dropdowns/tag-search'
import { formatPhoneNumber } from '@/utils/numberFormat'

type Email = {
  id: string
  author: string
  avatar: string
  subject: string
  content: string
  date: string
  tagCount?: number
  isStarred?: boolean
  isImportant?: boolean
}

type EmailHistoryProps = {
  groupedEmails: any
  onDelete?: (id: string) => void
  editOpportunityActiveTab?: string
  showCreationModel?: boolean
  setOpenConfirmDelete: any
  refreshData: any
  searchEmailLogs: any
  toEmail: any
  setShowCreationModel: any
}

// ðŸ"¥ Helper function to normalize file URLs
const normalizeFileUrl = (url: string) => {
  if (import.meta.env.DEV) {
    return url.replace(/^http:\/\/localhost\/crm\/backend\/public\/+/, '/')
  }
  return url
}

// ðŸ"¥ Create download handler with URL normalization
const downloadFile = createDownloadHandler(normalizeFileUrl)

function formatEmail(email: any) {
  return {
    id: String(email.id),
    author: email.status === "SENT" ? `${email.employee?.first_name} ${email.employee?.last_name || ''}` : `${email.contact?.first_name} ${email.contact?.last_name || ''}`.trim(),
    avatar: email.contact?.profile || '',
    subject: email.subject,
    content: email.body,
    date: email.formatted_sent_at,
    tagCount: email.attachments?.length || undefined,
    isStarred: email.is_favorite || false,
    isImportant: email.is_important || false,
    emails: {
      to: email.to_email,
      cc: Array.isArray(email.cc) ? email.cc.join(', ') : email.cc,
      bcc: Array.isArray(email.bcc) ? email.bcc.join(', ') : email.bcc,
    },
    email: email?.contact?.email,
    contactId: email?.contact?.id,
    attachments: email.attachments || [],
    replies: email.replies.map((reply: any) => formatEmail(reply)),
    employee: email?.employee,
    status: email.status
  }
}

function groupEmailsByMonth(data: any, t: any) {
  return data.reduce((acc: Record<string, Email[]>, email: any) => {
    const dateObj = new Date(email.sent_at)
    const year = dateObj.getFullYear();
    const monthKey = dateObj
      .toLocaleString('en-US', { month: 'short' })
      .toLowerCase();

    // Month-Year header (translated)
    const monthYear = `${t(`months.${monthKey}`)} ${year}`;
    // const monthYear = dateObj.toLocaleString('en-US', {
    //   month: 'short',
    //   year: 'numeric',
    // })

    const formattedEmail = formatEmail(email)

    if (!acc[monthYear]) {
      acc[monthYear] = []
    }
    acc[monthYear].push(formattedEmail)

    return acc
  }, {})
}

function EmailHistory({
  groupedEmails,
  onDelete,
  editOpportunityActiveTab,
  showCreationModel,
  setOpenConfirmDelete,
  refreshData,
  searchEmailLogs,
  toEmail,
  // setShowCreationModel,
}: EmailHistoryProps) {

  // ðŸ"¥ Star handler using common component's interface
  const handleStar = async (id: any, isStarred: boolean | number) => {
    try {
      await updateEmailLog(id, { is_favorite: isStarred ? 1 : 0, is_read: 1 })
      refreshData()
      toast.success(
        `${t("common.email_marked_as")} ${isStarred ? t("common.favorite") : t("common.normal")}.`,
        { duration: 3000 }
      );
    } catch (error) {
      toast.error(t("common.failed_to_mark_as_star"), { duration: 3000 })
    }
  }

  const isEmpty =
    Object.keys(groupedEmails).length === 0 ||
    Object.values(groupedEmails).every((emails: any) => emails.length === 0)

  if (isEmpty) {
    const { t } = useTranslation();

    return (
      <div>
        {showCreationModel && (
          <CreationModel
            mode={editOpportunityActiveTab}
            refreshData={refreshData}
            profileData={toEmail}
          />
        )}
        <div className='rounded-xl p-4 text-center text-sm text-gray-500'>
          {!showCreationModel && (
            <EmptyCardState
              imageSrc={EmptyNoEmail}
              title={t("opportunity.email.clear_inbox")}
              description={t("opportunity.email.no_email_message")}
            // primaryButton={{
            //   label: 'Compose',
            //   onClick: () => setShowCreationModel(!showCreationModel),
            // }}
            />
          )}
        </div>
      </div>
    )
  }
  const { t } = useTranslation();

  return (
    <div className='flex flex-col gap-6'>
      {showCreationModel && (
        <CreationModel
          mode={editOpportunityActiveTab}
          refreshData={refreshData}
          profileData={toEmail}
        />
      )}

      <GroupedListRenderer
        data={groupedEmails}
        search={searchEmailLogs}
        searchFields={["author", "subject", "content"]}
        emptyAllMessage={
          !showCreationModel && (
            <EmptyCardState
              imageSrc={EmptyNoEmail}
              title={t("opportunity.email.clear_inbox")}
              description={t("opportunity.email.no_email_message")}
            // primaryButton={{
            //   label: 'Compose',
            //   onClick: () => setShowCreationModel(!showCreationModel),
            // }}
            />
          )
        }
        renderItem={(email: any) => (
          <EmailCard
            key={email.id}
            email={email}
            onDelete={() => {
              setOpenConfirmDelete(true)
              onDelete?.(email.id)
            }}
            onStar={handleStar}
            onRefresh={refreshData}
            downloadFile={downloadFile}
            ReplyComponent={ReplyEditor}
            showPrintButton={true}
            showDeleteButton={true}
            showStarButton={true}
            showReplyButton={true}
            autoExpandFirst={false}
            collapsible={true}
            showSubjectHeader={true}
          />
        )}
      />
    </div>
  )
}

const DatePickerInput = ({
  control,
  name,
  label,
}: {
  control: any
  name: string
  label?: string
  placeholder?: string
}) => {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field }) => {
        const dateValue: Date | undefined =
          field.value instanceof Date
            ? field.value
            : typeof field.value === 'string' && field.value !== ''
              ? new Date(field.value)
              : undefined
        const { t } = useTranslation();

        return (
          <FormItem className='flex flex-col'>
            {label && <FormLabel>{label}</FormLabel>}
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant='outline'
                    className={cn(
                      'w-full pl-3 text-left font-normal border border-gray-300 bg-white',
                      !dateValue && 'text-muted-foreground'
                    )}
                  >
                    {dateValue ? (
                      format(dateValue, 'PPP')
                    ) : (
                      <span>{t("opportunity.edit_opportunity.pick_a_date")}</span>
                    )}
                    <img
                      src='/images/clientdetail/calenderIcon.svg'
                      alt='calendar icon'
                      className='ml-auto h-4 w-4'
                    />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className='w-auto p-0 z-[9]' align='start'>
                <Calendar
                  mode='single'
                  selected={dateValue}
                  onSelect={field.onChange}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            <FormMessage />
          </FormItem>
        )
      }}
    />
  )
}

type FormValues = {
  primaryContactName: string
  primaryEmail: string
  primaryPhoneNo: string
  additionalContacts: number[]
  opportunityName: string
  pipelineId: number | null
  stageId: number | null
  statusId: number | null
  opportunityValue: string
  ownerId: number | null
  followerId: number | null
  businessName: string
  opportunitySource: string
  tags: number[]
  industryTypeId: number | null
  followUpId: number | null
  expectedClosingDate: string | null
  estimatedMoveInDate: string | null
  industry: string | null
  priority: string | null
  interestedId: number | null
  intendedClosingDay: string | null
  notesModifiedDate: string | null
  attachments?: File[] | null
  source_id: number | null
  followers: number[]
  phone_no: string
}

type OpportunityDetailProps = {
  data: any
}

function normalizeOpportunityData(apiData: any): FormValues {
  if (!apiData) {
    return {
      primaryContactName: '',
      primaryEmail: '',
      primaryPhoneNo: '',
      additionalContacts: [],
      opportunityName: '',
      pipelineId: null,
      stageId: null,
      statusId: null,
      opportunityValue: '',
      ownerId: null,
      followerId: null,
      businessName: '',
      opportunitySource: '',
      tags: [],
      industryTypeId: null,
      followUpId: null,
      expectedClosingDate: null,
      estimatedMoveInDate: null,
      industry: null,
      priority: null,
      interestedId: null,
      intendedClosingDay: null,
      notesModifiedDate: null,
      attachments: null,
      source_id: null,
      followers: [],
      phone_no: '',
    }
  }

  return {
    primaryContactName: apiData?.contact
      ? `${apiData.contact.first_name || ''} ${apiData.contact.last_name || ''}`.trim()
      : '',
    primaryEmail: apiData?.contact?.email ?? '',
    primaryPhoneNo: apiData?.contact?.phone_no ?? apiData?.phone_no ?? '',
    additionalContacts:
      apiData?.additional_contacts?.map((c: any) => c.id) ?? [],

    opportunityName: apiData?.opportunity_name ?? '',
    pipelineId: apiData?.pipeline?.id ?? apiData?.pipline_id ?? null,
    // stageId: apiData?.stage?.id ?? apiData?.opportunity_stage_id ?? null,
    stageId:
      apiData?.stage?.id ??
      apiData?.opportunity_stage_id ??
      apiData?.opportunityStage?.id ??
      null,

    // statusId: apiData?.status?.id ?? apiData?.opportunity_status_id ?? null,
    statusId:
      apiData?.status?.id ??
      apiData?.opportunity_status_id ??
      apiData?.opportunityStatus?.id ??
      null,

    opportunityValue: apiData?.opportunity_value ?? '',
    ownerId: apiData?.owner?.id ?? null,
    // followerId: apiData?.follower?.id ?? null,
    followerId:
      apiData?.follower?.id ??
      (Array.isArray(apiData.followers) && apiData.followers.length > 0
        ? apiData.followers[0].id
        : null),
    followers: apiData?.followers?.map((t: any) => t.id.toString()) ?? [],
    businessName: apiData?.business_name ?? '',
    opportunitySource:  apiData?.opportunity_source ?? apiData?.contact?.source_detail?.id ??'',

    tags: Array.from(new Set([
      ...(apiData?.contact?.tags?.map((t: any) => t.id) ?? []),
      ...(apiData?.tags?.map((t: any) => t.id) ?? [])
    ])),

    industryTypeId:
      apiData?.industry_type?.id ?? apiData?.industryType?.id ?? null,
    followUpId: apiData?.follow_up?.id ?? apiData?.followUp?.id ?? null,
    expectedClosingDate: apiData?.expected_closing_date ?? null,
    estimatedMoveInDate: apiData?.estimated_move_in ?? null,
    industry: apiData?.industry?.name ?? null,
    priority: apiData?.priority ?? null,
    interestedId: apiData?.interested?.id ?? null,
    intendedClosingDay: apiData?.intended_closing_day ?? null,
    notesModifiedDate: apiData?.notes_modified_date ?? null,
    attachments: null,
    source_id: apiData?.contact?.source_detail?.id,
    phone_no: apiData?.contact?.phone_no ?? '',
  }
}

const DocumentModel = ({ field, attachments, setFiles, setRemovedFileData, files }: { field: any, attachments: any, setFiles: any, setRemovedFileData: any, files: any }) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  // const [files, setFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const [progress, setProgress] = useState<number>(0)
  const [timeRemaining, setTimeRemaining] = useState<string>('')
  const [isSimulating, setIsSimulating] = useState(false)
  const [open, setOpen] = useState(false)
  const [viewFile, setViewFile] = useState<any>(null)
  // const [removedFileData, setRemovedFileData] = useState<any>([]);

  const simulateProgress = () => {
    setProgress(0)
    setIsSimulating(true)
    let current = 0
    const totalTime = 3000 // 3 seconds simulation
    const interval = 200
    const steps = totalTime / interval
    const increment = 100 / steps
    let elapsed = 0

    const timer = setInterval(() => {
      current += increment
      elapsed += interval
      setProgress(Math.min(100, Math.round(current)))
      const remaining = Math.max(0, Math.ceil((totalTime - elapsed) / 1000))
      setTimeRemaining(`${remaining} seconds remaining`)

      if (current >= 100) {
        clearInterval(timer)
        setIsSimulating(false)
        setTimeRemaining('')
      }
    }, interval)
  }

  // Allowed file extensions
  const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.svg', '.pdf', '.doc', '.docx', '.zip', '.csv']
  const MAX_FILE_SIZE_MB = 250
  const MAX_FILES = 10

  // Helper function to check file extension
  const isAllowedFileType = (fileName: string): boolean => {
    const extension = fileName.toLowerCase().slice(fileName.lastIndexOf('.'))
    return ALLOWED_EXTENSIONS.includes(extension)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = e.target.files ? Array.from(e.target.files) : []
    if (!selectedFiles.length) return

    if (selectedFiles.length >= MAX_FILES) {
      toast.error(
        t("opportunity.edit_opportunity.upload_max_files_error", { count: MAX_FILES }),
        { duration: 3000 }
      );
    }

    setFiles((prev: any) => {
      if (prev.length >= MAX_FILES) {
        toast.error(
          t("opportunity.edit_opportunity.upload_max_files_error", { count: MAX_FILES }),
          { duration: 3000 }
        );
        return prev
      }

      const remainingSlots = MAX_FILES - prev.length
      const processedFiles = selectedFiles.slice(0, remainingSlots).map((file) => {
        // Check file type
        if (!isAllowedFileType(file.name)) {
          toast.error(
            t("opportunity.edit_opportunity.file_type_not_supported", {
              file: file.name,
              formats: ALLOWED_EXTENSIONS.join(", "),
            }),
            { duration: 4000 }
          );
          return Object.assign(file, { invalid: true, invalidReason: 'format' })
        }

        // Check file size
        const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB
        if (isTooLarge) {
          toast.error(
            t("opportunity.edit_opportunity.file_size_exceeded", {
              file: file.name,
              size: MAX_FILE_SIZE_MB,
            }),
            { duration: 4000 }
          );
          return Object.assign(file, { invalid: true, invalidReason: 'size' })
        }

        return file
      })

      const validFiles = processedFiles.filter((file: any) => !file.invalid)
      field.onChange([...prev.filter((f: any) => !f.invalid), ...validFiles])

      return [...prev, ...processedFiles]
    })

    simulateProgress()
  }

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault()
    setIsDragging(false)
    const droppedFiles = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : []
    if (!droppedFiles.length) return

    setFiles((prev: any) => {
      if (prev.length >= MAX_FILES) {
        toast.error(
          t("opportunity.edit_opportunity.upload_max_files_error", { count: MAX_FILES }),
          { duration: 3000 }
        );
        return prev
      }

      const remainingSlots = MAX_FILES - prev.length
      const processedFiles = droppedFiles.slice(0, remainingSlots).map((file) => {
        // Check file type
        if (!isAllowedFileType(file.name)) {
          toast.error(
            t("opportunity.edit_opportunity.file_type_not_supported", {
              file: file.name,
              formats: ALLOWED_EXTENSIONS.join(", "),
            }),
            { duration: 4000 }
          );
          return Object.assign(file, { invalid: true, invalidReason: 'format' })
        }

        // Check file size
        const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB
        if (isTooLarge) {
          toast.error(
            t("opportunity.edit_opportunity.file_size_exceeded", {
              file: file.name,
              size: MAX_FILE_SIZE_MB,
            }),
            { duration: 4000 }
          );
          return Object.assign(file, { invalid: true, invalidReason: 'size' })
        }

        return file
      })

      const validFiles = processedFiles.filter((file: any) => !file.invalid)
      field.onChange([...prev.filter((f: any) => !f.invalid), ...validFiles])

      return [...prev, ...processedFiles]
    })

    simulateProgress()
  }

  const handleRemoveFile = (fileToRemove: any) => {
    setFiles((prev: any) => {
      const updated = prev.filter((file: any) => file !== fileToRemove)
      const validFiles = updated.filter((f: any) => !f.invalid)
      field.onChange(validFiles)
      return updated
    })
    setRemovedFileData((prev: any) => [...prev, fileToRemove?.id])
  }

  useEffect(() => {
    if (attachments && attachments.length > 0) {
      setFiles(attachments)
    }
  }, [attachments])
  const { t } = useTranslation();


  return (
    <div className='flex flex-col gap-4 p-2'>
      {/* Upload Box */}
      <div className='rounded-md'>
        <label
          htmlFor='fileInput'
          onDragOver={(e) => {
            e.preventDefault()
            setIsDragging(true)
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`flex cursor-pointer flex-col items-center justify-center space-y-2 rounded-lg border-2 border-dashed p-6 text-center text-sm transition ${isDragging
            ? 'border-indigo-500 bg-blue-100'
            : 'border-[var(--crm-btn-color)] bg-white'
            }`}
        >
          <div className='mb-2 rounded-lg bg-white p-2'>
            <img src={uploadIcon} alt='upload' className='h-16 w-16' />
          </div>
          <p className='font-semibold text-black'>
            {t("opportunity.edit_opportunity.drag_file")}
          </p>
          <div className='flex items-center gap-2'>
            <div className='w-[80px] flex-1 border-1 border-t border-gray-100'></div>
            <p className='text-sm text-gray-500'>{t("opportunity.edit_opportunity.or")}</p>
            <div className='w-[80px] flex-1 border-1 border-t border-gray-100'></div>
          </div>

          <Button
            type='button'
            variant='outline'
            className='border border-gray-300'
            onClick={() => fileRef.current?.click()}
          >
            {t("opportunity.edit_opportunity.browse_files")}
          </Button>
          <p className='text-sm font-semibold text-[var(--crm-btn-color)]'>
            {t("opportunity.edit_opportunity.only_support")}
          </p>
          <p className='text-xs text-gray-500'>
            {t("opportunity.edit_opportunity.maximum")} {MAX_FILES}  {t("opportunity.edit_opportunity.files")}  • {MAX_FILE_SIZE_MB} {t("opportunity.edit_opportunity.mb_per_file")}
          </p>
          <input
            id='fileInput'
            type='file'
            accept='.jpg,.jpeg,.png,.svg,.pdf,.doc,.docx,.csv,.zip'
            className='hidden'
            onChange={handleFileChange}
            ref={fileRef}
            multiple
          />
        </label>

        {/* File Upload Progress or Preview */}
        {files.length > 0 && (
          <div className='mt-4 space-y-2'>
            {isSimulating ? (
              <div className='rounded-lg border bg-white p-3 shadow-sm'>
                <p className='mb-1 text-sm text-gray-600'>
                  Uploading... {progress}% • {timeRemaining}
                </p>
                <div className='h-2 w-full overflow-hidden rounded-full bg-gray-200'>
                  <div
                    className='h-2 rounded-full bg-[var(--crm-btn-color)] transition-all hover:bg-[var(--crm-btnHover-color)]'
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            ) : (
              files.map((file: any) => (
                <div
                  key={file.name + file.size}
                  className={`flex items-center justify-between rounded-lg border p-3 shadow-sm ${file.invalid ? 'border-red-400 bg-red-50' : 'bg-white'
                    }`}
                >
                  <div className='flex items-center gap-3'>
                    <img
                      src={getFileIcons(file.type || file.name)}
                      alt=''
                      className='h-8 w-8'
                    />
                    <div onClick={() => {
                      setOpen(true);
                      setViewFile(file);
                    }} className='cursor-pointer'>
                      <p
                        className={`text-sm font-medium ${file.invalid ? 'text-red-600' : ''
                          }`}
                      >
                        {file.name}
                      </p>
                      <p
                        className={`text-xs ${file.invalid ? 'text-red-500' : 'text-gray-500'
                          }`}
                      >
                        {file.size && (file.size / 1024 / 1024).toFixed(2) + 'MB'}
                        {file.invalid &&
                          file.invalidReason === 'size' &&
                          ` — exceeds ${MAX_FILE_SIZE_MB} MB limit`}
                        {file.invalid &&
                          file.invalidReason === 'format' &&
                          ' — file format is not supported'}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleRemoveFile(file)}
                    className='text-gray-400 hover:text-red-500'
                  >
                    <Trash2 className='h-4 w-4' />
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
      <DocumentViewer isOpen={open} onClose={(e) => { e.stopPropagation(); setOpen(!open) }} file={viewFile} module={'opportunity'} />
    </div>
  )
}

function FormSkeleton() {
  const { t } = useTranslation();
  const industryType = usePermissionStore((state) => state.industryType)
  return (
    <div className='space-y-8 p-4'>
      <h3 className='text-foreground mb-4 border-b-1 p-2 font-semibold'>
        {industryType === 'homeBuilder' ? t("contact.details.realtor_buyer_details") : t("opportunity.add_opportunity.header_contact_details")}
      </h3>

      {/* Contact fields */}
      <div className='grid grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-40 bg-gray-200' /> {/* Label */}
          <Skeleton className='h-10 w-full bg-gray-200' /> {/* Input */}
        </div>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-40' />
          <Skeleton className='h-10 w-full' />
        </div>
      </div>

      <h3 className='text-foreground mb-4 border-b-1 p-2 font-semibold'>
        {t("opportunity.edit_opportunity.header_opportunity_details")}
      </h3>

      <div className='grid grid-cols-2 gap-4'>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className='space-y-2'>
            <Skeleton className='h-4 w-40 bg-gray-200' />
            <Skeleton className='h-10 w-full bg-gray-200' />
          </div>
        ))}
      </div>

      {/* Footer buttons */}
      <div className='mt-8 flex justify-end gap-4'>
        <Skeleton className='h-10 w-[155px] bg-gray-200' />
        <Skeleton className='h-10 w-[155px] bg-gray-200' />
      </div>
    </div>
  )
}

export const processTags = (tags: Tag[]) =>
  tags.map((tag) => ({
    label: tag.name,
    value: tag.id,
  }))

export function OpportunityDetail({ data }: OpportunityDetailProps) {
  const [loading, setLoading] = useState(false)
  const [pipelines, setPipelines] = useState<Pipeline[]>([])
  const [stages, setStages] = useState<Stage[]>([])
  const [statuses, setStatuses] = useState<Status[]>([])
  // const [employees, setEmployees] = useState<Employee[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  // const [tags, setTags] = useState<any>([])
  // const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [industries, setIndustries] = useState<any[]>([])
  // const [interestedList, setInterestedList] = useState<any[]>([])
  const [sources, setSources] = useState<any[]>([])
  const [selectDataLoading, setSelectDataLoading] = useState(true)
  const industryType = usePermissionStore((state) => state.industryType)
  // const [openDropdown, setOpenDropdown] = useState<keyof Contact | null>(null)
  const navigate = useNavigate()
  const { identifier } = useParams({ strict: false })
  const [removedFileData, setRemovedFileData] = useState<any>([]);
  const [files, setFiles] = useState<File[]>([])
  const [defaultCountry, setDefaultCountry] = useState<string>('in');
  const { t, i18n } = useTranslation();
  // const employeeOptions: { label: string; value: string }[] = employees.map(
  //   (emp) => ({
  //     label: `${emp.username}`,
  //     value: emp.id.toString(),
  //   })
  // )

  const fetchSelectData = async () => {
    try {
      setSelectDataLoading(true)
      const [
        pipelinesRes,
        statusesRes,
        // employeesRes,
        contactsRes,
        // tagsRes,
        // industryTypesRes,
        followUpsRes,
        industriesRes,
        // interestedRes,
        sourcesRes,
      ] = await Promise.all([
        getPipelines({}, i18n.language),
        getStatuses(i18n.language),
        // getEmployees(),
        getContact(i18n.language),
        getTags({}, i18n.language),
        // getIndustryTypes(),
        getFollowUps(i18n.language),
        getIndustries(i18n.language),
        // getInterested(),
        getSources(i18n.language),
      ])
      setPipelines(pipelinesRes)
      setStatuses(statusesRes)
      // setEmployees(employeesRes)
      setContacts(contactsRes)
      // const formattedTags = processTags(tagsRes)
      // setTags(formattedTags)
      // setIndustryTypes(industryTypesRes)
      setFollowUps(followUpsRes)
      setIndustries(industriesRes)
      // setInterestedList(interestedRes)
      setSources(sourcesRes)
    } catch (err) {
      console.error('Failed fetching select data: ', err)
    } finally {
      setSelectDataLoading(false)
    }
  }

  // const fetchTags = async () => {
  //   const data = await getTags()
  //   const formattedData = processTags(data)
  //   setTags(formattedData)
  // }


  useEffect(() => {
    fetchSelectData()
  }, [open, i18n.language])

  const form = useForm<FormValues>({
    defaultValues: normalizeOpportunityData(data),
  })
  const { control, watch, setValue, reset, handleSubmit } = form

  const pipelineId = watch('pipelineId')

  useEffect(() => {
    if (!pipelineId) {
      setStages([]);
      setValue("stageId", null);
      return;
    }

    getOpportunityStages(pipelineId, "all", i18n.language)
      .then((res: Stage[]) => {
        let stagesFromApi: Stage[] = res || [];

        // Add current saved stage if missing
        //const initialStage = data?.opportunityStage;
        if (!stagesFromApi.find(s => s.id)) {
          stagesFromApi = [...stagesFromApi];
        }

        setStages(stagesFromApi);

        // Set stageId
        const initialStageId = data?.opportunityStage?.id ?? data.opportunity_stage_id;
        setValue("stageId", initialStageId || null);
      })
      .catch(() => {
        setStages([]);
        setValue("stageId", null);
      });
  }, [pipelineId, i18n.language, data, setValue,]);

  useEffect(() => {
    const detectUserCountry = async () => {
      try {
        const resp = await fetch("https://ipinfo.io/json?token=168765ae763d56");
        const data = await resp.json();
        if (data?.country) {
          setDefaultCountry(String(data.country).toLowerCase() || "in");
        }
      } catch {
        console.warn("IP-based detection failed");
      }
    };

    detectUserCountry();
  }, []);

  const additionalContactsSelected = watch('additionalContacts')

  useEffect(() => {
    setLoading(true)
    if (data && !selectDataLoading && Object.keys(data).length > 0) {
      //reset(normalizeOpportunityData(data))
      setLoading(false)
    }
  }, [data, reset, selectDataLoading, stages])

  const { formState } = form;
  useEffect(() => {
    if (data && !selectDataLoading && !formState.isDirty) {
      reset(normalizeOpportunityData(data));
    }
  }, [data, selectDataLoading]);

  const tagsKey = useMemo(() => {
    if (!data) return '';
    return JSON.stringify(data?.contact?.tags?.map((t: any) => `${t.id}-${t.name}`) || []);
  }, [data?.contact?.tags, data?.contact?.id]);

  useEffect(() => {

    // Always sync tags with data data
    const tags = data?.contact?.tags || [];
    // Also update form value
    if (tags.length > 0) {
      form.setValue('tags', tags.map((t: any) => String(t.id)));
    } else {
      form.setValue('tags', []);
    }
  }, [tagsKey, data?.contact?.id]);

  const toggleAdditionalContact = (contactId: number) => {
    let newContacts = additionalContactsSelected ?? []
    if (newContacts.includes(contactId)) {
      newContacts = newContacts.filter((id) => id !== contactId)
    } else {
      if (newContacts.length < 10) newContacts.push(contactId)
    }
    setValue('additionalContacts', newContacts)
  }

  function mapFormToPayload(values: FormValues) {
    const payload: any = {
      opportunity_name: values.opportunityName,
      opportunity_value: values.opportunityValue,
      pipline_id: values.pipelineId,
      opportunity_stage_id: values.stageId,
      opportunity_status_id: values.statusId,
      owner_id: values.ownerId,
      follower_id: values.followerId,
      business_name: values.businessName,
      opportunity_source: values.opportunitySource,
      tags: values.tags,
      industry_type_id: values.industryTypeId,
      follow_up_id: values.followUpId,
      expected_closing_date: values.expectedClosingDate ? format(values.expectedClosingDate, 'yyyy-MM-dd') : null,
      industry: values.industry,
      priority: values.priority,
      interested_id: values.interestedId,
      intended_closing_day: values.intendedClosingDay,
      notes_modified_date: values.notesModifiedDate,
      _method: 'PUT',
      contact_id: data?.contact?.id,
      source_id: values.source_id,
      additional_contact_ids: values.additionalContacts,
      followers: values.followers,
      estimated_move_in: values.estimatedMoveInDate ? format(values.estimatedMoveInDate, 'yyyy-MM-dd') : null
    }

    if (values.attachments) {
      const formData = new FormData()
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== null && value !== undefined) {
          if (Array.isArray(value)) {
            value.forEach((v) => formData.append(`${key}[]`, v))
          } else {
            formData.append(key, value as any)
          }
        }
      })
      return formData
    }

    return payload
  }
  // console.log(data.id, 'data.id');

  const queryClient = useQueryClient()
  const onSubmit = async (values: FormValues) => {
    try {
      setLoading(true)
      if (sources.find((item) => item.name === values.opportunitySource)) {
        values.source_id = sources.find(
          (item) => item.name === values.opportunitySource
        )?.id
      }
      const payload = mapFormToPayload(values)

      if (files?.length > 0) {
        files.forEach((file: any) => {
          // Only append if it's actually a File or Blob
          if (file instanceof File || file instanceof Blob) {
            payload.append("attachments[]", file);
          }
        });
      }

      if (removedFileData?.length > 0) {
        removedFileData.forEach((file: any) => {
          payload.append("attachments_to_delete[]", file);
        });
      }
      await updateOpportunity(data.id, payload)
      await queryClient.invalidateQueries({ queryKey: ['opportunities'] })
      toast.success(t('opportunity.edit_opportunity.opportunity_updated_successfully'), { duration: 3000 })
      //navigate({ to: `/${identifier}/opportunities/` })
    } catch (error) {
      const err = error as AxiosError<any>
      console.error('Update failed:', err)

      const responseMessage =
        err.response?.data?.message ||
        'Something went wrong while the opportunity.'

      const fieldErrors = err.response?.data?.errors

      if (fieldErrors && typeof fieldErrors === 'object') {
        const messages = Object.values(fieldErrors)
          .flat()
          .filter((msg): msg is string => typeof msg === 'string')

        if (messages.length > 0) {
          messages.forEach((msg) => toast.error(msg))
        } else {
          toast.error(responseMessage, { duration: 3000 })
        }
      } else {
        toast.error(responseMessage, { duration: 3000 })
      }
    } finally {
      setLoading(false)
    }
  }
  if (loading || !data) {
    return <FormSkeleton />
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSubmit)}>
        <h3 className='text-foreground mb-4 border-b-1 p-2 font-semibold'>
          {industryType === 'homeBuilder' ? t("contact.details.realtor_buyer_details") : t("opportunity.edit_opportunity.header_contact_details")}
        </h3>
        <div className='grid translate-y-[-10px] grid-cols-1 sm:grid-cols-2 gap-4 p-2'>
          <div>
            <Controller
              control={control}
              name='primaryContactName'
              rules={{
                required: t("opportunity.edit_opportunity.primary_email_required"),
                minLength: {
                  value: 2,
                  message: 'Primary Contact Name must be at least 2 characters',
                },
              }}
              render={({ field, fieldState }) => (
                <div>
                  <Label className='mb-2 text-sm gap-0'>
                    {t("opportunity.edit_opportunity.primary_contact_name")}<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    {...field}
                    placeholder={t("opportunity.edit_opportunity.placeholder_primary_contact_name")}
                    className={`border focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive ${fieldState.error ? 'border-red-500' : 'border-gray-300'}`}
                    disabled={true}
                  />
                  {fieldState.error && (
                    <div className='flex items-center gap-1 text-destructive mt-1'>
                      <AlertCircle className='h-4 w-4' />
                      <p className='text-xs'>
                        {fieldState.error.message}
                      </p>
                    </div>
                  )}
                </div>
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name='primaryEmail'
              render={({ field }) => (
                <div>
                  <Label className='mb-2 text-sm'>
                    {t("opportunity.edit_opportunity.label_primary_email")}
                  </Label>
                  <Input
                    {...field}
                    placeholder={t("opportunity.edit_opportunity.placeholder_primary_email")}

                    className='border-1'
                    disabled={true}
                  />
                </div>
              )}
            />
          </div>

          <div className=''>
            <Controller
              control={control}
              name='phone_no'
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label className='mb-2 text-sm'>
                    <Label>{t("opportunity.edit_opportunity.label_primary_phone_no")}</Label>

                  </Label>
                  <PhoneInput
                    {...field}
                    country={defaultCountry}
                    value={field.value || ''}
                    onChange={(value) => field.onChange(value)}
                    inputProps={{
                      name: field.name,
                      required: true,
                      autoFocus: false,
                    }}
                    inputClass='opacity-50 flex items-center border-2 border-gray-300 rounded-md overflow-hidden bg-gray-600 focus-within:ring-2 focus-within:ring-ring/90'
                    buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                    dropdownClass='overflow-auto top-8'
                    // inputClass="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                    enableAreaCodes={true}
                    disableDropdown={false}
                    enableSearch={true}
                    disabled={true}
                  />
                </div>
              )}
            />
          </div>
          <div>
            <Label className='mb-0.5 text-sm'>
              {t("opportunity.edit_opportunity.additional_contacts")}
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type='button'
                  variant='outline'
                  className='w-full justify-between bg-white border border-gray-300 h-[35px]'
                >
                  {additionalContactsSelected &&
                    additionalContactsSelected.length > 0
                    ? `${additionalContactsSelected.length} ${t("common.selected")}`
                    : t("opportunity.edit_opportunity.add_contacts_addition")}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align='start'
                sideOffset={4}
                style={{ width: 'var(--radix-popover-trigger-width)' }}
                className='max-h-[200px] overflow-y-auto p-2'
              >
                <div className='flex flex-col gap-2'>
                  {contacts.length > 0 ? (
                    contacts.map((contact) => (
                      <label
                        key={contact.id}
                        className='flex cursor-pointer items-center space-x-2'
                      >
                        <Checkbox
                          checked={
                            additionalContactsSelected?.includes(contact.id) ||
                            false
                          }
                          onCheckedChange={() =>
                            toggleAdditionalContact(contact.id)
                          }
                          className='h-5 w-5 border border-gray-300'
                        />
                        <span className='text-sm'>
                          {contact.first_name} {contact.last_name}
                        </span>
                      </label>
                    ))
                  ) : (
                    <p className='text-sm text-gray-500'> {t("common.no_data_found")}</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className='translate-y-[-20px]'>
          <h3 className='text-foreground mt-6 mb-4 border-b-1 p-2 font-semibold'>
            {t("opportunity.edit_opportunity.header_opportunity_details")}

          </h3>
        </div>
        <div className='grid translate-y-[-25px] grid-cols-1 sm:grid-cols-2 gap-4 p-2'>
          <div>
            <Controller
              control={control}
              name='opportunityName'
              rules={{
                required: t("opportunity.edit_opportunity.opportunity_name_required"),
                minLength: {
                  value: 2,
                  message: 'Opportunity Name must be at least 2 characters',
                },
              }}
              render={({ field, fieldState }) => (
                <div>
                  <Label className='mb-2 text-sm gap-0'>
                    {t("opportunity.edit_opportunity.opportunity_name")}<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    {...field}
                    placeholder={t("opportunity.edit_opportunity.placeholder_opportunity_name")} />

                  {fieldState.error && (
                    <div className='flex items-center gap-1 mt-1 text-destructive'>
                      <AlertCircle className='h-4 w-4' />
                      <p className='text-xs'>
                        {fieldState.error.message}
                      </p>
                    </div>
                  )}
                </div>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.pipeline")}</Label>
            <Controller
              control={control}
              name='pipelineId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder={t("opportunity.edit_opportunity.placeholder_pipeline")} />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelines.length > 0 ? (
                      pipelines.map((p) => (
                        <SelectItem key={p.id} value={String(p.id)}>
                          {p.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value='no-data' disabled>
                        {t("common.no_data_found")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 text-sm gap-0'>
              {t("opportunity.edit_opportunity.stage")}<span className='text-red-500'>*</span>
            </Label>
            <Controller
              control={control}
              name='stageId'
              rules={{
                required: t("opportunity.edit_opportunity.stage_required"),
                validate: (value) =>
                  value !== null && value !== undefined && value !== 0,
              }}
              render={({ field, fieldState }) => (
                <>
                  <Select
                    onValueChange={(val) => field.onChange(Number(val))}
                    value={
                      field.value !== null && field.value !== undefined
                        ? String(field.value)
                        : ''
                    }
                  >
                    <SelectTrigger
                      className={`w-full border-1 ${fieldState.error ? 'border-red-500' : ''}`}
                    >
                      <SelectValue placeholder={t("opportunity.edit_opportunity.placeholder_stage")} />
                    </SelectTrigger>
                    <SelectContent>
                      {stages.length > 0 ? (
                        stages.map((s) => (
                          <SelectItem key={s.id} value={String(s.id)}>
                            {s.name}
                          </SelectItem>
                        ))
                      ) : (
                        <SelectItem value='no-data' disabled>
                          {t("common.no_data_found")}
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {fieldState.error && (
                    <p className='mt-1 text-xs text-red-500'>
                      {fieldState.error.type === 'required'
                        ? t("opportunity.edit_opportunity.stage_required")
                        : t("opportunity.edit_opportunity.valid_stage")}
                    </p>
                  )}
                </>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.label_status")}</Label>
            <Controller
              control={control}
              name='statusId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '1')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder={t("opportunity.edit_opportunity.placeholder_status")} />
                  </SelectTrigger>
                  <SelectContent>
                    {statuses.length > 0 ? (
                      statuses.map((st) => (
                        <SelectItem key={st.id} value={String(st.id)}>
                          {st.status}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value='no-data' disabled>
                        {t("common.no_data_found")}
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name='opportunityValue'
              render={({ field }) => (
                <div>
                  <Label className='mb-2 text-sm'>
                    {t("opportunity.edit_opportunity.opportunity_value")}
                  </Label>
                  <Input
                    {...field}
                    type="number"
                    step="0.01"
                    onKeyDown={(e) => {
                      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                        e.preventDefault();
                      }
                    }}
                  />
                </div>
              )}
            />
          </div>

          <div className='flex flex-col justify-end'>
            <Controller
              control={control}
              name='ownerId'
              rules={{
                required: t("opportunity.edit_opportunity.owner_required"),
                validate: (value) =>
                  value !== null && value !== undefined && value !== 0,
              }}
              render={({ field, fieldState }) => (
                <TeamMemberSearch
                  label={
                    <Label className='mb-2 gap-0'>
                      {t("opportunity.edit_opportunity.owner")}<span className='text-red-500'>*</span>
                    </Label>
                  }
                  value={field.value?.toString() || ''}
                  onValueChange={(value) => {
                    field.onChange(value)
                  }}
                  errorMessage={fieldState?.error?.message}
                  placeholder={t("opportunity.edit_opportunity.select_owner")}
                />
              )}
            />
          </div>

          <div>
            <Controller
              control={form.control}
              name="followers"
              render={({ field }) => (
                <TeamMemberMultiSelect
                  label={t("opportunity.edit_opportunity.label_followers")}
                  value={field.value ?? []}
                  onValueChange={(val) => {
                    const ownerId = form.getValues("ownerId");
                    const filtered = val.filter((v: number) => v !== ownerId); // remove if owner added
                    const uniqueValues = Array.from(new Set(filtered));       // remove duplicates
                    field.onChange(uniqueValues);
                  }}
                  className="bg-white"
                  placeholder={t("opportunity.edit_opportunity.placeholder_followers")}
                />
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name='businessName'
              render={({ field }) => (
                <div>
                  <Label className='mb-2 text-sm'>
                    {t("opportunity.edit_opportunity.business_name")}
                  </Label>
                  <Input className='' {...field} placeholder={t("opportunity.edit_opportunity.placeholder_business")} />
                </div>
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name='opportunitySource'
              render={({ field }) => (
                <SourceSearch
                  value={field.value || ''}
                  onValueChange={field.onChange}
                  label={
                    <Label className='mb-0'>
                      {t("opportunity.add_opportunity.label_source")}
                    </Label>
                  }
                />
              )}
            />
          </div>
          <div>
            <Controller
              control={form.control}
              name="tags"
              render={({ field }) => (
                <TagMultiSelect
                  label={
                    <Label>
                      {t("opportunity.add_opportunity.tags")}
                    </Label>}
                  value={field.value ?? []}
                  onValueChange={(val) => {
                    const uniqueValues = Array.from(new Set(val));
                    field.onChange(uniqueValues);
                  }}
                  className="bg-white"
                  placeholder={t("opportunity.add_opportunity.select_tags")}
                />
              )}
            />
          </div>

          {industryType === 'homeBuilder' && (
            <>
              <div>
                <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.follow_up")}</Label>
                <Controller
                  control={control}
                  name='followUpId'
                  render={({ field }) => (
                    <Select
                      onValueChange={(val) => field.onChange(Number(val))}
                      value={String(field.value ?? '')}
                    >
                      <SelectTrigger className='w-full border-1'>
                        <SelectValue placeholder={t("opportunity.edit_opportunity.placeholder_follow_up")} />
                      </SelectTrigger>
                      <SelectContent className='max-h-[250px]'>
                        {followUps.length > 0 ? (
                          followUps.map((fu) => (
                            <SelectItem key={fu.id} value={String(fu.id)}>
                              {fu.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value='no-data' disabled>
                            {t("common.no_data_found")}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div>
                <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.expected_closing_date")}</Label>
                <DatePickerInput control={control} name='expectedClosingDate' />
              </div>
              <div>
                <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.estimated_move_in_date")}</Label>
                <DatePickerInput control={control} name='estimatedMoveInDate' />
              </div>
              <div>
                <Label className='mb-2 text-sm'>{t("opportunity.edit_opportunity.industry")}</Label>
                <Controller
                  control={control}
                  name='industry'
                  render={({ field }) => (
                    <Select
                      onValueChange={(val) => field.onChange(val)}
                      value={field.value ?? ''}
                    >
                      <SelectTrigger className='w-full border-1'>
                        <SelectValue placeholder={t("opportunity.edit_opportunity.placeholder_industry_type")} />
                      </SelectTrigger>
                      <SelectContent>
                        {industries.length > 0 ? (
                          industries.map((ind: any) => (
                            <SelectItem key={ind.id} value={ind.name}>
                              {ind.name}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value='no-data' disabled>
                            {t("common.no_data_found")}
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </>
          )}
        </div>

        <div className='col-span-2'>
          <Label className='mb-2 ml-2 translate-y-1 text-sm'>
            {t("opportunity.edit_opportunity.add_attachment")}
          </Label>
          <Controller
            control={control}
            name='attachments'
            render={({ field }) => (
              <DocumentModel field={field} attachments={data?.attachments} setFiles={setFiles} setRemovedFileData={setRemovedFileData} files={files} />
            )}
          />
        </div>

        <div className='mt-6 flex flex-col sm:flex-row sm:items-center justify-end px-2'>
          {/* <div className='text-muted-foreground flex flex-col gap-1 text-sm'>
            <p>
              {t("opportunity.edit_opportunity.created_by")}:{' '}
              <span className='text-[#455DE4] capitalize'>
                {data?.created_by ||
                  'N/A'}
              </span>
            </p>
            <p>
              {t("opportunity.edit_opportunity.created_on")}:{' '}
              <span className='text-black'>
                {data?.created_at_formatted_date || 'N/A'}
              </span>
            </p>
            <p>
              {t("opportunity.edit_opportunity.updated_on")}:{' '}
              <span className='text-black'>
                {data?.updated_at_formatted_date || 'N/A'}
              </span>
            </p>
          </div> */}
          <div className='mt-4 flex gap-4 sm:mt-0'>
            <Button className='' variant='outline' onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              navigate({ to: `/${identifier}/opportunities/` })
            }}>
              {t("common.cancel")}
            </Button>
            <Button
              className=' bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
              type='submit'
              disabled={loading}
            >
              {loading ? t("common.updating") : t("common.update")}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  )
}

const EditOpportunities = ({ }) => {
  const { id, contact_id }: any = useSearch({
    from: '/$identifier/_authenticated/opportunities/edit/opportunity',
  })
  const showWhatsAppChat = useContactStore((state) => state.showWhatsAppChat)
  const setShowWhatsAppChat = useContactStore(
    (state) => state.setShowWhatsAppChat
  )
  const [loading, setLoading] = useState(false)
  const [showCreationModel, setShowCreationModel] = useState(false)
  const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false)
  const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false)
  const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0)
  const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0)
  const [selectedNoteId, setSelectedNoteId] = useState<number | null>(null);
  const [selectedTask, setSelectedTask] = useState<any>(null)
  const [editMode, setEditMode] = useState(false)
  const editOpportunityActiveTab = useOpportunitiesStore((state) => state.editOpportunityActiveTab)
  const setFetchingUpdatedTask = useOpportunitiesStore((state) => state.setFetchingUpdatedTask)
  const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab)
  const [searchTasks, setSearchTasks] = useState('')
  const [searchNotes, setSearchNotes] = useState('')
  const [searchCallLogs, setSearchCallLogs] = useState('')
  const [searchEmailLogs, setSearchEmailLogs] = useState('')
  const [opportunityData, setOpportunityData] = useState<any>(null)
  const [openDialPopover, setOpenDialPopover] = useState(false)
  const [callLogsData, setCallLogsData] = useState<any>([])
  const [emailLogsData, setEmailLogsData] = useState([])
  const [messageLogsData, setMessageLogsData] = useState<any[]>([])
  const [deleteMailId, setDeleteMailId] = useState<string | number>(0)
  const [showTextChat, setShowTextChat] = useState(true)
  // const [showWhatsAppChat, setShowWhatsAppChat] = useState(false);
  const [openConfirmDeleteCallLog, setOpenConfirmDeleteCallLog] =
    useState(false)
  const [deleteCallLogId, setDeleteCallLogId] = useState<string | number>(0)
  const [openConfirmDelete, setOpenConfirmDelete] = useState(false)
  const [reloadFlag, setReloadFlag] = useState(0)
  const { identifier }: any = useParams({ strict: false })
  const [contactDataById, setContactDataById] = useState<any>([])
  const [selectedCallingNumber, setSelectedCallingNumber] = useState('')
  const [openNumberListPopover, setOpenNumberListPopover] = useState(false)
  const [canSendCustomMessage, setCanSendCustomMessage] = useState<any>(false)
  const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
  const [emails, setEmails] = useState<any[]>([])
  const { makeCall, hangUp, toggleMute } = useTwilioClient(setOpenDialPopover)
  const twilioStatus = useConnectionStatusStore(
    (state) => state.twilioConnectionStatus
  )
  const { i18n, t } = useTranslation();
  const queryClient = useQueryClient()
  const invalidateContactQueries = useInvalidateContactQueries()

  const refreshData = () => {
    setReloadFlag((prev) => prev + 1)
    if (contact_id) {
      invalidateContactQueries(Number(contact_id))
    }
  }

  // --- Infinite Scroll for Notes ---
  const {
    data: notesPages,
    fetchNextPage: fetchNextNotes,
    hasNextPage: hasNextNotes,
    isFetchingNextPage: isFetchingNextNotes,
  } = useInfiniteNotes(Number(contact_id), i18n.language, editOpportunityActiveTab === 'notes')

  const notesData = useMemo(() => {
    const allNotes = notesPages?.pages.flatMap((page) => page.data) || []
    return transformNotes(allNotes, t)
  }, [notesPages, t])

  const loadMoreNotesRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextNotes && !isFetchingNextNotes) {
          fetchNextNotes()
        }
      },
      { threshold: 0.1 }
    )

    if (loadMoreNotesRef.current) {
      observer.observe(loadMoreNotesRef.current)
    }

    return () => observer.disconnect()
  }, [hasNextNotes, isFetchingNextNotes, fetchNextNotes])

  // --- Infinite Scroll for Tasks ---
  const {
    data: tasksPages,
    fetchNextPage: fetchNextTasks,
    hasNextPage: hasNextTasks,
    isFetchingNextPage: isFetchingNextTasks,
  } = useInfiniteTasks(Number(contact_id), i18n.language, editOpportunityActiveTab === 'tasks')

  const taskData = useMemo(() => {
    const allTasks = tasksPages?.pages.flatMap((page) => page.data) || []
    return transformTasks(allTasks, t)
  }, [tasksPages, t])

  const loadMoreTasksRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasNextTasks && !isFetchingNextTasks) {
          fetchNextTasks()
        }
      },
      { threshold: 0.1 }
    )

    if (loadMoreTasksRef.current) {
      observer.observe(loadMoreTasksRef.current)
    }

    return () => observer.disconnect()
  }, [hasNextTasks, isFetchingNextTasks, fetchNextTasks])


  const fetchContactById = async () => {
    try {
      const response = await getContactById(contact_id, i18n.language)
      setContactDataById(response)
      if (response.email) {
        setEmails([response.email])
      }
      if (response.business_email) {
        setEmails((emails) => [...emails, response.business_email])
      }
    } catch (error) {
      console.error('Error fetching contact:', error)
    }
  }


  const fetchCallLogs = async () => {
    try {
      if (contact_id === undefined) return
      const response = await getCallLogs(contact_id, i18n.language)
      const data = transformCalls(response, opportunityData)
      setCallLogsData(data)
    } catch (error) {
      console.log(error)
    } finally {
      setLoading(false)
    }
  }
  const fetchEmailLogs = async () => {
    try {
      if (contact_id === undefined) return
      const response = await getMailLogs(contact_id, i18n.language)
      const data = groupEmailsByMonth(response, t)
      setEmailLogsData(data)
    } catch (error) { }
  }

  const fetchMessagesLogs = async (type?: any) => {
    try {
      if (contact_id === undefined) return
      const response = await getMessagesLogs(contact_id, type, i18n.language)
      const data = formateMessageLog(response)
      setMessageLogsData(data)
    } catch (error) { }
  }

  const verifyCanSendCustomMessage = async (contactId: number) => {
    try {
      const response = await checkCanSendCustomMessage(contactId)
      setCanSendCustomMessage(response.can_send_custom)
    } catch (error) {
      console.error('Error fetching contact:', error)
    }
  }

  const handleSelectText = () => {
    setShowTextChat(true)
    setShowWhatsAppChat(false)
  }

  const handleSelectWhatsApp = () => {
    setShowTextChat(false)
    setShowWhatsAppChat(true)
  }

  const handleEditTask = async (task: any) => {
    try {
      setFetchingUpdatedTask(true)
      setEditMode(true)
      setShowCreationModel(true)

      const res = await axios.get(`/tasks/${task.id}`)
      setSelectedTask(res.data.data)
    } catch (err) {
      toast.error(t('opportunity.edit_opportunity.task_fetch_failed'), { duration: 3000 })
      console.log(err)
    } finally {
      setFetchingUpdatedTask(false)
    }
  }

  useEffect(() => {
    if (showTextChat && editOpportunityActiveTab === 'text') {
      fetchMessagesLogs('SMS')
    } else if (!showTextChat && editOpportunityActiveTab === 'text') {
      fetchMessagesLogs('WHATSAPP')
    }
  }, [showTextChat])

  useEffect(() => {
    if (id) {
      if (editOpportunityActiveTab === 'opportunity details') {
        setLoading(true)
        getOpportunityById(id)
          .then((response) => {
            setOpportunityData(response)
            setLoading(false)
          })
          .catch((error) => {
            console.error(error)
            setLoading(false)
          })
        fetchContactById()
      } else if (editOpportunityActiveTab === 'notes') {
        // fetchAllNotes()
      } else if (editOpportunityActiveTab === 'tasks') {
        // fetchAllTasks()
      } else if (editOpportunityActiveTab === 'calls') {
        fetchCallLogs()
      } else if (editOpportunityActiveTab === 'email') {
        fetchEmailLogs()
      } else if (editOpportunityActiveTab === 'text') {
        if (showTextChat) {
          fetchMessagesLogs('SMS')
        } else {
          fetchMessagesLogs('WHATSAPP')
          verifyCanSendCustomMessage(id)
        }
      }

      return () => {
        setShowCreationModel(false)
      }
    }
  }, [id, reloadFlag, i18n.language, editOpportunityActiveTab])

  useEffect(() => {
    setEditOpportunityActiveTab('opportunity details'); // default first tab
  }, [id]); // reset whenever 'id' changes (new opportunity)

  return (
    <div className='flex h-full flex-col rounded-xl p-2'>
      <Tabs
        onValueChange={(value) => {
          setShowCreationModel(false)
          setEditOpportunityActiveTab(value.toLocaleLowerCase() as TabKey)
        }}
        value={editOpportunityActiveTab}
      >
        <TabsList className='sticky top-[63px] z-20 grid w-full grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-28 gap-2 border-1 border-gray-100 bg-white'>
          {tabs.map(({ value, label }) => (
            <TabsTrigger
              key={value}
              value={value}
              className='group flex flex-row items-center justify-center gap-2 rounded-md border-1 border-gray-300 bg-white p-2 text-sm text-[#64748B] transition-all xl:col-span-4 xl:data-[state=active]:col-span-4 data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB] data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white'
              disabled={loading}
            >
              <span className='text-[10px]'>{t(TABS_NAME[label])}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div
          className='space-y-4  pr-1'
          style={{
            scrollbarWidth: 'none',
            msOverflowStyle: 'none',
          }}
        >
          <TabsContent
            value='opportunity details'
            className='flex w-full flex-col gap-4'
          >
            <OpportunityDetail data={opportunityData} />
          </TabsContent>
          <TabsContent
            value='manage appointment'
            className='flex w-full flex-col gap-4'
          >
            <AddAppointment contactId={contact_id} onOpenChange={() => { }} open={true} opportunityId={id} />
          </TabsContent>
          <TabsContent
            value='tasks'
            className='flex h-full w-full flex-col gap-4'
          >
            <div className='m-2 flex items-center justify-between'>
              <div className='relative'>
                <Input
                  type='text'
                  className='w-full pl-[30px] placeholder:p-0'
                  placeholder={t('common.search')}
                  value={searchTasks}
                  onChange={(e) => setSearchTasks(e.target.value)}
                />
                {/* {searchTasks.length === 0 && ( */}
                <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                {/* )} */}
              </div>
              {!showCreationModel ? (
                <Button
                  className='flex items-center gap-2 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                  onClick={() => setShowCreationModel(true)}
                >
                  <img
                    src={'/images/ClientInfoIcons/task.svg'}
                    alt={'Add Task'}
                    className='h-4 w-4 brightness-0 contrast-200 invert'
                  />
                  {t("opportunity.edit_opportunity.add_task")}
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => {
                    setShowCreationModel(false)
                    setEditMode(false);
                    setSelectedTask(null);
                    setSelectedNoteId(null);
                  }}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  {t("common.discard")}
                </Button>
              )}
            </div>
            <div className='flex-1 mx-2'>
              {showCreationModel && (
                <CreationModel
                  mode={editOpportunityActiveTab}
                  profileData={{
                    name: `${opportunityData?.contact?.first_name}${opportunityData?.contact?.last_name ? ' ' + opportunityData.contact.last_name : ''}`,
                    profileUrl: opportunityData?.contact?.profile,
                  }}
                  refreshData={refreshData}
                  taskData={selectedTask}
                  editMode={editMode}
                  setEditMode={setEditMode}
                  setSelectedTask={setSelectedTask}
                  setShowCreationModel={setShowCreationModel}
                />
              )}

              <GroupedListRenderer
                data={taskData as any}
                search={searchTasks}
                searchFields={["title"]}
                emptyAllMessage={
                  !showCreationModel && (
                    <EmptyCardState
                      imageSrc={EmptyNoTask}
                      title={t("opportunity.tasks.task_title")}
                      description={t("opportunity.tasks.task_desc")}
                    // primaryButton={{
                    //   label: 'Add Task',
                    //   onClick: () => setShowCreationModel(!showCreationModel),
                    // }}
                    />
                  )
                }
                renderItem={(task: any, idx: number) => (
                  <TaskCard
                    key={idx}
                    avatar={opportunityData?.contact?.profile || ''}
                    title={task.title}
                    user={task.user}
                    date={{ startDate: task.startDate, dueDate: task.dueDate }}
                    status={task.status}
                    description={task.description}
                    attachments={task.attachments}
                    onDelete={() => {
                      setDeleteTaskId(task.id)
                      setOpenConfirmDeleteTask(true)
                    }}
                    onEdit={() => handleEditTask(task)}
                  />
                )}
              />
              <div ref={loadMoreTasksRef} className="h-10 w-full flex items-center justify-center">
                {isFetchingNextTasks && (
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                )}
              </div>
            </div>
            <ConfirmDeleteTask
              open={openConfirmDeleteTask}
              setOpen={setOpenConfirmDeleteTask}
              deleteTaskId={deleteTaskId}
              refreshData={refreshData}
            />
          </TabsContent>
          <TabsContent
            value='notes'
            className='flex h-full w-full flex-col gap-4'
          >
            <div className='m-2 flex items-center justify-between'>
              <div className='relative'>
                <Input
                  type='text'
                  className='w-full pl-[30px] placeholder:p-0'
                  placeholder={t('common.search')}
                  value={searchNotes}
                  onChange={(e) => setSearchNotes(e.target.value)}
                />
                {/* {searchNotes.length === 0 && ( */}
                <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                {/* )} */}
              </div>
              {!showCreationModel ? (
                <Button
                  className='flex items-center gap-2 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                  onClick={() => setShowCreationModel(true)}
                >
                  <img
                    src={'/images/ClientInfoIcons/notes.svg'}
                    alt={'Add Notes'}
                    className='h-4 w-4 brightness-0 contrast-200 invert'
                  />
                  {t("common.add_note")}
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => { setShowCreationModel(false); setEditMode(false); setSelectedTask(null); setSelectedNoteId(null); }}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  {t("common.discard")}
                </Button>
              )}
            </div>
            <div className='flex-1 pr-1'>
              {showCreationModel && (
                <CreationModel
                  mode={editOpportunityActiveTab}
                  profileData={{
                    name: opportunityData?.contact?.first_name + ' ' + opportunityData?.contact?.last_name,
                    profileUrl: opportunityData?.contact?.profile,
                  }}
                  refreshData={refreshData}
                  selectedNoteId={selectedNoteId}
                />
              )}

              <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                <GroupedListRenderer
                  data={notesData as any}
                  search={searchNotes}
                  searchFields={["content"]}
                  emptyAllMessage={
                    !showCreationModel && (
                      <EmptyCardState
                        imageSrc={EmptyNoNote}
                        title={t("opportunity.notes.no_notes")}
                        description={t("opportunity.notes.notes_desc")}
                      // primaryButton={{
                      //   label: 'Add Note',
                      //   onClick: () => setShowCreationModel(!showCreationModel),
                      // }}
                      />
                    )
                  }
                  renderItem={(note: any) => (
                    <NoteCard
                      key={note.id}
                      {...note}
                      onDelete={() => {
                        setDeleteNotesId(note.id)
                        setOpenConfirmDeleteNotes(true)
                      }}
                      onEdit={() => {
                        setSelectedNoteId(note.id)
                        setShowCreationModel(true)
                      }}
                    />
                  )}
                />
                <div ref={loadMoreNotesRef} className="h-10 w-full flex items-center justify-center">
                  {isFetchingNextNotes && (
                    <Loader2 className="w-6 h-6 animate-spin text-[var(--crm-btn-color)]" />
                  )}
                </div>
              </div>
            </div>
            <ConfirmDeleteNotes
              open={openConfirmDeleteNotes}
              setOpen={setOpenConfirmDeleteNotes}
              deleteNotesId={deleteNotesId}
              refreshData={refreshData}
            />
          </TabsContent>
          <TabsContent
            value='calls'
            className='flex h-full w-full flex-col gap-4'
          >
            <div className='m-2 flex items-center justify-between'>
              <div className='relative'>
                <Input
                  type='text'
                  className='w-full pl-[30px] placeholder:p-0'
                  placeholder={t('common.search')}
                  value={searchCallLogs}
                  onChange={(e) => setSearchCallLogs(e.target.value)}
                />
                {/* {searchCallLogs.length === 0 && ( */}
                <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                {/* )} */}
              </div>
              <Popover
                open={openNumberListPopover}
                onOpenChange={setOpenNumberListPopover}
              >
                {/* <PopoverTrigger asChild disabled={!twilioStatus}> */}

                <PopoverTrigger asChild>
                  <Button className='flex items-center gap-2 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                    onClick={() => {
                      if (!twilioStatus) {
                        window.location.href = `/${identifier}/integrations`; // redirect
                        return;
                      }
                      setOpenNumberListPopover(true);
                    }}
                    disabled={!opportunityData?.contact?.phone_no}
                  >
                    <PhoneIcon className='h-5 w-5' />
                    {twilioStatus ? (!opportunityData?.contact?.phone_no) ? t('phone.no_numbers') : t('common.dial_now') : t('contact.details.calls.connect_twilio')}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className='w-auto p-0'
                  side='bottom'
                  align='end'
                >
                  <div className='flex flex-col gap-2'>
                    <div
                      className='py-5 flex h-full cursor-pointer items-center justify-between gap-2 px-4 py-2 hover:bg-[#F3F4F8]'
                      onClick={() => {
                        setOpenDialPopover(true)
                        setOpenNumberListPopover(false)
                        setSelectedCallingNumber(
                          opportunityData?.contact?.phone_no?.replace(/\D/g, '')
                        )
                        // handleMakeCall("91" + opportunityData?.contact?.phone_no?.replace(/\D/g, ""), refreshData)
                        makeCall(
                          '+' + contactDataById.phone_no?.replace(/\D/g, ''),
                          identifier,
                          refreshData,
                          contactDataById.id,
                          twilioConfig.TWILIO_FROM
                        )
                      }}
                    >
                      <span className='text-muted-foreground text-xs font-semibold'>
                        {t("common.primary_no")}
                      </span>
                      <span className='text-xs font-semibold'>
                        {formatPhoneNumber(opportunityData?.contact?.phone_no)}
                      </span>
                    </div>
                    {/* {opportunityData?.contact?.office_no && (
                      <>
                        <hr className='mx-4 my-0' />
                        <div
                          className='flex h-full cursor-pointer items-center justify-between gap-2 px-4 py-2 hover:bg-[#F3F4F8]'
                          onClick={() => {
                            setOpenDialPopover(true)
                            setOpenNumberListPopover(false)
                            setSelectedCallingNumber(
                              opportunityData?.contact?.phone_no?.replace(
                                /\D/g,
                                ''
                              )
                            )
                            // handleMakeCall(opportunityData?.contact?.office_no?.replace(/\D/g, ""), refreshData)
                            makeCall(
                              '+' +
                              contactDataById.office_no?.replace(/\D/g, ''),
                              identifier,
                              refreshData,
                              contactDataById.id,
                              twilioConfig.TWILIO_FROM
                            )
                          }}
                        >
                          <span className='text-muted-foreground text-xs font-semibold'>
                            Work No:
                          </span>
                          <span className='text-xs font-semibold'>
                            {opportunityData?.contact?.office_no}
                          </span>
                        </div>
                      </>
                    )} */}
                  </div>
                </PopoverContent>
              </Popover>
              <PhoneCallPopup
                open={openDialPopover}
                setOpen={setOpenDialPopover}
                number={selectedCallingNumber}
                refreshData={refreshData}
                hangUp={hangUp}
                toggleMute={toggleMute}
              />
            </div>
            <div className='flex-1 pr-1'>
              <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                <GroupedListRenderer
                  data={callLogsData}
                  search={searchCallLogs}
                  searchFields={["number", "type", "date"]}
                  emptyAllMessage={
                    !showCreationModel && (
                      <EmptyCardState
                        imageSrc={EmptyNoCall}
                        title={t("opportunity.calls_opportunity.no_calls_found")}
                        description={t("opportunity.calls_opportunity.log_schedule")} />
                    )
                  }
                  renderItem={(call: any, idx: number) => (
                    <CallCard
                      key={idx}
                      number={call.number}
                      type={call.type}
                      date={call.date}
                      time={call.time}
                      duration={call.duration}
                      recording_url={call.recording_url}
                      onDelete={() => {
                        setDeleteCallLogId(call.id)
                        setOpenConfirmDeleteCallLog(true)
                      }}
                    />
                  )}
                />
              </div>
            </div>
            <ConfirmDeleteCallLog
              open={openConfirmDeleteCallLog}
              setOpen={setOpenConfirmDeleteCallLog}
              deleteCallLogId={deleteCallLogId}
              refreshData={refreshData}
            />
          </TabsContent>
          <TabsContent
            value='text'
            className='flex h-full w-full flex-col gap-4'
          >
            <div className='m-2 flex items-center justify-between'>
              {/* <div className="relative">
                                        <Input type="text" className="w-full placeholder:p-0 pl-[30px]" placeholder="Search" value={searchNotes} onChange={(e) => setSearchNotes(e.target.value)} />
                                        {searchNotes.length === 0 && <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />}
                                    </div> */}
              <span className='text-lg font-medium text-black'>
                {showTextChat ? t("contact.details.tabs.text") : t("common.whatsapp")}
              </span>
              <div className='flex items-center gap-2'>
                <Button
                  size='sm'
                  className={`flex items-center gap-2 ${showTextChat
                    ? 'bg-[var(--crm-btn-color)] text-white'
                    : 'bg-[#D3D6FB] text-gray-700'
                    }`}
                  onClick={handleSelectText}
                >
                  <MessageSquareMore className='h-4 w-4' />
                </Button>

                <Button
                  size='sm'
                  className={`flex items-center gap-2 ${showWhatsAppChat
                    ? 'bg-[var(--crm-btn-color)] text-white'
                    : 'bg-[#D3D6FB] text-gray-700'
                    }`}
                  onClick={handleSelectWhatsApp}
                >
                  <svg
                    xmlns='http://www.w3.org/2000/svg'
                    width='16'
                    height='16'
                    fill={showWhatsAppChat ? 'white' : '#615fff'}
                    className='bi bi-whatsapp'
                    viewBox='0 0 16 16'
                  >
                    <path d='M13.601 2.326A7.85 7.85 0 0 0 7.994 0C3.627 0 .068 3.558.064 7.926c0 1.399.366 2.76 1.057 3.965L0 16l4.204-1.102a7.9 7.9 0 0 0 3.79.965h.004c4.368 0 7.926-3.558 7.93-7.93A7.9 7.9 0 0 0 13.6 2.326zM7.994 14.521a6.6 6.6 0 0 1-3.356-.92l-.24-.144-2.494.654.666-2.433-.156-.251a6.56 6.56 0 0 1-1.007-3.505c0-3.626 2.957-6.584 6.591-6.584a6.56 6.56 0 0 1 4.66 1.931 6.56 6.56 0 0 1 1.928 4.66c-.004 3.639-2.961 6.592-6.592 6.592m3.615-4.934c-.197-.099-1.17-.578-1.353-.646-.182-.065-.315-.099-.445.099-.133.197-.513.646-.627.775-.114.133-.232.148-.43.05-.197-.1-.836-.308-1.592-.985-.59-.525-.985-1.175-1.103-1.372-.114-.198-.011-.304.088-.403.087-.088.197-.232.296-.346.1-.114.133-.198.198-.33.065-.134.034-.248-.015-.347-.05-.099-.445-1.076-.612-1.47-.16-.389-.323-.335-.445-.34-.114-.007-.247-.007-.38-.007a.73.73 0 0 0-.529.247c-.182.198-.691.677-.691 1.654s.71 1.916.81 2.049c.098.133 1.394 2.132 3.383 2.992.47.205.84.326 1.129.418.475.152.904.129 1.246.08.38-.058 1.171-.48 1.338-.943.164-.464.164-.86.114-.943-.049-.084-.182-.133-.38-.232' />
                  </svg>
                </Button>
              </div>
            </div>
            <div className='flex-1 pr-1'>
              <div className='flex flex-col gap-4'>
                <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                  {/* {showTextChat && (
                                        <ChatSection
                                            isWhatsApp={false}
                                            initialMessages={messageLogsData}
                                            contactId={contact_id}
                                        />
                                    )}
                                    {showWhatsAppChat && (
                                        <ChatSection
                                            isWhatsApp={true}
                                            initialMessages={messageLogsData}
                                            contactId={contact_id}
                                        />
                                    )} */}
                  <ChatSection
                    isWhatsApp={!showTextChat}
                    initialMessages={messageLogsData}
                    contactId={contact_id}
                    canSendCustomMessage={canSendCustomMessage}
                    contactData={contactDataById}
                  />
                </div>
              </div>
            </div>
          </TabsContent>
          <TabsContent
            value='email'
            className='flex h-full w-full flex-col gap-4'
          >
            <div className='m-2 flex items-center justify-between'>
              <div className='relative'>
                <Input
                  type='text'
                  className='w-full pl-[30px] placeholder:p-0'
                  placeholder={t('common.search')}
                  value={searchEmailLogs}
                  onChange={(e) => setSearchEmailLogs(e.target.value)}
                />
                {/* {searchEmailLogs.length === 0 && ( */}
                <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                {/* )} */}
              </div>
              {!showCreationModel ? (
                <Button
                  className='flex items-center gap-2 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                  onClick={() => setShowCreationModel(true)}
                >
                  <Mail className='h-5 w-5' />
                  {t("opportunity.email.compose")}
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => setShowCreationModel(false)}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  {t("common.discard")}
                </Button>
              )}
            </div>
            <div className='flex-1 pr-1'>
              <div className='flex flex-col gap-4'>
                <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                  <EmailHistory
                    groupedEmails={emailLogsData}
                    onDelete={(id) => setDeleteMailId(id)}
                    editOpportunityActiveTab={editOpportunityActiveTab}
                    showCreationModel={showCreationModel}
                    setOpenConfirmDelete={setOpenConfirmDelete}
                    refreshData={refreshData}
                    searchEmailLogs={searchEmailLogs}
                    toEmail={emails}
                    setShowCreationModel={setShowCreationModel}
                  />
                  <ConfirmDeleteMailLog
                    open={openConfirmDelete}
                    setOpen={setOpenConfirmDelete}
                    deleteMailId={deleteMailId}
                    refreshData={refreshData}
                  />
                </div>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}

export default EditOpportunities
