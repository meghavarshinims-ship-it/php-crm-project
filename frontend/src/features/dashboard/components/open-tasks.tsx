import { useState, useEffect } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { Download } from 'lucide-react';

import { getTasks } from '@/api/Dashboard';
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState";
import showEmptyIconTask from "@/assets/dashboard_emptytask.svg"
import { useTranslation } from "react-i18next";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";

function OpenTasksSkeleton() {
  const { t } = useTranslation();
  return (
    <div className="min-w-[550px] border-y border-gray-200 overflow-hidden bg-white">
      <Table className="border-collapse overflow-hidden">
        <TableHeader className="overflow-hidden">
          <TableRow className="border-b border-gray-200 hover:bg-transparent">
            <TableHead className="font-semibold text-[#1f2937] w-[35%] py-4 px-3 border-r border-gray-100">{t("dashboard.openTasksTable.subject")}</TableHead>
            <TableHead className="font-semibold text-[#1f2937] py-4 px-3 border-r border-gray-100">{t("dashboard.openTasksTable.dueDate")}</TableHead>
            <TableHead className="font-semibold text-[#1f2937] py-4 px-3 border-r border-gray-100">{t("common.status")}</TableHead>
            <TableHead className="font-semibold text-[#1f2937] py-4 px-3">{t("common.priority")}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y overflow-hidden">
          {[...Array(3)].map((_, row) => (
            <TableRow key={row} className="border-b border-gray-200 last:border-0 hover:bg-transparent transition-colors">
              <TableCell className="py-4 px-3 border-r border-gray-100">
                <Skeleton className="h-4 w-40 bg-gray-200 rounded" />
              </TableCell>
              <TableCell className="py-4 px-3 border-r border-gray-100">
                <Skeleton className="h-4 w-24 bg-gray-200 rounded" />
              </TableCell>
              <TableCell className="py-4 px-3 border-r border-gray-100">
                <Skeleton className="h-4 w-20 bg-gray-200 rounded" />
              </TableCell>
              <TableCell className="py-4 px-3">
                <Skeleton className="h-4 w-20 bg-gray-200 rounded" />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

type TaskItem = {
  id: number;
  contactId?: number | null;
  title: string;
  description: string;
  date: string;
  status?: string;
  priority?: string;
  attachments?: any[];
};

interface OpenTasksProps {
  filter?: string;
}

export function OpenTasks({ filter }: OpenTasksProps) {
  const { t, i18n } = useTranslation();
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const { identifier } = useParams({ strict: false });

  useEffect(() => {

    async function fetchTasks() {
      try {
        setLoading(true);
        const data = await getTasks(i18n.language, filter); // pass language and filter

        const formatted: TaskItem[] = data.open_tasks.map((task: any) => ({
          id: task.id,
          contactId: task.contact_id ?? null,
          title: task.title ?? "",
          description: task.description ?? "",
          date: task?.formatted_created_at ?? "",
          status: task?.status ?? "In Progress",
          priority: task?.priority ?? "medium",
          attachments: task?.attachments ?? [],
        }));

        setTasks(formatted);
      } catch (error) {
        console.error('Failed to fetch tasks', error)
      } finally {
        setLoading(false);
      }
    }

    fetchTasks()

  }, [i18n.language, filter]);


  const handleDownload = (e: React.MouseEvent, url: string, name: string) => {
    e.preventDefault();
    e.stopPropagation();
    const link = document.createElement('a');
    link.href = url;
    link.download = name || 'attachment';
    link.target = "_blank";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-col w-full overflow-x-auto overflow-y-auto min-h-[250px] max-h-[400px] pr-2 2xl:max-h-[500px]">

      {loading ? (
        <OpenTasksSkeleton />
      ) : tasks?.length === 0 ? (
        <EmptyCardState
          imageSrc={showEmptyIconTask}
          title={t("dashboard.noTasksFound")}
        />
      ) : (

        <div className="min-w-[550px] border-y border-gray-200 overflow-hidden bg-white">
          <Table className="border-collapse overflow-hidden">
            <TableHeader className="overflow-hidden">
              <TableRow className="border-b border-gray-200 hover:bg-transparent">
                <TableHead className="font-semibold text-[#1f2937] w-[35%] py-4 px-3 border-r border-gray-100">{t("dashboard.openTasksTable.subject")}</TableHead>
                <TableHead className="font-semibold text-[#1f2937] py-4 px-3 border-r border-gray-100">{t("dashboard.openTasksTable.dueDate")}</TableHead>
                <TableHead className="font-semibold text-[#1f2937] py-4 px-3 border-r border-gray-100">{t("common.status")}</TableHead>
                <TableHead className="font-semibold text-[#1f2937] py-4 px-3">{t("common.priority")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="overflow-hidden">
              {tasks.map((task, index) => {
                // Determine status text
                const rawStatus = task.status;
                let displayStatus = t('common.inprogress');
                if (rawStatus === 'done' || rawStatus === 'Completed') {
                  displayStatus = t('common.done');
                } else if (rawStatus === 'todo' || rawStatus === 'On Hold' || rawStatus === 'Not Started') {
                  displayStatus = rawStatus === 'todo' ? t('common.to_do') : (rawStatus === 'Not Started' ? t('common.not_started') : t('common.on_hold'));
                } else if (rawStatus === 'in_progress' || rawStatus === 'In Progress') {
                  displayStatus = t('common.inprogress');
                }

                // Determine priority text
                const priority = (task.priority || 'medium').toLowerCase();
                let displayPriority = t('common.medium');
                if (priority === 'low') {
                  displayPriority = t('common.low');
                } else if (priority === 'high') {
                  displayPriority = t('common.high');
                }

                // Determine date color
                const isToday = task.date === t("dashboard.today");
                const dateColor = isToday ? 'text-destructive' : 'text-[#334155]';

                return (
                  <TableRow
                    key={task.id ?? index}
                    className="border-b border-gray-200 last:border-0 hover:bg-gray-50/30 transition-colors"
                  >
                    <TableCell className="py-4 px-3 border-r border-gray-100">
                      <div className="flex flex-col gap-1">
                        {task.contactId && identifier ? (
                          <Link
                            to={`/${identifier}/contacts/edit/${task.contactId}?type=task&id=${task.id}` as any}
                            className="text-[14px] font-medium text-[#2563EB] hover:underline block truncate max-w-[195px]"
                          >
                            {task.title}
                          </Link>
                        ) : (
                          <span className="text-[14px] font-medium text-[#2563EB] block truncate max-w-[195px]">
                            {task.title}
                          </span>
                        )}
                        {task.attachments && task.attachments.length > 0 && (
                          <div className="flex flex-wrap gap-2 mt-1">
                            {task.attachments.slice(0, 2).map((file: any, i: number) => (
                              <button
                                key={i}
                                onClick={(e) => handleDownload(e, file.url, file.name)}
                                title={file.name}
                                className="flex items-center gap-1 text-[10px] text-gray-500 hover:text-blue-500 bg-gray-50 px-1.5 py-0.5 rounded border border-gray-100 transition-colors"
                              >
                                <Download className="w-2.5 h-2.5" />
                                <span className="truncate max-w-[80px]">{file.name}</span>
                              </button>
                            ))}
                            {task.attachments.length > 2 && (
                              <span className="text-[10px] text-gray-400 mt-0.5">+{task.attachments.length - 2}</span>
                            )}
                          </div>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-3 border-r border-gray-100">
                      <div className={`text-[14px] ${dateColor}`}>
                        {task.date}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-3 border-r border-gray-100">
                      <div className="text-[14px] text-[#334155]">
                        {displayStatus}
                      </div>
                    </TableCell>

                    <TableCell className="py-4 px-3">
                      <div className="text-[14px] text-[#334155]">
                        {displayPriority}
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

    </div>
  )
}

