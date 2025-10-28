import { useEffect, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { format, isToday, isYesterday } from 'date-fns'
import { Controller, FormProvider, useForm } from 'react-hook-form'
import { useNavigate, useParams, useSearch } from '@tanstack/react-router'
import {
  Check,
  CheckCheck,
  // Download,
  Loader2,
  Mail,
  MessageSquareMore,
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
import blackReplayIcon from '@/assets/Contact/blackReplayIcon.svg'
import uploadIcon from '@/assets/Contact/uploadFolderInFormIcon.svg'
import uploadFromDeviceIcon from '@/assets/uploadFromDeviceIcon.svg'
// import ConfirmDeleteTask from "./ConfirmDeleteTask";
import {
  getContact,
  getEmployees,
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
  getMessagesLogs,
  getNoteLogs,
  getTags,
  getTasksLogs,
  /*makeCall ,*/ sendMessage,
  updateEmailLog,
} from '@/api/contact'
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
import { TagMultiSelectField } from '@/components/TagMultiSelect'
// import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
// import ConfirmDeleteNotes from "./ConfirmDeleteNotes";
import CommonEmailCard from '@/components/commonEmailCard/CommonEmailCard'
import { TeamMemberSearch } from '@/components/searchable-dropdowns/team-member-search'
import {
  downloadFile,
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
import { MultiSelectField } from '@/features/contacts/form/Multiselect'
import CreationModel from '../common/CreationModel'
import { SourceSelect } from '../components/OpportunitiesTable/SourceSelect'
import ConfirmDeleteNotes from '../dialogs/ConfirmDeleteNotes'
import ConfirmDeleteTask from '../dialogs/ConfirmDeleteTask'
import AddAppointment from './addAppointment'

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

type Employee = {
  id: number
  username: string
  employee_id: string
  first_name?: string
  last_name?: string
}

// type IndustryType = {
//   id: number
//   name: string
// }

interface Contact {
  id: number
  first_name: string
  last_name: string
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
  { value: 'tasks', label: 'Tasks' },
  { value: 'notes', label: 'Note' },
  { value: 'calls', label: 'Calls' },
  { value: 'text', label: 'Text' },
  { value: 'email', label: 'Email' },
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
}

function transformTasks(rawTasks: any[]) {
  // Step 1: sort by start_date
  const sorted = [...rawTasks].sort(
    (a, b) =>
      new Date(a.start_date ?? a.created_at).getTime() -
      new Date(b.start_date ?? b.created_at).getTime()
  )

  // Step 2: reduce into grouped structure
  return sorted.reduce(
    (acc, task) => {
      const dateObj = new Date(task.start_date ?? task.created_at)

      // Month-Year header (e.g. "Aug, 2025")
      const monthYear = dateObj.toLocaleString('en-US', {
        month: 'short',
        year: 'numeric',
      })

      // Simplified task
      const formattedTask = {
        id: task.id,
        title: task.title,
        user: `${task.contact?.first_name || ''} ${task.contact?.last_name || ''}`.trim(),
        startDate: task.formatted_start_date,
        dueDate: task.formatted_due_date,
        status: task.status || 'Upcoming', // fallback if null
        description: task.description,
        attachments: task.attachments,
      }

      if (!acc[monthYear]) {
        acc[monthYear] = []
      }
      acc[monthYear].push(formattedTask)

      return acc
    },
    {} as Record<
      string,
      { title: string; user: string; date: string; status: string }[]
    >
  )
}

// function TaskCard({ avatar, title, user, date, status, onDelete, description }: TaskCardProps) {
//     const statusColor = {
//         Overdue: "bg-red-100 text-red-600",
//         Completed: "bg-green-100 text-green-600",
//         Upcoming: "bg-purple-100 text-purple-600",
//     }[status];

//     return (
//         <div className="border rounded-xl p-3 flex flex-col gap-2 shadow-sm mb-4">
//             <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
//                 <div className="flex flex-col gap-2 w-full">
//                     <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
//                         <div className="flex flex-col gap-2">
//                             <h5 className="font-semibold text-sm text-black">{title}</h5>

//                             <div className="flex items-center gap-2">
//                                 <Avatar className='h-8 w-8'>
//                                     <AvatarImage src={avatar} alt={avatar || 'User'} />
//                                     <AvatarFallback>
//                                         {user ? user.charAt(0).toUpperCase() : 'U'}
//                                     </AvatarFallback>
//                                 </Avatar>
//                                 <p className="text-sm text-[#535862]">{user}</p>
//                             </div>

//                             <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
//                                 <img
//                                     src="/images/ClientInfoIcons/calender.svg"
//                                     alt="calendar"
//                                     className="w-4 h-4"
//                                 />
//                                 <div className="flex flex-col justify-center">
//                                     <span className="mt-[2px]">Start Date:</span>
//                                     <span className="text-black font-medium mt-[2px]">{date}</span>
//                                 </div>
//                             </div>
//                         </div>

//                         <div className="flex flex-col sm:items-end items-start gap-2">
//                             <span
//                                 className={`text-xs font-semibold px-2 py-0.5 rounded ${statusColor} h-1/2`}
//                             >
//                                 {status}
//                             </span>

//                             {user && <div className="items-center gap-2 hidden sm:invisible sm:flex">
//                                 <Avatar className='w-6 h-6'>
//                                     <AvatarImage src={avatar} />
//                                     <AvatarFallback className={`font-bold text-xs`}>
//                                         {user?.charAt(0)}
//                                     </AvatarFallback>
//                                 </Avatar>
//                                 <p className="text-sm text-[#535862]">{user}</p>
//                             </div>}

//                             <div className="flex items-center gap-2 text-xs text-[#8E8E8E]">
//                                 <img
//                                     src="/images/ClientInfoIcons/calender.svg"
//                                     alt="due date"
//                                     className="w-4 h-4"
//                                 />
//                                 <span>Due Date:</span>
//                                 <span className="text-black font-medium">{date}</span>
//                             </div>
//                         </div>
//                     </div>
//                 </div>

//                 <button className="text-gray-400 hover:text-red-500 self-end sm:self-auto" onClick={onDelete}>
//                     <Trash2 className="w-4 h-4" />
//                 </button>
//             </div>
//         </div>
//     );
// }

function TaskCard({
  avatar,
  title,
  user,
  date,
  status,
  onDelete,
  description,
  attachments,
}: TaskCardProps) {
  const [expanded, setExpanded] = useState(false)

  const statusColor = {
    Overdue: 'bg-red-100 text-red-600',
    Completed: 'bg-green-100 text-green-600',
    Upcoming: 'bg-purple-100 text-purple-600',
  }[status]

  return (
    <div className='mb-4 flex flex-col gap-3 rounded-xl border p-3 shadow-sm'>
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
                  <span className='mt-[2px]'>Start Date:</span>
                  <span className='mt-[2px] font-medium text-black'>
                    {date.startDate}
                  </span>
                </div>
              )}
            </div>

            <div className='flex flex-col items-start gap-2 sm:items-end'>
              <span
                className={`rounded px-2 py-0.5 text-xs font-semibold ${statusColor} h-1/2`}
              >
                {status}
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

              {date?.dueDate?.length > 0 && (
                <div className='flex items-center gap-2 text-xs text-[#8E8E8E]'>
                  <img
                    src='/images/ClientInfoIcons/calender.svg'
                    alt='due date'
                    className='h-4 w-4'
                  />
                  <span>Due Date:</span>
                  <span className='font-medium text-black'>{date.dueDate}</span>
                </div>
              )}
            </div>
          </div>
        </div>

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
          onClick={() => setExpanded(!expanded)}
        >
          <p
            className={`transition-all duration-300 ${expanded
              ? 'line-clamp-none'
              : 'overflow-hidden text-ellipsis whitespace-nowrap'
              }`}
            title={!expanded ? description : ''}
          >
            <span className='font-semibold text-black'>Description: </span>
            {description}
          </p>
          {!expanded && description.length > 50 && (
            <span className='ml-1 text-xs text-blue-600 underline'>
              Read more
            </span>
          )}
        </div>
      )}
      {attachments.length > 0 && expanded && (
        <div className='px-6 py-3'>
          <hr className='mb-2 w-full border-b-1 border-gray-300' />
          <div className='min-h-32 w-full bg-[#F9F9FF] p-4'>
            <p className='text-sm font-semibold text-black'>Attachments</p>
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

function transformNotes(rawData: any[]) {
  return rawData.reduce(
    (acc, item) => {
      // Format month & year key ("Aug, 2025")
      const dateObj = new Date(item.date)
      const monthYear = dateObj.toLocaleString('en-US', {
        month: 'short',
        year: 'numeric',
      })

      // Format readable date ("Aug 17, 2025")
      const formattedDate = dateObj.toLocaleString('en-US', {
        month: 'short',
        day: '2-digit',
        year: 'numeric',
      })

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
}

function NoteCard({
  author,
  avatar,
  content,
  date,
  onDelete,
  attachments,
}: NoteCardProps) {
  const [expanded, setExpanded] = useState(false)
  const contentElement = useRef<HTMLParagraphElement>(null);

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
              {content.length > 100 && (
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
                <p className='text-sm font-semibold text-black'>Attachments</p>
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

        <div className='mt-1 flex justify-end sm:mt-0 sm:items-start sm:justify-center'>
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
        <p className='text-xs text-[#8E8E8E]'>{type}</p>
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
  const getDateLabel = (date: Date) => {
    if (isToday(date)) return 'Today'
    if (isYesterday(date)) return 'Yesterday'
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
      phone_no: contactData?.phone_no.replace(/\D/g, ''),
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
      toast.error('Please select a template first!', { duration: 3000 })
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
      toast.success('Template message sent successfully!', { duration: 3000 })

      // Clear selected template and close modals
      setSelectedWhatsAppTemplate(null as any)
      setOpenStartWithTemplate(false)
      setOpenStartWithTemplateModal(false)
    } catch (error) {
      console.error('Error sending template:', error)
      updateMessageStatus(messageId, 'failed')
      toast.error('Failed to send template message!', { duration: 3000 })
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
        toast.success('Message sent successfully!', { duration: 3000 })
      } catch (error) {
        console.error('Error sending message:', error)
        updateMessageStatus(messageId, 'failed')
        toast.error('Failed to send message!', { duration: 3000 })
      } finally {
        setIsLoading(false)
      }

      setInput('')
    } else {
      toast.error('Please check your message details!', { duration: 3000 })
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

  return (
    <>
      <div className='flex h-auto flex-col justify-between'>
        <div className='sticky top-0 flex flex-col items-start justify-between gap-2 border-b bg-white p-3 sm:flex-row sm:items-center'>
          <div className="flex items-center gap-2">
            <Avatar className="w-8 h-8">
              <AvatarImage src={contactData?.profile} />
              <AvatarFallback>{contactData?.first_name.charAt(0)}</AvatarFallback>
            </Avatar>
            <span className="text-sm font-medium">{contactData?.first_name}</span>
          </div>

          <div className='flex flex-wrap items-center gap-6 text-sm text-gray-500 lg:justify-end'>
            {/* From */}
            <Popover open={fromPopOverOpen} onOpenChange={setFromPopOverOpen}>
              <PopoverTrigger asChild>
                <button className='flex items-center gap-2 hover:text-gray-700 min-w-30 justify-between'>
                  <div className='flex items-center gap-1'>
                    <span>From: </span>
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
                <button className='flex w-30 flex-wrap items-center justify-between gap-1 hover:text-gray-700'>
                  <div className='flex items-center gap-1'>
                    <span>To: </span>
                    <span className="font-medium text-gray-800">{isWhatsApp ? contactData?.phone_no.replace(/\D/g, "") : '+' + contactData?.phone_no}</span>
                  </div>
                </button>
              </PopoverTrigger>
              <PopoverContent className='flex w-40 flex-col gap-1'>
                {[contactData?.phone_no.replace(/\D/g, '')].map((num) => (
                  <span
                    key={num}
                    onClick={() => {
                      setToPopOverOpen(false)
                    }}
                    className='hover:text-muted-foreground cursor-pointer border-b p-2 text-sm'
                  >
                    {num}
                  </span>
                ))}
              </PopoverContent>
            </Popover>
          </div>
        </div>

        <div className=''>
          <div className='flex-1 space-y-4 overflow-y-auto bg-white p-3 max-h-[330px]'>
            {messages.length === 0 ? (
              // <img src={EmptyMsgState} alt='' className='mx-auto' />
              <EmptyCardState
                imageSrc={EmptyNoText}
                title='No messages yet.'
                description='Start a new chat to stay connected.'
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
                      You are on Do Not Disturb mode. You can't send messages.
                    </div>
                  ) : twilioStatus ? (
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
                          handleSend(contactData?.phone_no.replace(/\D/g, ''))
                        }
                        className='flex-1 text-sm px-4 py-2 border border-gray-200 rounded-md focus:outline-none w-auto sm:w-auto'
                        placeholder='Start typing...'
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
                          handleSend(contactData?.phone_no.replace(/\D/g, ''))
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
                        className='h-[48px] w-[155px] rounded-md bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                        onClick={() =>
                          navigate({ to: `/${identifier}/integrations` })
                        }
                      >
                        Connect Twillio
                      </Button>
                    </div>
                  )
                ) : contactData.dnd_whatsapp === 1 ? (
                  <div className='text-center text-sm text-gray-500'>
                    You are on Do Not Disturb mode. You can't send messages.
                  </div>
                ) : contactData.dnd_whatsapp === 0 && whatsAppStatus ? (
                  <div className='sticky bottom-0 flex flex-wrap items-center gap-2 border-t bg-white p-3 sm:flex-nowrap'>
                    <div
                      className='flex w-full items-center justify-between'
                      onClick={() => setOpenStartWithTemplate(true)}
                    >
                      <p className='text-xs font-semibold'>
                        Please make sure to use the template before starting a chat.
                      </p>
                      <p className='cursor-pointer text-xs font-semibold text-[var(--crm-btn-color)]'>
                        Use Template
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className='sticky bottom-0 flex flex-wrap items-center justify-center gap-2 border-t bg-white p-3 sm:flex-nowrap'>
                    <Button
                      variant='default'
                      className='h-[48px] w-[155px] rounded-md bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                      onClick={() => navigate({ to: `/${identifier}/integrations` })}
                    >
                      Connect WhatsApp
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
  activeTab?: string
  showCreationModel?: boolean
  setOpenConfirmDelete: any
  refreshData: any
  searchEmailLogs: any
  toEmail: any
  setShowCreationModel: any
}

function formatEmail(email: any) {
  return {
    id: String(email.id),
    author:
      `${email.contact?.first_name || ''} ${email.contact?.last_name || ''}`.trim(),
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
  }
}

function groupEmailsByMonth(data: any) {
  return data.reduce((acc: Record<string, Email[]>, email: any) => {
    // Format month-year as "Jan, 2025"
    const dateObj = new Date(email.sent_at)
    const monthYear = dateObj.toLocaleString('en-US', {
      month: 'short',
      year: 'numeric',
    })

    // Prepare transformed object
    const formattedEmail = formatEmail(email)

    // Add into the correct month-year group
    if (!acc[monthYear]) {
      acc[monthYear] = []
    }
    acc[monthYear].push(formattedEmail)

    return acc
  }, {})
}

const handlePrint = (printContent: any) => {
  if (!printContent) return

  const printWindow = window.open('', '_blank', 'width=800,height=600')
  if (printWindow) {
    printWindow.document.write(`
  <html>
    <head>
      <title>Print</title>
      <style>
        /* You can add Tailwind classes or custom styles here */
        body { font-family: sans-serif; padding: 20px; }
      </style>
    </head>
    <body>
      ${printContent.innerHTML}
    </body>
  </html>
`)
    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }
}

function EmailCard({
  email,
  onDelete,
  refreshData,
}: {
  email: any
  onDelete?: (id: string) => void
  refreshData: any
}) {
  const [expanded, setExpanded] = useState(false)
  const emailCardRef = useRef<HTMLDivElement>(null)
  const [openReply, setOpenReply] = useState(false)
  const handleEmailStar = async (id: any, isStarred: number) => {
    try {
      await updateEmailLog(id, { is_favorite: isStarred, is_read: 1 })
      refreshData()
      toast.success(
        `Email marked as ${isStarred === 1 ? 'favorite' : 'normal'}.`,
        { duration: 3000 }
      )
    } catch (error) {
      toast.error('Failed to star email!', { duration: 3000 })
    }
  }
  const handleReplayPopOver = () => {
    setOpenReply(!openReply)
  }

  const normalizeFileUrl = (url: string) => {
    if (import.meta.env.DEV) {
      // Strip local backend prefix and keep only the /storage part
      return url.replace(/^http:\/\/localhost\/crm\/backend\/public\/+/, '/')
    }
    // In production, use the server-provided URL directly
    return url
  }

  // const downloadFile = async (fileUrl: string, fileName?: string) => {
  //   try {
  //     const finalUrl = normalizeFileUrl(fileUrl)

  //     const response = await fetch(finalUrl, { method: 'GET' })
  //     if (!response.ok) {
  //       throw new Error(`Failed to fetch file: ${response.statusText}`)
  //     }

  //     const blob = await response.blob()
  //     const url = window.URL.createObjectURL(blob)

  //     const link = document.createElement('a')
  //     link.href = url
  //     link.download = fileName || finalUrl.split('/').pop() || 'download'
  //     document.body.appendChild(link)
  //     link.click()

  //     link.remove()
  //     window.URL.revokeObjectURL(url)
  //   } catch (error) {
  //     console.error('Download failed:', error)
  //   }
  // }

  const downloadFile = (fileUrl: string, fileName?: string) => {
    try {
      const finalUrl = normalizeFileUrl(fileUrl)

      const link = document.createElement('a')
      link.href = finalUrl

      // If filename is provided, set download attribute
      if (fileName) {
        link.setAttribute('download', fileName)
      } else {
        // fallback to original filename
        const name = finalUrl.split('/').pop() || 'download'
        link.setAttribute('download', name)
      }

      // link.setAttribute('target', '_blank');
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      console.error('Download failed:', error)
    }
  }

  return (
    <div
      key={email.id}
      className='flex cursor-pointer flex-col gap-2 rounded-xl border bg-white shadow-sm transition-all hover:shadow-md'
      onClick={(e) => {
        e.stopPropagation()
        setExpanded((prev) => !prev)
      }}
    >
      {/* Top Section */}
      <div className='flex w-full flex-row items-start justify-between gap-2 p-4'>
        <div className='flex w-full flex-col gap-1'>
          <div className='flex items-center justify-between'>
            <div className='flex items-center gap-2 text-sm font-semibold text-gray-900'>
              <Avatar className='h-6 w-6'>
                <AvatarImage src={email.avatar} />
                {/* <AvatarFallback className={`font-bold ${fallBackColorClasses[Math.floor(Math.random() * fallBackColorClasses.length)]} text-xs`}>{opportunity.contact.first_name.split('')[0]}</AvatarFallback> */}
                <AvatarFallback className={`text-xs font-bold`}>
                  {email.author?.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className='truncate'>{email.author}</span>

              {email.isStarred ? (
                <img
                  src='/images/ClientInfoIcons/fullstar.svg'
                  alt='Important'
                  className='h-4 w-4'
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEmailStar(email.id, 0)
                  }}
                />
              ) : (
                <img
                  src='/images/ClientInfoIcons/emptystar.svg'
                  alt='Starred'
                  className='h-4 w-4'
                  onClick={(e) => {
                    e.stopPropagation()
                    handleEmailStar(email.id, 1)
                  }}
                />
              )}
              {email.tagCount && (
                <span className='flex items-center gap-1 rounded-full bg-blue-100 px-1.5 py-0.5 text-[10px] font-semibold text-blue-600'>
                  <img
                    src='/images/ClientInfoIcons/linkicon.svg'
                    alt='Linked Tags'
                    className='h-3 w-3'
                  />
                  {email.tagCount.toString().padStart(2, '0')}
                </span>
              )}
            </div>

            <span className='text-xs text-[#535862]'>{email.date}</span>
          </div>
          {!expanded && (
            <>
              <p className='truncate text-sm font-semibold text-gray-800 sm:whitespace-normal'>
                {email.subject}
              </p>
              <p
                className={`text-sm text-gray-600 ${expanded ? '' : 'line-clamp-2 sm:line-clamp-none'}`}
                dangerouslySetInnerHTML={{
                  __html:
                    email.content && email.content.length > 100
                      ? email.content.slice(0, 100) + '...'
                      : email.content || '',
                }}
              />
            </>
          )}
        </div>

        <button
          className='text-gray-400 hover:text-red-500'
          onClick={(e) => {
            e.stopPropagation() // prevent expand toggle
            onDelete?.(email.id)
          }}
        >
          <Trash2 className='h-4 w-4' />
        </button>
      </div>

      {expanded && (
        <>
          <CommonEmailCard
            email={email}
            handlePrint={handlePrint}
            downloadFile={downloadFile}
            emailCardRef={emailCardRef}
          />

          {email?.replies?.length > 0 && (
            <div className='px-3 py-3'>
              <hr className='mb-2 w-full border-b-1 border-gray-300' />
              {email.replies.map((reply: any, index: number) => (
                <>
                  <div></div>
                  <CommonEmailCard
                    key={index}
                    email={reply}
                    handlePrint={handlePrint}
                    downloadFile={downloadFile}
                    open={openReply}
                    setOpen={setOpenReply}
                  // optional, or create separate refs for replies
                  />
                  {!openReply && (
                    <Button
                      variant={'ghost'}
                      onClick={(e) => {
                        e.stopPropagation()
                        handleReplayPopOver()
                      }}
                      className='mt-[-5px] ml-10 w-auto border border-gray-300'
                    >
                      <img
                        src={blackReplayIcon}
                        alt='Reply'
                        className='h-4 w-4'
                      />
                      Reply
                    </Button>
                  )}
                  {openReply && (
                    <div className='px-4 pb-4'>
                      <ReplyEditor
                        open={openReply}
                        setOpen={setOpenReply}
                        mailId={reply.email}
                        email={reply}
                      />
                    </div>
                  )}
                </>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}

function EmailHistory({
  groupedEmails,
  onDelete,
  activeTab,
  showCreationModel,
  setOpenConfirmDelete,
  refreshData,
  searchEmailLogs,
  toEmail,
  setShowCreationModel,
}: EmailHistoryProps) {
  const isEmpty =
    Object.keys(groupedEmails).length === 0 ||
    Object.values(groupedEmails).every((emails: any) => emails.length === 0)

  if (isEmpty) {
    return (
      <div>
        {showCreationModel && (
          <CreationModel
            mode={activeTab}
            refreshData={refreshData}
            profileData={toEmail}
          />
        )}
        <div className='rounded-xl p-4 text-center text-sm text-gray-500'>
          {/* No email history available. */}
          {!showCreationModel && (
            <EmptyCardState
              imageSrc={EmptyNoEmail}
              title='Inbox is clear'
              description='No new mail right now—check back later.'
              primaryButton={{
                label: 'Compose',
                onClick: () => setShowCreationModel(!showCreationModel),
              }}
            // secondaryButton={{ label: 'Refresh', onClick: () => {} }}
            />
          )}
        </div>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-6'>
      {showCreationModel && (
        <CreationModel
          mode={activeTab}
          refreshData={refreshData}
          profileData={toEmail}
        />
      )}
      {Object.keys(groupedEmails).length === 0 ? (
        <div className='py-6 text-center text-sm text-gray-500'>
          {/* No emails found */}
          {!showCreationModel && (
            <EmptyCardState
              imageSrc={EmptyNoEmail}
              title='Inbox is clear'
              description='No new mail right now—check back later.'
              primaryButton={{
                label: 'Compose',
                onClick: () => setShowCreationModel(!showCreationModel),
              }}
            // secondaryButton={{ label: 'Refresh', onClick: () => {} }}
            />
          )}
        </div>
      ) : (
        Object.entries(groupedEmails).map(([month, emails]: [any, any]) => {
          // 👇 filter emails by author, subject, or content
          const filteredEmails = emails.filter(
            (email: any) =>
              email.author
                .toLowerCase()
                .includes(searchEmailLogs.toLowerCase()) ||
              email.subject
                .toLowerCase()
                .includes(searchEmailLogs.toLowerCase()) ||
              email.content
                .toLowerCase()
                .includes(searchEmailLogs.toLowerCase())
          )

          if (filteredEmails.length === 0) return <NoResultFound />

          return (
            <div key={month} className='space-y-3'>
              <h4 className='text-sm font-medium text-gray-500'>{month}</h4>
              {filteredEmails.map((email: any) => (
                <EmailCard
                  key={email.id}
                  email={email}
                  onDelete={() => {
                    setOpenConfirmDelete(true)
                    onDelete?.(email.id)
                  }}
                  refreshData={refreshData}
                />
              ))}
            </div>
          )
        })
      )}
    </div>
  )
}

const DatePickerInput = ({
  control,
  name,
  label,
  placeholder = 'Pick a date',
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

        return (
          <FormItem className='flex flex-col'>
            {label && <FormLabel>{label}</FormLabel>}
            <Popover>
              <PopoverTrigger asChild>
                <FormControl>
                  <Button
                    variant='outline'
                    className={cn(
                      'w-full pl-3 text-left font-normal',
                      !dateValue && 'text-muted-foreground'
                    )}
                  >
                    {dateValue ? (
                      format(dateValue, 'PPP')
                    ) : (
                      <span>{placeholder}</span>
                    )}
                    <img
                      src='/images/clientdetail/calenderIcon.svg'
                      alt='calendar icon'
                      className='ml-auto h-4 w-4'
                    />
                  </Button>
                </FormControl>
              </PopoverTrigger>
              <PopoverContent className='w-auto p-0' align='start'>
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

// type FormValues = {
//     expectedClosingDate?: Date;
//     estimatedMoveInDate?: Date;
//     intendedClosingDay?: Date;
//     notesModifiedDate?: Date;
//     tags: number[];
//     attachment?: string
// };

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
    }
  }

  return {
    primaryContactName: apiData?.contact
      ? `${apiData.contact.first_name || ''} ${apiData.contact.last_name || ''}`.trim()
      : '',
    primaryEmail: apiData?.email ?? '',
    primaryPhoneNo: apiData?.phone_no ?? '',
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
    opportunitySource: apiData?.opportunity_source ?? '',

    tags: apiData?.tags?.map((t: any) => t.id) ?? [],

    industryTypeId:
      apiData?.industry_type?.id ?? apiData?.industryType?.id ?? null,
    followUpId: apiData?.follow_up?.id ?? apiData?.followUp?.id ?? null,
    expectedClosingDate: apiData?.expected_closing_date ?? null,
    estimatedMoveInDate: apiData?.contact?.estimated_move_in ?? null,
    industry: apiData?.industry?.name ?? null,
    priority: apiData?.priority ?? null,
    interestedId: apiData?.interested?.id ?? null,
    intendedClosingDay: apiData?.intended_closing_day ?? null,
    notesModifiedDate: apiData?.notes_modified_date ?? null,
    attachments: null,
    source_id: apiData.source_id,
  }
}

const DocumentModel = ({ field }: { field: any }) => {
  const fileRef = useRef<HTMLInputElement | null>(null)
  const [files, setFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)

  const [progress, setProgress] = useState<number>(0)
  const [timeRemaining, setTimeRemaining] = useState<string>('')
  const [isSimulating, setIsSimulating] = useState(false)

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
      toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 })
    }

    setFiles((prev) => {
      if (prev.length >= MAX_FILES) {
        toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 })
        return prev
      }

      const remainingSlots = MAX_FILES - prev.length
      const processedFiles = selectedFiles.slice(0, remainingSlots).map((file) => {
        // Check file type
        if (!isAllowedFileType(file.name)) {
          toast.error(
            `"${file.name}" is not supported. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
            { duration: 4000 }
          )
          return Object.assign(file, { invalid: true, invalidReason: 'format' })
        }

        // Check file size
        const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB
        if (isTooLarge) {
          toast.error(`"${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB limit`, { duration: 4000 })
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

    setFiles((prev) => {
      if (prev.length >= MAX_FILES) {
        toast.error(`You can upload a maximum of ${MAX_FILES} files`, { duration: 3000 })
        return prev
      }

      const remainingSlots = MAX_FILES - prev.length
      const processedFiles = droppedFiles.slice(0, remainingSlots).map((file) => {
        // Check file type
        if (!isAllowedFileType(file.name)) {
          toast.error(
            `"${file.name}" is not supported. Allowed formats: ${ALLOWED_EXTENSIONS.join(', ')}`,
            { duration: 4000 }
          )
          return Object.assign(file, { invalid: true, invalidReason: 'format' })
        }

        // Check file size
        const isTooLarge = file.size / 1024 / 1024 > MAX_FILE_SIZE_MB
        if (isTooLarge) {
          toast.error(`"${file.name}" exceeds ${MAX_FILE_SIZE_MB} MB limit`, { duration: 4000 })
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

  const handleRemoveFile = (fileToRemove: File) => {
    setFiles((prev) => {
      const updated = prev.filter((file) => file !== fileToRemove)
      const validFiles = updated.filter((f: any) => !f.invalid)
      field.onChange(validFiles)
      return updated
    })
  }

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
            Drag your file(s) to start uploading
          </p>
          <div className='flex items-center gap-2'>
            <div className='w-[80px] flex-1 border-1 border-t border-gray-100'></div>
            <p className='text-sm text-gray-500'>OR</p>
            <div className='w-[80px] flex-1 border-1 border-t border-gray-100'></div>
          </div>

          <Button
            type='button'
            variant='outline'
            className='border border-gray-300'
            onClick={() => fileRef.current?.click()}
          >
            Browse files
          </Button>
          <p className='text-sm font-semibold text-[var(--crm-btn-color)]'>
            Only support .jpg, .jpeg, .png, .svg, .pdf, .doc, .docx, .csv and .zip files
          </p>
          <p className='text-xs text-gray-500'>
            Maximum {MAX_FILES} files • {MAX_FILE_SIZE_MB} MB per file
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
                      src={getFileIcons(file.name)}
                      alt=''
                      className='h-8 w-8'
                    />
                    <div>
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
                        {(file.size / 1024 / 1024).toFixed(2)} MB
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
    </div>
  )
}

function FormSkeleton() {
  const industryType = usePermissionStore((state) => state.industryType)
  return (
    <div className='space-y-8 p-4'>
      <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
        {industryType === 'homeBuilder' ? 'Buyer Details' : 'Contact Details'}
      </h3>

      {/* Contact fields */}
      <div className='grid grid-cols-2 gap-4'>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-40' /> {/* Label */}
          <Skeleton className='h-10 w-full' /> {/* Input */}
        </div>
        <div className='space-y-2'>
          <Skeleton className='h-4 w-40' />
          <Skeleton className='h-10 w-full' />
        </div>
      </div>

      <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
        Opportunity Details
      </h3>

      <div className='grid grid-cols-2 gap-4'>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className='space-y-2'>
            <Skeleton className='h-4 w-40' />
            <Skeleton className='h-10 w-full' />
          </div>
        ))}
      </div>

      {/* Footer buttons */}
      <div className='mt-8 flex justify-end gap-4'>
        <Skeleton className='h-10 w-[155px]' />
        <Skeleton className='h-10 w-[155px]' />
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
  const [employees, setEmployees] = useState<Employee[]>([])
  const [contacts, setContacts] = useState<Contact[]>([])
  const [tags, setTags] = useState<any>([])
  // const [industryTypes, setIndustryTypes] = useState<IndustryType[]>([])
  const [followUps, setFollowUps] = useState<any[]>([])
  const [industries, setIndustries] = useState<any[]>([])
  // const [interestedList, setInterestedList] = useState<any[]>([])
  const [sources, setSources] = useState<any[]>([])
  const [selectDataLoading, setSelectDataLoading] = useState(true)
  const industryType = usePermissionStore((state) => state.industryType)
  const [openDropdown, setOpenDropdown] = useState<keyof Contact | null>(null)

  const employeeOptions: { label: string; value: string }[] = employees.map(
    (emp) => ({
      label: `${emp.username}`,
      value: emp.id.toString(),
    })
  )

  const fetchSelectData = async () => {
    try {
      setSelectDataLoading(true)
      const [
        pipelinesRes,
        statusesRes,
        employeesRes,
        contactsRes,
        tagsRes,
        // industryTypesRes,
        followUpsRes,
        industriesRes,
        // interestedRes,
        sourcesRes,
      ] = await Promise.all([
        getPipelines(),
        getStatuses(),
        getEmployees(),
        getContact(),
        getTags(),
        // getIndustryTypes(),
        getFollowUps(),
        getIndustries(),
        // getInterested(),
        getSources(),
      ])
      setPipelines(pipelinesRes)
      setStatuses(statusesRes)
      setEmployees(employeesRes)
      setContacts(contactsRes)
      const formattedTags = processTags(tagsRes)
      setTags(formattedTags)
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

  const fetchTags = async () => {
    const data = await getTags()
    const formattedData = processTags(data)
    setTags(formattedData)
  }

  useEffect(() => {
    fetchSelectData()
  }, [open])

  const form = useForm<FormValues>({
    defaultValues: normalizeOpportunityData(data),
  })
  const { control, watch, setValue, reset, handleSubmit } = form

  const pipelineId = watch('pipelineId')

  useEffect(() => {
    if (pipelineId) {
      getOpportunityStages(pipelineId)
        .then((res) => {
          // If current opportunityStage not in res, add it manually
          const currentStageId = data?.opportunityStage?.id
          let updatedStages = res || []

          if (
            currentStageId &&
            !updatedStages.find((stage: Stage) => stage.id === currentStageId)
          ) {
            updatedStages = [
              ...updatedStages,
              {
                id: currentStageId,
                name: data.opportunityStage.name || 'Current Stage',
              },
            ]
          }

          setStages(updatedStages)
        })
        .catch(() => setStages([]))
    } else {
      setStages([])
    }
  }, [pipelineId, data?.opportunityStage])

  // const selectedTags = watch('tags')
  const additionalContactsSelected = watch('additionalContacts')

  // useEffect(() => {
  //     if (data && Object.keys(data).length > 0) {
  //         setLoading(true);
  //         if (!selectDataLoading) {
  //             const normalizedData = normalizeOpportunityData(data);
  //             reset(normalizedData);
  //             setLoading(false);
  //         }
  //     }
  // }, [data, reset, selectDataLoading]);
  useEffect(() => {
    setLoading(true)
    if (data && !selectDataLoading && Object.keys(data).length > 0) {
      reset(normalizeOpportunityData(data))
      setLoading(false)
    }
  }, [data, reset, selectDataLoading, stages])

  // const toggleTag = (tagId: number) => {
  //   const newTags = selectedTags.includes(tagId)
  //     ? selectedTags.filter((id) => id !== tagId)
  //     : [...selectedTags, tagId]
  //   setValue('tags', newTags)
  // }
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
      expected_closing_date: values.expectedClosingDate,
      industry: values.industry,
      priority: values.priority,
      interested_id: values.interestedId,
      intended_closing_day: values.intendedClosingDay,
      notes_modified_date: values.notesModifiedDate,
      _method: 'PUT',
      contact_id: data?.contact?.id,
      source_id: values.source_id,
      additional_contact_ids: values.additionalContacts,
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
      for (let index = 0; index < values.attachments.length; index++) {
        formData.append('attachments[]',values.attachments[index]);        
      }
      return formData
    }

    return payload
  }
  // console.log(data.id, 'data.id');

  const onSubmit = async (values: FormValues) => {
    try {
      setLoading(true)
      if (sources.find((item) => item.name === values.opportunitySource)) {
        values.source_id = sources.find(
          (item) => item.name === values.opportunitySource
        )?.id
      }
      const payload = mapFormToPayload(values)
      await updateOpportunity(data.id, payload)
      // alert("Opportunity updated successfully ✅");
      toast.success('Opportunity updated successfully', { duration: 3000 })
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
        <h3 className='text-foreground mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
          $
          {industryType === 'homeBuilder' ? 'buyer details' : 'contact details'}
          `
        </h3>
        {/* {loading && (
                    <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-3xl">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                        <p className="mt-2 text-gray-600 text-sm">Loading...</p>
                    </div>
                )} */}
        <div className='grid translate-y-[-10px] grid-cols-2 gap-4 p-2'>
          <div>
            <Controller
              control={control}
              name='primaryContactName'
              rules={{
                required: 'Primary Contact Name is required',
                minLength: {
                  value: 2,
                  message: 'Primary Contact Name must be at least 2 characters',
                },
              }}
              render={({ field, fieldState }) => (
                <div>
                  <Label className='mb-2 translate-y-2 text-sm'>
                    Primary Contact Name<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    {...field}
                    placeholder='Enter Primary Contact Name'
                    className={`border-2 ${fieldState.error ? 'border-red-500' : 'border-gray-300'}`}
                  />
                  {fieldState.error && (
                    <p className='mt-1 text-xs text-red-500'>
                      {fieldState.error.message}
                    </p>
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
                  <Label className='mb-2 translate-y-2 text-sm'>
                    Primary Email
                  </Label>
                  <Input
                    {...field}
                    placeholder='Enter Primary Email'
                    className='border-1'
                  />
                </div>
              )}
            />
          </div>

          {/* <div className="space-y-2">
                        <Controller
                            control={control}
                            name="primaryPhoneNo"
                            render={({ field }) => (
                                <div className="space-y-2">
                                    <Label>Primary Phone No</Label>
                                    <div className="flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300">
                                        <div className="flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[60px] bg-[#f8fafc]">
                                            <img
                                                src="/images/clientdetail/flagIcon.svg"
                                                alt="US Flag"
                                                className="w-5 h-5 object-contain"
                                            />
                                            <ChevronDown className="w-3 h-3 text-gray-500" />
                                        </div>
                                        <input
                                            {...field}
                                            type="tel"
                                            inputMode="numeric"
                                            placeholder="Enter Primary Phone No"
                                            className="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                                        />
                                    </div>
                                </div>
                            )}
                        />
                    </div> */}
          <div className=''>
            <Controller
              control={control}
              name='primaryPhoneNo'
              render={({ field }) => (
                <div className='space-y-2'>
                  <Label className='mb-2 translate-y-2 text-sm'>
                    Primary Phone No
                  </Label>
                  <PhoneInput
                    {...field}
                    country='us'
                    value={field.value || ''}
                    onChange={(value) => field.onChange(value)}
                    inputProps={{
                      name: field.name,
                      required: true,
                      autoFocus: false,
                    }}
                    inputClass='flex items-center border border-[#D1D5DB] rounded-md overflow-hidden bg-white focus-within:ring-2 focus-within:ring-gray-300'
                    buttonClass='flex items-center gap-1 px-2 py-2 border-r border-[#e2e8f0] min-w-[20px] bg-white'
                    dropdownClass='overflow-auto top-8'
                    // inputClass="w-full px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:outline-none border-none"
                    enableAreaCodes={true}
                    disableDropdown={false}
                    enableSearch={true}
                  />
                </div>
              )}
            />
          </div>
          <div>
            <Label className='mb-2 translate-y-2 text-sm'>
              Additional Contacts (Max:10)
            </Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type='button'
                  variant='outline'
                  className='w-full justify-between'
                >
                  {additionalContactsSelected &&
                    additionalContactsSelected.length > 0
                    ? `${additionalContactsSelected.length} selected`
                    : 'Add Additional Contacts'}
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
                    <p className='text-sm text-gray-500'>No Data Found</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>
        <div className='translate-y-[-20px]'>
          <h3 className='text-foreground mt-6 mb-4 border-b-2 border-gray-200 pb-1 font-semibold'>
            Opportunity Details
          </h3>
        </div>
        <div className='grid translate-y-[-25px] grid-cols-2 gap-4 p-2'>
          <div>
            <Controller
              control={control}
              name='opportunityName'
              rules={{
                required: 'Opportunity Name is required',
                minLength: {
                  value: 2,
                  message: 'Opportunity Name must be at least 2 characters',
                },
              }}
              render={({ field, fieldState }) => (
                <div>
                  <Label className='mb-2 translate-y-2 text-sm'>
                    Opportunity Name<span className='text-red-500'>*</span>
                  </Label>
                  <Input
                    {...field}
                    placeholder='Enter Opportunity Name'
                    className={fieldState.error ? 'border-red-500' : ''}
                  />
                  {fieldState.error && (
                    <p className='mt-1 text-xs text-red-500'>
                      {fieldState.error.message}
                    </p>
                  )}
                </div>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 translate-y-2 text-sm'>Pipeline</Label>
            <Controller
              control={control}
              name='pipelineId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder='Select Pipeline' />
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
                        No Data Found
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 translate-y-2 text-sm'>
              Stage<span className='text-red-500'>*</span>
            </Label>
            <Controller
              control={control}
              name='stageId'
              rules={{
                required: 'Stage is required',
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
                      <SelectValue placeholder='Select Stage' />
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
                          No Data Found
                        </SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                  {fieldState.error && (
                    <p className='mt-1 text-xs text-red-500'>
                      {fieldState.error.type === 'required'
                        ? 'Stage is required'
                        : 'Please select a valid stage'}
                    </p>
                  )}
                </>
              )}
            />
          </div>

          <div>
            <Label className='mb-2 translate-y-2 text-sm'>Status</Label>
            <Controller
              control={control}
              name='statusId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder='Select Status' />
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
                        No Data Found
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
                  <Label className='mb-2 translate-y-2 text-sm'>
                    Opportunity Value
                  </Label>
                  <Input {...field} type='number' step='0.01' />
                </div>
              )}
            />
          </div>

          <div className='flex flex-col justify-end'>
            <Controller
              control={control}
              name='ownerId'
              rules={{
                required: 'Owner is required',
                validate: (value) =>
                  value !== null && value !== undefined && value !== 0,
              }}
              render={({ field, fieldState }) => (
                <TeamMemberSearch
                  label={
                    <Label className='mb-1'>
                      Owner<span className='text-red-500'>*</span>
                    </Label>
                  }
                  value={field.value?.toString() || ''}
                  onValueChange={(value) => {
                    field.onChange(value)
                  }}
                  errorMessage={fieldState?.error?.message}
                />
              )}
            />
          </div>

          <div>
            {/* <Label className='mb-2 text-sm translate-y-2'>Followers</Label> */}
            <Controller
              control={control}
              name='followerId'
              render={() => (
                <MultiSelectField
                  name='followers'
                  label='Followers'
                  placeholder='Select Followers'
                  options={employeeOptions}
                  form={form as any}
                  openDropdown={openDropdown as any}
                  setOpenDropdown={setOpenDropdown as any}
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
                    Business Name
                  </Label>
                  <Input className='translate-y-[-6.5px]' {...field} placeholder='Enter Business ' />
                </div>
              )}
            />
          </div>

          <div>
            <Controller
              control={control}
              name='opportunitySource'
              render={({ field }) => (
                <div>
                  {/* <Label className="text-sm mb-2">Opportunity Source</Label>
                                    <Input {...field} /> */}
                  <SourceSelect
                    {...field}
                    sources={sources}
                    setValue={setValue}
                  />
                </div>
              )}
            />
          </div>

          {/* <div className='space-y-2'>
            <Label>Tags</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  type='button'
                  variant='outline'
                  className='w-full justify-between'
                >
                  {selectedTags.length === 0 ? (
                    <span className='text-slate-500'>Select Tags</span>
                  ) : selectedTags.length === 1 ? (
                    tags.find((tag) => tag.id === selectedTags[0])?.name
                  ) : (
                    `${selectedTags.length} selected`
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent
                align='start'
                sideOffset={4}
                style={{ width: 'var(--radix-popover-trigger-width)' }}
                className='max-h-[200px] overflow-y-auto p-2'
              >
                <div className='flex flex-col gap-2'>
                  {tags.length > 0 ? (
                    tags.map((tag) => (
                      <label
                        key={tag.id}
                        className='flex cursor-pointer items-center space-x-2'
                      >
                        <Checkbox
                          checked={selectedTags.includes(tag.id)}
                          onCheckedChange={() => toggleTag(tag.id)}
                          className='h-5 w-5 border border-gray-300'
                        />
                        <span className='text-sm'>{tag.name}</span>
                      </label>
                    ))
                  ) : (
                    <p className='text-sm text-gray-500'>No Data Found</p>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div> */}
          <TagMultiSelectField
            form={form}
            tags={tags}
            fetchTags={fetchTags}
            mode='opportunity'
          />

          {/* <div>
            <Label className='mb-2 text-sm'>Industry Type</Label>
            <Controller
              control={control}
              name='industryTypeId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder='Select Industry Type' />
                  </SelectTrigger>
                  <SelectContent>
                    {industryTypes.length > 0 ? (
                      industryTypes.map((ind) => (
                        <SelectItem key={ind.id} value={String(ind.id)}>
                          {ind.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value='no-data' disabled>
                        No Data Found
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </div> */}
          {industryType === 'homeBuilder' && (
            <>
              <div>
                <Label className='mb-2 text-sm'>Follow Up</Label>
                <Controller
                  control={control}
                  name='followUpId'
                  render={({ field }) => (
                    <Select
                      onValueChange={(val) => field.onChange(Number(val))}
                      value={String(field.value ?? '')}
                    >
                      <SelectTrigger className='w-full border-1'>
                        <SelectValue placeholder='Select Follow Up' />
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
                            No Data Found
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              <div>
                <Label className='mb-2 text-sm'>Expected Closing Date</Label>
                <DatePickerInput control={control} name='expectedClosingDate' />
              </div>
              <div>
                <Label className='mb-2 text-sm'>Estimated Move In Date</Label>
                <DatePickerInput control={control} name='estimatedMoveInDate' />
              </div>
              <div>
                <Label className='mb-2 text-sm'>Industry</Label>
                <Controller
                  control={control}
                  name='industry'
                  render={({ field }) => (
                    <Select
                      onValueChange={(val) => field.onChange(val)}
                      value={field.value ?? ''}
                    >
                      <SelectTrigger className='w-full border-1'>
                        <SelectValue placeholder='Select Industry' />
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
                            No Data Found
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              {/* <div>
            <Label className='mb-2 text-sm'>Priority</Label>
            <Controller
              control={control}
              name='priority'
              render={({ field }) => (
                <Select
                  value={String(field.value ?? '')}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder='Select Priority' />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value='A-HIGH'>A-HIGH</SelectItem>
                    <SelectItem value='B-MEDIUM'>B-MEDIUM</SelectItem>
                    <SelectItem value='C-LOW'>C-LOW</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
          </div> */}

              {/* <div>
            <Label className='mb-2 text-sm'>Interested</Label>
            <Controller
              control={control}
              name='interestedId'
              render={({ field }) => (
                <Select
                  onValueChange={(val) => field.onChange(Number(val))}
                  value={String(field.value ?? '')}
                >
                  <SelectTrigger className='w-full border-1'>
                    <SelectValue placeholder='Select Interested' />
                  </SelectTrigger>
                  <SelectContent>
                    {interestedList.length > 0 ? (
                      interestedList.map((i) => (
                        <SelectItem key={i.id} value={String(i.id)}>
                          {i.name}
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value='no-data' disabled>
                        No Data Found
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
              )}
            />
          </div> */}
              {/* <div>
            <Label className='mb-2 text-sm'>Intended Day of Closing</Label>
            <DatePickerInput control={control} name='intendedClosingDay' />
          </div> */}

              {/* <div>
            <Label className='mb-2 text-sm'>Notes Modified Date</Label>
            <DatePickerInput control={control} name='notesModifiedDate' />
          </div> */}
            </>
          )}
        </div>

        <div className='col-span-2'>
          <Label className='mb-2 ml-2 translate-y-4 text-sm'>
            Add Attachment
          </Label>
          <Controller
            control={control}
            name='attachments'
            render={({ field }) => (
              // <div
              //     className="border-2 border-dashed border-black rounded-lg p-6 text-center items-center text-sm text-gray-500 cursor-pointer bg-white hover:bg-gray-50"
              //     onClick={() => document.getElementById("fileInput")?.click()}
              // >
              //     <input
              //         id="fileInput"
              //         type="file"
              //         accept=".png,.jpg,.jpeg,.pdf"
              //         className="hidden"
              //         onChange={(e) => {
              //             if (e.target.files && e.target.files[0]) {
              //                 field.onChange(e.target.files[0]); // store in react-hook-form
              //             }
              //         }}
              //     />
              //     <img src="/images/Opportunity/upload.svg" alt="upload" className="mx-auto mb-2" />
              //     <p>
              //         {field.value
              //             ? field.value.name
              //             : "Click to upload or drag and drop"}
              //     </p>
              //     <p className="text-xs">PNG, JPG (max. 800x400px) or PDF</p>
              // </div>
              <DocumentModel field={field} />
            )}
          />
        </div>

        <div className='mt-6 flex flex-col sm:flex-row sm:items-center sm:justify-between'>
          <div className='text-muted-foreground flex flex-col gap-1 text-sm'>
            <p>
              Created By:{' '}
              <span className='text-[#455DE4]'>
                {data?.contact?.first_name + ' ' + data?.contact?.last_name ||
                  'N/A'}
              </span>
            </p>
            <p>
              Created On:{' '}
              <span className='text-black'>
                {data?.created_at_formatted_date || 'N/A'}
              </span>
            </p>
          </div>
          <div className='mt-4 flex gap-4 sm:mt-0'>
            <Button className='h-[48px] w-[155px]' variant='outline'>
              Cancel
            </Button>
            <Button
              className='h-[48px] w-[155px] bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
              type='submit'
              disabled={loading}
            >
              {loading ? 'Updating...' : 'Update'}
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  )
}

const NoResultFound = () => {
  return (
    <div className='text-muted-foreground flex flex-col gap-1 text-center text-sm'>
      <p>No result round</p>
    </div>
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
  const [notesData, setNotesData] = useState<any[]>([])
  // const [taskData, setTaskData] = useState<any[]>([])
  const [taskData, setTaskData] = useState<{ [monthYear: string]: any[] }>({})
  const [openConfirmDeleteNotes, setOpenConfirmDeleteNotes] = useState(false)
  const [openConfirmDeleteTask, setOpenConfirmDeleteTask] = useState(false)
  const [deleteTaskId, setDeleteTaskId] = useState<string | number>(0)
  const [deleteNotesId, setDeleteNotesId] = useState<string | number>(0)
  const [activeTab, setActiveTab] = useState<TabKey>('opportunity details')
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
  // const [twilioConfig, setTwilioConfig] = useState({
  //     TWILIO_SID: "",
  //     TWILIO_TOKEN: "",
  //     TWILIO_FROM: "",
  //     TWILIO_API_KEY: "",
  //     TWILIO_API_SECRET: "",
  //     TWILIO_APP_SID: "",
  // })
  const twilioConfig = useConnectionStatusStore((state) => state.twilioConfig)
  const [emails, setEmails] = useState<any[]>([])
  const { makeCall, hangUp, toggleMute } = useTwilioClient(setOpenDialPopover)
  // const [twilioStatus, setTwilioStatus] = useState(false);
  const twilioStatus = useConnectionStatusStore(
    (state) => state.twilioConnectionStatus
  )

  const refreshData = () => setReloadFlag((prev) => prev + 1)

  // const isAnyThingChangedInOpportunities = useOpportunitiesStore((state) => state.isAnyThingChangedInOpportunities)

  const fetchAllNotes = async () => {
    try {
      // if (contact_id === undefined) return
      const response = await getNoteLogs(contact_id)
      const formattedData = transformNotes(response)
      setNotesData(formattedData)
    } catch (error) { }
  }

  const fetchAllTasks = async () => {
    try {
      if (!contact_id) return
      const res = await getTasksLogs(contact_id)
      const formattedData = transformTasks(res)
      setTaskData(formattedData)
    } catch (error) {
      console.error(error)
    }
  }
  const fetchContactById = async () => {
    try {
      const response = await getContactById(contact_id)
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

  // const handleMakeCall = async (toNumber: string, refreshData: () => void) => {
  //     const request = {
  //         contact_id: contact_id,
  //         to_number: toNumber,
  //         record_call: true,
  //         twiml_url: null
  //     }
  //     try {
  //         const response = await makeCall(request);
  //         // toast.success('Call started successfully!', { duration: 3000 })
  //         refreshData()
  //     } catch (error) {
  //         toast.error('Failed to start call!', { duration: 3000 })
  //     }
  // }

  const fetchCallLogs = async () => {
    try {
      if (contact_id === undefined) return
      const response = await getCallLogs(contact_id)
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
      const response = await getMailLogs(contact_id)
      const data = groupEmailsByMonth(response)
      setEmailLogsData(data)
    } catch (error) { }
  }

  const fetchMessagesLogs = async (type?: any) => {
    try {
      if (contact_id === undefined) return
      const response = await getMessagesLogs(contact_id, type)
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

  // const fetchTwilioDetails = async () => {
  //     try {
  //         const twilioDetails = await getTwilioDetails()
  //         if (twilioDetails !== null) {
  //             const data = JSON.parse(twilioDetails.value)
  //             setTwilioConfig(data)
  //             setTwilioStatus(false)
  //         } else {
  //             setTwilioStatus(true)
  //         }
  //     } catch (error) {
  //         console.error('Error fetching Twilio details:', error)
  //     }
  // }

  const handleSelectText = () => {
    setShowTextChat(true)
    setShowWhatsAppChat(false)
  }

  const handleSelectWhatsApp = () => {
    setShowTextChat(false)
    setShowWhatsAppChat(true)
  }

  useEffect(() => {
    if (showTextChat) {
      fetchMessagesLogs('SMS')
    } else {
      fetchMessagesLogs('WHATSAPP')
    }
  }, [showTextChat])

  // useEffect(() => {
  //     getOpportunityById(id).then((response) => setOpportunityData(response)).catch(console.error);
  //     fetchAllNotes()
  //     fetchAllTasks()
  //     fetchCallLogs()
  //     fetchEmailLogs()
  //     if (showTextChat) {
  //         fetchMessagesLogs("SMS")
  //     } else {
  //         fetchMessagesLogs("WHATSAPP")
  //     }
  // }, [])
  useEffect(() => {
    if (id) {
      setLoading(true)
      getOpportunityById(id)
        .then((response) => setOpportunityData(response))
        .catch(console.error)

      fetchAllNotes()
      fetchAllTasks()
      fetchContactById()
      fetchCallLogs()
      fetchEmailLogs()
      // fetchTwilioDetails();
      if (showTextChat) {
        fetchMessagesLogs('SMS')
      } else {
        fetchMessagesLogs('WHATSAPP')
        verifyCanSendCustomMessage(id)
      }

      return () => {
        setShowCreationModel(false)
      }
    }
  }, [id, reloadFlag])

  return (
    <div className='flex h-full flex-col rounded-xl p-2'>
      <Tabs
        onValueChange={(value) => {
          setShowCreationModel(false)
          setActiveTab(value.toLocaleLowerCase() as TabKey)
        }}
        value={activeTab}
      >
        <TabsList className='sticky top-[65px] z-20 grid w-full grid-cols-28 gap-2 border-1 border-gray-100 bg-white'>
          {tabs.map(({ value, label }) => (
            <TabsTrigger
              key={value}
              value={value}
              className='group col-span-4 flex flex-row items-center justify-center gap-2 rounded-md border-1 border-gray-300 bg-white p-2 text-sm text-[#64748B] transition-all data-[state=active]:col-span-4 data-[state=active]:border-2 data-[state=active]:border-[#D3D6FB] data-[state=active]:bg-[var(--crm-btn-color)] data-[state=active]:text-white'
              disabled={loading}
            >
              <span className='text-[10px]'>{label}</span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div
          className='space-y-4 overflow-y-auto pr-1'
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
            <AddAppointment contactId={contact_id} opportunityId={id} />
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
                  placeholder='Search'
                  value={searchTasks}
                  onChange={(e) => setSearchTasks(e.target.value)}
                />
                {searchTasks.length === 0 && (
                  <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                )}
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
                  Add Task
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => setShowCreationModel(false)}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  Discard
                </Button>
              )}
            </div>
            <div className='flex-1 pr-1'>
              <div className='flex flex-col gap-4'>
                {showCreationModel && (
                  <CreationModel
                    mode={activeTab}
                    profileData={{
                      name: `${opportunityData?.contact?.first_name}${opportunityData?.contact?.last_name ? ' ' + opportunityData.contact.last_name : ''}`,
                      profileUrl: opportunityData?.contact?.profile,
                    }}
                    refreshData={refreshData}
                  />
                )}

                <div className='space-y-6'>
                  {Object.keys(taskData).length === 0 ? (
                    <div className='py-6 text-center text-sm text-gray-500'>
                      {/* No tasks available */}
                      {!showCreationModel && (
                        <EmptyCardState
                          imageSrc={EmptyNoTask}
                          title='You’re all caught up. No tasks waiting for action.'
                          description='Stay on top add your next task to keep the flow going.'
                          primaryButton={{
                            label: 'Add Task',
                            onClick: () =>
                              setShowCreationModel(!showCreationModel),
                          }}
                        // secondaryButton={{
                        //   label: 'Refresh',
                        //   onClick: () => {},
                        // }}
                        />
                      )}
                    </div>
                  ) : (
                    Object.entries(taskData).map(([monthYear, tasks]) => {
                      const filteredTasks = tasks.filter((task: any) =>
                        task.title
                          .toLowerCase()
                          .includes(searchTasks.toLowerCase())
                      )

                      if (filteredTasks.length === 0) return <NoResultFound />
                      return (
                        <div key={monthYear}>
                          <h4 className='mb-2 text-sm font-medium text-gray-500'>
                            {monthYear}
                          </h4>
                          {filteredTasks.map((task: any, idx: number) => (
                            <TaskCard
                              key={idx}
                              avatar={opportunityData?.contact?.profile || ''}
                              title={task.title}
                              user={task.user}
                              date={{
                                startDate: task.startDate,
                                dueDate: task.dueDate,
                              }}
                              status={task.status}
                              onDelete={() => {
                                setDeleteTaskId(task.id)
                                setOpenConfirmDeleteTask(true)
                              }}
                              description={task.description}
                              attachments={task.attachments}
                            />
                          ))}
                        </div>
                      )
                    })
                  )}
                </div>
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
                  placeholder='Search'
                  value={searchNotes}
                  onChange={(e) => setSearchNotes(e.target.value)}
                />
                {searchNotes.length === 0 && (
                  <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                )}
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
                  Add Note
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => setShowCreationModel(false)}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  Discard
                </Button>
              )}
            </div>
            <div className='flex-1 pr-1'>
              <div className='flex flex-col gap-4'>
                {showCreationModel && (
                  <CreationModel
                    mode={activeTab}
                    profileData={{
                      name:
                        opportunityData?.contact?.first_name +
                        ' ' +
                        opportunityData?.contact?.last_name,
                      profileUrl: opportunityData?.contact?.profile,
                    }}
                    refreshData={refreshData}
                  />
                )}
                <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                  {Object.keys(notesData).length === 0 ? (
                    <div className='py-6 text-center text-sm text-gray-500'>
                      {/* No notes available */}
                      {!showCreationModel && (
                        <EmptyCardState
                          imageSrc={EmptyNoNote}
                          title='No notes yet'
                          description='Add a note to capture your thoughts or updates.'
                          primaryButton={{
                            label: 'Add Note',
                            onClick: () => {
                              setShowCreationModel(!showCreationModel)
                            },
                          }}
                        // secondaryButton={{
                        //   label: 'Refresh',
                        //   onClick: () => {},
                        // }}
                        />
                      )}
                    </div>
                  ) : (
                    Object.entries(notesData).map(([month, notes]) => {
                      // filter notes by search term
                      const filteredNotes = notes.filter((note: any) =>
                        note.content
                          .toLowerCase()
                          .includes(searchNotes.toLowerCase())
                      )

                      if (filteredNotes.length === 0) return <NoResultFound />

                      return (
                        <div key={month} className='space-y-3'>
                          <h4 className='text-sm font-medium text-gray-500'>
                            {month}
                          </h4>
                          {filteredNotes.map((note: any) => (
                            <NoteCard
                              key={note.id}
                              {...note}
                              onDelete={() => {
                                setDeleteNotesId(note.id)
                                setOpenConfirmDeleteNotes(true)
                              }}
                            />
                          ))}
                        </div>
                      )
                    })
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
                  placeholder='Search'
                  value={searchCallLogs}
                  onChange={(e) => setSearchCallLogs(e.target.value)}
                />
                {searchCallLogs.length === 0 && (
                  <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                )}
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
                    }}>
                    <PhoneIcon className='h-5 w-5' />
                    {twilioStatus ? 'Dial Now' : 'Connect Twilio'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className='w-auto p-0'
                  side='bottom'
                  align='end'
                >
                  <div className='flex flex-col gap-2'>
                    <div
                      className='flex h-full cursor-pointer items-center justify-between gap-2 px-4 py-2 hover:bg-[#F3F4F8]'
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
                        Personal No:
                      </span>
                      <span className='text-xs font-semibold'>
                        {opportunityData?.contact?.phone_no}
                      </span>
                    </div>
                    {opportunityData?.contact?.office_no && (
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
                    )}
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
              <div className='flex flex-col gap-4'>
                <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                  {Object.keys(callLogsData).length === 0 ? (
                    <div className='py-6 text-center text-sm text-gray-500'>
                      {/* No call history found */}
                      {!showCreationModel && (
                        <EmptyCardState
                          imageSrc={EmptyNoCall}
                          title='No calls found.'
                          description='Log or schedule a call to track your interactions.'
                        // secondaryButton={{
                        //   label: 'Refresh',
                        //   onClick: () => {},
                        // }}
                        />
                      )}
                    </div>
                  ) : (
                    Object.entries(callLogsData).map(([month, logs]: any) => {
                      // 👇 filter logs based on search input
                      const filteredLogs = logs.filter(
                        (call: any) =>
                          call.number
                            .toLowerCase()
                            .includes(searchCallLogs.toLowerCase()) ||
                          call.type
                            .toLowerCase()
                            .includes(searchCallLogs.toLowerCase()) ||
                          call.date
                            .toLowerCase()
                            .includes(searchCallLogs.toLowerCase())
                      )

                      if (filteredLogs.length === 0) return <NoResultFound />

                      return (
                        <div key={month} className='space-y-3'>
                          <h4 className='text-sm font-medium text-gray-500'>
                            {month}
                          </h4>
                          {filteredLogs.map((call: any, idx: number) => (
                            <CallCard
                              key={idx}
                              number={call.number}
                              type={call.type}
                              date={call.date}
                              time={call.time}
                              duration={call.duration}
                              onDelete={() => {
                                setDeleteCallLogId(call.id)
                                setOpenConfirmDeleteCallLog(true)
                              }}
                            />
                          ))}
                        </div>
                      )
                    })
                  )}
                </div>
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
                {showTextChat ? 'Text' : 'WhatsApp'}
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
                  placeholder='Search'
                  value={searchEmailLogs}
                  onChange={(e) => setSearchEmailLogs(e.target.value)}
                />
                {searchEmailLogs.length === 0 && (
                  <Search className='absolute top-1/2 left-2 h-4 w-4 -translate-y-1/2 text-gray-400' />
                )}
              </div>
              {!showCreationModel ? (
                <Button
                  className='flex items-center gap-2 bg-[var(--crm-btn-color)] text-white hover:bg-[var(--crm-btnHover-color)]'
                  onClick={() => setShowCreationModel(true)}
                >
                  <Mail className='h-5 w-5' />
                  Compose
                </Button>
              ) : (
                <Button
                  className='border-[1.5px] border-gray-400 px-6'
                  variant='outline'
                  onClick={() => setShowCreationModel(false)}
                >
                  <XCircle className='h-4 w-4 text-black-500' />
                  Discard
                </Button>
              )}
            </div>
            <div className='flex-1 pr-1'>
              <div className='flex flex-col gap-4'>
                <div className='mt-3 max-h-full space-y-6 rounded-xl px-1'>
                  <EmailHistory
                    groupedEmails={emailLogsData}
                    onDelete={(id) => setDeleteMailId(id)}
                    activeTab={activeTab}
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
