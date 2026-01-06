import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Trash2, GripVertical } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AxiosError } from "axios";
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { useNavigate, useParams } from "@tanstack/react-router";
import { checkPipelineNameExists, CreatePiplines, deleteStages, getByIdPipelines, updatePipeline, updatePipelineStages } from "@/api/Opportunity";
import { useTranslation } from "react-i18next"
import { Card, CardContent } from '@/components/ui/card'


export interface Stage {
    id: number;
    name: string;
    hidePie: boolean;
    hideFunnel: boolean;
    isInitial: boolean;
}

interface PipelineFormProps {
    editDataId?: number | null;
    isEdit?: boolean;
    refreshData?: () => void;
}

export function PipelineForm({ editDataId = null, isEdit = false, refreshData }: PipelineFormProps) {
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const stagesEndRef = useRef<HTMLDivElement>(null);

    const isAnyThingChangedInOpportunities = useOpportunitiesStore(
        (state) => state.isAnyThingChangedInOpportunities
    );
    const setIsAnyThingChangedInOpportunities = useOpportunitiesStore(
        (state) => state.setIsAnyThingChangedInOpportunities
    );
    const setSelectedPipeline = useOpportunitiesStore((state) => state.setSelectedPipeline);

    const [pipelineName, setPipelineName] = useState("");
    const [pipeline_id, setPipeline_id] = useState("");
    const [stages, setStages] = useState<Stage[]>([
        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
    ]);
    const [loading, setLoading] = useState(false);
    const [nameError, setNameError] = useState<string | null>(null);
    const [stageErrors, setStageErrors] = useState<Record<number, string>>({});
    const [draggedStage, setDraggedStage] = useState<Stage | null>(null);
    const [stageDeleteLoading, setStageDeleteLoading] = useState<{ stageId: number, loading: boolean }>({ stageId: 0, loading: false });
    const [duplicateNameError, setDuplicateNameError] = useState<string | null>(null);
    const [checkingName, setCheckingName] = useState(false);
          const { t, i18n } = useTranslation();

useEffect(() => {
        // Re-validate form when language changes to update error messages
        if (nameError || Object.keys(stageErrors).length > 0) {
            validateForm();
        }
    }, [i18n.language]); // Trigger when language changes
        const validateForm = () => {
        let hasError = false;
        const newNameError = !pipelineName.trim() ? t("opportunity.add_opportunity.pipeline_required") : null;
        const newStageErrors: Record<number, string> = {};

        if (newNameError) {
            setNameError(newNameError);
            hasError = true;
        } else {
            setNameError(null);
        }

        stages.forEach(stage => {
            if (!stage.name.trim()) {
                newStageErrors[stage.id] = t("opportunity.add_opportunity.stage_required");
                hasError = true;
            }
        });

        setStageErrors(newStageErrors);
        return !hasError;
    };
    const validatePipelineName = async (name: string) => {
        if (isEdit) {
            return true;
        }
        if (!name.trim()) {
            setDuplicateNameError(null);
            return true;
        }

        setCheckingName(true);
        try {
            const exists = await checkPipelineNameExists(name.trim());

            if (exists) {
                setDuplicateNameError("A pipeline with this name already exists.");
                return false;
            } else {
                setDuplicateNameError(null);
                return true;
            }
        } catch (error) {
            console.error('Error validating pipeline name:', error);
            return true;
        } finally {
            setCheckingName(false);
        }
    };

    useEffect(() => {
        if (!pipelineName.trim()) {
            setDuplicateNameError(null);
            return;
        }

        const timeoutId = setTimeout(() => {
            validatePipelineName(pipelineName);
        }, 500);

        return () => clearTimeout(timeoutId);
    }, [pipelineName]);

    useEffect(() => {
        const fetchPipelineData = async () => {
            if (isEdit && editDataId) {
                try {
                    setLoading(true);
                    const data = await getByIdPipelines(editDataId);
                    setPipelineName(data.name || "");
                    setPipeline_id(data.id || '')
                    const formattedStages =
                        data.stages?.map((stage: Stage, index: number) => ({
                            id: stage.id || index + 1,
                            name: stage.name || "",
                            hidePie: stage.hidePie || false,
                            hideFunnel: stage.hideFunnel || false,
                            isInitial: index === 0,
                        })) || [
                            { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true },
                        ];
                    setStages(formattedStages);
                } catch {
                    toast.error("Failed to load pipeline data");
                } finally {
                    setLoading(false);
                }
            }
        };
        fetchPipelineData();
    }, [isEdit, editDataId]);

    useEffect(() => {
        stagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [stages]);

    const resetForm = () => {
        setPipelineName("");
        setStages([{ id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true }]);
        setNameError(null);
        setStageErrors({});
    };

    const handleAddStage = () => {
        const newId = stages.length > 0 ? Math.max(...stages.map(s => s.id)) + 1 : 1;
        const newStage = {
            id: newId,
            name: "",
            hidePie: false,
            hideFunnel: false,
            isInitial: false,
        };
        setStages([...stages, newStage]);
    };

    const handleDeleteStage = async (id: number) => {
        if (stages.length <= 1) {
            toast.error("At least one stage is required");
            return;
        }

        if (id) {
            setStageDeleteLoading({ stageId: id, loading: true })
            try {
                await deleteStages(id)
            } catch (error) {
                console.log(error)
            } finally {
                setStageDeleteLoading({ stageId: 0, loading: false })
            }
        }

        const updatedStages = stages.filter((stage) => stage.id !== id);
        const finalStages = updatedStages.map((stage, index) => ({
            ...stage,
            isInitial: index === 0
        }));
        setStages(finalStages);
        
        // Remove error for deleted stage
        setStageErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[id];
            return newErrors;
        });
    };

    // Drag and drop handlers
    const handleDragStart = (e: React.DragEvent<HTMLDivElement>, stage: Stage) => {
        setDraggedStage(stage);
        e.dataTransfer.effectAllowed = "move";
        setTimeout(() => {
            e.currentTarget.classList.add("opacity-50");
        }, 0);
    };

    const handleDragEnd = (e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove("opacity-50", "border-2", "border-blue-500");
        setDraggedStage(null);
    };

    const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        e.currentTarget.classList.add("border-2", "border-blue-500");
    };

    const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
        e.currentTarget.classList.remove("border-2", "border-blue-500");
    };

    const handleDrop = (e: React.DragEvent<HTMLDivElement>, targetStage: Stage) => {
        e.preventDefault();
        e.currentTarget.classList.remove("border-2", "border-blue-500");

        if (!draggedStage || draggedStage.id === targetStage.id) {
            return;
        }

        const draggedIndex = stages.findIndex(s => s.id === draggedStage.id);
        const targetIndex = stages.findIndex(s => s.id === targetStage.id);

        if (draggedIndex === -1 || targetIndex === -1) {
            return;
        }

        const newStages = [...stages];
        const [removed] = newStages.splice(draggedIndex, 1);
        newStages.splice(targetIndex, 0, removed);

        const updatedStages = newStages.map((stage, index) => ({
            ...stage,
            isInitial: index === 0
        }));
        setStages(updatedStages);
        setDraggedStage(null);
    };

    const handleSubmit = async () => {
        let hasError = false;

        // Validate pipeline name
        if (!pipelineName.trim()) {
            setNameError( t("opportunity.add_opportunity.pipeline_required"));
            hasError = true;
        } else {
            setNameError(null);
        }

        if (pipelineName.trim() && !isEdit) {
            const isValid = await validatePipelineName(pipelineName);
            if (!isValid) {
                hasError = true;
            }
        }

        // Validate each stage name
        const newStageErrors: Record<number, string> = {};
        stages.forEach(stage => {
            if (!stage.name.trim()) {
                newStageErrors[stage.id] = t("opportunity.add_opportunity.stage_required");
                hasError = true;
            }
        });
        setStageErrors(newStageErrors);

        if (hasError) return;

        const validStages = stages.filter((stage) => stage.name.trim() !== "");

        const payload = isEdit ? {
            name: pipelineName.trim(),
            stages: validStages.map((stage) => ({
                id: stage.id,
                name: stage.name.trim(),
            })),
        } : {
            name: pipelineName.trim(),
            stages: validStages.map((stage) => stage.name.trim()),
        };

        const reorderPayload = isEdit ? {
            pipline_id: pipeline_id,
            order: stages.map((stage, index) => ({
                id: stage.id,
                order: index + 1,
            })),
        } : ""

        setLoading(true);

        try {
            if (isEdit && editDataId) {
                const response = await updatePipeline(editDataId, payload)

                if (response)
                    await updatePipelineStages(reorderPayload);
                toast.success(t("opportunity.pipeline_updated_successfully"), { duration: 3000 });
                setSelectedPipeline(editDataId)
            } else {
                await CreatePiplines(payload)
                toast.success(t("opportunity.pipeline_added_successfully"), { duration: 3000 });
            }

            resetForm();
            setIsAnyThingChangedInOpportunities(!isAnyThingChangedInOpportunities);
            refreshData?.();
            navigate({ to: `/${identifier}/opportunities` });

        } catch (error) {
            const err = error as AxiosError<any>;
            console.error(`Failed to ${isEdit ? "update" : "create"} pipeline:`, err);

            const responseMessage =
                err.response?.data?.message || "Something went wrong while submitting the form.";

            const fieldErrors = err.response?.data?.errors;

            if (fieldErrors && typeof fieldErrors === "object") {
                const messages = Object.values(fieldErrors)
                    .flat()
                    .filter((msg): msg is string => typeof msg === "string");

                if (messages.length > 0) {
                    messages.forEach((msg) => toast.error(msg, { duration: 3000 }));
                } else {
                    toast.error(responseMessage, { duration: 3000 });
                }
            } else {
                toast.error(responseMessage, { duration: 3000 });
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="space-y-4 max-h-[90vh] px-3">
            {( loading ) ? (
                // <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-2xl">
                //     <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                //     <p className="mt-2 text-gray-600 text-sm">
                //         {isEdit ? "Loading " : "Submitting"} pipeline data...
                //     </p>
                // </div>
                <Card className="w-full rounded-xl bg-white shadow-sm">
                    <CardContent className="grid grid-cols-12 gap-6 p-6">
                        {[...Array(9)].map((_, i) => (
                        <div key={i} className="col-span-12 sm:col-span-4 flex flex-col gap-2">
                            <div className="h-5 w-24 bg-gray-300 rounded animate-pulse"></div>
                            <div className="h-10 w-full bg-gray-200 rounded-md animate-pulse"></div>
                        </div>
                        ))}
                        <div className="col-span-12 mt-6 flex justify-end gap-4">
                            <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                            <div className="h-10 w-24 bg-gray-200 rounded-md animate-pulse"></div>
                        </div>
                    </CardContent>
                </Card>
            ) : (
            <>
                <div className="space-y-4 overflow-y-auto max-h-[70vh] p-0 sm:p-2">
                    {/* Pipeline Name */}
                    <div className="space-y-2">
                        <Label> {t("opportunity.add_opportunity.label_pipeline")}<span className="text-red-600 ml-[-6px]">*</span></Label>
                        <Input
                            placeholder={t("opportunity.add_opportunity.placeholder_pipeline")}
                            value={pipelineName}
                            maxLength={150}
                            className={`break-words ${nameError || duplicateNameError ? "border-destructive" : ""}`}
                            onChange={(e) => {
                                setPipelineName(e.target.value);
                                setNameError(null);
                            }}
                        />
                        {nameError && (
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {nameError}
                            </p>
                        )}
                        {duplicateNameError && (
                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                <AlertCircle className="w-4 h-4" />
                                {duplicateNameError}
                            </p>
                        )}
                        {checkingName && (
                            <p className="text-xs text-gray-500 mt-1">
                            {t("opportunity.add_opportunity.check_availability")}
                            </p>
                        )}
                    </div>

                    {/* Stages */}
                    <div className="flex items-end flex-col lg:flex-row w-full gap-2">
                        <div className="space-y-4 w-full lg:w-[520px]">
                            {stages.map((stage, index) => (
                                <div
                                    key={stage.id}
                                    className={`flex flex-row sm:flex-row items-start sm:items-center gap-2 sm:gap-4 w-full p-3 rounded-lg border border-gray-200 transition-all duration-200 ${draggedStage?.id === stage.id ? 'bg-blue-50' : 'bg-white'
                                        }`}
                                    draggable
                                    onDragStart={(e) => handleDragStart(e, stage)}
                                    onDragEnd={handleDragEnd}
                                    onDragOver={handleDragOver}
                                    onDragLeave={handleDragLeave}
                                    onDrop={(e) => handleDrop(e, stage)}
                                >
                                    {/* Drag Handle */}
                                    <div
                                        className="flex items-center justify-center p-0 sm:p-2 cursor-move text-gray-400 hover:text-gray-600 transition-colors flex-shrink-0 mb-3"
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, stage)}
                                    >
                                        <GripVertical className="w-5 h-5" />
                                    </div>

                                    <div className="flex-1 space-y-2 w-full lg:min-w-0">
                                        <Label>
                                        {t("opportunity.add_opportunity.stage")}{index + 1} {stage.isInitial && <span className="text-xs text-blue-500">({t('common.initial_stage')})<span className="text-red-600">*</span></span>}
                                        </Label>
                                        <Input
                                            placeholder= {t("opportunity.add_opportunity.placeholder_stage_name")}
                                            value={stage.name}
                                            maxLength={150}
                                            required
                                            className={stageErrors[stage.id] ? "border-destructive" : "text-xs w-full md:w-[320px] lg:w-[320px]"}
                                            onChange={(e) => {
                                                setStages(
                                                    stages.map((s) =>
                                                        s.id === stage.id ? { ...s, name: e.target.value } : s
                                                    )
                                                );
                                                // Clear error when user starts typing
                                                if (stageErrors[stage.id]) {
                                                    setStageErrors(prev => {
                                                        const newErrors = { ...prev };
                                                        delete newErrors[stage.id];
                                                        return newErrors;
                                                    });
                                                }
                                            }}
                                        />
                                        {stageErrors[stage.id] && (
                                            <p className="flex items-center gap-1 text-xs text-destructive mt-1">
                                                <AlertCircle className="w-4 h-4" />
                                                {stageErrors[stage.id]}
                                            </p>
                                        )}
                                    </div>

                                    {/* Fixed width delete button container */}
                                    <div className="flex-shrink-0 w-auto sm:w-28">
                                        {stages.length > 1 && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                className="w-full mt-0 sm:mt-0 text-red-500 hover:text-red-600 hover:bg-red-50 flex items-center justify-center gap-1.5"
                                                onClick={() => handleDeleteStage(stage.id)}
                                                disabled={stageDeleteLoading?.loading && stageDeleteLoading.stageId === stage.id}
                                            >
                                                <Trash2 className="w-4 h-4 flex-shrink-0" />
                                                <span className="text-sm hidden sm:block">
                                                    {(stageDeleteLoading?.loading && stageDeleteLoading.stageId === stage.id) ? t("common.deleting") : t("common.delete")}
                                                </span>
                                            </Button>
                                        )}
                                    </div>
                                </div>
                            ))}
                            <div ref={stagesEndRef} />
                        </div>
                        <Button
                            variant="ghost"
                            className="flex md:items-center gap-2 w-auto sm:w-auto mb-3"
                            onClick={handleAddStage}
                        >
                            <img src="/images/pipeline/addpipline.svg" alt="add-pipline" />  {t("opportunity.add_opportunity.add_stage")}
                        </Button>
                    </div>
                </div>

                {/* Actions */}
                <div className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        onClick={() => {
                            resetForm();
                            navigate({ to: `/${identifier}/opportunities` });
                        }}
                        className=""
                    >
                        {t("common.cancel")}
                        </Button>

                    <Button
                        onClick={handleSubmit}
                        className=" bg-[var(--crm-btn-color)] hover:bg-[var(--crm-btnHover-color)]"
                    >
                        {isEdit ? 
                        t("common.update") :  t("common.submit")}
                    </Button>
                </div>
            </>
            )}
        </div>
    )}
