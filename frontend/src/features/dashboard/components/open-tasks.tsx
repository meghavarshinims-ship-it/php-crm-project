//import { Checkbox } from '@/components/ui/checkbox'
import { useState, useEffect } from "react";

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
  title: string;
  description: string;
  date: string;
};



interface OpenTasksProps {
  filter?: string;
}

export function OpenTasks({ filter }: OpenTasksProps) {
  const { t, i18n } = useTranslation();
  const [tasks, setTasks] = useState<TaskItem[]>([]);

  useEffect(() => {

    async function fetchTasks() {
      try {
        const data = await getTasks(i18n.language, filter); // pass language and filter

        const formatted: TaskItem[] = data.open_tasks.map((task: any) => ({
          title: task.title ?? "",
          description: task.description ?? "",
          date: task?.formatted_created_at ?? "",
        }));

        setTasks(formatted);


      } catch (error) {
        console.error('Failed to fetch matrix', error)
      }
    }

    fetchTasks()

  }, [i18n.language, filter]);


  return (
    <div className="space-y-6">

      {tasks?.length === 0 ? (
        // <p>No Tasks found.</p>
        <EmptyCardState
          imageSrc={showEmptyIconTask}
          title={t("dashboard.noTasksFound")}
        />
      ) : (

        <>

          {tasks.map((task, index) => {
            // Determine date color
            let dateColor = ''
            if (task.date === 'Today') dateColor = 'text-[#E54848]'
            else if (task.date === 'Tomorrow') dateColor = 'text-[#F5A524]'
            else dateColor = 'text-[#444CE7]'

            return (
              <div key={index} className="flex items-center gap-4">
                {/* <Checkbox
              className="scale-125 bg-white border-[1.5px] border-gray-300 shadow-none
                data-[state=checked]:bg-[#EEF0FE]
                data-[state=checked]:text-[var(--crm-btn-color)]
                data-[state=checked]:border-[var(--crm-btn-color)]"
            />*/}
                <div className="flex flex-1 justify-between items-start">
                  <div className="space-y-1">
                    <p className="text-[14px] xl:text-[15px] font-medium">{task.title}</p>
                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <p className="text-[11px] text-muted-foreground cursor-pointer truncate max-w-[240px]">
                            {task.description}
                          </p>
                        </TooltipTrigger>
                        <TooltipContent side="top" align="start" className="max-w-[350px] break-words">
                          {task.description}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  </div>
                  <div className={`text-[14px] xl:text-[15px] ml-4 whitespace-nowrap ${dateColor}`}>
                    {task.date}
                  </div>
                </div>
              </div>
            )
          })}


        </>
      )}

    </div>
  )
}