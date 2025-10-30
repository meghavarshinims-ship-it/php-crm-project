import React from "react"
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  AreaChart,
  Area,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const COLORS = ["#3b82f6", "#60a5fa", "#94a3b8", "#1e3a8a", "#cbd5e1"]

const dummyData = {
  payments: [
    { name: "Received", value: 1220 },
    { name: "Outstanding", value: 13220 },
  ],
  methods: [
    { name: "Bank Transfer", value: 500 },
    { name: "Cheque", value: 500 },
    { name: "Stripe", value: 22000 },
  ],
  status: [
    { name: "Paid", value: 1200 },
    { name: "Partial", value: 500 },
    { name: "Unpaid", value: 800 },
  ],
  type: [
    { name: "Employee", value: 1000 },
    { name: "Fixed", value: 700 },
    { name: "Contractor", value: 500 },
  ],
}

const tooltipStyle = {
  fontSize: "12px",
  borderRadius: "8px",
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
}

const InvoiceSummaryCharts: React.FC = () => {
  const renderAreaChart = (title: string, data: { name: string; value: number }[]) => (
    <Card className="w-full sm:w-[260px] border-0 bg-gradient-to-br from-white to-slate-50 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-center text-slate-700 tracking-tight">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-2">
        <ResponsiveContainer width="100%" height={160}>
          <AreaChart data={data}>
            <defs>
              <linearGradient id="colorBlue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.4} />
                <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.05} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v) => [`$${v}`, "Amount"]} contentStyle={tooltipStyle} />
            <Area
              type="monotone"
              dataKey="value"
              stroke="#2563eb"
              strokeWidth={2}
              fill="url(#colorBlue)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  const renderBarChart = (title: string, data: { name: string; value: number }[]) => (
    <Card className="w-full sm:w-[260px] border-0 bg-gradient-to-br from-white to-slate-50 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-center text-slate-700 tracking-tight">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-2">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data} barSize={28}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="name" tick={{ fontSize: 10 }} />
            <YAxis tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v) => [`$${v}`, "Amount"]} contentStyle={tooltipStyle} />
            <Bar dataKey="value" radius={[6, 6, 0, 0]} fill="#3b82f6" />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  const renderPieChart = (title: string, data: { name: string; value: number }[]) => (
    <Card className="w-full sm:w-[260px] border-0 bg-gradient-to-br from-white to-slate-50 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-center text-slate-700 tracking-tight">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center px-2">
        <ResponsiveContainer width="100%" height={160}>
          <PieChart>
            <Pie
              data={data}
              dataKey="value"
              nameKey="name"
              innerRadius={45}
              outerRadius={65}
              paddingAngle={4}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="white" strokeWidth={2} />
              ))}
            </Pie>
            <Tooltip formatter={(v) => [`$${v}`, "Amount"]} contentStyle={tooltipStyle} />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  // ✅ Horizontal Bar Chart for "Invoice Type"
  const renderHorizontalBarChart = (title: string, data: { name: string; value: number }[]) => (
    <Card className="w-full sm:w-[260px] border-0 bg-gradient-to-br from-white to-slate-50 shadow-none">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-semibold text-center text-slate-700 tracking-tight">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-2">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={data} layout="vertical" barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
            <XAxis type="number" tick={{ fontSize: 10 }} />
            <YAxis dataKey="name" type="category" tick={{ fontSize: 10 }} />
            <Tooltip formatter={(v) => [`$${v}`, "Amount"]} contentStyle={tooltipStyle} />
            <Bar dataKey="value" fill="#2563eb" radius={[0, 6, 6, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  )

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
      {renderAreaChart("Payments Overview", dummyData.payments)}
      {renderBarChart("Payment Methods", dummyData.methods)}
      {renderPieChart("Invoice Status", dummyData.status)}
      {renderHorizontalBarChart("Invoice Type", dummyData.type)}
    </div>
  )
}

export default InvoiceSummaryCharts
