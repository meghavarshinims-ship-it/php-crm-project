import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    ResponsiveContainer,
    Legend,
    CartesianGrid,
} from "recharts";

interface DailyEmailData {
    date: string;
    newLeads: number;
    followUps: number;
}

export default function DailyEmailChart({
    data,
}: {
    data: DailyEmailData[];
}) {
    return (
        <div className="border rounded-xl p-4 bg-white">
            <h3 className="font-medium mb-4">Daily Email Sent</h3>

            {/* Horizontal scroll if dates are many */}
            <div className="overflow-x-auto">
                <div className="min-w-[900px]">
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={data} barSize={18}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} />
                            <XAxis
                                dataKey="date"
                                tick={{ fontSize: 12 }}
                                interval={0} // 👈 show all dates
                            />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip />

                            {/* ✅ LEGEND (ONLY 2 ITEMS) */}
                            <Legend
                                verticalAlign="bottom"
                                iconType="circle"
                                formatter={(value) => (
                                    <span className="text-sm text-gray-600">{value}</span>
                                )}
                            />

                            {/* STACKED BARS */}
                            <Bar
                                dataKey="newLeads"
                                stackId="a"
                                fill="#2563eb"
                                name="New Leads"
                                radius={[0, 0, 12, 12]}
                            />
                            <Bar
                                dataKey="followUps"
                                stackId="a"
                                fill="#d1d5db"
                                name="Follow Ups"
                                radius={[12, 12, 0, 0]}
                            />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
}
