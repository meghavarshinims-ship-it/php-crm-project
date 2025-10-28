import React from "react"
import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
} from "recharts"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

const COLORS = ["#ef4444", "#1e293b", "#facc15", "#22c55e"]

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
  ],
}

const InvoiceSummaryCharts: React.FC = () => {
  const renderLegend = (data: { name: string; value: number }[]) => (
    <div className="mt-3 text-xs space-y-1">
      {data.map((item, index) => (
        <div key={item.name} className="flex items-center gap-2">
          <span
            className="inline-block w-3 h-3 rounded-full"
            style={{ backgroundColor: COLORS[index % COLORS.length] }}
          ></span>
          <span>
            ${item.value}{" "}
            <span className="font-medium text-gray-700">{item.name}</span>
          </span>
        </div>
      ))}
    </div>
  )

  const renderPieChart = (title: string, data: { name: string; value: number }[]) => (
    <Card className="w-full sm:w-[200px] md:w-[220px] shadow-none border-0">
      <CardHeader className="pb-1">
        <CardTitle className="text-sm font-medium text-center">{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center justify-center">
        <ResponsiveContainer width="100%" height={160}>
          <PieChart>
            <Pie
              data={data}
              innerRadius={45}
              outerRadius={65}
              dataKey="value"
              nameKey="name"
              paddingAngle={3}
            >
              {data.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip
              formatter={(value) => [`$${value}`, "Amount"]}
              contentStyle={{
                fontSize: "12px",
                borderRadius: "8px",
              }}
            />
          </PieChart>
        </ResponsiveContainer>
        {renderLegend(data)}
      </CardContent>
    </Card>
  )

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {renderPieChart("Payments", dummyData.payments)}
      {renderPieChart("Methods", dummyData.methods)}
      {renderPieChart("Status", dummyData.status)}
      {renderPieChart("Type", dummyData.type)}
    </div>
  )
}

export default InvoiceSummaryCharts
