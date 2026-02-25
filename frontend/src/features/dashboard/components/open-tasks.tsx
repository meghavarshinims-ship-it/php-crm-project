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
          attachments: task?.attachments ?? [],
        }));

        setTasks(formatted);
      } catch (error) {
        console.error('Failed to fetch tasks', error)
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

      {tasks?.length === 0 ? (
        <EmptyCardState
          imageSrc={showEmptyIconTask}
          title={t("dashboard.noTasksFound")}
        />
      ) : (

        <div className="min-w-[550px]">
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-300 hover:bg-transparent">
                <TableHead className="font-semibold text-gray-700 w-[35%] py-3">Subject</TableHead>
                <TableHead className="font-semibold text-gray-700 py-3">Due Date</TableHead>
                <TableHead className="font-semibold text-gray-700 py-3">Status</TableHead>
                <TableHead className="font-semibold text-gray-700 py-3">Priority</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tasks.map((task, index) => {
                // Determine date color
                let dateColor = 'text-[#53c68c]'; // default blue for dates like "Sep 18"
                if (task.date === 'Today') dateColor = 'text-[#EF4444]';
                else if (task.date === 'Tomorrow' || task.date === 'Tommorrow') dateColor = 'text-[#F59E0B]';

                // Determine status text
                const rawStatus = task.status;
                let displayStatus = 'In Progress';
                let statusColor = 'bg-gray-100 text-gray-600';

                if (rawStatus === 'done' || rawStatus === 'Completed') {
                  displayStatus = 'Done';
                  statusColor = 'bg-green-100 text-green-600';
                } else if (rawStatus === 'todo' || rawStatus === 'On Hold' || rawStatus === 'Not Started') {
                  displayStatus = rawStatus === 'todo' ? 'To Do' : (rawStatus === 'Not Started' ? 'Not Started' : 'On Hold');
                  statusColor = 'bg-yellow-100 text-yellow-600';
                } else if (rawStatus === 'in_progress' || rawStatus === 'In Progress') {
                  displayStatus = 'In Progress';
                  statusColor = 'bg-purple-100 text-purple-600';
                }

                // Determine priority text
                const priority = (task.priority || 'medium').toLowerCase();
                // let priorityBg = 'bg-orange-100';
                let priorityText = 'text-[#FFA500]';
                let displayPriority = 'Medium';

                if (priority === 'low') {
                  // priorityBg = 'bg-yellow-100';
                  priorityText = 'text-[#00FF00]';
                  displayPriority = 'Low';
                } else if (priority === 'high') {
                  // priorityBg = 'bg-red-100';
                  priorityText = 'text-[#FF0000]';
                  displayPriority = 'High';
                }

                return (
                  <TableRow
                    key={task.id ?? index}
                    className="border-b border-gray-300 last:border-0 hover:bg-transparent"
                  >
                    <TableCell className="py-4">
                      <div className="flex flex-col gap-1">
                        {task.contactId && identifier ? (
                          <Link
                            to={`/${identifier}/contacts/edit/${task.contactId}?type=task&id=${task.id}` as any}
                            className="text-[14px] font-medium text-[#2563EB] hover:underline block truncate max-w-[200px] lg:max-w-xs"
                          >
                            {task.title}
                          </Link>
                        ) : (
                          <span className="text-[14px] font-medium text-[#2563EB] block truncate max-w-[200px] lg:max-w-xs">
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

                    <TableCell className={`py-4`}>
                      <div className={`px-2 py-0.5 inline-block rounded text-[11px] font-semibold w-[85px] ${dateColor}`}>
                        {task.date}
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <div className={`px-2 py-0.5 inline-block rounded text-[11px] font-semibold ${statusColor}`}>
                        {displayStatus}
                      </div>
                    </TableCell>

                    <TableCell className="py-4">
                      <div className={`px-2 py-0.5 inline-block rounded text-[11px] font-semibold w-[60px] ${priorityText}`}>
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

