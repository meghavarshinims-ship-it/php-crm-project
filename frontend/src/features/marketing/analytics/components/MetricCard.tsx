interface Props {
    title: string;
    value: string | number;
    change: string;
    positive?: boolean;
    icon?: string; // dummy img
}

export default function MetricCard({
    title,
    value,
    change,
    positive = true,
    icon,
}: Props) {
    return (
        <div className="border rounded-xl p-4 bg-white flex flex-col gap-3">
            <div className="flex justify-between items-end gap-2">
                <img
                    src={icon || "https://via.placeholder.com/32"}
                    alt="icon"
                    className="w-8 h-8"
                />

                <span
                    className={`text-xs px-2 py-1 rounded-md ${positive
                        ? "bg-green-100 text-green-600"
                        : "bg-red-100 text-red-600"
                        }`}
                >
                    {change}
                </span>
            </div>
            <div className="space-y-2">
                <p className="text-sm text-[#64748B] mb-1">{title}</p>
                <p className="text-2xl font-semibold mb-0">{value}</p>
            </div>
        </div>
    );
}
