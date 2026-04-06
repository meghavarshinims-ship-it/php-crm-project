import { useState, useEffect } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { Calendar, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getCoreRowModel, useReactTable } from "@tanstack/react-table";

import { getTasks } from "@/api/Dashboard";
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState";
import showEmptyIconTask from "@/assets/dashboard_emptytask.svg";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTableNewPagination } from "@/features/contacts/components/ContactTable/TableToolbar/DataTableNewPagination";
import { getTaskStatusClass, getTaskPriorityClass } from "@/lib/task-badge-utils";

interface TaskItem {
  id: number;
  contactId?: number | null;
  title: string;
  description: string;
  date: string;
  status: string;
  priority: string;
  assignee?: {
    name: string;
    avatar?: string;
  };
}

const TASKS_PER_PAGE = 5;

function OpenTasksSkeleton() {
  return (
    <div className="divide-y divide-gray-100">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="flex items-center justify-between py-3">
          <div className="flex flex-col gap-2 w-full">
            <Skeleton className="h-4 w-1/2 bg-gray-100" />
            <div className="flex items-center gap-4">
              <Skeleton className="h-3 w-24 bg-gray-100 rounded" />
              <Skeleton className="h-3 w-32 bg-gray-100 rounded" />
            </div>
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <Skeleton className="h-6 w-20 rounded-md bg-gray-100" />
            <Skeleton className="h-6 w-16 rounded-md bg-gray-100" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function OpenTasks() {
  const { t, i18n } = useTranslation();
  const { identifier } = useParams({ strict: false });
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [totalTasks, setTotalTasks] = useState(0);
  const [lastPage, setLastPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [taskFilter, setTaskFilter] = useState("today");

  // Pagination state compatible with DataTableNewPagination
  const [offset, setOffset] = useState(0);
  const [cursor, setCursor] = useState<string | null>(null);

  // Derive current page from offset
  const currentPage = Math.floor(offset / TASKS_PER_PAGE) + 1;

  const fetchTasks = async (page: number, filter: string) => {
    setIsLoading(true);
    try {
      const apiFilter = filter === "all" ? undefined : filter;
      const res = await getTasks(i18n.language, apiFilter, page, TASKS_PER_PAGE);

      const rawData = res.open_tasks || res.data || [];
      const formatted = rawData.map((task: any) => ({
        id: task.id,
        contactId: task.contact_id ?? null,
        title: task.title ?? "",
        description: task.description ?? "",
        date: task?.formatted_due_date || task?.formatted_created_at || "",
        status: task?.status ?? "Upcoming",
        priority: task?.priority ?? "Medium",
        assignee: {
          name: task.assignee || (task.agent
            ? `${task.agent.first_name || ""} ${task.agent.last_name || ""}`.trim()
            : "Unassigned"),
          avatar: task.agent?.profile || "",
        },
      }));

      setTasks(formatted);
      const lp = res.meta?.last_page || Math.ceil((res.total || 0) / TASKS_PER_PAGE) || 1;
      const total = res.meta?.total ?? res.total ?? 0;
      setLastPage(lp);
      setTotalTasks(total);
    } catch (error) {
      console.error("Failed to fetch tasks", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks(currentPage, taskFilter);
  }, [offset, taskFilter, i18n.language]);

  const handleFilterChange = (val: string) => {
    setTaskFilter(val);
    setOffset(0);
    setCursor(null);
  };

  const getStatusBadge = (status: string) => getTaskStatusClass(status);
  const getPriorityBadge = (priority: string) => getTaskPriorityClass(priority);

  const getStatusLabel = (status: string) => {
    const statusLabelMap: Record<string, string> = {
      todo: t('common.to_do', 'To Do'),
      in_progress: t('common.inprogress', 'In Progress'),
      done: t('common.done', 'Completed'),
      upcoming: t('common.upcoming', 'Upcoming'),
      overdue: t('common.overdue', 'Overdue'),
    };
    return statusLabelMap[status] ?? status;
  };

  // useReactTable is required by DataTableNewPagination
  const table = useReactTable({
    data: tasks,
    columns: [],
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  });

  const paginationMeta = {
    per_page: TASKS_PER_PAGE,
    total: totalTasks,
    last_page: lastPage,
    next_cursor: null,
    prev_cursor: null,
  };

  return (
    <Card className="shadow-none border border-gray-100 rounded-2xl bg-white h-full px-4 sm:px-6 flex flex-col gap-0">
      {/* Header */}
      <CardHeader className="px-0 py-3 border-b-0 flex flex-row items-center justify-between space-y-0">
        <CardTitle className="text-[#64748B] text-lg font-medium">Tasks</CardTitle>
        <Select value={taskFilter} onValueChange={handleFilterChange}>
          <SelectTrigger className="w-[120px] data-[size=default]:h-[28px] text-xs [&>svg]:!text-black [&>svg]:opacity-100">
            <SelectValue placeholder="Select" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="today" className="text-xs cursor-pointer">{t("dashboard.today")}</SelectItem>
            <SelectItem value="overdue" className="text-xs cursor-pointer">{t("dashboard.overdue")}</SelectItem>
            <SelectItem value="upcoming" className="text-xs cursor-pointer">{t("dashboard.upcoming")}</SelectItem>
          </SelectContent>
        </Select>
      </CardHeader>

      {/* Task List */}
      <CardContent className={`px-0 pt-0 pb-2 flex-1 overflow-y-auto ${tasks.length === 0 ? "h-full" : ""}`}>
        {isLoading ? (
          <OpenTasksSkeleton />
        ) : tasks.length === 0 ? (
          <div className={`flex items-center justify-center ${tasks.length === 0 ? "h-full" : ""}`}>
            <EmptyCardState
              imageSrc={showEmptyIconTask}
              title={t("dashboard.noTasksFound")}
            />
          </div>
        ) : (
          <div className="divide-y divide-gray-300">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="py-2 flex items-center justify-between gap-3"
              >
                {/* Left: Title + Meta */}
                <div className="flex flex-col gap-1 min-w-0 flex-1">
                  <h3 className="text-[14px] font-semibold text-[#1e293b] leading-snug truncate">
                    {task.contactId && identifier ? (
                      <Link
                        to={`/${identifier}/contacts/edit/${task.contactId}?type=task&id=${task.id}` as any}
                        className="hover:text-[#444CE7] transition-colors"
                      >
                        {task.title}
                      </Link>
                    ) : (
                      task.title
                    )}
                  </h3>
                  {/* Assignee + Due Date — single row, no wrapping */}
                  <div className="flex items-center gap-3 flex-nowrap min-w-0">
                    <div className="flex items-center gap-1.5 flex-shrink-0">
                      <Avatar className="h-8 w-8 border border-gray-100">
                        <AvatarImage src={task.assignee?.avatar} alt={task.assignee?.name} />
                        <AvatarFallback className="bg-gray-100 text-[#64748B] text-sm uppercase">
                          {task.assignee?.name?.substring(0, 1) || <User className="h-3 w-3" />}
                        </AvatarFallback>
                      </Avatar>
                      <span className="text-[11px] text-[#4B5563] font-medium w-[80px] truncate flex-shrink-0">{task.assignee?.name}</span>
                    </div>
                    <div className="flex items-center gap-1 flex-shrink-0">
                      <Calendar className="h-3 w-3" />
                      <span className="text-[12px] text-[#64748B]">Due Date:</span>
                      <span className={`text-[12px] font-semibold ${task.date.toLowerCase().includes("today") || task.status.toLowerCase() === "overdue"
                        ? "text-[#EF4444]" : "text-[#374151]"
                        }`}>{task.date}</span>
                    </div>
                  </div>
                </div>

                {/* Right: Badges – fixed equal width so rows stay aligned */}
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Badge
                    className={`w-[82px] h-[26px] flex items-center justify-center rounded-md text-[10px] font-semibold shadow-none border-0 capitalize ${getStatusBadge(task.status)}`}
                  >
                    {getStatusLabel(task.status)}
                  </Badge>
                  <Badge
                    className={`w-[68px] h-[26px] flex items-center justify-center rounded-md text-[10px] font-semibold shadow-none border-0 capitalize ${getPriorityBadge(task.priority)}`}
                  >
                    {task.priority}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      {/* Pagination */}
      {!isLoading && tasks.length > 0 && (
        <div className="border-t border-gray-100 mt-auto">
          {/* Wrap with [&>div>div:last-child]:hidden to suppress the 'Showing X results' text */}
          <div className="[&>div]:flex-row-reverse [&>div>div:last-child]:hidden">
            <DataTableNewPagination
              table={table}
              cursor={cursor}
              setCursor={setCursor}
              offset={offset}
              setOffset={setOffset}
              meta={paginationMeta}
              isLoading={isLoading}
            />
          </div>
        </div>
      )}
    </Card>
  );
}
