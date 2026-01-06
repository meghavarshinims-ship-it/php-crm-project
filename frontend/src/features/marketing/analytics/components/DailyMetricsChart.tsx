import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    CartesianGrid,
    Legend,
} from "recharts";

export default function DailyMetricsChart({ data }: { data: any[] }) {
    return (
        <div className="border rounded-xl p-4 bg-white">
            {/* Header */}
            <div className="flex justify-between mb-4">
                <h3 className="font-medium">Daily Metrics</h3>

                <div className="flex gap-2">
                    <button className="px-3 py-1 text-xs rounded bg-blue-600 text-white">
                        Show Count
                    </button>
                    <button className="px-3 py-1 text-xs text-gray-500">
                        Show %
                    </button>
                </div>
            </div>

            <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data}>
                    {/* Grid */}
                    <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#e5e7eb"
                    />

                    {/* Axes */}
                    <XAxis
                        dataKey="date"
                        tick={{ fontSize: 12, fill: "#6b7280" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fontSize: 12, fill: "#6b7280" }}
                        axisLine={false}
                        tickLine={false}
                    />

                    <Tooltip />

                    {/* Legend */}
                    <Legend
                        verticalAlign="bottom"
                        iconType="circle"
                        formatter={(value) => (
                            <span className="text-xs text-gray-600">{value}</span>
                        )}
                    />

                    {/* Lines */}
                    <Line
                        type="monotone"
                        dataKey="replyWithOOO"
                        name="Reply Count (with OOO)"
                        stroke="#2563eb"
                        strokeWidth={2}
                        dot={{ r: 4, fill: "#2563eb" }}
                        activeDot={{ r: 6 }}
                    />

                    <Line
                        type="monotone"
                        dataKey="reply"
                        name="Reply Count"
                        stroke="#4b5563"
                        strokeWidth={2}
                        dot={{ r: 4, fill: "#4b5563" }}
                        activeDot={{ r: 6 }}
                    />

                    <Line
                        type="monotone"
                        dataKey="positive"
                        name="Positive Reply Count"
                        stroke="#d1d5db"
                        strokeWidth={2}
                        dot={{ r: 4, fill: "#d1d5db" }}
                        activeDot={{ r: 6 }}
                    />

                    <Line
                        type="monotone"
                        dataKey="bounce"
                        name="Bounce Count"
                        stroke="#9ca3af"
                        strokeWidth={2}
                        dot={{ r: 4, fill: "#9ca3af" }}
                        activeDot={{ r: 6 }}
                    />
                </LineChart>
            </ResponsiveContainer>
        </div>
    );
}
