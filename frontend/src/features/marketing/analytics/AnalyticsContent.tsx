import { Tabs, TabsContent } from "@/components/ui/tabs";
import AnalyticsHeader from "./components/AnalyticsHeader";
import MetricsGrid from "./components/MetricsGrid";
import DailyEmailChart from "./components/DailyEmailChart";
import DailyMetricsChart from "./components/DailyMetricsChart";
import { useMarketingAnalytics } from "./hooks/useMarketingAnalytics";
import StepsVariationsTable from "./components/StepsVariationsTable";

export default function AnalyticsContent() {
    const { metrics, emailChart, dailyMetrics, loading } =
        useMarketingAnalytics();

    if (loading) return <div className="p-6">Loading analytics...</div>;

    return (
        <div className="px-5 pt-1">
            <Tabs defaultValue="analytics">
                {/* TAB BUTTONS */}
                <AnalyticsHeader />

                {/* ANALYTICS TAB */}
                <TabsContent value="analytics">
                    <MetricsGrid data={metrics} />

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                        <DailyEmailChart data={emailChart} />
                        <DailyMetricsChart data={dailyMetrics} />
                    </div>
                </TabsContent>

                {/* STEPS & VARIATIONS TAB */}
                <TabsContent value="steps">
                    <StepsVariationsTable />
                </TabsContent>
            </Tabs>
        </div>
    );
}
