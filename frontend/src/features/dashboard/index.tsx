import { useState, useEffect, useCallback } from "react";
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
import { MetricCardWithFilter } from './components/MetricCardWithFilter'
// import { PipelineTimelineCard } from './components/pipeline-timeline-card'
import { ColumnDef } from '@tanstack/react-table'
import { usePageTitle } from '@/hooks/usePageTitle'

import { useTranslation } from "react-i18next";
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
// import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { useForm, FormProvider } from 'react-hook-form';
import { TooltipProvider, Tooltip as ShadTooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { getLoginEmployee } from '@/api/profile'
import { useAuth } from '@/context/AuthContext'

import {
  // Form,
  FormField,
  FormItem,
  // FormLabel,
  FormMessage,
} from '@/components/ui/form'


import { getPipelines } from "@/api/Opportunity";
import { getMatrix, getRevenueTask, getLeadReports, getSalesPipeline, getFilteredMetrics, getPipelineStageSummary } from '@/api/Dashboard'
import { getWhatsAppStatus } from '@/api/whatsapp';
import { getTwilioDetails } from '@/api/twilio';
import { useConnectionStatusStore } from '@/stores/connectionStatus';
import { EmptyCardState } from "../contacts/components/EmptyCard/EmptyState";
import showEmptyIconPipeline from "@/assets/dashboard_emptypipeline.svg"
import showEmptyIconLeadSource from "@/assets/dashboard-emptyleadsource.svg"
// import { checkCanSendCustomMessage } from "@/api/contact";
import { NotificationPopup } from "@/components/notifications/notification-popup"
import { CustomCalendar } from "./components/DashboardCalendar";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { Info } from "lucide-react";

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





const WaveBar = (props: any) => {
  const { x, y, width, height, fill, index } = props;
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

  // Calculate the baseline (bottom of the chart area for this bar)
  const baseline = y + height;

  // Fixed height for the separator lines to span the full chart height (400 - 10 top margin - 10 bottom margin)
  const separatorsHeight = 390;

  return (
    <g>
      {/* Filled bar */}
      <path d={barPath} fill={fill} />

      {/* Top border only */}
      <path
        d={topCurvePath}
        fill="none"
        stroke="#FDF0F1"
        strokeWidth={6}
      />
      {/* Vertical separator line at the LEFT edge - only for the first item */}
      {index === 0 && (
        <line
          x1={x}
          y1={baseline}
          x2={x}
          y2={baseline - separatorsHeight}
          stroke="#CBD5E1"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
      )}
      {/* Vertical separator line at the RIGHT edge - full height column effect */}
      <line
        x1={x + width}
        y1={baseline}
        x2={x + width}
        y2={baseline - separatorsHeight}
        stroke="#CBD5E1"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
    </g>
  );
};

const CustomCursor = (props: any) => {
  const { x, width } = props;
  const height = 400; // Full container height
  return (
    <rect
      x={x}
      y={0}
      width={width}
      height={height}
      fill="rgba(79, 70, 229, 0.05)"
    />
  );
};

const truncate = (text: string, max = 50) =>
  text.length > max ? text.slice(0, max) + "…" : text;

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
        ${payload?.[0]?.value?.toLocaleString() ?? "0"}
      </div>
    );
  }
  return null;
};

const FUNNEL_COLORS = [
  "#4A49E4E6", // New Lead (Blue)
  "#6BBF76E6", // Contacted (Green)
  "#26B9C7E6", // Qualified (Teal)
  "#F79A27E6", // Proposal Sent (Orange)
  "#F15A29E6", // Negotiation (Red-Orange)
  "#E13D3EE6", // Contract Sent (Red)
  "#9D47AEE6", // Review (Purple)
  "#663CCDE6", // Approved (Deep Purple)
  "#315FE0E6", // Signed (Deep Blue)
  "#0C8075E6", // Win (Dark Green)
];

// STATIC_AVG_DAYS is removed in favor of real API data

const FunnelSegment = ({
  topWidth,
  bottomWidth,
  height,
  yOffset,
  fill,
  label,
  value,
  totalStages
}: {
  topWidth: number,
  bottomWidth: number,
  height: number,
  yOffset: number,
  fill: string,
  label: string,
  value: number,
  totalStages: number
}) => {
  const points = [
    `${(500 - topWidth) / 2},${yOffset}`,
    `${(500 + topWidth) / 2},${yOffset}`,
    `${(500 + bottomWidth) / 2},${yOffset + height - (totalStages > 1 ? 5 : 0)}`,
    `${(500 - bottomWidth) / 2},${yOffset + height - (totalStages > 1 ? 5 : 0)}`,
  ].join(" ");

  return (
    <g>
      <polygon points={points} fill={fill} />
      <text
        x="250"
        y={yOffset + height / 2 + 5}
        textAnchor="middle"
        fill="white"
        style={{ fontSize: "13px", fontWeight: "500", textShadow: "0px 1px 2px rgba(0,0,0,0.2)" }}
      >
        {truncate(label, 25)} <tspan style={{ fontWeight: "700", fontSize: "15px" }}>${value?.toLocaleString() ?? "0"}</tspan>
      </text>
    </g>
  );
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
  conversion_rate: number;
  this_period_contacts: number;
  this_period_converted_contacts: number;
  this_period_conversion_rate: number;
  last_period_contacts: number;
  last_period_converted_contacts: number;
  last_period_conversion_rate: number;
  this_month_converted_contacts?: number;
  this_month_conversion_rate?: number;
  last_month_converted_contacts?: number;
  last_month_conversion_rate?: number;
};

type Metrics = {
  metrics: {
    revenue_closed: RevenueClosed;
    new_leads: NewLeads;
    conversion_rate: ConversionRate;
    pipeline_status: PipelineStatus;
  }
  user: {
    name: string;
  }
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

type FunnelStage = {
  pipeline: string;
  total_leads: number;
  total_revenue: number;
};

type StageSummaryItem = {
  stage_name: string;
  total_opportunities: number;
  total_days: number;
  average_days: number;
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

  const { t, i18n } = useTranslation();
  const { company } = useAuth();

  const [leadData, setLeadData] = useState<HomeModel[]>([]);
  const [filterType, setFilterType] = useState<string>("");
  const [leadChart, setLeadChart] = useState<LeadChartItem[]>([]);

  const [pipelineData, setPipelineData] = useState<PipelineOption[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string>("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [meta, setMeta] = useState<any>(null);
  const [offset, setOffset] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);


  // Async pipeline search state
  const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
  const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);

  // Initialize search results
  useEffect(() => {
    if (pipelineData) {
      const options = pipelineData.map((p) => ({ label: truncate(p.name), value: p.id.toString() }));
      // Add "All" option if getting data from this source, but specific options are handled in render
      setPipelineSearchResults([
        { label: t('common.all'), value: "all" },
        ...options
      ]);
    }
  }, [pipelineData, t]);

  const handlePipelineSearch = useCallback(async (query: string) => {
    setIsSearchingPipelines(true);
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
      const options = res.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() }));
      setPipelineSearchResults([
        { label: t('common.all'), value: "all" },
        ...options
      ]);
    } catch (error) {
      console.error("Failed to search pipelines", error);
    } finally {
      setIsSearchingPipelines(false);
    }
  }, [i18n.language, t]);

  const [salesPipeline, setSalesPipeline] = useState<SalesPipelineData>({
    data: [],
    total: { total_leads: 0, total_revenue: "0" },
  });

  const [dashMetrics, setDashMetrix] = useState<Metrics | null>(null);

  // Individual metric states for filtered data
  const [pipelineMetric, setPipelineMetric] = useState<string | null>(null);
  const [conversionMetric, setConversionMetric] = useState<string | null>(null);
  const [revenueMetric, setRevenueMetric] = useState<string | null>(null);
  const [contactMetric, setContactMetric] = useState<string | null>(null);

  // Individual loading states for each card
  const [conversionLoading, setConversionLoading] = useState(false);
  const [contactLoading, setContactLoading] = useState(false);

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


  // Pipeline Overview Funnel State
  const [selectedFunnelPipeline, setSelectedFunnelPipeline] = useState<string>("");
  const [funnelData, setFunnelData] = useState<FunnelStage[]>([]);
  const [funnelTotal, setFunnelTotal] = useState({ total_leads: 0, total_revenue: "0" });
  const [isFunnelLoading, setIsFunnelLoading] = useState(false);
  const [funnelSearchResults, setFunnelSearchResults] = useState<{ label: string; value: string }[]>([]);
  const [isSearchingFunnelPipelines, setIsSearchingFunnelPipelines] = useState(false);
  const [stageSummary, setStageSummary] = useState<StageSummaryItem[]>([]);

  useEffect(() => {
    if (pipelineData && pipelineData.length > 0) {
      const options = pipelineData.map((p) => ({ label: truncate(p.name), value: p.id.toString() }));
      setFunnelSearchResults(options);

      // Select first pipeline by default if none selected
      if (!selectedFunnelPipeline || selectedFunnelPipeline === "all") {
        setSelectedFunnelPipeline(pipelineData[0].id.toString());
      }
    }
  }, [pipelineData, t]);

  const handleFunnelPipelineSearch = useCallback(async (query: string) => {
    setIsSearchingFunnelPipelines(true);
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
      const options = res.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() }));
      setFunnelSearchResults(options);
    } catch (error) {
      console.error("Failed to search pipelines", error);
    } finally {
      setIsSearchingFunnelPipelines(false);
    }
  }, [i18n.language, t]);




  const form = useForm<CalendarFormValues>({
    defaultValues: {
      type: 'all',
    },
  });

  const columns: ColumnDef<HomeModel>[] = [
    { accessorKey: "source", header: t("dashboard.table.source") },
    { accessorKey: "totalleads", header: t("dashboard.table.totalLeads") },
    { accessorKey: "totalValues", header: t("dashboard.table.totalValues") },
    { accessorKey: "open", header: t("dashboard.table.open") },
    { accessorKey: "won", header: t("dashboard.table.won") },
    { accessorKey: "lost", header: t("dashboard.table.lost") },
    { accessorKey: "abandoned", header: t("dashboard.table.abandoned") },
    {
      accessorKey: "win",
      header: t("dashboard.table.winPercentage"),
      cell: ({ getValue }) => (
        <span style={{ color: "#04A804" }}>{getValue<string>()}</span>
      ),
    },
  ];
  const handleFilterChange = async (val: string) => {
    setFilterType(val);
    setPage(1);
    setOffset(0);
    setCursor(null);
  };

  const handleSelectToTR = (date: Date | undefined) => {
    if (!date) return; // ignore empty clicks
    setTRToDate(date);
    setToDateTROpen(false);
  };

  const handleSelectFromTR = (date: Date | undefined) => {
    if (!date) return;

    const startYear = date.getFullYear();
    const currentYear = new Date().getFullYear();

    // Check if existing End Date is valid for this Start Date
    // logic: if existing End Date is in the SAME year as new Start Date AND >= new Start Date, keep it.
    let shouldUpdateEndDate = true;
    if (toDateTR) {
      const endYear = toDateTR.getFullYear();
      if (endYear === startYear && toDateTR >= date) {
        shouldUpdateEndDate = false;
      }
    }

    if (shouldUpdateEndDate) {
      if (startYear < currentYear) {
        setTRToDate(new Date(startYear, 11, 31));
      } else {
        setTRToDate(new Date());
      }
    }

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
      toast.error(`${message}: ${error.message}`, { duration: 3000 });
    } else {
      toast.error(`${message}: Unknown error`, { duration: 3000 });
    }
  };

  const fetchMatrix = async () => {
    try {
      const data = await getMatrix(i18n.language);
      setDashMetrix(data);
      console.log("Nizar", data)
    } catch (error) {
      handleApiError(error, "Failed to fetch matrix");
    }
  };
  const [pipelineLoading, setPipelineLoading] = useState(false);
  const [revenueLoading, setRevenueLoading] = useState(false);
  const [isLeadReportLoading, setIsLeadReportLoading] = useState(false);

  const fetchRevenueTask = async (from?: Date, to?: Date) => {
    try {
      const fromDate = from ? formatDateForApi(from) : "";
      const toDate = to ? formatDateForApi(to) : "";
      // ✅ Start loader
      setRevenueLoading(true);
      const result = await getRevenueTask(fromDate, toDate, i18n.language);
      setRevenueChart(result.total_revenue_chart);
    } catch (error) {
      handleApiError(error, "Failed to fetch revenue task");
    } finally {
      // ✅ Stop loader
      setRevenueLoading(false);
    }
  };

  const fetchSalesPipeline = async (from?: Date, to?: Date, pipeline?: string) => {
    try {
      const fromDate = from ? formatDateForApi(from) : "";
      const toDate = to ? formatDateForApi(to) : "";

      // ✅ Start loader
      setPipelineLoading(true);

      const result = await getSalesPipeline(fromDate, toDate, pipeline, i18n.language);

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
    } finally {
      // ✅ Stop loader
      setPipelineLoading(false);
    }
  };


  const fetchLeadReports = async () => {
    try {
      setIsLeadReportLoading(true);

      const res = await getLeadReports(filterType, i18n.language, page, limit);

      if (res.meta) {
        setMeta(res.meta);
      }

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

    } catch (error: any) {
      handleApiError(error, "Failed to fetch lead reports");
    } finally {
      setIsLeadReportLoading(false);
    }
  };

  // Separate function to fetch chart data (all records, not paginated)
  const fetchWonChartData = async () => {
    try {
      // Fetch all data with a high limit to get complete chart data
      const res = await getLeadReports(filterType, i18n.language, 1, 1000);

      const formatted = res.lead_source_report.map((item: any) => ({
        source: item.source || "Unknown",
        won: item.won ?? 0,
      }));

      const wonItems = formatted.filter((item: any) => Number(item.won) > 0);
      setLeadChart(
        wonItems.length > 0
          ? wonItems.map((item: any) => ({
            name: item.source,
            value: Number(item.won),
          }))
          : []
      );



    } catch (error) {
      handleApiError(error, "Failed to fetch lead report source");
    } finally {
      // ✅ Stop loader
      setIsLeadReportLoading(false);
    }
  };

  const formatMonth = (month: string) => {
    const date = new Date(`${month} 1, 2024`);
    return new Intl.DateTimeFormat(i18n.language, {
      month: "short",
    }).format(date);
  };

  const formatCompactNumber = (number: number) => {
    return new Intl.NumberFormat("en-US", {
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(number);
  };

  const getConversionMetricValue = (conversionRate?: Partial<ConversionRate> | null) => {
    return conversionRate?.this_period_conversion_rate ?? 0;
  };

  const fetchFunnelData = async (pipeline_id: string) => {
    try {
      setIsFunnelLoading(true);
      const res = await getSalesPipeline('', '', pipeline_id, i18n.language);
      setFunnelData(res.sales_pipeline?.data || []);
      setFunnelTotal(res.sales_pipeline?.total || { total_leads: 0, total_revenue: "0" });
    } catch (error) {
      handleApiError(error, "Failed to fetch funnel data");
    } finally {
      setIsFunnelLoading(false);
    }
  };

  const fetchStageSummary = async (pipeline_id: string) => {
    if (pipeline_id === 'all') {
      setStageSummary([]);
      return;
    }
    try {
      const res = await getPipelineStageSummary(pipeline_id, i18n.language);
      setStageSummary(res.stage_summary || []);
    } catch (error) {
      console.error("Failed to fetch stage summary", error);
    }
  };


  useEffect(() => {
    fetchFunnelData(selectedFunnelPipeline);
    fetchStageSummary(selectedFunnelPipeline);
  }, [selectedFunnelPipeline, i18n.language]);

  // Fetch on mount
  useEffect(() => {
    fetchMatrix();
  }, [i18n.language]);


  useEffect(() => {

    if (!fromDateSales || !toDateSales) {
      toast.error("Please select both start and end dates.", { duration: 3000 })
      return;
    }

    const start = new Date(fromDateSales);
    const end = new Date(toDateSales);

    if (start > end) {

      toast.error("Start date cannot be after end date.", { duration: 3000 })
      return;
    }

    const today = new Date();
    if (end > today) {
      toast.error("End date cannot be in the future.", { duration: 3000 })
      return;
    }

    const diffDays: number = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays < 0) {
      toast.error("Invalid date range.", { duration: 3000 })
      return;
    }

    fetchSalesPipeline(fromDateSales, toDateSales, selectedPipeline);
  }, [fromDateSales, toDateSales, selectedPipeline, i18n.language]);


  // Fetch lead reports on filter change or pagination change
  useEffect(() => {
    fetchLeadReports();
  }, [filterType, i18n.language, page, limit, offset, cursor]);

  // Fetch chart data only on filter change (not pagination)
  useEffect(() => {
    fetchWonChartData();
  }, [filterType, i18n.language]);

  // Filter functions
  useEffect(() => {
    if (!fromDateTR || !toDateTR) {
      toast.error("Please select both start and end dates.", { duration: 3000 })
      return;
    }

    const start = new Date(fromDateTR);
    const end = new Date(toDateTR);

    if (start > end) {

      toast.error("Start date cannot be after end date.", { duration: 3000 })
      return;
    }

    const today = new Date();
    if (end > today) {
      toast.error("End date cannot be in the future.", { duration: 3000 })
      return;
    }

    const diffDays: number = (end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24);

    if (diffDays < 0) {
      toast.error("Invalid date range.", { duration: 3000 })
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

        const pipes = await getPipelines({}, i18n.language);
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
  }, [i18n.language])



  const getDynamicColor = (index: number) => {
    // Golden angle (137.5 degrees) provides the best distribution of hues
    const h = (index * 137.5) % 360;
    // Vary saturation and lightness based on index to ensure high visual variety (dark, dim, light, etc.)
    const s = 65 + (index * 13) % 25; // 65-90%
    const l = 35 + (index * 17) % 45; // 35-80%
    return `hsl(${h}, ${s}%, ${l}%)`;
  };

  // const COLORS = ['#4B5AF1', '#53C68C', '#F5A524', '#F36D38']
  const COLORSV = ["#FDE9EA", "#FCE2E3", "#FAD3D6", "#F9C5C8", "#F7B6BA"];

  const [employeeName, setEmployeeName] = useState<string>("");
  const [employeeLoading, setEmployeeLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchEmployee = async () => {
      try {
        setEmployeeLoading(true);
        const employee = await getLoginEmployee();
        const fullName = `${employee?.first_name ?? ""} ${employee?.last_name ?? ""}`.trim();
        setEmployeeName(fullName);
      } catch (error) {
        console.error("Failed to fetch employee profile", error);
      } finally {
        setEmployeeLoading(false);
      }
    };

    fetchEmployee();
  }, []);
  const displayName =
    (company?.is_reseller || company?.reseller_id) ? (company?.name ?? employeeName) : employeeName;

  // Set page title
  usePageTitle(t("common.dashboard_title"))

  return (
    <>
      <div>
        <Header className="bg-white rounded-none border-b">
          <h1 className='text-1xl font-bold tracking-tight hidden sm:block'>{t("common.dashboard_title")}</h1>
          <div className='ml-auto flex items-center space-x-4'>
            <NotificationPopup />
            <ProfileDropdown />
          </div>
        </Header>
        <Main className='bg-white pl-4 pr-4'>
          <div className='mb-5 flex items-start justify-between'>
            <div className='flex flex-col'>
              <p className='text-slate-500'>{t("dashboard.welcome")}</p>
              {/* <LanguageSwitcher /> */}
              {/* <h1 className='text-2xl font-bold tracking-tight text-[#444CE7]'>{dashMetrics?.user?.name ?? ''}</h1> */}
              <h1 className='text-2xl font-bold tracking-tight text-[#444CE7]'>{employeeLoading ? "Loading..." : displayName}</h1>
            </div>

          </div>

          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-5'>
            {/* Pipeline Value Card */}
            <MetricCardWithFilter
              title={t("dashboard.pipelineValue")}
              value={`$${pipelineMetric || dashMetrics?.metrics?.pipeline_status?.this_month_revenue || '0'}`}
              loading={pipelineLoading}
              defaultValue="$0"
              bgColor="#EEFEF0"
              iconBgColor="#D3FDD6"
              showTooltip={true}
              onFilterChange={async (filter, dateRange) => {
                try {
                  setPipelineLoading(true);
                  const fromDate = dateRange?.from ? formatDateForApi(dateRange.from) : undefined;
                  const toDate = dateRange?.to ? formatDateForApi(dateRange.to) : undefined;

                  const data = await getFilteredMetrics(filter, 'pipeline', fromDate, toDate, i18n.language);
                  setPipelineMetric(data?.metrics?.pipeline_status?.this_month_revenue || data?.value || '0');
                } catch (error) {
                  handleApiError(error, "Failed to fetch pipeline metrics");
                } finally {
                  setPipelineLoading(false);
                }
              }}
              icon={
                <svg width="26" height="24" viewBox="0 0 26 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M20.3639 6.77017L16.2063 6.16603L14.347 2.39868C13.6291 0.943882 11.5524 0.943341 10.8342 2.39863L8.9749 6.16603L4.81732 6.77017C3.21191 7.0034 2.5698 8.97814 3.73185 10.111L6.74031 13.0435L6.03013 17.1842C5.75587 18.783 7.43535 20.004 8.872 19.249L12.5906 17.2939L16.3093 19.249C17.7476 20.005 19.4247 18.7794 19.151 17.1842L18.4408 13.0435L21.4494 10.111C22.611 8.97853 21.9699 7.00355 20.3639 6.77017Z" fill="#55BE5D" />
                  <path d="M6.62596 1.72774L5.62204 0.346024C5.34951 -0.0289639 4.82455 -0.112136 4.44956 0.160399C4.07453 0.432885 3.9914 0.957839 4.26389 1.33288L5.26781 2.71459C5.54049 3.08977 6.0655 3.17265 6.44029 2.90021C6.81532 2.62778 6.89845 2.10277 6.62596 1.72774Z" fill="#55BE5D" />
                  <path d="M3.29525 14.1103C3.15197 13.6695 2.67851 13.428 2.23752 13.5714L0.580222 14.1099C0.139325 14.2531 -0.101928 14.7267 0.0412991 15.1677C0.184822 15.6094 0.659262 15.8497 1.09903 15.7066L2.75637 15.168C3.19727 15.0249 3.43852 14.5513 3.29525 14.1103Z" fill="#55BE5D" />
                  <path d="M20.7333 0.160413C20.3583 -0.112122 19.8333 -0.028999 19.5608 0.346038L18.5569 1.72775C18.2843 2.10279 18.3675 2.62779 18.7426 2.90023C19.1177 3.17281 19.6426 3.08949 19.915 2.7146L20.919 1.33289C21.1915 0.957853 21.1083 0.432899 20.7333 0.160413Z" fill="#55BE5D" />
                  <path d="M24.6021 14.11L22.9448 13.5714C22.5039 13.4279 22.0303 13.6695 21.887 14.1104C21.7437 14.5513 21.985 15.0248 22.4259 15.1681L24.0833 15.7066C24.5233 15.8497 24.9975 15.6092 25.141 15.1677C25.2842 14.7268 25.043 14.2532 24.6021 14.11Z" fill="#55BE5D" />
                  <path d="M12.5913 20.6174C12.1278 20.6174 11.752 20.9933 11.752 21.4568V23.1605C11.752 23.6241 12.1278 23.9999 12.5913 23.9999C13.0549 23.9999 13.4307 23.6241 13.4307 23.1605V21.4568C13.4308 20.9933 13.055 20.6174 12.5913 20.6174Z" fill="#55BE5D" />
                </svg>
              }
            />

            {/* Conversion Rate Card */}
            <MetricCardWithFilter
              title={t("dashboard.conversionRate")}
              value={`${conversionMetric !== null
                ? conversionMetric
                : getConversionMetricValue(dashMetrics?.metrics?.conversion_rate)
                }%`} loading={conversionLoading}
              defaultValue="0%"
              bgColor="#ECF6FE"
              iconBgColor="#CCE7FD"
              onFilterChange={async (filter, dateRange) => {
                try {
                  setConversionLoading(true);
                  const fromDate = dateRange?.from ? formatDateForApi(dateRange.from) : undefined;
                  const toDate = dateRange?.to ? formatDateForApi(dateRange.to) : undefined;

                  const data = await getFilteredMetrics(filter, 'conversion', fromDate, toDate, i18n.language);
                  setConversionMetric(
                    String(getConversionMetricValue(data?.metrics?.conversion_rate))
                  );
                } catch (error) {
                  handleApiError(error, "Failed to fetch conversion metrics");
                } finally {
                  setConversionLoading(false);
                }
              }}
              icon={
                <svg width="25" height="24" viewBox="0 0 25 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M15.5742 1.22827C12.0534 1.22827 9.13431 3.73905 8.47852 7.06735C8.49388 7.06735 8.50763 7.06493 8.52299 7.06493C13.1871 7.06493 16.982 10.8598 16.982 15.5248C16.982 15.5393 16.9796 15.5539 16.9796 15.5684C20.3079 14.9126 22.8187 11.9935 22.8187 8.47274C22.8195 4.47086 19.5769 1.22827 15.5742 1.22827Z" fill="#4F8BBC" />
                  <path d="M8.52229 8.27783C4.5204 8.27783 1.27539 11.522 1.27539 15.5247C1.27539 19.5266 4.5196 22.7716 8.52229 22.7716C12.525 22.7716 15.7692 19.5274 15.7692 15.5247C15.7692 11.522 12.525 8.27783 8.52229 8.27783ZM9.24682 18.6371V18.9565C9.24682 19.3584 8.92094 19.6843 8.51906 19.6843C8.11717 19.6843 7.79129 19.3584 7.79129 18.9565V18.832C7.43954 18.8158 7.10154 18.6759 6.84924 18.4325C6.56703 18.1592 6.41178 17.7929 6.41178 17.4007C6.41178 17.0005 6.73523 16.6778 7.13631 16.6762H7.13954C7.53253 16.6762 7.85356 16.9916 7.8665 17.3821C8.07512 17.3741 9.42229 17.298 9.43604 16.7587C9.43846 16.6811 9.24844 16.4377 8.35571 16.2347C6.82741 15.887 6.08752 15.1997 6.15625 14.1889C6.19345 13.6414 6.48213 12.7972 7.79129 12.4131V12.0921C7.79129 11.6902 8.11717 11.3644 8.51906 11.3644C8.92094 11.3644 9.24682 11.6902 9.24682 12.0921V12.2191C9.60585 12.2288 9.92687 12.3662 10.1832 12.6145C10.463 12.8846 10.6231 13.2622 10.6231 13.6503C10.6231 14.0522 10.2972 14.3781 9.89534 14.3781C9.49345 14.3781 9.16757 14.0522 9.16757 13.6503C8.72606 13.6843 7.64331 13.7765 7.60854 14.2883C7.60531 14.3352 7.64251 14.5794 8.67836 14.8148C10.1727 15.1544 10.9166 15.8215 10.8916 16.7967C10.8794 17.2608 10.6684 18.2183 9.24682 18.6371Z" fill="#4F8BBC" />
                  <path d="M1.45553 6.57574V5.47763C1.45553 4.17736 2.51321 3.11968 3.81348 3.11968H4.91806L4.49757 3.54016C4.21294 3.8248 4.21294 4.28571 4.49757 4.56954C4.63989 4.71186 4.82588 4.78302 5.01186 4.78302C5.19784 4.78302 5.38383 4.71186 5.52614 4.56954L7.18949 2.9062C7.2566 2.83908 7.30997 2.75903 7.34636 2.66927C7.41995 2.49137 7.41995 2.29084 7.34636 2.11294C7.30916 2.02399 7.2566 1.94313 7.18949 1.87601L5.52695 0.213477C5.24232 -0.071159 4.78221 -0.071159 4.49838 0.213477C4.21455 0.498113 4.21375 0.959029 4.49838 1.24286L4.91887 1.66334H3.81348C1.71024 1.66334 0 3.37439 0 5.47763V6.57574C0 6.97763 0.325876 7.3035 0.727763 7.3035C1.12965 7.3035 1.45553 6.97763 1.45553 6.57574Z" fill="#4F8BBC" />
                  <path d="M23.3699 16.6948C22.968 16.6948 22.6421 17.0207 22.6421 17.4226V18.5207C22.6421 19.821 21.5845 20.8787 20.285 20.8787H19.1796L19.6001 20.4582C19.8847 20.1735 19.8847 19.7126 19.6001 19.4288C19.3155 19.145 18.8545 19.1442 18.5707 19.4288L16.9074 21.0921C16.9025 21.097 16.9017 21.1034 16.8969 21.1083C16.8362 21.1722 16.7853 21.2458 16.7505 21.3291C16.6769 21.507 16.6769 21.7083 16.7505 21.8862C16.7853 21.9695 16.8362 22.0423 16.8969 22.107C16.9017 22.1118 16.9025 22.1183 16.9074 22.1231L18.5707 23.7865C18.713 23.9288 18.899 23.9999 19.0858 23.9999C19.2726 23.9999 19.4586 23.9288 19.6009 23.7865C19.8855 23.5018 19.8855 23.0409 19.6009 22.7571L19.1804 22.3366H20.2858C22.3882 22.3366 24.0993 20.6256 24.0993 18.5223V17.4242C24.0977 17.0207 23.7718 16.6948 23.3699 16.6948Z" fill="#4F8BBC" />
                </svg>
              }
            />

            {/* Revenue Closed Card */}
            <MetricCardWithFilter
              title={t("dashboard.revenvueClosed")}
              value={`$${revenueMetric || dashMetrics?.metrics?.revenue_closed?.this_month_revenue || '0'}`}
              loading={revenueLoading}
              defaultValue="$0"
              bgColor="#FFFED9"
              iconBgColor="#EAE89A"
              showTooltip={true}
              onFilterChange={async (filter, dateRange) => {
                try {
                  setRevenueLoading(true);
                  const fromDate = dateRange?.from ? formatDateForApi(dateRange.from) : undefined;
                  const toDate = dateRange?.to ? formatDateForApi(dateRange.to) : undefined;

                  const data = await getFilteredMetrics(filter, 'revenue', fromDate, toDate, i18n.language);
                  setRevenueMetric(data?.metrics?.revenue_closed?.this_month_revenue || data?.value || '0');
                } catch (error) {
                  handleApiError(error, "Failed to fetch revenue metrics");
                } finally {
                  setRevenueLoading(false);
                }
              }}
              icon={
                <svg width="26" height="24" viewBox="0 0 26 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M4.00227 15.4863C4.69514 16.1061 5.48088 16.5976 6.32297 16.967L10.7515 14.1861C11.6677 13.608 12.8948 13.7447 13.6617 14.5158L15.1508 16.0049C17.3828 14.3593 18.7821 11.7266 18.7821 8.86956C18.7821 3.97878 14.8033 0 9.91253 0C5.02175 0 1.04297 3.97878 1.04297 8.86956C1.04297 11.3937 2.12088 13.8052 4.00227 15.4863ZM10.3091 9.65217H9.51601C8.29619 9.65217 7.30384 8.65982 7.30384 7.44C7.30384 6.3433 8.09479 5.44069 9.12992 5.25704V4.43478C9.12992 4.00278 9.48053 3.65217 9.91253 3.65217C10.3445 3.65217 10.6951 4.00278 10.6951 4.43478V5.21739H11.7386C12.1706 5.21739 12.5212 5.568 12.5212 6C12.5212 6.432 12.1706 6.78261 11.7386 6.78261H9.51601C9.15914 6.78261 8.86905 7.07269 8.86905 7.42956C8.86905 7.79687 9.15914 8.08695 9.51601 8.08695H10.3091C11.5289 8.08695 12.5212 9.0793 12.5212 10.2991C12.5212 11.3958 11.7303 12.2984 10.6951 12.4821V13.3033C10.6951 13.7353 10.3445 14.0859 9.91253 14.0859C9.48053 14.0859 9.12992 13.7353 9.12992 13.3033V12.5217H8.08645C7.65445 12.5217 7.30384 12.1711 7.30384 11.7391C7.30384 11.3071 7.65445 10.9565 8.08645 10.9565H10.3091C10.6659 10.9565 10.956 10.6664 10.956 10.3096C10.956 9.94226 10.6659 9.65217 10.3091 9.65217Z" fill="#ACA726" />
                  <path d="M23.9996 11.4783H19.8257C19.4041 11.4783 19.0222 11.7329 18.8615 12.1221C18.6998 12.5124 18.7895 12.9611 19.088 13.2595L20.4372 14.6087L16.1735 18.8724L12.7374 15.4362C12.3961 15.0929 11.8598 15.0334 11.4507 15.287L0.494229 22.0696C0.00379421 22.3732 -0.146467 23.016 0.156142 23.5054C0.353359 23.8247 0.694577 24 1.04414 24C1.23197 24 1.42084 23.9499 1.59197 23.8435L11.8452 17.496L15.4347 21.0856C15.8427 21.4936 16.5022 21.4936 16.9102 21.0856L21.9127 16.0842L23.2619 17.4334C23.4612 17.6327 23.7283 17.7391 23.9996 17.7391C24.1342 17.7391 24.2699 17.7131 24.3993 17.6598C24.7895 17.4981 25.0431 17.1172 25.0431 16.6957V12.5217C25.0431 11.9457 24.5767 11.4783 23.9996 11.4783Z" fill="#ACA726" />
                </svg>
              }
            />

            {/* New Leads Card */}
            <MetricCardWithFilter
              title={t("dashboard.newLeads")}
              value={`${contactMetric || dashMetrics?.metrics?.new_leads?.this_month_count || '0'}`}
              loading={contactLoading}
              defaultValue="0"
              bgColor="#FDF6EB"
              iconBgColor="#FBE6CA"
              onFilterChange={async (filter, dateRange) => {
                try {
                  setContactLoading(true);
                  const fromDate = dateRange?.from ? formatDateForApi(dateRange.from) : undefined;
                  const toDate = dateRange?.to ? formatDateForApi(dateRange.to) : undefined;

                  const data = await getFilteredMetrics(filter, 'contact', fromDate, toDate, i18n.language);
                  setContactMetric(data?.metrics?.new_leads?.this_month_count || data?.value || '0');
                } catch (error) {
                  handleApiError(error, "Failed to fetch contact metrics");
                } finally {
                  setContactLoading(false);
                }
              }}
              icon={
                <svg width="29" height="24" viewBox="0 0 29 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M24.2076 12.957H22.0195C22.2426 13.5676 22.3644 14.2266 22.3644 14.9134V23.1829C22.3644 23.4693 22.3146 23.7441 22.2239 23.9998H25.8412C27.1924 23.9998 28.2917 22.9005 28.2917 21.5493V17.0412C28.2918 14.7892 26.4596 12.957 24.2076 12.957Z" fill="#B48A52" />
                  <path d="M5.92736 14.9137C5.92736 14.2268 6.04921 13.5679 6.27223 12.9573H4.0842C1.83217 12.9573 0 14.7894 0 17.0415V21.5496C0 22.9008 1.09927 24.0001 2.45052 24.0001H6.06788C5.9772 23.7443 5.92736 23.4695 5.92736 23.1832V14.9137Z" fill="#B48A52" />
                  <path d="M16.6469 10.8293H11.6447C9.39272 10.8293 7.56055 12.6615 7.56055 14.9135V23.1831C7.56055 23.6341 7.92625 23.9999 8.37739 23.9999H19.9143C20.3654 23.9999 20.7311 23.6342 20.7311 23.1831V14.9135C20.7311 12.6615 18.8989 10.8293 16.6469 10.8293Z" fill="#B48A52" />
                  <path d="M14.1461 0C11.4378 0 9.23438 2.2034 9.23438 4.91181C9.23438 6.7489 10.2483 8.35334 11.7457 9.19571C12.456 9.59524 13.2748 9.82357 14.1461 9.82357C15.0175 9.82357 15.8363 9.59524 16.5465 9.19571C18.044 8.35334 19.0579 6.74884 19.0579 4.91181C19.0579 2.20345 16.8545 0 14.1461 0Z" fill="#B48A52" />
                  <path d="M5.521 4.57812C3.49548 4.57812 1.84766 6.22595 1.84766 8.25147C1.84766 10.277 3.49548 11.9248 5.521 11.9248C6.0348 11.9248 6.52406 11.8184 6.96851 11.6271C7.73694 11.2962 8.37054 10.7106 8.76261 9.97704C9.0378 9.4622 9.19435 8.87485 9.19435 8.25147C9.19435 6.226 7.54652 4.57812 5.521 4.57812Z" fill="#B48A52" />
                  <path d="M22.771 4.57812C20.7455 4.57812 19.0977 6.22595 19.0977 8.25147C19.0977 8.8749 19.2542 9.46225 19.5294 9.97704C19.9215 10.7107 20.5551 11.2963 21.3235 11.6271C21.7679 11.8184 22.2572 11.9248 22.771 11.9248C24.7965 11.9248 26.4443 10.277 26.4443 8.25147C26.4443 6.22595 24.7965 4.57812 22.771 4.57812Z" fill="#B48A52" />
                </svg>
              }
            />
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 mb-5 ">
            <Card className='py-6 gap-0  shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className="px-3 xl:px-6">
                <div className="grid grid-cols-12 w-full gap-4">

                  <div className="col-span-12 md:col-span-5">
                    <CardTitle>{t("dashboard.totalRevenue")}</CardTitle>
                    <CardDescription className="text-[18px] truncate text-gray-800">


                      <TooltipProvider>
                        <ShadTooltip>
                          <TooltipTrigger asChild>
                            <CardDescription className="text-[18px] truncate text-gray-800 w-fit xl:w-[140px] 2xl:w-fit">
                              ${revenueChart.total_revenue}
                            </CardDescription>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" align="start"> ${revenueChart.total_revenue}</TooltipContent>
                        </ShadTooltip>
                      </TooltipProvider>

                    </CardDescription>
                  </div>
                  <div className="col-span-12 md:col-span-7">
                    <div className="flex flex-col space-y-2 w-full items-end ">
                      <ul className="flex border border-[#F4F3FF]  rounded-md overflow-hidden w-[270px] md:w-[200px] text-[14px]">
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
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px] bg-white"
                              >
                                {fromDateTR ? formatDate(fromDateTR) : ''}

                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              {/* <Calendar
                                mode="single"
                                selected={fromDateTR}
                                onSelect={handleSelectFromTR}
                                defaultMonth={fromDateTR}
                                disabled={(date) =>
                                  date < new Date(2020, 0, 1) || date > new Date()
                                }
                              /> */}
                              <CustomCalendar
                                selected={fromDateTR}
                                onSelect={handleSelectFromTR}
                                disabled={(date) =>
                                  date < new Date(2020, 0, 1) || date > new Date()
                                }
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
                                className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px] bg-white"
                              >
                                {toDateTR ? formatDate(toDateTR) : ''}
                              </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                              {/* <Calendar
                                mode="single"
                                selected={toDateTR}
                                onSelect={handleSelectToTR}
                                defaultMonth={toDateTR}
                                disabled={(date) =>
                                  date < new Date(2020, 0, 1) || date > new Date()
                                }
                              /> */}
                              <CustomCalendar
                                selected={toDateTR}
                                onSelect={handleSelectToTR}
                                disabled={(date) =>
                                  date < new Date(2020, 0, 1) || date > new Date()
                                }
                              />
                            </PopoverContent>
                          </Popover>
                        </li>

                      </ul>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className='p-0 m-0 mt-5 mr-0 md:mr-3'>
                <ResponsiveContainer width="100%" height={400}>
                  {revenueLoading ? (
                    <div className="flex justify-center items-center h-[400px]">
                      <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) :
                    <LineChart data={revenueChart.data} margin={{ top: 20, right: 10, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                        dataKey="month"
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748B", fontSize: 11 }}
                        interval={0}
                        padding={{ left: 0, right: 20 }}
                        tickFormatter={formatMonth}

                      />
                      <YAxis
                        axisLine={false}
                        tickLine={false}
                        tick={{ fill: "#64748B", fontSize: 11 }}
                        tickFormatter={formatCompactNumber}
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
                        dot={true}
                        activeDot={{
                          r: 4,
                          fill: "#4F46E5",
                          stroke: "#ffffff",
                          strokeWidth: 2,
                        }}
                      />
                    </LineChart>
                  }
                </ResponsiveContainer>
              </CardContent>
            </Card>


            <Card className='py-6 gap-0  shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)]'>
              <CardHeader className="px-3 xl:px-6">
                <div className="flex flex-col md:flex-row justify-between w-full gap-1">

                  <div className="w-[135px]">
                    <CardTitle>{t("dashboard.salesPipeline")}</CardTitle>
                    <TooltipProvider>
                      <ShadTooltip>
                        <TooltipTrigger asChild>
                          <CardDescription className="text-[18px] truncate text-gray-800 w-fit xl:w-[140px] 2xl:w-fit">
                            ${salesPipeline.total.total_revenue}
                          </CardDescription>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" align="start">${salesPipeline.total.total_revenue}</TooltipContent>
                      </ShadTooltip>
                    </TooltipProvider>
                  </div>

                  <div className="flex gap-2 flex-wrap xl:flex-nowrap items-center justify-end">
                    <div className="col-span-12 md:col-span-6 text-right ml-0 sm:ml-auto xl:ml-0">
                      <div className="flex flex-col space-y-2 w-full items-end">
                        <ul className="flex border border-[#F4F3FF] rounded-md overflow-hidden w-[270px] md:w-[200px]  text-[14px] pr-2">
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
                                  className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px] bg-white"
                                >
                                  {fromDateSales ? formatDate(fromDateSales) : ''}

                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                {/* <Calendar
                                  mode="single"
                                  selected={fromDateSales}
                                  onSelect={handleSelectFromSales}
                                  defaultMonth={fromDateSales}
                                  disabled={(date) =>
                                    date < new Date(2020, 0, 1) || date > new Date()
                                  }
                                /> */}
                                <CustomCalendar
                                  selected={fromDateSales}
                                  onSelect={handleSelectFromSales}
                                  disabled={(date) =>
                                    date < new Date(2020, 0, 1) || date > new Date()
                                  }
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
                                  className="border-none shadow-none hover:bg-transparent focus:ring-0 p-0 m-0 gap-0 text-[12px] bg-white"
                                >
                                  {toDateSales ? formatDate(toDateSales) : ''}

                                </Button>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0">
                                {/* <Calendar
                                  mode="single"
                                  selected={toDateSales}
                                  onSelect={handleSelectToSales}
                                  defaultMonth={toDateSales}
                                  disabled={(date) =>
                                    date < new Date(2020, 0, 1) || date > new Date()
                                  }
                                /> */}
                                <CustomCalendar
                                  selected={toDateSales}
                                  onSelect={handleSelectToSales}
                                  disabled={(date) =>
                                    date < new Date(2020, 0, 1) || date > new Date()
                                  }
                                />
                              </PopoverContent>
                            </Popover>
                          </li>

                        </ul>
                      </div>
                    </div>

                    <div className="col-span-12 md:col-span-3 text-right ml-auto xl:ml-0">
                      <FormProvider {...form}>
                        <form >
                          <FormField
                            control={form.control}
                            name="type"
                            render={({ field }) => (
                              <FormItem>

                                <SearchableSelect
                                  value={selectedPipeline}
                                  onValueChange={(val) => {
                                    const newValue = val === '' ? 'all' : val;
                                    field.onChange(newValue);
                                    setSelectedPipeline(newValue);
                                  }}
                                  onSearch={handlePipelineSearch}
                                  searchResults={pipelineSearchResults}
                                  isLoading={isSearchingPipelines}
                                  options={[
                                    { label: t('common.all'), value: "all" },
                                    ...pipelineData.map((p: any) => ({
                                      label: truncate(p.name),
                                      value: p.id.toString(),
                                    }))
                                  ]}
                                  placeholder={t("common.all")}
                                  searchPlaceholder={t("common.search_pipeline")}
                                  className="w-[270px] sm:w-[150px] lg:w-[200px] xl:w-[130px] 2xl:w-[240px] bg-white"
                                  showTooltip={true}
                                />

                                <FormMessage />
                              </FormItem>

                            )}
                          />
                        </form>
                      </FormProvider>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-4 sm:px-6">
                {pipelineLoading ? (
                  <div className="flex justify-center items-center h-[400px]">
                    <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
                  </div>
                ) : salesPipeline.data.length > 0 ?
                  <div className="w-full overflow-x-auto pb-4">
                    <div style={{ minWidth: Math.max(100, salesPipeline.data.length * 150) + "px", height: 400, marginTop: 20 }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={salesPipeline.data} barCategoryGap="0%" barGap={0} margin={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                          <CartesianGrid horizontal={false} vertical={false} />
                          <YAxis hide domain={[0, (dataMax: number) => (dataMax === 0 ? 1 : dataMax * 1.2)]} />
                          <XAxis
                            dataKey="value"
                            orientation="top"
                            axisLine={false}
                            tickLine={false}
                            interval={0}
                            height={40}
                            tick={(props: any) => {
                              const { x, y, index } = props;
                              const item = salesPipeline.data[index];
                              return (
                                <g>
                                  <title>{item?.stage}</title>
                                  <text
                                    x={x}
                                    y={y - 8}
                                    fill="#64748B"
                                    textAnchor="middle"
                                    dominantBaseline="auto"
                                    style={{ fontSize: "11px", fontWeight: "400" }}
                                  >
                                    {truncate(item?.stage || '', 20)}
                                  </text>
                                  <text
                                    x={x}
                                    y={y + 22}
                                    fill="#111322"
                                    textAnchor="middle"
                                    dominantBaseline="auto"
                                    style={{ fontSize: "15px", fontWeight: "600" }}
                                  >
                                    ${formatCompactNumber(item?.value || 0)}
                                  </text>
                                </g>
                              );
                            }}
                          />
                          <YAxis hide />
                          <Bar dataKey="value" shape={<WaveBar />}>
                            {salesPipeline.data.map((_, index) => (
                              <Cell key={`cell-${index}`} fill={COLORSV[index % COLORSV.length]} />
                            ))}
                          </Bar>
                          <Tooltip
                            cursor={<CustomCursor />}
                            content={({ active, payload }) => {
                              if (active && payload && payload.length) {
                                return (
                                  <div className="bg-white p-2 border rounded shadow-sm text-sm">
                                    <p className="font-semibold">{payload[0].payload.stage}</p>
                                    <p className="text-[#4F46E5]">${payload[0].value?.toLocaleString()}</p>
                                  </div>
                                );
                              }
                              return null;
                            }}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  :
                  //  <p>No Sales Pipleline found.</p>
                  <EmptyCardState
                    imageSrc={showEmptyIconPipeline}
                    title={t("dashboard.noSalesPipeline")}
                  />
                }

              </CardContent>
            </Card>
          </div>



          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 px-0 sm:px-0 items-stretch">
            {/* Task Card (Equal Width) */}
            <div className="lg:col-span-1 h-[560px]">
              <OpenTasks />
            </div>

            {/* Recent Activity Card (Equal Width) */}
            <div className="lg:col-span-1 h-[560px]">
              <Card className="shadow-none border border-gray-100 rounded-2xl bg-white h-full px-4 sm:px-6 gap-0 flex flex-col">
                <CardHeader className="px-0 py-3 border-b-0 flex-shrink-0">
                  <CardTitle className="text-[#64748B] text-lg font-medium">{t("dashboard.recentActivity")}</CardTitle>
                </CardHeader>
                <CardContent className="px-0 pt-0 pb-4 flex-1 overflow-y-auto">
                  <RecentActivity />
                </CardContent>
              </Card>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Won Percentage Card (1/3 width) */}
            <Card className='shadow-none rounded-[8px] col-span-12 lg:col-span-4 border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)] max-h-[560px] flex flex-col'>
              <CardHeader className="px-4 sm:px-6 flex-shrink-0">
                <CardTitle className='text-slate-500 font-medium'>{t("dashboard.leadSource")}</CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 flex-1 overflow-hidden">
                {leadChart.length === 0 ? (
                  <EmptyCardState
                    imageSrc={showEmptyIconLeadSource}
                    title={t("dashboard.noDataFound")}
                  />
                ) : (
                  <div style={{ width: '100%', height: '100%' }} className="outline-none focus:outline-none">
                    <ResponsiveContainer className="outline-none focus:outline-none">
                      <PieChart className="outline-none focus:outline-none select-none">
                        <Pie
                          data={leadChart}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={2}
                          label={false}
                        >
                          {leadChart.map((_, index) => (
                            <Cell
                              key={`cell-${index}`}
                              fill={getDynamicColor(index)}
                              className="outline-none focus:outline-none"
                            />
                          ))}
                        </Pie>

                        <Tooltip
                          contentStyle={{
                            fontSize: '12px',
                            borderRadius: '8px',
                            border: '1px solid #eee',
                          }}
                          formatter={(value, name) => [`${value} leads`, name]}
                        />

                        <Legend
                          verticalAlign="bottom"
                          iconSize={8}
                          iconType="circle"
                          formatter={(value) => {
                            const item = leadChart.find((d) => d.name === value)
                            const truncatedName = value.length > 18 ? value.substring(0, 18) + '...' : value;
                            return (
                              <span
                                style={{ color: '#000', fontSize: '11px' }}
                                title={value}
                              >
                                {truncatedName} ({item?.value})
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


            <Card className="shadow-none rounded-[8px] col-span-12 lg:col-span-8 border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)] max-h-full md:max-h-full lg:max-h-[560px] flex flex-col overflow-hidden px-4 sm:px-6 gap-5">
              <CardHeader className="px-0 pt-0 pb-0 flex-shrink-0 flex flex-col sm:flex-row items-start sm:items-center justify-between border-none">
                <div className="w-full">
                  <CardTitle className="text-[#111322] text-[16px] font-bold">Pipeline Overview</CardTitle>
                  <TooltipProvider>
                    <ShadTooltip>
                      <TooltipTrigger asChild>
                        <CardDescription className="text-[18px] truncate text-gray-800 w-fit xl:w-[140px] 2xl:w-fit">
                          ${funnelTotal.total_revenue}
                        </CardDescription>
                      </TooltipTrigger>
                      <TooltipContent side="bottom" align="start">${funnelTotal.total_revenue}</TooltipContent>
                    </ShadTooltip>
                  </TooltipProvider>
                </div>
                <div className="flex flex-col space-y-1">
                  <span className="text-[12px] font-medium text-gray-500">Pipeline</span>
                  <SearchableSelect
                    value={selectedFunnelPipeline}
                    onValueChange={(val) => {
                      setSelectedFunnelPipeline(val || "all");
                    }}
                    onSearch={handleFunnelPipelineSearch}
                    searchResults={funnelSearchResults}
                    isLoading={isSearchingFunnelPipelines}
                    options={funnelSearchResults}
                    placeholder={funnelSearchResults[0]?.label || t("common.all")}
                    searchPlaceholder={t("common.search_pipeline")}
                    className="w-[250px] sm:w-[240px] bg-white h-10"
                    showTooltip={true}
                  />
                </div>
              </CardHeader>
              <CardContent className="px-0 flex-1 flex flex-col lg:flex-row pb-2 gap-6 overflow-hidden">
                <div className="flex-1 sm:flex-[0.65] md:flex-1 lg:flex-[0.65] flex flex-col items-center justify-center relative min-h-[410px] max-h-[410px] md:min-h-[510px] md:max-h-[510px] lg:min-h-full lg:max-h-full">
                  {isFunnelLoading ? (
                    <div className="flex justify-center items-center">
                      <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
                    </div>
                  ) : funnelData.length > 0 ? (
                    <>
                      <svg viewBox="0 0 500 450" className="w-full h-full">
                        {funnelData.slice(0, 15).map((stage, index) => {
                          const totalStages = Math.min(funnelData.length, 15);
                          const segmentHeight = 400 / totalStages;
                          const topWidth = 500 - (250 * index) / totalStages;
                          const bottomWidth = 500 - (250 * (index + 1)) / totalStages;
                          return (
                            <FunnelSegment
                              key={index}
                              topWidth={topWidth}
                              bottomWidth={bottomWidth}
                              height={segmentHeight}
                              yOffset={index * segmentHeight}
                              fill={FUNNEL_COLORS[index % FUNNEL_COLORS.length]}
                              label={stage.pipeline}
                              value={stage.total_revenue}
                              totalStages={totalStages}
                            />
                          );
                        })}
                      </svg>
                      {funnelData.length > 15 && (
                        <div className="absolute bottom-0 left-0 flex items-center gap-1.5 text-gray-500 bg-white/80 p-1 rounded-md">
                          <Info className="w-5 h-5" />
                          <span className="text-[13px]">Only the first 15 items appear</span>
                        </div>
                      )}
                    </>
                  ) : (
                    <EmptyCardState
                      imageSrc={showEmptyIconPipeline}
                      title={t("dashboard.noDataFound")}
                    />
                  )}
                </div>

                <div className="flex-1 sm:flex-[0.35] md:flex-1 lg:flex-[0.35] flex flex-col pt-4 overflow-y-auto pr-2 custom-scrollbar">
                  <h3 className="text-[#111322] text-[12px] sm:text-sm font-bold mb-4">Avg. Length of Sales Stages</h3>
                  <div className="space-y-4 min-h-[200px]">
                    {(stageSummary.length > 0 ? stageSummary : funnelData).map((item: any, index) => {
                      const label = item.stage_name || item.pipeline || "";
                      const avgDays = "average_days" in item
                        ? `${item.average_days} days on average`
                        : "";

                      if (!label) return null;

                      return (
                        <div key={index} className="flex items-start gap-3">
                          <div className="w-[3px] h-10 rounded-full" style={{ backgroundColor: FUNNEL_COLORS[index % FUNNEL_COLORS.length] }} />
                          <div className="flex flex-col">
                            <span className="text-[#111322] font-semibold text-sm">{label}</span>
                            {avgDays && <span className="text-gray-500 text-[12px]">{avgDays}</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Lead Source Report Card (2/3 width) */}
            <Card className="shadow-none rounded-[8px] col-span-12 lg:col-span-12 border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)] max-h-[560px] flex flex-col overflow-hidden px-4 sm:px-6">
              <LeadSourceReportView
                columns={columns}
                data={leadData}
                onFilterChange={handleFilterChange}
                setLeadData={setLeadData}
                loading={isLeadReportLoading}
                meta={meta}
                offset={offset}
                setOffset={setOffset}
                cursor={cursor}
                setCursor={setCursor}
                limit={limit}
                setLimit={setLimit}
              />
            </Card>
          </div>

          {/* <PipelineTimelineCard /> */}
        </Main>
      </div>
    </>
  )
}
