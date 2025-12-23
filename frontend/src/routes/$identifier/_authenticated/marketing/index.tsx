import { createFileRoute } from "@tanstack/react-router";
import AnalyticsPage from "@/features/marketing/analytics/AnalyticsPage";

export const Route = createFileRoute(
    "/$identifier/_authenticated/marketing/"
)({
    component: RouteComponent,
});

function RouteComponent() {
    return (
        <AnalyticsPage />
    );
}
