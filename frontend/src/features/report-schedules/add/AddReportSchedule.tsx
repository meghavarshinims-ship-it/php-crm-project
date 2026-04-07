import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { toast } from '@/lib/toast-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useTranslation } from "react-i18next";
import { getReportScheduleById, createReportSchedule, updateReportSchedule } from '@/api/reportScheduleApi';
import { SearchableMultiSelect } from '@/components/ui/searchable-dropdown';
import { Skeleton } from '@/components/ui/skeleton';
import axios from 'axios';
import { AlertCircle } from 'lucide-react';

export default function AddReportSchedule({ type = 'add' }: { type?: string }) {
    const navigate = useNavigate();
    const paramsAny: any = useParams({ strict: false });
    const identifier = paramsAny.identifier;
    const routeId = paramsAny.scheduleId || paramsAny.id;
    const scheduleId = type === 'edit' && routeId && routeId !== 'add' ? Number(routeId) : null;

    const { t } = useTranslation();

    const [formData, setFormData] = useState({
        report_name: '',
        report_type: '',
        duration_type: '',
        send_via: '',
        recipients: [] as string[],
        is_active: true
    });

    const [errors, setErrors] = useState<Record<string, string>>({});
    const [loading, setLoading] = useState(false);
    const [pageLoading, setPageLoading] = useState(type === 'edit' && !!scheduleId);
    const [employees, setEmployees] = useState<{ label: string; value: string }[]>([]);

    useEffect(() => {
        const fetchDependencies = async () => {
            try {
                const res = await axios.get('/employee-list');
                const emps = res.data?.data?.map((e: any) => ({
                    label: `${e.first_name} ${e.last_name}`,
                    value: String(e.id)
                })) || [];
                setEmployees(emps);
            } catch (e) {
                console.error('Failed to fetch employees', e);
            }
        };

        fetchDependencies();
    }, []);

    useEffect(() => {
        if (scheduleId) {
            const fetchSchedule = async () => {
                try {
                    setPageLoading(true);
                    const res = await getReportScheduleById(scheduleId);
                    const data = res.data || res;
                    setFormData({
                        report_name: data.report_name || '',
                        report_type: data.report_type || '',
                        duration_type: data.duration_type || '',
                        send_via: data.send_via || '',
                        recipients: data.recipients ? data.recipients.map(String) : [],
                        is_active: data.is_active === undefined ? true : data.is_active
                    });
                } catch (error) {
                    toast.error(t('common.failed_to_load_data', 'Failed to load data'), { duration: 3000 });
                } finally {
                    setPageLoading(false);
                }
            };
            fetchSchedule();
        }
    }, [scheduleId, t]);

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleMultiSelectChange = (name: string, value: string[]) => {
        setFormData(prev => ({ ...prev, [name]: value }));
        if (errors[name]) setErrors(prev => ({ ...prev, [name]: '' }));
    };

    const handleCheckboxChange = (checked: boolean) => {
        setFormData(prev => ({ ...prev, is_active: checked }));
    };

    const validateForm = () => {
        const newErrors: Record<string, string> = {};
        if (!formData.report_name) newErrors.report_name = t('form.validation.required', { field: t('report_schedule.fields.report_name', 'Report Name') });
        if (!formData.report_type) newErrors.report_type = t('form.validation.required', { field: t('report_schedule.fields.report_type', 'Report Type') });
        if (!formData.duration_type) newErrors.duration_type = t('form.validation.required', { field: t('report_schedule.fields.duration_type', 'Duration Type') });
        if (!formData.send_via) newErrors.send_via = t('form.validation.required', { field: t('report_schedule.fields.send_via', 'Send Via') });
        if (!formData.recipients || formData.recipients.length === 0) newErrors.recipients = t('form.validation.required', { field: t('report_schedule.fields.recipients', 'Recipients') });

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const onSubmit = async () => {
        if (!validateForm()) return;

        try {
            setLoading(true);
            const payload = {
                ...formData,
                recipients: formData.recipients.map(Number)
            };

            if (type === 'edit' && scheduleId) {
                await updateReportSchedule(scheduleId, payload);
                toast.success(t('report_schedule.messages.updated_success', 'Updated successfully'), { duration: 3000 });
            } else {
                await createReportSchedule(payload);
                toast.success(t('report_schedule.messages.created_success', 'Created successfully'), { duration: 3000 });
            }
            navigate({ to: `/${identifier}/report-schedules` });
        } catch (error) {
            toast.error(t('common.operation_failed', 'Operation failed'), { duration: 3000 });
        } finally {
            setLoading(false);
        }
    };

    const handleCancel = () => {
        navigate({ to: `/${identifier}/report-schedules` });
    };

    if (pageLoading) {
        return (
            <Card className="w-full rounded-xl bg-white shadow-sm mt-4">
                <CardContent className="grid grid-cols-12 gap-6 p-6">
                    <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                    <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-10 w-full" />
                    </div>
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full rounded-xl bg-white shadow-sm mt-4">
            <CardContent className="grid grid-cols-12 gap-6 p-6">

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.report_name', 'Report Name')} <span className="text-red-500">*</span></Label>
                    <Input
                        name="report_name"
                        value={formData.report_name}
                        onChange={handleInputChange}
                        placeholder={t('report_schedule.placeholder.report_name', 'Enter Report Name')}
                        className={errors.report_name ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}
                    />
                    {errors.report_name &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {errors.report_name}
                        </p>
                    }
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.report_type', 'Report Type')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.report_type} onValueChange={(val) => handleSelectChange('report_type', val)}>
                        <SelectTrigger className={`w-full ${errors.report_type ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}>
                            <SelectValue placeholder={t('report_schedule.placeholder.report_type', 'Select Report Type')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="opportunity">{t('report_schedule.types.opportunity', 'Opportunity')}</SelectItem>
                            {/* Add more types if needed */}
                        </SelectContent>
                    </Select>
                    {errors.report_type &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {errors.report_type}
                        </p>
                    }
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.duration_type', 'Duration Type')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.duration_type} onValueChange={(val) => handleSelectChange('duration_type', val)}>
                        <SelectTrigger className={`w-full ${errors.duration_type ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}>
                            <SelectValue placeholder={t('report_schedule.placeholder.duration_type', 'Select Duration Type')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="daily">{t('report_schedule.durations.daily', 'Daily')}</SelectItem>
                            <SelectItem value="weekly">{t('report_schedule.durations.weekly', 'Weekly')}</SelectItem>
                            <SelectItem value="monthly">{t('report_schedule.durations.monthly', 'Monthly')}</SelectItem>
                            <SelectItem value="yearly">{t('report_schedule.durations.yearly', 'Yearly')}</SelectItem>
                        </SelectContent>
                    </Select>
                    {errors.duration_type &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {errors.duration_type}
                        </p>
                    }
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.send_via', 'Send Via')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.send_via} onValueChange={(val) => handleSelectChange('send_via', val)}>
                        <SelectTrigger className={`w-full ${errors.send_via ? "border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30" : ""}`}>
                            <SelectValue placeholder={t('report_schedule.placeholder.send_via', 'Select Send Via')} />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="email">{t('report_schedule.send.email', 'Email')}</SelectItem>
                            <SelectItem value="notification" className='hidden'>{t('report_schedule.send.notification', 'Notification')}</SelectItem>
                            <SelectItem value="both" className='hidden'>{t('report_schedule.send.both', 'Both')}</SelectItem>
                        </SelectContent>
                    </Select>
                    {errors.send_via &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {errors.send_via}
                        </p>
                    }
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.recipients', 'Recipients')} <span className="text-red-500">*</span></Label>
                    <div className={errors.recipients ? "border border-red-500 focus-visible:ring-4 focus-visible:ring-red-500/30 rounded-md" : ""}>
                        <SearchableMultiSelect
                            options={employees}
                            value={formData.recipients}
                            onValueChange={(val) => handleMultiSelectChange('recipients', val)}
                            placeholder={t('report_schedule.placeholder.recipients', 'Select Recipients')}
                        />
                    </div>
                    {errors.recipients &&
                        <p className='text-destructive mt-1 flex items-start gap-1 text-xs'>
                            <AlertCircle className='h-4 w-4' />
                            {errors.recipients}
                        </p>
                    }
                </div>

                <div className="col-span-12 flex items-center gap-2 mt-4">
                    <Checkbox id="is_active" checked={formData.is_active} onCheckedChange={handleCheckboxChange} />
                    <Label htmlFor="is_active" className="cursor-pointer">{t('report_schedule.fields.is_active', 'Active')}</Label>
                </div>

                <div className="col-span-12 flex justify-end gap-3 mt-6 pt-6 border-t border-gray-100">
                    <Button variant="outline" onClick={handleCancel} disabled={loading}>{t('common.cancel')}</Button>
                    <Button onClick={onSubmit} disabled={loading}>{t('common.save', 'Save')}</Button>
                </div>
            </CardContent>
        </Card>
    );
}
