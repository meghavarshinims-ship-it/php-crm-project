import { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getPipelineStageTimeline } from "@/api/Opportunity";
import { getPipelines } from "@/api/Opportunity";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { useTranslation } from "react-i18next";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { TooltipProvider, Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";
import { InfoCircledIcon } from "@radix-ui/react-icons";
import { toast } from "@/lib/toast-utils";

interface DataEntry {
  entered_at: string;
  exited_at: string;
  duration_days: number;
}

interface StageData {
  stage_name: string;
  total_days: number | null;
  entries: DataEntry[];
  is_current: boolean;
}

interface OpportunityData {
  opportunity_name: string;
  stages: StageData[];
}

interface TimelineResponse {
  pipeline_id: number;
  stages: string[];
  data: OpportunityData[];
}

export function PipelineTimelineCard() {
  const { t, i18n } = useTranslation();
  
  const [timelineData, setTimelineData] = useState<TimelineResponse | null>(null);
  const [loading, setLoading] = useState(false);
  
  const [pipelines, setPipelines] = useState<{ id: number; name: string }[]>([]);
  const [selectedPipeline, setSelectedPipeline] = useState<string>("");
  const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
  const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);

  useEffect(() => {
    async function fetchInitialPipelines() {
      try {
        const pipes = await getPipelines({}, i18n.language);
        const mappedPipelines = pipes.map((p: any) => ({
          id: p.id,
          name: p.name,
        }));
        setPipelines(mappedPipelines);
        if (mappedPipelines.length > 0) {
          setSelectedPipeline(mappedPipelines[0].id.toString());
        }
      } catch (err) {
        console.error("Failed to fetch pipelines", err);
      }
    }
    fetchInitialPipelines();
  }, [i18n.language]);

  useEffect(() => {
    if (pipelines) {
      const options = pipelines.map((p) => ({ label: p.name, value: p.id.toString() }));
      setPipelineSearchResults(options);
    }
  }, [pipelines]);

  const handlePipelineSearch = useCallback(async (query: string) => {
    setIsSearchingPipelines(true);
    try {
      const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
      const options = res.map((p: any) => ({ label: p.name, value: p.id.toString() }));
      setPipelineSearchResults(options);
    } catch (error) {
      console.error("Failed to search pipelines", error);
    } finally {
      setIsSearchingPipelines(false);
    }
  }, [i18n.language]);

  useEffect(() => {
    if (!selectedPipeline || selectedPipeline === "all") {
      setTimelineData(null);
      return;
    }

    async function fetchData() {
      try {
        setLoading(true);
        let data = await getPipelineStageTimeline(selectedPipeline);
        
        // Handle axios wrapper if any
        if (data && data.success !== undefined && data.data) {
          data = data.data;
        } else if (data && data.pipeline_id === undefined && data.data && data.data.pipeline_id) {
            data = data.data;
        }

        if (data && data.stages) {
          setTimelineData(data);
        } else {
          setTimelineData(null);
        }
      } catch (error: any) {
         toast.error(error?.response?.data?.message || "Failed to fetch timeline data");
         setTimelineData(null);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, [selectedPipeline]);

  const renderDuration = (stage: StageData) => {
    if (!stage) return "-";
    if (stage.is_current) {
       return (
         <div className="flex items-center gap-1 justify-center">
            <span>{t("common.current_stage", "Current stage")}</span>
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <InfoCircledIcon className="h-4 w-4 text-gray-500" />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-xs">
                     {stage.entries && stage.entries.map((entry, idx) => (
                        <div key={idx} className="whitespace-nowrap">
                           {entry.entered_at} to {entry.exited_at}
                        </div>
                     ))}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
         </div>
       )
    }

    if (stage.total_days === null) {
      return "-";
    }

    const durationStr = typeof stage.total_days === 'number' 
      ? Math.abs(stage.total_days).toFixed(2) + " days" 
      : stage.total_days + " days";

    return (
       <div className="flex items-center gap-1 justify-center">
          <span>{durationStr}</span>
          {stage.entries && stage.entries.length > 0 && (
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger>
                  <InfoCircledIcon className="h-4 w-4 text-gray-500" />
                </TooltipTrigger>
                <TooltipContent>
                  <div className="text-xs">
                     {stage.entries.map((entry, idx) => (
                        <div key={idx} className="whitespace-nowrap">
                           {entry.entered_at} to {entry.exited_at}
                        </div>
                     ))}
                  </div>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          )}
       </div>
    )
  };

  return (
    <Card className="shadow-none rounded-[8px] border-[var(--Strokes---stroke-neutral-subtle-2,#F4F3FF)] bg-[var(--Surfaces---surface-background,#FFF)] flex flex-col mt-6 mb-6">
      <CardHeader className="px-4 sm:px-6 flex flex-row items-center justify-between border-b">
        <CardTitle className="text-slate-500 font-medium">Pipeline Stage Timeline</CardTitle>
        <div className="w-[200px] md:w-[250px]">
          <SearchableSelect
            value={selectedPipeline}
            onValueChange={(val) => setSelectedPipeline(val)}
            onSearch={handlePipelineSearch}
            searchResults={pipelineSearchResults}
            isLoading={isSearchingPipelines}
            options={pipelines.map((p) => ({
              label: p.name,
              value: p.id.toString(),
            }))}
            placeholder="Select Pipeline"
            searchPlaceholder="Search Pipeline..."
            className="w-full bg-white relative z-50"
          />
        </div>
      </CardHeader>
      <CardContent className="p-0 overflow-x-auto min-h-[200px]">
        {loading ? (
          <div className="flex justify-center items-center h-48">
            <div className="w-8 h-8 border-4 border-[#4F46E5] border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : timelineData && timelineData.stages && timelineData.data ? (
          <Table className="w-full">
            <TableHeader>
              <TableRow className="bg-gray-50 hover:bg-gray-50">
                <TableHead className="font-semibold text-gray-700 whitespace-nowrap min-w-[200px] border-r">Opportunity</TableHead>
                {timelineData.stages.map((stageName, idx) => (
                  <TableHead key={idx} className="text-center font-semibold text-gray-700 whitespace-nowrap border-r last:border-r-0">
                    {stageName}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {timelineData.data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={timelineData.stages.length + 1} className="text-center py-8 text-gray-500">
                    No timeline data found for this pipeline.
                  </TableCell>
                </TableRow>
              ) : (
                timelineData.data.map((opp, idx) => (
                  <TableRow key={idx} className="hover:bg-gray-50/50">
                    <TableCell className="font-medium text-gray-900 border-r">{opp.opportunity_name}</TableCell>
                    {timelineData.stages.map((stageName) => {
                       const stageMatch = opp.stages.find(s => s.stage_name === stageName);
                       return (
                          <TableCell key={stageName} className="text-center border-r last:border-r-0">
                             {stageMatch ? renderDuration(stageMatch) : "-"}
                          </TableCell>
                       );
                    })}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        ) : (
          <div className="flex justify-center items-center h-48 text-gray-500">
            Please select a pipeline to view timeline.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
