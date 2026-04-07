import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { useNavigate, useParams } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import {
  getNotificationTriggerById,
  createNotificationTrigger,
  updateNotificationTrigger,
  getMatrixFields,
} from '@/api/notificationTriggers'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { SearchableSelect } from '@/components/ui/searchable-dropdown'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { AlertCircle } from 'lucide-react'

export default function AddNotificationTrigger({
  type = 'add',
}: {
  type?: string
}) {
  const navigate = useNavigate()
  const paramsAny: any = useParams({ strict: false })
  const identifier = paramsAny.identifier
  const routeId = paramsAny.triggerId || paramsAny.id
  const triggerId =
    type === 'edit' && routeId && routeId !== 'add' ? Number(routeId) : null

  const { t } = useTranslation()

  const [formData, setFormData] = useState({
    column_name: '',
    sent_type: 'Notification',
    recursive: false,
    employee_id: '',
    days: '',
    record_status: 1,
    notification_title: '',
    notification_description: '',
  })

  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const [loading, setLoading] = useState(false)
  const [pageLoading, setPageLoading] = useState(type === 'edit' && !!triggerId)
  const [employees, setEmployees] = useState<
    { label: string; value: string }[]
  >([])
  const [matrixFields, setMatrixFields] = useState<
    { label: string; value: string }[]
  >([])
  const [messageEdited, setMessageEdited] = useState(false)

  useEffect(() => {
    const fetchDependencies = async () => {
      try {
        const res = await axios.get('/employee-list')
        const emps =
          res.data?.data?.map((e: any) => ({
            label: `${e.first_name} ${e.last_name}`,
            value: String(e.id),
          })) || []
        setEmployees(emps)
      } catch (e) {
        console.error('Failed to fetch employees', e)
      }

      try {
        const fieldsRes = await getMatrixFields()
        const fields = fieldsRes.data || fieldsRes
        if (fields && typeof fields === 'object') {
          const fieldsArr = Object.entries(fields)
            .filter(
              ([_, label]) =>
                typeof label === 'string' || typeof label === 'number'
            )
            .map(([value, label]) => ({
              label: String(label),
              value,
            }))
          setMatrixFields(fieldsArr)
        }
      } catch (e) {
        console.error('Failed to fetch matrix fields', e)
      }
    }

    fetchDependencies()
  }, [])

  useEffect(() => {
    if (triggerId) {
      const fetchTrigger = async () => {
        try {
          setPageLoading(true)
          const res = await getNotificationTriggerById(triggerId)
          const data = res.data || res
          setFormData({
            column_name: data.column_name || '',
            sent_type: data.sent_type || 'Notification',
            recursive: !!data.recursive,
            employee_id: data.employee_id ? String(data.employee_id) : '',
            days: data.days ? String(data.days) : '',
            record_status:
              data.record_status === undefined ? 1 : data.record_status,
            notification_title: data.notification_title || '',
            notification_description: data.notification_description || '',
          })
          if (data.notification_description) {
            setMessageEdited(true)
          }
        } catch (error) {
          toast.error(t('common.failed_to_load_data'), { duration: 3000 })
        } finally {
          setPageLoading(false)
        }
      }
      fetchTrigger()
    }
  }, [triggerId, t])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: '' }))
    if (name === 'notification_description') {
      setMessageEdited(true)
    }
  }

  const handleSelectChange = (name: string, value: string) => {
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (formErrors[name]) setFormErrors((prev) => ({ ...prev, [name]: '' }))
  }

  const handleCheckboxChange = (checked: boolean) => {
    setFormData((prev) => ({ ...prev, recursive: checked }))
  }

  const generateMessageTemplate = () => {
    const selectedField = matrixFields.find(
      (f) => f.value === formData.column_name
    )
    const fieldName = selectedField ? selectedField.label : '{{field_name}}'

    const selectedEmployee = employees.find(
      (e) => e.value === formData.employee_id
    )
    const assigneeName = selectedEmployee
      ? selectedEmployee.label
      : '{{assignee_name}}'

    const days = formData.days || '{{days}}'
    const isRecursive = formData.recursive
      ? t('common.yes') || 'Yes'
      : t('common.no') || 'No'

    const title = formData.notification_title || 'Reminder'

    return `${title}: The ${fieldName} for the assigned user ${assigneeName} is due in ${days} days. Recurring: ${isRecursive}.`
  }

  useEffect(() => {
    if (!messageEdited) {
      const template = generateMessageTemplate()
      setFormData((prev) => ({
        ...prev,
        notification_description: template,
      }))
    }
  }, [
    formData.notification_title,
    formData.column_name,
    formData.employee_id,
    formData.days,
    formData.recursive,
    messageEdited,
    matrixFields,
    employees,
  ])

  const onSubmit = async () => {
    const errors: Record<string, string> = {}
    if (!formData.notification_title)
      errors.notification_title =
        t('form.validation.required', {
          field: t('notification_trigger.title'),
        }) || `${t('notification_trigger.title')} is required`
    if (!formData.column_name)
      errors.column_name =
        t('form.validation.required', {
          field: t('notification_trigger.column_name'),
        }) || `${t('notification_trigger.column_name')} is required`

    setFormErrors(errors)
    if (Object.keys(errors).length > 0) return

    try {
      setLoading(true)
      const payload = {
        ...formData,
        sent_type: 'Notification',
        employee_id: formData.employee_id ? Number(formData.employee_id) : null,
        days: formData.days ? Number(formData.days) : 0,
      }

      if (type === 'edit' && triggerId) {
        await updateNotificationTrigger(triggerId, payload)
        toast.success(
          t('notification_trigger.updated_success') || 'Updated successfully',
          { duration: 3000 }
        )
      } else {
        await createNotificationTrigger(payload)
        toast.success(
          t('notification_trigger.created_success') || 'Created successfully',
          { duration: 3000 }
        )
      }
      navigate({ to: `/${identifier}/notification-triggers` })
    } catch (error) {
      toast.error(t('common.operation_failed'), { duration: 3000 })
    } finally {
      setLoading(false)
    }
  }

  const handleCancel = () => {
    navigate({ to: `/${identifier}/notification-triggers` })
  }

  if (pageLoading) {
    return (
      <Card className='mt-4 w-full rounded-xl bg-white shadow-sm'>
        <CardContent className='grid grid-cols-12 gap-6 p-6'>
          <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-10 w-full' />
          </div>
          <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-10 w-full' />
          </div>
          <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-10 w-full' />
          </div>
          <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-10 w-full' />
          </div>
          <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-10 w-full' />
          </div>
          <div className='col-span-12 mt-8 flex items-center gap-2 md:col-span-6 lg:col-span-4'>
            <Skeleton className='h-4 w-4 rounded-sm' />
            <Skeleton className='h-4 w-20' />
          </div>
          <div className='col-span-12 flex flex-col gap-2 lg:col-span-8'>
            <Skeleton className='h-4 w-24' />
            <Skeleton className='h-24 w-full' />
          </div>
          <div className='col-span-12 mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6'>
            <Skeleton className='h-10 w-20' />
            <Skeleton className='h-10 w-24' />
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className='mt-4 w-full rounded-xl bg-white'>
      <div className='grid grid-cols-12 gap-6 p-6'>
        <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
          <Label>
            {t('notification_trigger.title')}{' '}
            <span className='text-red-500'>*</span>
          </Label>
          <Input
            name='notification_title'
            value={formData.notification_title}
            onChange={handleChange}
            placeholder={
              t('notification_trigger.trigger_title_placeholder') ||
              'Enter Trigger Title'
            }
            className={
              formErrors.notification_title ? 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''
            }
          />
          {formErrors.notification_title && (
            <p className='text-destructive flex items-start gap-1 text-xs'>
              <AlertCircle className='h-4 w-4' />
              {formErrors.notification_title}
            </p>
          )}
        </div>

        <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
          <Label>
            {t('notification_trigger.column_name')}{' '}
            <span className='text-red-500'>*</span>
          </Label>
          <SearchableSelect
            options={matrixFields}
            value={formData.column_name}
            onValueChange={(val) => handleSelectChange('column_name', val)}
            placeholder={
              t('notification_trigger.column_name_placeholder') ||
              'Select Column Name'
            }
            searchPlaceholder={t('common.search_placeholder') || 'Search...'}
            className={
              formErrors.column_name ? 'border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30' : ''
            }
          />
          {formErrors.column_name && (
            <p className='text-destructive flex items-start gap-1 text-xs'>
              <AlertCircle className='h-4 w-4' />
              {formErrors.column_name}
            </p>
          )}
        </div>

        <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
          <Label>{t('notification_trigger.employee')}</Label>
          <Select
            value={formData.employee_id}
            onValueChange={(val) => handleSelectChange('employee_id', val)}
          >
            <SelectTrigger className='w-full'>
              <SelectValue placeholder={t('common.select_employee')} />
            </SelectTrigger>
            <SelectContent>
              {employees.map((emp) => (
                <SelectItem key={emp.value} value={emp.value}>
                  {emp.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='col-span-12 flex flex-col gap-2 lg:col-span-4'>
          <Label>{t('notification_trigger.description')}</Label>
          <Textarea
            name='notification_description'
            value={formData.notification_description}
            onChange={handleChange}
            rows={4}
            placeholder={
              t('notification_trigger.description_placeholder') ||
              'Enter Description'
            }
          />
        </div>
        <div className='col-span-12 flex flex-col gap-2 md:col-span-6 lg:col-span-4'>
          <Label>{t('notification_trigger.days')}</Label>
          <Input
            type='number'
            name='days'
            value={formData.days}
            onChange={handleChange}
            placeholder={
              t('notification_trigger.days_placeholder') || 'Enter Days'
            }
          />
        </div>
        <div className='col-span-12 flex gap-2 md:col-span-6 lg:col-span-4 mt-6'>
          <Checkbox
            id='recursive'
            checked={formData.recursive}
            onCheckedChange={handleCheckboxChange}
          />
          <Label htmlFor='recursive' className='cursor-pointer items-start'>
            {t('notification_trigger.recursive')}
          </Label>
        </div>

        <div className='col-span-12 mt-6 flex justify-end gap-3 border-t border-gray-100 pt-6'>
          <Button variant='outline' onClick={handleCancel} disabled={loading}>
            {t('common.cancel')}
          </Button>
          <Button onClick={onSubmit} disabled={loading}>
            {t('common.submit')}
          </Button>
        </div>
      </div>
    </div>
  )
}
