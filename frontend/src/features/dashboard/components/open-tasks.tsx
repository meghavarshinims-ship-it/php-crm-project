//import { Checkbox } from '@/components/ui/checkbox'
import { useState, useEffect } from "react";
import { Link, useParams } from "@tanstack/react-router";

import { getTasks } from '@/api/Dashboard';
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState";
import showEmptyIconTask from "@/assets/dashboard_emptytask.svg"
import { useTranslation } from "react-i18next";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type TaskItem = {
  id: number;
  contactId?: number | null;
  title: string;
  description: string;
  date: string;
  status?: string;
  priority?: string;
};

interface OpenTasksProps {
  filter?: string;
}

export function OpenTasks({ filter }: OpenTasksProps) {
  const { t, i18n } = useTranslation();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const { identifier } = useParams({ strict: false });

  useEffect(() => {

    async function fetchTasks() {
      try {
        const data = await getTasks(i18n.language, filter); // pass language and filter

        const formatted: TaskItem[] = data.open_tasks.map((task: any) => ({
          id: task.id,
          contactId: task.contact_id ?? null,
          title: task.title ?? "",
          description: task.description ?? "",
          date: task?.formatted_created_at ?? "",
          status: task?.status ?? "In Progress",
          priority: task?.priority ?? "medium",
        }));

        setTasks(formatted);
      } catch (error) {
        console.error('Failed to fetch tasks', error)
      }
    }

    fetchTasks()

  }, [i18n.language, filter]);


  return (
    <div className="flex flex-col w-full overflow-x-auto overflow-y-auto max-h-[400px] pr-2 2xl:max-h-[500px]">

      {tasks?.length === 0 ? (
        <EmptyCardState
          imageSrc={showEmptyIconTask}
          title={t("dashboard.noTasksFound")}
        />
      ) : (

        <div className="min-w-[550px] flex flex-col">
          {tasks.map((task, index) => {
            // Determine date color
            let dateColor = 'text-[#3B82F6]'; // default blue for dates like "Sep 18"
            if (task.date === 'Today') dateColor = 'text-[#EF4444]';
            else if (task.date === 'Tomorrow' || task.date === 'Tommorrow') dateColor = 'text-[#F59E0B]';

            // Determine status color and display text
            const rawStatus = task.status;
            let displayStatus = 'In Progress';
            let statusColor = 'text-[#22C55E]'; // Vibrant Green
            let dotColor = 'bg-[#22C55E]';

            if (rawStatus === 'done' || rawStatus === 'Completed') {
              displayStatus = 'Completed';
              statusColor = 'text-[#1D4ED8]'; // Deep Blue
              dotColor = 'bg-[#1D4ED8]';
            } else if (rawStatus === 'todo' || rawStatus === 'On Hold') {
              displayStatus = 'To Do';
              statusColor = 'text-[#DC2626]'; // Exact Red
              dotColor = 'bg-[#DC2626]';
            } else if (rawStatus === 'in_progress' || rawStatus === 'In Progress') {
              displayStatus = 'In Progress';
              statusColor = 'text-[#22C55E]';
              dotColor = 'bg-[#22C55E]';
            }

            // Determine priority color
            const priority = (task.priority || 'medium').toLowerCase();
            let priorityBg = 'bg-orange-100';
            let priorityText = 'text-orange-800';
            let displayPriority = 'Medium';

            if (priority === 'low') {
              priorityBg = 'bg-yellow-100';
              priorityText = 'text-yellow-800';
              displayPriority = 'Low';
            } else if (priority === 'high') {
              priorityBg = 'bg-red-100';
              priorityText = 'text-red-800';
              displayPriority = 'High';
            }

            return (
              <div
                key={task.id ?? index}
                className="flex items-center justify-between py-4 border-b border-gray-100 last:border-0"
              >
                {/* Optional wrapper for title/subtitle if we also included a checkbox space, but keeping it clean here */}
                <div className="flex flex-col gap-1 overflow-hidden pr-4 flex-1">
                  {task.contactId && identifier ? (
                    <Link
                      to={`/${identifier}/contacts/edit/${task.contactId}?type=task&id=${task.id}` as any}
                      className="block max-w-full text-[14px] font-semibold text-[#2563EB] truncate hover:underline"
                    >
                      {task.title}
                    </Link>
                  ) : (
                    <p className="text-[14px] font-semibold text-[#1F2937] truncate">{task.title}</p>
                  )}
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <p className="text-[13px] text-[#6B7280] cursor-pointer truncate max-w-[280px]">
                          {task.description}
                        </p>
                      </TooltipTrigger>
                      <TooltipContent side="top" align="start" className="max-w-[350px] break-words">
                        {task.description}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {/* Status, Priority, Date columns */}
                <div className="flex items-center gap-6 sm:gap-8 md:gap-10 shrink-0 ml-4">
                  <div className={`px-2 py-0.5 rounded text-[11px] font-medium w-[60px] text-center ${priorityBg} ${priorityText}`}>
                    {displayPriority}
                  </div>
                  <div className="flex items-center gap-1.5 sm:gap-2 w-[60px]">
                    <div className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full shrink-0 ${dotColor}`}></div>
                    <span className={`text-xs font-medium ${statusColor} whitespace-nowrap`}>{displayStatus}</span>
                  </div>
                  <div className={`text-xs font-medium w-[60px] text-right ${dateColor} whitespace-nowrap`}>
                    {task.date}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

    </div>
  )
}

