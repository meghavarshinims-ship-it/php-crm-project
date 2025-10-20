import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { toast } from '@/lib/toast-utils'
import { Header } from '@/components/layout/header'
import { Main } from '@/components/layout/main'
import { ProfileDropdown } from '@/components/profile-dropdown'
import { RecentActivity } from './components/recent-activity'
import { OpenTasks } from './components/open-tasks'
import { LeadSourceReportView } from './components/lead-source-report'
import { ColumnDef } from '@tanstack/react-table'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  TooltipProps,
  PieChart, Pie, Cell, Legend, ResponsiveContainer
} from 'recharts';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { useForm, FormProvider } from 'react-hook-form';
import {TooltipProvider, Tooltip as ShadTooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";


import {
  // Form,
  FormControl,
  FormField,
  FormItem,
  // FormLabel,
  FormMessage,
} from '@/components/ui/form'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { getPipelines } from "@/api/Opportunity";
import { getMatrix, getRevenueTask, getLeadReports, getSalesPipeline } from '@/api/Dashboard'
import { getWhatsAppStatus } from '@/api/whatsapp';
import { getTwilioDetails } from '@/api/twilio';
import { useConnectionStatusStore } from '@/stores/connectionStatus';
import { EmptyCardState } from "../contacts/components/EmptyCard/EmptyState";
import showEmptyIconPipeline from "@/assets/dashboard_emptypipeline.svg"
import showEmptyIconLeadSource from "@/assets/dashboard-emptyleadsource.svg"
// import { checkCanSendCustomMessage } from "@/api/contact";


interface CalendarFormValues {
  type: string;
}


type HomeModel = {
  id: string;
  source: string;
  totalleads: number;
  totalValues: string;
  open: string;
  won: string;
  lost: string;
  abandoned: string;
  win: string;
};

const columns: ColumnDef<HomeModel>[] = [
  { accessorKey: "source", header: "Source" },
  { accessorKey: "totalleads", header: "Total Leads" },
  { accessorKey: "totalValues", header: "Total Values" },
  { accessorKey: "open", header: "Open" },
  { accessorKey: "won", header: "Won" },
  { accessorKey: "lost", header: "Lost" },
  { accessorKey: "abandoned", header: "Abandoned" },
  {
    accessorKey: "win",
    header: "Win%",
    cell: ({ getValue }) => (
      <span style={{ color: "#444CE7" }}>{getValue<string>()}</span>
    ),
  },
];



const WaveBar = (props: any) => {
  const { x, y, width, height, fill } = props;
  const waveHeight = 8;

  // Path for the full bar (fill only, no stroke)
  const barPath = `
    M${x},${y} 
    Q${x + width / 4},${y - waveHeight} ${x + width / 2},${y}
    Q${x + (3 * width) / 4},${y + waveHeight} ${x + width},${y}
    L${x + width},${y + height}
    L${x},${y + height}
    Z
  `;

  // Path just for the top curve (stroke only, no fill)
  const topCurvePath = `
    M${x},${y} 
    Q${x + width / 4},${y - waveHeight} ${x + width / 2},${y}
    Q${x + (3 * width) / 4},${y + waveHeight} ${x + width},${y}
  `;

  return (
    <g>
      {/* Filled bar */}
      <path d={barPath} fill={fill} />

      {/* Top border only */}
      <path
        d={topCurvePath}
        fill="none"
        stroke="#FEEADC"
        strokeWidth={6}
      />
    </g>
  );
};


const CustomTooltip = ({ active, payload }: TooltipProps<number, string>) => {

  if (active && payload && payload.length) {
    return (
      <div
        style={{
          background: "transparent",
          padding: 0,
          margin: 0,
          color: "#000",
        }}
      >
        {payload?.[0]?.value?.toLocaleString() ?? "0"}
      </div>
    );
  }
  return null;
};


type RevenueClosed = {
  total_closed_revenue: string;
  this_month_revenue: string;
  last_month_revenue: string;
  points_change: number;
  percentage_change: number;
  trend: "increase" | "decrease" | "no change";
};

type PipelineStatus = {
  total_revenue: string;
  this_month_revenue: string;
  last_month_revenue: string;
  points_change: number;
  percentage_change: number;
  trend: "increase" | "decrease" | "no change";
};

type NewLeads = {
  this_month_count: number;
  last_month_count: number;
  percentage_change: number;
  status: "increase" | "decrease" | "no change";
};

type ConversionRate = {
  total_contacts: number;
  total_converted_contacts: number;
  overall_conversion_rate: number;
  this_month_converted_contacts: number;
  this_month_conversion_rate: number;
  last_month_converted_contacts: number;
  last_month_conversion_rate: number;
  percentage_points_change: number;
  percentage_change: number;
  trend: "increase" | "decrease" | "no change";
};

type Metrics = {
  revenue_closed: RevenueClosed;
  new_leads: NewLeads;
  conversion_rate: ConversionRate;
  pipeline_status: PipelineStatus;
};


interface MonthlyData {
  month: string;
  value: number | null;
}

interface RevenueChart {
  total_revenue: number | string;
  data: MonthlyData[];
}

type LeadChartItem = {
  name: string;
  value: number;
};

type PipelineItem = {
  stage: string;
  value: number;
};

type SalesPipelineData = {
  data: PipelineItem[];
  total: {
    total_leads: number;
    total_revenue: string;
  };
};


type PipelineOption = {
  id: number;
  name: string;
};


const formatDate = (date: Date | undefined) => {
  if (!date) return '';
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

const formatDateForApi = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const checkWhatsAppStatus = async () => {
  try {
    const response = await getWhatsAppStatus()
    const twilioResponse = await getTwilioDetails()
    if (response.connected) {
      useConnectionStatusStore.getState().setWhatsAppConnectionStatus(true)
      // useConnectionStatusStore.getState().setWhatsAppConfig(response)
    } else {
      // useConnectionStatusStore.getState().setWhatsAppConfig({})
      useConnectionStatusStore.getState().setWhatsAppConnectionStatus(false)
    }
    if (!twilioResponse) {
      useConnectionStatusStore.getState().setTwilioConfig({})
      useConnectionStatusStore.getState().setTwilioConnectionStatus(false)
    } else {
      useConnectionStatusStore.getState().setTwilioConfig(JSON.parse(twilioResponse.value))
      useConnectionStatusStore.getState().setTwilioConnectionStatus(true)
    }
  } catch (error) {
    console.error('Error checking WhatsApp status:', error);
  }
}


export default function Dashboard() {


  const { user } = useAuth()

  const [leadData, setLeadData] = useState<HomeModel[]>([]);
  const [filterType, setFilterType] = useState<string>("");
  const [leadChart, setLeadChart] = useState<LeadChartItem[]>([]);

  const [pipelineData, setPipelineData] = useState<PipelineOption[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string>("");

  const [salesPipeline, setSalesPipeline] = useState<SalesPipelineData>({
    data: [],
    total: { total_leads: 0, total_revenue: "0" },
  });

  const [metrics, setMetrix] = useState<Metrics | null>(null);
  const [revenueChart, setRevenueChart] = useState<RevenueChart>({ total_revenue: "0", data: [] });
  const [fromDateTR, setTRFromDate] = useState<Date | undefined>(() => {
    const currentYear = new Date().getFullYear();
    return new Date(currentYear, 0, 1);
  });



  const [toDateTR, setTRToDate] = useState<Date | undefined>(() => {
    return new Date();
  });

  const [openTRFromDate, setfromDateTROpen] = useState(false);
  const [openTRToDate, setToDateTROpen] = useState(false);


  const [fromDateSales, setSalesFromDate] = useState<Date | undefined>(() => {
    const currentYear = new Date().getFullYear();
    return new Date(currentYear, 0, 1);
  });

  const [toDateSales, setSalesToDate] = useState<Date | undefined>(() => {
    return new Date();
  });

  const [openSalesFromDate, setfromDateSalesOpen] = useState(false);
  const [openSalesToDate, setToDateSalesOpen] = useState(false);




  const form = useForm<CalendarFormValues>({
    defaultValues: {
      type: '',
    },
  });


const handleSelectToTR = (date: Date | undefined) => {
  if (!date) return; // ignore empty clicks
  setTRToDate(date);
  setToDateTROpen(false);
};

const handleSelectFromTR = (date: Date | undefined) => {
  if (!date) return;
  setTRFromDate(date);
  setfromDateTROpen(false);
};

const handleSelectFromSales = (date: Date | undefined) => {
  if (!date) return;
  setSalesFromDate(date);
  setfromDateSalesOpen(false);
};

const handleSelectToSales = (date: Date | undefined) => {
  if (!date) return;
  setSalesToDate(date);
  setToDateSalesOpen(false);
};




  const handleApiError = (error: unknown, message: string) => {
    if (error instanceof Error) {
      toast.error(`${message}: ${error.message}`);
    } else {
      toast.error(`${message}: Unknown error`);
    }
  };

  const fetchMatrix = async () => {
    try {
      const data = await getMatrix();
      setMetrix(data.metrics);
    } catch (error) {
      handleApiError(error, "Failed to fetch matrix");
    }
  };

  const fetchRevenueTask = async (from?: Date, to?: Date) => {
    try {
      const fromDate = from ? formatDateForApi(from) : "";
      const toDate = to ? formatDateForApi(to) : "";
      const result = await getRevenueTask(fromDate, toDate);
      setRevenueChart(result.total_revenue_chart);
    } catch (error) {
      handleApiError(error, "Failed to fetch revenue task");
    }
  };

  const fetchSalesPipeline = async (from?: Date, to?: Date, pipeline?: string) => {
    try {
      const fromDate = from ? formatDateForApi(from) : "";
      const toDate = to ? formatDateForApi(to) : "";

      const result = await getSalesPipeline(fromDate, toDate, pipeline);

      const pipelineData: SalesPipelineData = {
        data: result.sales_pipeline.data.map((item: any) => ({
          stage: item.pipeline,
          value: item.total_revenue,
        })),
        total: {
          total_leads: result.sales_pipeline.total.total_leads,
          total_revenue: result.sales_pipeline.total.total_revenue,
        },
      };

      setSalesPipeline(pipelineData);
    } catch (error) {
      handleApiError(error, "Failed to fetch sales pipeline");
    }
  };

  const fetchLeadReports = async () => {
    try {
      const res = await getLeadReports(filterType);

      const formatted = res.lead_source_report.map((item: any, index: number) => ({
        id: String(index + 1),
        source: item.source || "Unknown",
        totalleads: item.total_leads ?? 0,
        totalValues: `$${item.total_value?.toLocaleString() ?? 0}`,
        open: item.open?.toString() ?? "0",
        won: item.won?.toString() ?? "0",
        lost: item.lost?.toString() ?? "0",
        abandoned: item.abandon?.toString() ?? "0",
        win: `${item.win_rate ?? 0}%`,
      }));

      setLeadData(formatted);


      const wonItems = formatted.filter((item: any) => item.won === '1');
      const count = wonItems.length;

      setLeadChart(
        wonItems.map((item: any) => ({
          name: item.source,
          value: count > 0 ? Number((100 / count).toFixed(2)) : 0,
        }))
      );



    } catch (error) {
      handleApiError(error, "Failed to fetch lead report source");
    }
  };

  // Fetch on mount
  useEffect(() => {
    fetchMatrix();
    fetchRevenueTask(fromDateSales, toDateSales);
  }, []);

  useEffect(() => {

      if (!fromDateSales || !toDateSales) {
    toast.error("Please select both start and end dates.", {duration:3000})
    return;
  }

  const start = new Date(fromDateSales);
  const end = new Date(toDateSales);

  if (start > end) {
 
    toast.error("Start date cannot be after end date.", {duration:3000})
    return;
  }

  const today = new Date();
  if (end > today) {
    toast.error("End date cannot be in the future.", {duration:3000})
    return;
  }

   const diffDays: number = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays < 0) {
     toast.error("Invalid date range.", {duration:3000})
    return;
  }

    fetchSalesPipeline(fromDateSales, toDateSales, selectedPipeline);
  }, [fromDateSales, toDateSales, selectedPipeline]);


  // Fetch lead reports on filter change
  useEffect(() => {
    fetchLeadReports();
  }, [filterType]);

  // Filter functions
  useEffect(() => {
  if (!fromDateTR || !toDateTR) {
    toast.error("Please select both start and end dates.", {duration:3000})
    return;
  }

  const start = new Date(fromDateTR);
  const end = new Date(toDateTR);

  if (start > end) {
 
    toast.error("Start date cannot be after end date.", {duration:3000})
    return;
  }

  const today = new Date();
  if (end > today) {
    toast.error("End date cannot be in the future.", {duration:3000})
    return;
  }

   const diffDays: number = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

  if (diffDays < 0) {
     toast.error("Invalid date range.", {duration:3000})
    return;
  }


   fetchRevenueTask(fromDateTR, toDateTR);
}, [fromDateTR, toDateTR]);



  /*
  const SalesPipelineFilter = async () => {
    if (fromDateSales && toDateSales) {
      await fetchSalesPipeline(fromDateSales, toDateSales);
    }
  };*/


  useEffect(() => {


    async function fetchPipelines() {
      try {

        const pipes = await getPipelines({});
        const mappedPipelines: PipelineOption[] = pipes.map((p: any) => ({
          id: p.id,
          name: p.name,
        }));
        setPipelineData(mappedPipelines);

      } catch (err) {
        console.error(err);
      }
    }

    fetchPipelines()
    checkWhatsAppStatus()
  }, [])



  const COLORS = ['#4B5AF1', '#53C68C', '#F5A524', '#F36D38']
  const COLORSV = ["#FEE3D0", "#FDC7A2", "#FBAB73", "#FA8F45", "#F97316"];


  return (
    <>
      <div className="bg-[linear-gradient(264deg,var(--Surfaces---surface-elevated,#F0F1FE)_-4.73%,var(--Surfaces---surface-background,#FFF)_110.46%)]">
        <Header>
          <h1 className='text-1xl font-bold tracking-tight'>Dashboard</h1>
          <div className='ml-auto flex items-center space-x-4'>
            <ProfileDropdown />
          </div>
        </Header>
        <Main className='mx-2'>
          <div className='mb-5 flex items-start justify-between'>
            <div className='flex flex-col'>
              <p className='text-slate-500'>Welcome</p>
              <h1 className='text-2xl font-bold tracking-tight text-[#444CE7]'>{user?.name ?? ''}</h1>
            </div>

          </div>

          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-5'>
            <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
                <CardTitle className='text-sm font-medium text-slate-500'>
                  Revenue Closed
                </CardTitle>

                <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">
                  <svg width="27" height="24" viewBox="0 0 27 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M4.98079 15.4863C5.67366 16.1061 6.4594 16.5976 7.30148 16.967L11.73 14.1861C12.6462 13.608 13.8733 13.7447 14.6403 14.5158L16.1293 16.0049C18.3613 14.3593 19.7606 11.7266 19.7606 8.86956C19.7606 3.97878 15.7818 0 10.891 0C6.00027 0 2.02148 3.97878 2.02148 8.86956C2.02148 11.3937 3.0994 13.8052 4.98079 15.4863ZM11.2876 9.65217H10.4945C9.2747 9.65217 8.28235 8.65982 8.28235 7.44C8.28235 6.3433 9.07331 5.44069 10.1084 5.25704V4.43478C10.1084 4.00278 10.459 3.65217 10.891 3.65217C11.323 3.65217 11.6737 4.00278 11.6737 4.43478V5.21739H12.7171C13.1491 5.21739 13.4997 5.568 13.4997 6C13.4997 6.432 13.1491 6.78261 12.7171 6.78261H10.4945C10.1377 6.78261 9.84757 7.07269 9.84757 7.42956C9.84757 7.79687 10.1377 8.08695 10.4945 8.08695H11.2876C12.5074 8.08695 13.4997 9.0793 13.4997 10.2991C13.4997 11.3958 12.7088 12.2984 11.6737 12.4821V13.3033C11.6737 13.7353 11.323 14.0859 10.891 14.0859C10.459 14.0859 10.1084 13.7353 10.1084 13.3033V12.5217H9.06496C8.63296 12.5217 8.28235 12.1711 8.28235 11.7391C8.28235 11.3071 8.63296 10.9565 9.06496 10.9565H11.2876C11.6444 10.9565 11.9345 10.6664 11.9345 10.3096C11.9345 9.94226 11.6444 9.65217 11.2876 9.65217Z" fill="#444CE7" />
                    <path d="M24.9781 11.4783H20.8042C20.3827 11.4783 20.0007 11.7329 19.84 12.1221C19.6783 12.5124 19.768 12.9611 20.0665 13.2595L21.4157 14.6087L17.152 18.8724L13.7159 15.4362C13.3747 15.0929 12.8383 15.0334 12.4293 15.287L1.47274 22.0696C0.98231 22.3732 0.832049 23.016 1.13466 23.5054C1.33187 23.8247 1.67309 24 2.02266 24C2.21048 24 2.39935 23.9499 2.57048 23.8435L12.8237 17.496L16.4133 21.0856C16.8213 21.4936 17.4807 21.4936 17.8887 21.0856L22.8912 16.0842L24.2404 17.4334C24.4397 17.6327 24.7068 17.7391 24.9781 17.7391C25.1127 17.7391 25.2484 17.7131 25.3778 17.6598C25.768 17.4981 26.0216 17.1172 26.0216 16.6957V12.5217C26.0216 11.9457 25.5552 11.4783 24.9781 11.4783Z" fill="#444CE7" />
                  </svg>


                </div>
              </CardHeader>
              <CardContent>
                <div className='pb-1 text-[24px] truncate'>${metrics?.revenue_closed?.this_month_revenue}</div>
                <p className={`text-xs ${metrics?.revenue_closed?.trend === 'increase' ? 'text-green-500' :
                  metrics?.revenue_closed?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                  }`}>


                  {metrics?.revenue_closed?.trend === 'increase' && `+${metrics?.revenue_closed?.percentage_change}% vs previous month`}
                  {metrics?.revenue_closed?.trend === 'decrease' && `${metrics?.revenue_closed?.percentage_change}% vs previous month`}
                  {metrics?.revenue_closed?.trend === 'no change' && `0% no change vs previous month`}


                </p>
              </CardContent>
            </Card>

            <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
                <CardTitle className='text-sm font-medium text-slate-500'>
                  New Leads
                </CardTitle>

                <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">
                  <svg width="30" height="24" viewBox="0 0 30 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M25.0621 12.9572H22.874C23.097 13.5678 23.2189 14.2267 23.2189 14.9135V23.1831C23.2189 23.4694 23.1691 23.7443 23.0784 23.9999H26.6957C28.0469 23.9999 29.1462 22.9006 29.1462 21.5494V17.0413C29.1463 14.7893 27.3141 12.9572 25.0621 12.9572Z" fill="#444CE7" />
                    <path d="M6.78088 14.9136C6.78088 14.2267 6.90272 13.5678 7.12575 12.9572H4.93771C2.68568 12.9572 0.853516 14.7894 0.853516 17.0414V21.5495C0.853516 22.9007 1.95278 24 3.30403 24H6.9214C6.83072 23.7443 6.78088 23.4695 6.78088 23.1831V14.9136Z" fill="#444CE7" />
                    <path d="M17.5014 10.8294H12.4992C10.2472 10.8294 8.41504 12.6616 8.41504 14.9136V23.1831C8.41504 23.6342 8.78074 24 9.23188 24H20.7688C21.2199 24 21.5856 23.6343 21.5856 23.1831V14.9136C21.5856 12.6616 19.7534 10.8294 17.5014 10.8294Z" fill="#444CE7" />
                    <path d="M14.9996 0C12.2913 0 10.0879 2.2034 10.0879 4.91181C10.0879 6.7489 11.1018 8.35334 12.5992 9.19571C13.3095 9.59524 14.1283 9.82357 14.9996 9.82357C15.871 9.82357 16.6898 9.59524 17.4 9.19571C18.8975 8.35334 19.9114 6.74884 19.9114 4.91181C19.9114 2.20345 17.708 0 14.9996 0Z" fill="#444CE7" />
                    <path d="M6.37452 4.57816C4.349 4.57816 2.70117 6.22598 2.70117 8.2515C2.70117 10.277 4.349 11.9248 6.37452 11.9248C6.88832 11.9248 7.37758 11.8184 7.82203 11.6271C8.59046 11.2963 9.22406 10.7106 9.61612 9.97708C9.89131 9.46223 10.0479 8.87488 10.0479 8.2515C10.0479 6.22604 8.40004 4.57816 6.37452 4.57816Z" fill="#444CE7" />
                    <path d="M23.6245 4.57816C21.599 4.57816 19.9512 6.22598 19.9512 8.2515C19.9512 8.87493 20.1077 9.46228 20.3829 9.97708C20.775 10.7107 21.4086 11.2963 22.177 11.6271C22.6215 11.8184 23.1107 11.9248 23.6245 11.9248C25.65 11.9248 27.2979 10.277 27.2979 8.2515C27.2979 6.22598 25.65 4.57816 23.6245 4.57816Z" fill="#444CE7" />
                  </svg>



                </div>

              </CardHeader>
              <CardContent>
                <div className='pb-1 text-[24px] truncate'>{metrics?.new_leads?.this_month_count}</div>
                <p className={`text-xs ${metrics?.new_leads?.status === 'increase' ? 'text-green-500' :
                  metrics?.new_leads?.status === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                  }`}>

                  {metrics?.new_leads?.status === 'increase' && `+${metrics?.new_leads?.percentage_change}% vs previous month`}
                  {metrics?.new_leads?.status === 'decrease' && `${metrics?.new_leads?.percentage_change}% vs previous month`}
                  {metrics?.new_leads?.status === 'no change' && `0% no change vs previous month`}

                </p>
              </CardContent>
            </Card>


            <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
                <CardTitle className='text-sm font-medium text-slate-500'>Pipeline Value</CardTitle>
                <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">

                  <svg width="27" height="24" viewBox="0 0 27 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M21.2731 6.77023L17.1155 6.16609L15.2561 2.39874C14.5383 0.943943 12.4616 0.943402 11.7434 2.39869L9.88408 6.16609L5.7265 6.77023C4.12109 7.00346 3.47898 8.9782 4.64103 10.111L7.64949 13.0436L6.93931 17.1843C6.66505 18.7831 8.34453 20.0041 9.78118 19.2491L13.4998 17.2939L17.2185 19.2491C18.6568 20.0051 20.3339 18.7795 20.0602 17.1843L19.35 13.0436L22.3585 10.111C23.5201 8.9786 22.8791 7.00361 21.2731 6.77023Z" fill="#444CE7" />
                    <path d="M7.53514 1.72774L6.53122 0.346024C6.25869 -0.0289639 5.73373 -0.112136 5.35874 0.160399C4.98371 0.432885 4.90058 0.957839 5.17307 1.33288L6.17699 2.71459C6.44967 3.08977 6.97468 3.17265 7.34947 2.90021C7.7245 2.62778 7.80763 2.10277 7.53514 1.72774Z" fill="#444CE7" />
                    <path d="M4.20345 14.1104C4.06017 13.6696 3.58672 13.4281 3.14572 13.5715L1.48842 14.11C1.04753 14.2532 0.806275 14.7268 0.949502 15.1677C1.09302 15.6095 1.56747 15.8498 2.00723 15.7067L3.66458 15.1681C4.10547 15.025 4.34673 14.5514 4.20345 14.1104Z" fill="#444CE7" />
                    <path d="M21.6405 0.160413C21.2655 -0.112122 20.7406 -0.028999 20.468 0.346038L19.4641 1.72775C19.1916 2.10279 19.2747 2.62779 19.6498 2.90023C20.025 3.17281 20.5498 3.08949 20.8223 2.7146L21.8262 1.33289C22.0987 0.957853 22.0155 0.432899 21.6405 0.160413Z" fill="#444CE7" />
                    <path d="M25.5113 14.11L23.8539 13.5715C23.413 13.428 22.9395 13.6695 22.7962 14.1104C22.6529 14.5513 22.8942 15.0249 23.3351 15.1682L24.9925 15.7067C25.4325 15.8498 25.9067 15.6092 26.0502 15.1678C26.1934 14.7269 25.9522 14.2533 25.5113 14.11Z" fill="#444CE7" />
                    <path d="M13.4996 20.6175C13.036 20.6175 12.6602 20.9933 12.6602 21.4569V23.1606C12.6602 23.6242 13.036 24 13.4996 24C13.9631 24 14.3389 23.6242 14.3389 23.1606V21.4569C14.339 20.9933 13.9632 20.6175 13.4996 20.6175Z" fill="#444CE7" />
                  </svg>



                </div>
              </CardHeader>
              <CardContent>
                <div className='pb-1 text-[24px] truncate'>${metrics?.pipeline_status?.this_month_revenue}</div>
                <p className={`text-xs ${metrics?.pipeline_status?.trend === 'increase' ? 'text-green-500' :
                  metrics?.pipeline_status?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                  }`}>

                  {metrics?.pipeline_status?.trend === 'increase' && `+${metrics?.pipeline_status?.percentage_change}% vs previous month`}
                  {metrics?.pipeline_status?.trend === 'decrease' && `${metrics?.pipeline_status?.percentage_change}% vs previous month`}
                  {metrics?.pipeline_status?.trend === 'no change' && `0% no change vs previous month`}
                </p>
              </CardContent>
            </Card>

            <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
                <CardTitle className='text-sm font-medium text-slate-500'>
                  Conversion Rate
                </CardTitle>
                <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">

                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9.99998 5.00044C9.44798 5.00044 8.99998 4.55244 8.99998 4.00044V2.00044H5.99998C4.89698 2.00044 3.99998 2.89744 3.99998 4.00044V10.0004C3.99998 11.1034 4.89698 12.0004 5.99998 12.0004H6.99998C7.55298 12.0004 7.99998 12.4484 7.99998 13.0004C7.99998 13.5524 7.55298 14.0004 6.99998 14.0004H5.99998C3.79398 14.0004 1.99998 12.2064 1.99998 10.0004V4.00044C1.99998 1.79544 3.79398 0.000441777 5.99998 0.000441777H9.60798C10.394 0.000441777 11.136 0.301442 11.698 0.848442L13.09 2.19844C13.669 2.76044 14 3.54544 14 4.35144V7.00044C14 7.55244 13.553 8.00044 13 8.00044C12.447 8.00044 12 7.55244 12 7.00044V5.00044H9.99998ZM21.09 12.1984C21.668 12.7604 22 13.5444 22 14.3514V20.0004C22 22.2064 20.206 24.0004 18 24.0004H14C11.794 24.0004 9.99998 22.2064 9.99998 20.0004V14.0004C9.99998 11.7944 11.794 10.0004 14 10.0004H17.608C18.393 10.0004 19.135 10.3014 19.698 10.8484L21.09 12.1984ZM20 20.0004V15.0004H18C17.448 15.0004 17 14.5524 17 14.0004V12.0004H14C12.897 12.0004 12 12.8974 12 14.0004V20.0004C12 21.1034 12.897 22.0004 14 22.0004H18C19.103 22.0004 20 21.1034 20 20.0004ZM20 3.00044H18.964L20.221 1.69344C20.604 1.29544 20.591 0.662442 20.194 0.279442C19.795 -0.103558 19.163 -0.0915582 18.78 0.307442L16.581 2.59444C15.808 3.36944 15.808 4.63144 16.568 5.39244L18.78 7.69344C19.163 8.09244 19.796 8.10344 20.194 7.72144C20.591 7.33844 20.604 6.70544 20.221 6.30744L18.971 5.00044H20C21.103 5.00044 22 5.89744 22 7.00044V9.00044C22 9.55244 22.447 10.0004 23 10.0004C23.553 10.0004 24 9.55244 24 9.00044V7.00044C24 4.79444 22.206 3.00044 20 3.00044ZM5.22098 16.3074C4.83798 15.9104 4.20598 15.8964 3.80698 16.2804C3.40998 16.6634 3.39698 17.2964 3.77998 17.6944L5.02998 19.0014H4.00098C2.89798 19.0014 2.00098 18.1044 2.00098 17.0014V16.0014C2.00098 15.4484 1.55398 15.0014 1.00098 15.0014C0.447977 15.0014 0.000976562 15.4484 0.000976562 16.0014V17.0014C0.000976562 19.2074 1.79498 21.0014 4.00098 21.0014H5.03598L3.77998 22.3084C3.39698 22.7064 3.40998 23.3394 3.80698 23.7224C4.20498 24.1044 4.83798 24.0934 5.22098 23.6954L7.41998 21.4074C8.19298 20.6334 8.19298 19.3714 7.43298 18.6094L5.22098 16.3084V16.3074Z" fill="#444CE7" />
                  </svg>
                </div>
              </CardHeader>
              <CardContent>
                <div className='pb-1 text-[24px] truncate'>{metrics?.conversion_rate?.this_month_conversion_rate}%</div>
                <p className={`text-xs ${metrics?.conversion_rate?.trend === 'increase' ? 'text-green-500' :
                  metrics?.conversion_rate?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                  }`}>
                  {metrics?.conversion_rate?.trend === 'increase' && `+${metrics?.conversion_rate?.percentage_change}% vs previous month`}
                  {metrics?.conversion_rate?.trend === 'decrease' && `${metrics?.conversion_rate?.percentage_change}% vs previous month`}
                  {metrics?.conversion_rate?.trend === 'no change' && `0% no change vs previous month`}
                </p>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-5 ">
            <Card className='py-6 gap-0  shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader>
                <div className="grid grid-cols-12 w-full gap-4">

                  <div className="col-span-5">
                    <CardTitle>Total Revenue</CardTitle>
                    <CardDescription className="text-[18px] truncate text-gray-800">
                     

                       <TooltipProvider>
                <ShadTooltip>
                  <TooltipTrigger asChild>
                    <CardDescription className="text-[18px] truncate text-gray-800 w-fit">
                       ${revenueChart.total_revenue}
                    </CardDescription>
                  </TooltipTrigger>
                  <TooltipContent> ${revenueChart.total_revenue}</TooltipContent>
                </ShadTooltip>
              </TooltipProvider>

                    </CardDescription>
                  </div>
                  <div className="col-span-7">
                    <div className="flex flex-col space-y-2 w-full items-end ">
                      <ul className="flex border border-[#F4F3FF]  rounded-lg overflow-hidden w-[200px] text-[14px]">
                        <li className="px-2 py-2 flex justify-center items-center">
                          <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3.69885 5.21427H10.2504M3.25176 1.5V2.61442M10.6115 1.5V2.61428M12.7782 5.61428L12.7782 11.5C12.7782 13.1569 11.4351 14.5 9.77821 14.5H4.22266C2.5658 14.5 1.22266 13.1569 1.22266 11.5V5.61428C1.22266 3.95743 2.56581 2.61428 4.22266 2.61428H9.77821C11.4351 2.61428 12.7782 3.95743 12.7782 5.61428Z" stroke="#111322" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </li>
                        <li className="flex-1   cursor-pointer text-center text-[#444CE7]">
                          <Popover open={openTRFromDate} onOpenChange={setfromDateTROpen} >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px]"
                              >
                                {fromDateTR ? formatDate(fromDateTR) : ''}

                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={fromDateTR}
                                onSelect={handleSelectFromTR}
                                defaultMonth={fromDateTR}
                                
                              />
                            </PopoverContent>
                          </Popover>
                        </li>
                        <li className="px-1 py-1 flex justify-center items-center text-[12px]">
                          to
                        </li>
                        <li className="flex-1  cursor-pointer text-center text-[#444CE7]">
                          <Popover open={openTRToDate} onOpenChange={setToDateTROpen} >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px]"
                              >
                                {toDateTR ? formatDate(toDateTR) : ''}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={toDateTR}
                                onSelect={handleSelectToTR}
                                defaultMonth={toDateTR}
                              
                              />
                            </PopoverContent>
                          </Popover>
                        </li>
                       
                      </ul>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className='p-0 m-0 mt-5 mr-5'>
                <CardContent className='p-0 m-0 mt-5 mr-5'>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={revenueChart.data} margin={{ top: 0, right: 10, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="month"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748B", fontSize: 11 }}
                        interval={0}
                        padding={{ left: 0, right: 20 }}

                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        domain={[0, 100]}
                        tick={{ fill: "#64748B", fontSize: 11 }}
                      />
                      <Tooltip
                        content={<CustomTooltip />}
                        cursor={{ stroke: "#4F46E5", strokeDasharray: "3 3" }}
                      />
                      <Line
                        type="monotone"
                        dataKey="value"
                        stroke="#4F46E5"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{
                          r: 4,
                          fill: "#4F46E5",
                          stroke: "#ffffff",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </CardContent>
            </Card>


            <Card className='py-6 gap-0  shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader>
                <div className="grid grid-cols-12 w-full gap-1">

                  <div className="col-span-3">
                    <CardTitle>Sales Pipeline</CardTitle>
                   

                    <TooltipProvider>
                <ShadTooltip>
                  <TooltipTrigger asChild>
                    <CardDescription className="text-[18px] truncate text-gray-800 w-fit">
                      ${salesPipeline.total.total_revenue}
                    </CardDescription>
                  </TooltipTrigger>
                  <TooltipContent>${salesPipeline.total.total_revenue}</TooltipContent>
                </ShadTooltip>
              </TooltipProvider>

                  </div>


                  <div className="col-span-6 text-right">
                    <div className="flex flex-col space-y-2 w-full items-end">
                      <ul className="flex border border-[#F4F3FF] rounded-lg overflow-hidden w-[200px] text-[14px] pr-2">
                        <li className="px-2 py-2 flex justify-center items-center">
                          <svg width="14" height="16" viewBox="0 0 14 16" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <path d="M3.69885 5.21427H10.2504M3.25176 1.5V2.61442M10.6115 1.5V2.61428M12.7782 5.61428L12.7782 11.5C12.7782 13.1569 11.4351 14.5 9.77821 14.5H4.22266C2.5658 14.5 1.22266 13.1569 1.22266 11.5V5.61428C1.22266 3.95743 2.56581 2.61428 4.22266 2.61428H9.77821C11.4351 2.61428 12.7782 3.95743 12.7782 5.61428Z" stroke="#111322" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </li>
                        <li className="flex-1   cursor-pointer text-center text-[#444CE7]">
                          <Popover open={openSalesFromDate} onOpenChange={setfromDateSalesOpen} >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px]"
                              >
                                {fromDateSales ? formatDate(fromDateSales) : ''}

                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={fromDateSales}
                                onSelect={handleSelectFromSales}
                                defaultMonth={fromDateSales}

                              />
                            </PopoverContent>
                          </Popover>
                        </li>
                        <li className="px-1 py-1 flex justify-center items-center text-[12px]">
                          to
                        </li>
                        <li className="flex-1  cursor-pointer text-center text-[#444CE7] ">
                          <Popover open={openSalesToDate} onOpenChange={setToDateSalesOpen} >
                            <PopoverTrigger asChild>
                              <Button
                                variant="outline"
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px]"
                              >
                                {toDateSales ? formatDate(toDateSales) : ''}

                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              <Calendar
                                mode="single"
                                selected={toDateSales}
                                onSelect={handleSelectToSales}
                                defaultMonth={toDateSales}

                              />
                            </PopoverContent>
                          </Popover>
                        </li>

                      </ul>
                    </div>
                  </div>

                  <div className="col-span-3 text-right">



                    <FormProvider {...form}>
                      <form >
                        <FormField
                          control={form.control}
                          name="type"
                          render={({ field }) => (
                            <FormItem>

                              <Select
                                onValueChange={(val) => {
                                  field.onChange(val);
                                  setSelectedPipeline(val)
                                }}
                                value={field.value}
                              >
                                <FormControl>
                                  <SelectTrigger className="w-full">
                                    <SelectValue placeholder="All" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="all">All</SelectItem>

                                  {pipelineData.length > 0 && pipelineData.map((pipeline) => (
                                    <SelectItem key={pipeline.id} value={String(pipeline.id)}>
                                      {pipeline.name}
                                    </SelectItem>
                                  ))}

                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>

                          )}
                        />
                      </form>
                    </FormProvider>


                  </div>
                </div>
              </CardHeader>
              <CardContent>


                {salesPipeline.data.length > 0 ? 
                <div style={{ width: "100%", height: 400, marginTop: 5, overflow: "auto" }}>
                  <div
                    style={{
                      display: "grid",
                      gridTemplateColumns: `repeat(${salesPipeline.data.length}, 1fr)`,
                      textAlign: "center",
                      marginBottom: "10px",
                      alignItems: "center",
                      justifyItems: "center",
                      gap: '15px',
                    }}
                  >
                    {salesPipeline.data.map((item, i) => (
                      <div
                        key={i}
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <div style={{ fontSize: "11px", fontWeight: "400", color: "#64748B" }}>
                          {item?.stage}
                        </div>
                        <div style={{ fontSize: "15px", fontWeight: "600", color: "#111322" }}>
                          ${item?.value.toLocaleString()}
                        </div>
                      </div>
                    ))}
                  </div>

                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={salesPipeline.data} barCategoryGap="0%" barGap={0}>
                      <CartesianGrid horizontal={false} stroke="#F4F3FF" />
                      <XAxis
                        dataKey="stage"
                        type="category"
                        interval={0}
                        axisLine={false}
                        tickLine={false}
                        scale="band"
                        hide
                      />
                      <YAxis hide />
                      <Bar dataKey="value" shape={<WaveBar />}>
                        {salesPipeline.data.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORSV[index % COLORSV.length]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                     : 
                    //  <p>No Sales Pipleline found.</p>
                      <EmptyCardState
                          imageSrc={showEmptyIconPipeline}
                          title="No Sales Pipleline found"
                      />
                     }

              </CardContent>
            </Card>
          </div>



          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 mb-4">
            {/* Card 1 */}
            <Card className='shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader>
                <CardTitle className='text-slate-500'>Open Tasks</CardTitle>

              </CardHeader>
              <CardContent>
                <OpenTasks />
              </CardContent>
            </Card>

            {/* Card 2 */}
            <Card className='shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader>
                <CardTitle className='text-slate-500'>Lead Source</CardTitle>

              </CardHeader>
              <CardContent>
                {leadChart.length === 0 ? (
                    <EmptyCardState
                        imageSrc={showEmptyIconLeadSource}
                        title="No data found"
                    />
                ) : (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie
                        data={leadChart}
                        dataKey="value"
                        nameKey="name"
                        cx="50%"
                        cy="50%"
                        innerRadius={60} // for donut
                        outerRadius={80}
                        paddingAngle={2}
                        label={false}
                      >
                        {leadChart.map((_, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />

                        ))}
                      </Pie>
                      <Legend
                        verticalAlign="bottom"
                        height={36}
                        iconSize={8}
                        iconType="circle"
                        formatter={(value, _) => {
                          const item = leadChart.find(d => d.name === value)
                          return (
                            <span style={{ color: '#000', fontSize: '11px' }}>
                              {value} {item?.value}%
                            </span>
                          )
                        }}
                      />

                    </PieChart>
                  </ResponsiveContainer>
                </div>
                )}
                

              </CardContent>
            </Card>

            <Card className='shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader>
                <CardTitle className='text-slate-500'>Recent Activity</CardTitle>
              </CardHeader>
              <CardContent>
                <RecentActivity />
              </CardContent>
            </Card>
          </div>
          <div>
          </div>



          <div className="grid gap-4 sm:grid-cols-12">
            <Card className="shadow-none rounded-[8px] col-span-12 px-6 border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]">
              <LeadSourceReportView columns={columns} data={leadData} onFilterChange={setFilterType} setLeadData={setLeadData} />
            </Card>
          </div>
        </Main>
      </div>
    </>
  )
}
