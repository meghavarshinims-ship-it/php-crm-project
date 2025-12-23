import MetricCard from "./MetricCard";

interface Metric {
    title: string;
    value: number | string;
    change: string;
    positive: boolean;
}

export default function MetricsGrid({ data }: { data: Metric[] }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 mb-4">
            {data.map((item, index) => (
                <MetricCard key={index} {...item} />
            ))}
        </div>
    );
}
