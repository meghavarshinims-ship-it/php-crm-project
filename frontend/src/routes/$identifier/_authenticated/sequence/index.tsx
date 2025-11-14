import { createFileRoute } from "@tanstack/react-router";
import CreateSequence from "@/features/sequence";
import { withAuth } from "@/components/withAuthAccess";

// ✅ This checks for "employees.view" permission
const ProtectedSequence = withAuth(CreateSequence, "employees.view");

export const Route = createFileRoute(
  "/$identifier/_authenticated/sequence/"
)({
  component: ProtectedSequence,
});
