import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { toast } from 'sonner'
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


  const handleSelectFromTR = (date: Date | undefined) => {
    setTRFromDate(date);
    setfromDateTROpen(false);
  };

  const handleSelectToTR = (date: Date | undefined) => {
    setTRToDate(date);
    setToDateTROpen(false);
  };

  const handleSelectFromSales = (date: Date | undefined) => {
    setSalesFromDate(date);
    setfromDateSalesOpen(false);
  };

  const handleSelectToSales = (date: Date | undefined) => {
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

  const fetchSalesPipeline = async (from?: Date, to?: Date, pipeline?:string) => {
    try {
      const fromDate = from ? formatDateForApi(from) : "";
      const toDate = to ? formatDateForApi(to) : "";

      const result = await getSalesPipeline(fromDate, toDate,pipeline);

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

      setLeadChart(
        formatted.map((item:any) => ({
          name: item.source,
          value: parseFloat(item.win.replace("%", "")) || 0,
        }))
      );
    } catch (error) {
      handleApiError(error, "Failed to fetch lead report source");
    }
  };

  // Fetch on mount
  useEffect(() => {
    fetchMatrix();
    fetchRevenueTask(fromDateTR, toDateTR);
  }, []);

    useEffect(() => {
    fetchSalesPipeline(fromDateSales, toDateSales,selectedPipeline);
  }, [fromDateSales, toDateSales,selectedPipeline]);


  // Fetch lead reports on filter change
  useEffect(() => {
    fetchLeadReports();
  }, [filterType]);

  // Filter functions
  const TotalRevenueFilter = async () => {
    if (fromDateTR && toDateTR) {
      await fetchRevenueTask(fromDateTR, toDateTR);
    }
  };


  /*
  const SalesPipelineFilter = async () => {
    if (fromDateSales && toDateSales) {
      await fetchSalesPipeline(fromDateSales, toDateSales);
    }
  };*/


    useEffect( () => {
  
      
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
      
  
    },[])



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
          <div className='flex items-center w-10 h-10 rounded-full'>
            <svg width="18" height="20" viewBox="0 0 18 20" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M1.10557 14.5624L0.275584 14.0047L0.275584 14.0047L1.10557 14.5624ZM2.26855 10.835L1.26855 10.8242V10.835H2.26855ZM2.29296 8.5814L3.29296 8.59223V8.5814H2.29296ZM16.9006 14.5805L17.7412 14.0388L17.7412 14.0388L16.9006 14.5805ZM15.7814 10.835L14.7814 10.8236V10.835H15.7814ZM15.8058 8.69307L16.8058 8.70447V8.69307H15.8058ZM6.33333 18C5.78105 18 5.33333 18.4477 5.33333 19C5.33333 19.5523 5.78105 20 6.33333 20V19V18ZM11.6667 20C12.219 20 12.6667 19.5523 12.6667 19C12.6667 18.4477 12.219 18 11.6667 18V19V20ZM1.10557 14.5624L1.93556 15.1202C2.60782 14.1199 3.26855 12.6372 3.26855 10.835H2.26855H1.26855C1.26855 12.1434 0.786904 13.2438 0.275584 14.0047L1.10557 14.5624ZM2.26855 10.835L3.26849 10.8459L3.2929 8.59223L2.29296 8.5814L1.29302 8.57057L1.26861 10.8242L2.26855 10.835ZM16.9006 14.5805L17.7412 14.0388C17.2508 13.2779 16.7814 12.1648 16.7814 10.835H15.7814H14.7814C14.7814 12.6372 15.415 14.1213 16.0601 15.1222L16.9006 14.5805ZM15.7814 10.835L16.7814 10.8464L16.8058 8.70447L15.8058 8.69307L14.8059 8.68168L14.7815 10.8236L15.7814 10.835ZM15.8058 8.69307H16.8058C16.8058 4.01072 13.4227 0 9 0V1V2C12.0948 2 14.8058 4.8779 14.8058 8.69307H15.8058ZM16.4933 15.625V16.625C17.2957 16.625 17.7284 16.0028 17.8809 15.5978C18.042 15.1701 18.0779 14.5612 17.7412 14.0388L16.9006 14.5805L16.0601 15.1222C16.0102 15.0448 16.0016 14.9807 16.0003 14.9546C15.9989 14.9285 16.0027 14.9102 16.0092 14.893C16.0147 14.8785 16.0364 14.8268 16.1034 14.7673C16.1782 14.7009 16.314 14.625 16.4933 14.625V15.625ZM2.29296 8.5814H3.29296C3.29296 4.8279 5.95974 2 9 2V1V0C4.63187 0 1.29296 3.96072 1.29296 8.5814H2.29296ZM1.50763 15.625V14.625C1.69077 14.625 1.82791 14.7038 1.90175 14.7706C1.96767 14.8302 1.98774 14.8808 1.99217 14.8929C1.99767 14.908 2.00119 14.9244 1.99964 14.9498C1.9981 14.9749 1.98888 15.0409 1.93556 15.1202L1.10557 14.5624L0.275584 14.0047C-0.077099 14.5295 -0.043574 15.1489 0.11355 15.5791C0.261638 15.9845 0.692398 16.625 1.50763 16.625V15.625ZM16.4933 15.625V14.625H1.50763V15.625V16.625H16.4933V15.625ZM6.33333 19V20H11.6667V19V18H6.33333V19Z" fill="#111322" />
            </svg>
          </div>
        </div>

        <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-5'>
          <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
              <CardTitle className='text-sm font-medium text-slate-500'>
                Revenue Closed
              </CardTitle>

              <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">
                <svg width="25" height="24" viewBox="0 0 25 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M24.5 9C24.3705 9.7261 24.0819 10.4146 23.655 11.016L14.872 22.836C14.5935 23.1958 14.2369 23.4875 13.8291 23.6891C13.4213 23.8907 12.973 23.9969 12.5181 23.9997C12.0631 24.0025 11.6135 23.9018 11.2033 23.7052C10.793 23.5086 10.4329 23.2213 10.15 22.865L1.324 10.8C0.94908 10.2567 0.684413 9.64519 0.545 9H6.813L11.566 21.359C11.6383 21.5481 11.7663 21.7108 11.9331 21.8255C12.0999 21.9403 12.2976 22.0017 12.5 22.0017C12.7024 22.0017 12.9001 21.9403 13.0669 21.8255C13.2337 21.7108 13.3617 21.5481 13.434 21.359L18.187 9H24.5ZM18.2 7H24.457C24.3049 6.32341 24.013 5.68611 23.6 5.129L21.042 1.675C20.6716 1.15726 20.1831 0.735251 19.617 0.443959C19.051 0.152667 18.4236 0.000476636 17.787 1.93358e-06H15.587L18.2 7ZM11.608 1.93358e-06L8.949 7H16.061L13.455 1.93358e-06H11.608ZM6.81 7L9.468 1.93358e-06H7.146C6.51478 -0.000619432 5.89242 0.148527 5.33005 0.435189C4.76768 0.72185 4.28135 1.13785 3.911 1.649L1.438 4.891C0.964805 5.51103 0.643545 6.23336 0.5 7H6.81ZM16.044 9H8.956L12.5 18.214L16.044 9Z" fill="#444CE7" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className='text-2xl pb-3'>${metrics?.revenue_closed?.this_month_revenue}</div>
              <p className={`text-xs ${metrics?.revenue_closed?.trend === 'increase' ? 'text-green-500' :
                  metrics?.revenue_closed?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                }`}>


                {metrics?.revenue_closed?.trend === 'increase' && `+${metrics?.revenue_closed?.percentage_change}% vs previous month`}
                {metrics?.revenue_closed?.trend === 'decrease' && `-${metrics?.revenue_closed?.percentage_change}% vs previous month`}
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

                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3 4C4.105 4 5 3.105 5 2C5 0.895 4.105 0 3 0C1.895 0 1 0.895 1 2C1 3.105 1.895 4 3 4ZM10 4C11.105 4 12 3.105 12 2C12 0.895 11.105 0 10 0C8.895 0 8 0.895 8 2C8 3.105 8.895 4 10 4ZM17 4C18.105 4 19 3.105 19 2C19 0.895 18.105 0 17 0C15.895 0 15 0.895 15 2C15 3.105 15.895 4 17 4ZM20 8.155C20 6.569 18.837 5.143 17.257 5.011C15.842 4.893 14.624 5.762 14.184 7H12.817C12.404 5.837 11.305 5 10.001 5C8.697 5 7.598 5.837 7.185 7H5.818C5.378 5.762 4.16 4.893 2.745 5.011C1.163 5.143 0 6.569 0 8.155V9.058C0 10.273 0.552 11.423 1.501 12.182L7 16.58V20.646C7 21.522 7.495 22.322 8.278 22.714L10.481 23.815C10.729 23.939 10.995 24.001 11.26 24.001C11.577 24.001 11.893 23.913 12.175 23.738C12.692 23.419 13 22.865 13 22.258V16.58L14.625 15.281C15.057 14.935 15.126 14.306 14.781 13.875C14.436 13.445 13.806 13.373 13.376 13.719L11.376 15.319C11.139 15.509 11.001 15.796 11.001 16.1V21.839L9.173 20.925C9.067 20.872 9.001 20.764 9.001 20.646V16.099C9.001 15.795 8.863 15.508 8.626 15.318L2.752 10.619C2.275 10.238 2.002 9.669 2.002 9.058V8.999H19.157C19.624 8.999 20.002 8.621 20.002 8.154L20 8.155ZM21.685 16.267L18.644 15.761C18.271 15.699 18 15.379 18 15C18 14.448 18.449 14 19 14H21.268C21.624 14 21.956 14.191 22.135 14.501C22.412 14.98 23.025 15.145 23.501 14.865C23.98 14.589 24.143 13.977 23.866 13.499C23.331 12.574 22.335 12 21.268 12H21V11C21 10.448 20.552 10 20 10C19.448 10 19 10.448 19 11V12C17.346 12 16 13.346 16 15C16 16.359 16.974 17.51 18.315 17.733L21.356 18.239C21.729 18.301 22 18.621 22 19C22 19.552 21.551 20 21 20H18.732C18.376 20 18.044 19.809 17.865 19.499C17.588 19.021 16.975 18.856 16.499 19.135C16.02 19.411 15.857 20.023 16.134 20.501C16.669 21.426 17.665 22 18.732 22H19V23C19 23.552 19.448 24 20 24C20.552 24 21 23.552 21 23V22C22.654 22 24 20.654 24 19C24 17.641 23.026 16.49 21.685 16.267Z" fill="#444CE7" />
                </svg>
              </div>

            </CardHeader>
            <CardContent>
              <div className='text-2xl pb-3'>{metrics?.new_leads?.this_month_count}</div>
              <p className={`text-xs ${metrics?.new_leads?.status === 'increase' ? 'text-green-500' :
                  metrics?.new_leads?.status === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                }`}>

                {metrics?.new_leads?.status === 'increase' && `+${metrics?.new_leads?.percentage_change}% vs previous month`}
                {metrics?.new_leads?.status === 'decrease' && `-${metrics?.new_leads?.percentage_change}% vs previous month`}
                {metrics?.new_leads?.status === 'no change' && `0% no change vs previous month`}

              </p>
            </CardContent>
          </Card>


          <Card className='py-2 gap-0 h-[109px] shadow-none rounded-[8px] relative border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
            <CardHeader className='flex flex-row items-center justify-between space-y-0 pb-1'>
              <CardTitle className='text-sm font-medium text-slate-500'>Pipeline Value</CardTitle>
              <div className="absolute top-2 right-2 flex items-center justify-center w-10 h-10 rounded-full bg-indigo-50">

                <svg width="25" height="24" viewBox="0 0 25 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M16.4996 17.751C16.4996 19.35 15.4476 20.708 13.9996 21.169V21.838C13.9996 22.667 13.3276 23.338 12.4996 23.338C11.6716 23.338 10.9996 22.667 10.9996 21.838V21.26C10.0436 21.054 9.20055 20.453 8.70055 19.59C8.28655 18.873 8.53155 17.955 9.24855 17.541C9.96455 17.126 10.8826 17.371 11.2986 18.088C11.3896 18.245 11.5516 18.338 11.7326 18.338H12.9136C13.2366 18.338 13.5006 18.075 13.5006 17.751C13.5006 17.509 13.3556 17.295 13.1316 17.206L10.7556 16.256C9.38555 15.708 8.50056 14.401 8.50056 12.925C8.50056 11.326 9.55256 9.968 11.0006 9.507V8.838C11.0006 8.009 11.6726 7.338 12.5006 7.338C13.3286 7.338 14.0006 8.009 14.0006 8.838V9.417C14.9556 9.623 15.7996 10.224 16.2996 11.087C16.7136 11.804 16.4686 12.722 15.7516 13.136C15.0356 13.551 14.1166 13.306 13.7016 12.589C13.6106 12.432 13.4486 12.338 13.2676 12.338H12.0866C11.7636 12.338 11.4996 12.601 11.4996 12.925C11.4996 13.167 11.6446 13.381 11.8686 13.47L14.2446 14.42C15.6146 14.968 16.4996 16.275 16.4996 17.751ZM4.59355 5.246C4.26555 4.918 3.73355 4.918 3.40555 5.246L0.747555 7.904C0.218555 8.433 0.593555 9.338 1.34155 9.338H2.49955V21.838C2.49955 22.667 3.17155 23.338 3.99955 23.338C4.82755 23.338 5.49955 22.667 5.49955 21.838V9.338H6.65755C7.40655 9.338 7.78055 8.433 7.25155 7.904L4.59355 5.246ZM9.80755 4.338H10.9926L10.9996 4.858C11.0106 5.679 11.6806 6.338 12.4996 6.338H12.5196C13.3486 6.327 14.0106 5.647 13.9996 4.818L13.9936 4.338H15.1246C15.8736 4.338 16.2476 3.433 15.7186 2.904L13.0606 0.246C12.7326 -0.082 12.2006 -0.082 11.8726 0.246L9.21455 2.904C8.68555 3.433 9.06055 4.338 9.80855 4.338H9.80755ZM24.2516 10.904L21.5936 8.246C21.2656 7.918 20.7336 7.918 20.4056 8.246L17.7476 10.904C17.2186 11.433 17.5936 12.338 18.3416 12.338H19.4996V21.838C19.4996 22.667 20.1716 23.338 20.9996 23.338C21.8276 23.338 22.4996 22.667 22.4996 21.838V12.338H23.6576C24.4066 12.338 24.7806 11.433 24.2516 10.904Z" fill="#444CE7" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className='text-2xl pb-3'>${metrics?.pipeline_status?.this_month_revenue}</div>
              <p className={`text-xs ${metrics?.pipeline_status?.trend === 'increase' ? 'text-green-500' :
                  metrics?.pipeline_status?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                }`}>
                
                 {metrics?.pipeline_status?.trend === 'increase' && `+${metrics?.pipeline_status?.percentage_change}% vs previous month`}
                {metrics?.pipeline_status?.trend === 'decrease' && `-${metrics?.pipeline_status?.percentage_change}% vs previous month`}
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
              <div className='text-2xl pb-3'>{metrics?.conversion_rate?.this_month_conversion_rate}%</div>
              <p className={`text-xs ${metrics?.conversion_rate?.trend === 'increase' ? 'text-green-500' :
                  metrics?.conversion_rate?.trend === 'decrease' ? 'text-red-500' :
                    'text-gray-500'
                }`}>
                {metrics?.conversion_rate?.trend === 'increase' && `+${metrics?.conversion_rate?.percentage_change}% vs previous month`}
                {metrics?.conversion_rate?.trend === 'decrease' && `-${metrics?.conversion_rate?.percentage_change}% vs previous month`}
                {metrics?.conversion_rate?.trend === 'no change' && `0% no change vs previous month`}
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-5 ">
          <Card className='py-6 gap-0  shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
            <CardHeader>
              <div className="grid grid-cols-12 w-full gap-4">

                <div className="col-span-4">
                  <CardTitle>Total Revenue</CardTitle>
                  <CardDescription className="text-[30px] text-gray-800">
                    ${revenueChart.total_revenue}
                  </CardDescription>
                </div>
                <div className="col-span-8 text-right">
                  <div className="flex flex-col space-y-2 w-full">
                    <ul className="flex border border-[#F4F3FF] rounded-lg overflow-hidden w-full text-[14px]">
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
                              className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0"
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
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </li>
                      <li className="px-2 py-2 flex justify-center items-center">
                        <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M1 1L6 6L1 11" stroke="#111322" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </li>
                      <li className="flex-1  cursor-pointer text-center text-[#444CE7]">
                        <Popover open={openTRToDate} onOpenChange={setToDateTROpen} >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0"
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
                              initialFocus
                            />
                          </PopoverContent>
                        </Popover>
                      </li>
                      <li className="flex-1 px-4 py-2  cursor-pointer text-center text-[#64748B]" onClick={TotalRevenueFilter}>
                        Choose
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
              <div className="grid grid-cols-12 w-full gap-4">

                <div className="col-span-4">
                  <CardTitle>Sales Pipeline</CardTitle>
                  <CardDescription className="text-[30px] text-gray-800">
                    ${salesPipeline.total.total_revenue}
                  </CardDescription>
                </div>

    
                <div className="col-span-8 text-right pr-1">
                  <div className="flex flex-col space-y-2 w-full">
                    <ul className="flex border border-[#F4F3FF] rounded-lg overflow-hidden w-full text-[14px]">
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
                              className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0"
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
                      <li className="px-2 py-2 flex justify-center items-center">
                        <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M1 1L6 6L1 11" stroke="#111322" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </li>
                      <li className="flex-1  cursor-pointer text-center text-[#444CE7]">
                        <Popover open={openSalesToDate} onOpenChange={setToDateSalesOpen} >
                          <PopoverTrigger asChild>
                            <Button
                              variant="outline"
                              className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0"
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
                      <li className="px-2 py-2 flex justify-center items-center">
                        <svg width="7" height="12" viewBox="0 0 7 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                          <path d="M1 1L6 6L1 11" stroke="#111322" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </li>
                      <li className="flex-1   cursor-pointer text-center text-[#64748B]">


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
                                                <SelectTrigger style={{ width: '100px' }}>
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


                        
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>



              <div style={{ width: "100%", height: 400, marginTop: 5 }}>
                {/* Top row: Title + Value */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: `repeat(${salesPipeline.data.length}, 1fr)`,
                    textAlign: "center",
                    marginBottom: "10px",
                    alignItems: "center",
                    justifyItems: "center",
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
                      <div style={{ fontSize: "20px", fontWeight: "600", color: "#111322" }}>
                        ${item?.value.toLocaleString()}
                      </div>
                    </div>
                  ))}
                </div>

                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={salesPipeline.data} barCategoryGap="0%" barGap={0}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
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
            <LeadSourceReportView columns={columns} data={leadData} onFilterChange={setFilterType} />
          </Card>
        </div>
      </Main>
      </div>
    </>
  )
}
