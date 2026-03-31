import { useState } from 'react';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { CustomCalendar } from './DashboardCalendar';
import { TooltipProvider, Tooltip as ShadTooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { Filter } from 'lucide-react';

type FilterOption = 'weekly' | 'monthly' | 'custom';

interface MetricCardWithFilterProps {
    title: string;
    value: string | number;
    icon: React.ReactNode;
    bgColor: string;
    iconBgColor: string;
    loading?: boolean;
    defaultValue?: string;
    onFilterChange?: (filter: FilterOption, dateRange?: { from: Date; to: Date }) => void;
    showTooltip?: boolean;
}

const formatDate = (date: Date | undefined) => {
    if (!date) return '';
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
};

export function MetricCardWithFilter({
    title,
    value,
    icon,
    bgColor,
    iconBgColor,
    loading = false,
    defaultValue = '0',
    onFilterChange,
    showTooltip = false,
}: MetricCardWithFilterProps) {
    const [selectedFilter, setSelectedFilter] = useState<FilterOption>('monthly');
    const [fromDate, setFromDate] = useState<Date | undefined>(undefined);
    const [toDate, setToDate] = useState<Date | undefined>(undefined);
    const [openFromDate, setOpenFromDate] = useState(false);
    const [openToDate, setOpenToDate] = useState(false);
    const [openFilterPopover, setOpenFilterPopover] = useState(false);

    const handleFilterChange = (value: FilterOption) => {
        setSelectedFilter(value);

        if (value !== 'custom') {
            // Reset dates when switching away from custom
            setFromDate(undefined);
            setToDate(undefined);
            setOpenFilterPopover(false);
            onFilterChange?.(value);
        }
    };

    const handleFromDateSelect = (date: Date | undefined) => {
        if (!date) return;
        setFromDate(date);
        setOpenFromDate(false);

        // If we have both dates, trigger the callback
        if (toDate && onFilterChange) {
            onFilterChange('custom', { from: date, to: toDate });
            setOpenFilterPopover(false);
        }
    };

    const handleToDateSelect = (date: Date | undefined) => {
        if (!date) return;
        setToDate(date);
        setOpenToDate(false);

        // If we have both dates, trigger the callback
        if (fromDate && onFilterChange) {
            onFilterChange('custom', { from: fromDate, to: date });
            setOpenFilterPopover(false);
        }
    };

    return (
        <Card
            className={`py-2 gap-0 lg:gap-3 xl:gap-0 h-auto min-h-[90px] shadow-none rounded-[8px] relative border-0`}
            style={{ backgroundColor: bgColor }}
        >
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1 px-3 xl:px-6'>
                <div className='flex items-center gap-4'>
                    <CardTitle className='text-sm font-medium text-[#111322]'>{title}</CardTitle>
                    <div
                        className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full"
                        style={{ backgroundColor: iconBgColor }}
                    >
                        {icon}
                    </div>
                    {/* Filter Icon with Popover */}
                    <Popover open={openFilterPopover} onOpenChange={setOpenFilterPopover}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 hover:bg-black/5 shrink-0"
                            >
                                <Filter className="h-4 w-4 text-gray-600" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-3" align="start">
                            <div className="space-y-3">
                                <div className="text-sm font-medium text-gray-900">Filter by period</div>

                                {/* Radio Options */}
                                <div className="space-y-2">
                                    <label className="flex items-center space-x-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name={`filter-${title}`}
                                            value="weekly"
                                            checked={selectedFilter === 'weekly'}
                                            onChange={() => handleFilterChange('weekly')}
                                            className="w-4 h-4 text-[var(--crm-btn-color)] border-gray-300 focus:ring-[var(--crm-btn-color)]"
                                        />
                                        <span className="text-sm text-gray-700">Weekly</span>
                                    </label>

                                    <label className="flex items-center space-x-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name={`filter-${title}`}
                                            value="monthly"
                                            checked={selectedFilter === 'monthly'}
                                            onChange={() => handleFilterChange('monthly')}
                                            className="w-4 h-4 text-[var(--crm-btn-color)] border-gray-300 focus:ring-[var(--crm-btn-color)]"
                                        />
                                        <span className="text-sm text-gray-700">Monthly</span>
                                    </label>

                                    <label className="flex items-center space-x-2 cursor-pointer">
                                        <input
                                            type="radio"
                                            name={`filter-${title}`}
                                            value="custom"
                                            checked={selectedFilter === 'custom'}
                                            onChange={() => handleFilterChange('custom')}
                                            className="w-4 h-4 text-[var(--crm-btn-color)] border-gray-300 focus:ring-[var(--crm-btn-color)]"
                                        />
                                        <span className="text-sm text-gray-700">Custom</span>
                                    </label>
                                </div>

                                {/* Custom Date Range Picker */}
                                {selectedFilter === 'custom' && (
                                    <div className="pt-2 space-y-2 border-t">
                                        <div className="text-xs font-medium text-gray-700 mb-2">Select date range</div>
                                        <div className="flex items-center gap-2 text-xs">
                                            <Popover open={openFromDate} onOpenChange={setOpenFromDate}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="flex-1 h-8 text-xs justify-start text-left font-normal"
                                                    >
                                                        {fromDate ? formatDate(fromDate) : 'From Date'}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                    <CustomCalendar
                                                        selected={fromDate}
                                                        onSelect={handleFromDateSelect}
                                                        disabled={(date) =>
                                                            date < new Date(2020, 0, 1) || date > new Date()
                                                        }
                                                    />
                                                </PopoverContent>
                                            </Popover>

                                            <span className="text-gray-500">to</span>

                                            <Popover open={openToDate} onOpenChange={setOpenToDate}>
                                                <PopoverTrigger asChild>
                                                    <Button
                                                        variant="outline"
                                                        className="flex-1 h-8 text-xs justify-start text-left font-normal"
                                                    >
                                                        {toDate ? formatDate(toDate) : 'To Date'}
                                                    </Button>
                                                </PopoverTrigger>
                                                <PopoverContent className="w-auto p-0" align="start">
                                                    <CustomCalendar
                                                        selected={toDate}
                                                        onSelect={handleToDateSelect}
                                                        disabled={(date) =>
                                                            date < (fromDate || new Date(2020, 0, 1)) || date > new Date()
                                                        }
                                                    />
                                                </PopoverContent>
                                            </Popover>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </PopoverContent>
                    </Popover>
                </div>
            </CardHeader>

            <CardContent className="px-3 xl:px-6 space-y-2">
                {/* Value Display with Filter Icon */}
                <div className="flex items-center justify-between gap-2">
                    <div className="flex-1">
                        {!loading ? (
                            <>
                                {showTooltip ? (
                                    <div className="xl:hidden">
                                        <TooltipProvider>
                                            <ShadTooltip>
                                                <TooltipTrigger asChild>
                                                    <div className="pb-1 text-[24px] lg:text-[18px] truncate">
                                                        {value}
                                                    </div>
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                    {value}
                                                </TooltipContent>
                                            </ShadTooltip>
                                        </TooltipProvider>
                                    </div>
                                ) : null}
                                <div className={showTooltip ? "hidden xl:block" : ""}>
                                    <div className="pb-1 text-[24px] lg:text-[18px] xl:text-[24px] truncate">
                                        {value}
                                    </div>
                                </div>
                            </>
                        ) : (
                            <div className='pb-1 text-[24px]'>{defaultValue}</div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
}
