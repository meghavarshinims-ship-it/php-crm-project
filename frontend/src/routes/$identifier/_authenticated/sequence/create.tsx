import { createFileRoute } from "@tanstack/react-router";
import SwitchTabs from "@/features/sequence/components/sequenceTable";
import { withAuth } from "@/components/withAuthAccess";

// ✅ Protect this route with "employees.view" permission
const Protected = withAuth(SwitchTabs, "employees.view");

export const Route = createFileRoute(
    "/$identifier/_authenticated/sequence/create"
)({
    component: Protected,
});
