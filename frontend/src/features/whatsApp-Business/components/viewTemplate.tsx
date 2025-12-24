import { useEffect, useState } from 'react'
import * as React from 'react'
import { format } from 'date-fns'
import { useParams } from '@tanstack/react-router'
import { useNavigate } from '@tanstack/react-router'
import { CalendarIcon, ChevronLeft } from 'lucide-react'
import { Info, Check } from 'lucide-react'
import { DateRange } from 'react-day-picker'
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer } from 'recharts'
import {
  getBusinessAnalticsSummary,
  getViewTemplateById,
} from '@/api/whatsAppBusiness'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import { Card, CardContent } from '@/components/ui/card'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import { useTranslation } from 'react-i18next'

export default function ViewTemplate(type: any) {
  let params: any
  let templateViewId: any
  if (type?.type === 'view') {
    params = useParams({
      from: '/$identifier/_authenticated/view-template/view/$templateViewId',
    })
    templateViewId = params.templateViewId
      ? Number(params.templateViewId)
      : null
  }
  const navigate = useNavigate()
  const { t,i18n } = useTranslation()
  const { identifier } = useParams({ strict: false })
  const [analytics, setAnalytics] = useState({
    messages_sent: 0,
    messages_delivered: 0,
    spam_complaints: 0,
  })

  const [templateStatus, setTemplateStatus] = useState<string>('')
  const [chartData, setChartData] = useState<any[]>([])
  const [name, setName] = useState<any[]>([])
  const [tempname, setTempName] = useState<any[]>([])
  const [tempImage, setTempImage] = useState<string | undefined>()
  const [buttonText, setButtonText] = useState<any[]>([])
  const [buttonLink, setButtonLink] = useState("")
  const [originalData, setOriginalData] = useState<any[]>([])


  const [date, setDate] = React.useState<DateRange | undefined>({
    from: new Date(2025, 0, 1),
    to: new Date(2025, 0, 2),
  })
  const range = {
    from: new Date(date?.from ?? 0),
    to: new Date(date?.to ?? 0),
  }

  const formatDate = (date: Date) => {
    // toISOString gives UTC, so slice the date part
    return date.toISOString().split('T')[0]
  }

  // convert
  const formatted = {
    start_date: formatDate(range.from),
    end_date: formatDate(range.to),
  }
  useEffect(() => {
    getBusinessAnalticsSummary(formatted.start_date, formatted.end_date, templateViewId,i18n.language).then(
      (data: any) => {

        if (data.total_analytics.messages_sent) {
          // setDate(formatted.start_date, formatted.end_date)
        }
      }
    )
  })


  const handleCreateTemplate = async () => {
    try {
      navigate({ to: `/${identifier}/create-template/edit/$templateViewId` })
    } catch (error) {}
  }

  useEffect(() => {
    if (templateViewId) {
      getViewTemplateById(templateViewId,i18n.language).then((emp) => {

        setAnalytics({
          messages_sent: emp.analytics.messages_sent ?? 0,
          messages_delivered: emp.analytics.messages_delivered ?? 0,
          spam_complaints: emp.analytics.spam_complaints ?? 0,
        })
        if (emp.template.status) {
          setTemplateStatus(emp.template.status)
        }
        if (emp.chart_data) {
          const formattedData = emp.chart_data.map((item: any) => ({
            date: new Date(item.date),
            month: `${item.month} ${item.day}`,
            value: item.messages_sent,
          }))

          setOriginalData(formattedData)
          setChartData(formattedData) // default show all
        }

        if (emp.date_range) {
          setDate({
            from: emp.date_range.start_date
              ? new Date(emp.date_range.start_date)
              : undefined,
            to: emp.date_range.end_date
              ? new Date(emp.date_range.end_date)
              : undefined,
          })
        }

        if (emp.template.name) {
          setName(emp.template.name)
        }

        if (emp.template?.components[0]?.example?.header_handle) {
            setTempImage(emp.template?.components[0]?.example?.header_handle)
        }

        if(emp.template.preview_text){
            setTempName(emp.template.preview_text)
        }

        if (emp.template?.components[2]?.buttons[0].text){
         setButtonText(emp.template?.components[2]?.buttons[0].text) 
        }

        if (emp.template?.components[2]?.buttons[0].phone_number){
          setButtonLink(emp.template?.components[2]?.buttons[0].phone_number)
        }
      })
    }
  }, [templateViewId,i18n.language])

  useEffect(() => {
    if (date?.from && date?.to) {
      const filtered = originalData.filter(
        (d) => d.date >= date.from! && d.date <= date.to!
      )
      setChartData(filtered)
    } else {
      setChartData(originalData)
    }
  }, [date, originalData])

  const handleBack = () => {
    return window.history.back()
  }

  return (
    <div className=' space-y-4 p-2 sm:p-4 lg:p-1'>
      {/* Back Button */}
      <div className='mt-2'>
        <Button
          variant='ghost'
          size='sm'
          className='bg-[#F9F9FF] text-[#111322] hover:bg-[#E4E4FF]'
          onClick={handleBack}
        >
          <ChevronLeft className='mr-1 h-4 w-4' />
          {t('whatsapp_business_report.back_to_template')}
        </Button>
      </div>

      {/* Page Title */}
      <h2 className='text-md font-semibold sm:text-xl lg:text-xl'>
        {t('whatsapp_business_report.template_report')}
      </h2>
      <div className='w-full border-b bg-white'></div>

      {/* Tabs */}
      <Tabs defaultValue='numbers' className='w-full'>
        <TabsList className='grid w-full grid-cols-2 border-b bg-white sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6'>
          <TabsTrigger
            value='numbers'
            className="relative flex items-center px-3 py-2 text-sm text-gray-600 data-[state=active]:text-blue-600 data-[state=active]:after:absolute data-[state=active]:after:bottom-0 data-[state=active]:after:left-0 data-[state=active]:after:h-[2px] data-[state=active]:after:w-full data-[state=active]:after:bg-blue-600 data-[state=active]:after:content-[''] sm:px-2 sm:py-1 sm:text-base"
          >
            {t('whatsapp_business_report.deliverability')}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Date Picker + Edit Button */}
      <div className='flex flex-col justify-between gap-4 lg:flex-row lg:items-center'>
        {/* Left side */}
        <div className='flex flex-col gap-2'>
          <div className='flex items-center gap-2'>
            <span className='font-medium'>{name}</span>
            <span
              className={` inline-flex items-center rounded-md p-2 text-xs font-medium ${
                templateStatus === 'APPROVED'
                  ? 'bg-green-100 text-green-900'
                  : 'bg-red-100 text-red-600'
              }`}
            >
              {templateStatus === 'APPROVED' && (
                <Check className='mr-1 h-4 w-4' />
              )}
              {templateStatus && t(`whatsapp_business.temp_status_${templateStatus?.toLowerCase() || ''}`)}
            </span>
          </div>
          <div>
            <span>{templateStatus && t(`whatsapp_business.temp_status_${templateStatus?.toLowerCase() || ''}`)}</span>
          </div>
        </div>

        {/* Right side */}
        <div className='flex flex-col items-start gap-3 sm:flex-row sm:items-center'>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                id='date'
                variant='outline'
                className='h-auto w-full justify-start rounded-xl border bg-blue-50 py-2 text-left font-normal hover:bg-blue-50 sm:w-auto'
              >
                <CalendarIcon className='mr-2 h-4 w-4' />
                {date?.from ? (
                  date.to ? (
                    <>
                      {format(date.from, 'dd/MM/yyyy')}
                      <span className='mx-1'>→</span>
                      {format(date.to, 'dd/MM/yyyy')}
                      <span className='ml-1 font-medium text-blue-600'>
                        {t('whatsapp_business_report.choose')}
                      </span>
                    </>
                  ) : (
                    format(date.from, 'dd/MM/yyyy')
                  )
                ) : (
                  <span>Pick a date</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className='w-auto p-0' align='start'>
              <Calendar
                mode='range'
                defaultMonth={date?.from}
                selected={date}
                onSelect={setDate}
                numberOfMonths={2}
              />
            </PopoverContent>
          </Popover>

          <Button
            className='flex w-full items-center gap-2 bg-blue-700 sm:w-auto'
            onClick={handleCreateTemplate}
          >
            <span>+</span>{t('whatsapp_business.edit_heading')}
          </Button>
        </div>
      </div>

      {/* Metrics + Chart */}
      <div className='mt-6 grid grid-cols-1 gap-6 md:grid-cols-2'>
        {/* Left Section (Metrics + Chart) */}
        <div className='flex h-full flex-col'>
          <TooltipProvider>
            <div className='mb-4 grid grid-cols-2 gap-4 text-left sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3'>
              {/* Message Sent */}
              <div className='rounded-sm border p-3'>
                <div className='flex items-center justify-between'>
                  <p className='text-sm font-semibold'>
                    {t('whatsapp_business_report.message_sent')}
                  </p>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className='h-4 w-4 cursor-pointer text-gray-500' />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('whatsapp_business_report.message_sent_tooltip')}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <p className='pt-2 text-lg font-bold text-blue-500'>
                  {analytics.messages_sent}
                </p>
              </div>

              {/* Message Delivered */}
              <div className='rounded-sm border p-3'>
                <div className='flex items-center justify-between'>
                  <p className='text-sm font-semibold'>
                    {t('whatsapp_business_report.message_delivered')}
                  </p>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className='h-4 w-4 cursor-pointer text-gray-500' />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('whatsapp_business_report.message_delivered_tooltip')}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <p className='pt-2 text-lg font-bold text-blue-500'>
                  {analytics.messages_delivered}
                </p>
              </div>

              {/* Spam Complaints */}
              <div className='rounded-sm border p-3'>
                <div className='flex items-center justify-between'>
                  <p className='text-sm font-semibold'>{t('whatsapp_business_report.spam_complaints')}</p>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Info className='h-4 w-4 cursor-pointer text-gray-500' />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{t('whatsapp_business_report.spam_complaints_tooltip')}</p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                <p className='pt-2 text-lg font-bold text-blue-500'>
                  {analytics.spam_complaints}
                </p>
              </div>
            </div>
          </TooltipProvider>

          <Card className='flex-1'>
            <CardContent>
              <ResponsiveContainer width='100%' height={250}>
                <LineChart data={chartData}>
                  <XAxis dataKey='month' />
                  <YAxis />
                  <Tooltip />
                  <Line
                    type='monotone'
                    dataKey='value'
                    stroke='#f59e0b'
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Right Section (Message Preview) */}
        <Card className='flex h-full flex-col rounded-3xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-blue-50 shadow-lg'>
          <CardContent className='flex flex-1 items-start p-5'>
            <div className='w-full'>
              {/* Message Bubble */}
              {/* <div className='relative rounded-2xl bg-blue-400 px-5 py-3 text-white shadow-md'>
                <img src={tempImage} alt=""
                className='h-36 w-full object-cover' />
                <p className='font-medium'>{name}</p>
                <p className='mt-1 text-sm opacity-90'>
                  {tempname}
                </p>
                {/* Tail for bubble */}
                {/* <a
                    href={buttonLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block w-full text-center bg-white mt-2 text-blue-500 text-sm px-3 py-2 rounded-md font-medium hover:bg-blue-100"
                >
                    {buttonText}
                </a>
                <div className='absolute -bottom-2 left-4 h-0 w-0 border-t-[10px] border-r-[10px] border-t-blue-400 border-r-transparent'></div>
              </div> */}
              <div className="relative rounded-2xl bg-blue-400 px-5 py-3 text-white shadow-md">
                {/* 🖼️ Image (only if tempImage exists) */}
                {tempImage && (
                  <img
                    src={tempImage}
                    alt="Template"
                    className="h-36 w-full rounded-md object-cover"
                  />
                )}

                {/* 🧾 Name (only if name exists) */}
                {name && <p className="mt-2 font-medium">{name}</p>}

                {/* 💬 Text (only if tempname exists) */}
                {tempname && (
                  <p className="mt-1 text-sm opacity-90">
                    {tempname}
                  </p>
                )}

                {/* 🔘 Button (only if buttonText or buttonLink exists) */}
                {buttonText && buttonLink && (
                  <a
                    href={buttonLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-block w-full text-center bg-white mt-3 text-blue-500 text-sm px-3 py-2 rounded-md font-medium hover:bg-blue-100"
                  >
                    {buttonText}
                  </a>
                )}

                {/* 💬 Tail for bubble */}
                <div className="absolute -bottom-2 left-4 h-0 w-0 border-t-[10px] border-r-[10px] border-t-blue-400 border-r-transparent"></div>
              </div>

            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
