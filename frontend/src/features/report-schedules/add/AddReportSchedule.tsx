import { useEffect, useState } from 'react';
import { useNavigate, useParams } from '@tanstack/react-router';
import { toast } from '@/lib/toast-utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { useTranslation } from "react-i18next";
import { getReportScheduleById, createReportSchedule, updateReportSchedule } from '@/api/reportScheduleApi';
import { SearchableMultiSelect } from '@/components/ui/searchable-dropdown';
import { Skeleton } from '@/components/ui/skeleton';
import axios from 'axios';

export default function AddReportSchedule({ type = 'add' }: { type?: string }) {
    const navigate = useNavigate();
    const paramsAny: any = useParams({ strict: false });
    const identifier = paramsAny.identifier;
    const routeId = paramsAny.scheduleId || paramsAny.id;
    const scheduleId = type === 'edit' && routeId && routeId !== 'add' ? Number(routeId) : null;

    const { t } = useTranslation();

    const [formData, setFormData] = useState({
        report_type: '',
        duration_type: '',
        send_via: '',
        recipients: [] as string[],
        is_active: true
    });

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

    const handleSelectChange = (name: string, value: string) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleMultiSelectChange = (name: string, value: string[]) => {
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleCheckboxChange = (checked: boolean) => {
        setFormData(prev => ({ ...prev, is_active: checked }));
    };

    const onSubmit = async () => {
        if (!formData.report_type) return toast.error(t('form.validation.required', { field: 'Report Type' }), { duration: 3000 });
        if (!formData.duration_type) return toast.error(t('form.validation.required', { field: 'Duration Type' }), { duration: 3000 });
        if (!formData.send_via) return toast.error(t('form.validation.required', { field: 'Send Via' }), { duration: 3000 });
        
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
                </CardContent>
            </Card>
        );
    }

    return (
        <Card className="w-full rounded-xl bg-white shadow-sm mt-4">
            <CardContent className="grid grid-cols-12 gap-6 p-6">
                
                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.report_type', 'Report Type')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.report_type} onValueChange={(val) => handleSelectChange('report_type', val)}>
                        <SelectTrigger className='w-full'><SelectValue placeholder={t('report_schedule.placeholder.report_type', 'Select Report Type')} /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="opportunity">{t('report_schedule.types.opportunity', 'Opportunity')}</SelectItem>
                            {/* Add more types if needed */}
                        </SelectContent>
                    </Select>
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.duration_type', 'Duration Type')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.duration_type} onValueChange={(val) => handleSelectChange('duration_type', val)}>
                        <SelectTrigger className='w-full'><SelectValue placeholder={t('report_schedule.placeholder.duration_type', 'Select Duration Type')} /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="daily">{t('report_schedule.durations.daily', 'Daily')}</SelectItem>
                            <SelectItem value="weekly">{t('report_schedule.durations.weekly', 'Weekly')}</SelectItem>
                            <SelectItem value="monthly">{t('report_schedule.durations.monthly', 'Monthly')}</SelectItem>
                            <SelectItem value="yearly">{t('report_schedule.durations.yearly', 'Yearly')}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.send_via', 'Send Via')} <span className="text-red-500">*</span></Label>
                    <Select value={formData.send_via} onValueChange={(val) => handleSelectChange('send_via', val)}>
                        <SelectTrigger className='w-full'><SelectValue placeholder={t('report_schedule.placeholder.send_via', 'Select Send Via')} /></SelectTrigger>
                        <SelectContent>
                            <SelectItem value="email">{t('report_schedule.send.email', 'Email')}</SelectItem>
                            <SelectItem value="notification">{t('report_schedule.send.notification', 'Notification')}</SelectItem>
                            <SelectItem value="both">{t('report_schedule.send.both', 'Both')}</SelectItem>
                        </SelectContent>
                    </Select>
                </div>

                <div className="col-span-12 md:col-span-6 flex flex-col gap-2">
                    <Label>{t('report_schedule.fields.recipients', 'Recipients')}</Label>
                    <SearchableMultiSelect 
                        options={employees}
                        value={formData.recipients}
                        onValueChange={(val) => handleMultiSelectChange('recipients', val)}
                        placeholder={t('report_schedule.placeholder.recipients', 'Select Recipients')}
                    />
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
