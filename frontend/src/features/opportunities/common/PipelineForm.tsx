import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { AlertCircle, Trash2, GripVertical } from "lucide-react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { AxiosError } from "axios";
import { useOpportunitiesStore } from "@/stores/opportunitiesStore";
import { useNavigate, useParams } from "@tanstack/react-router";
import { cn } from "@/lib/utils";
import { bulkTransferOpportunities, checkPipelineNameExists, CreatePiplines, deleteStages, getByIdPipelines, getOpportunitiesByStage, updatePipeline, updatePipelineStages } from "@/api/Opportunity";
import { useTranslation } from "react-i18next"
import { Card, CardContent } from '@/components/ui/card'
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { getPipelines } from "@/api/Opportunity";
import { SearchableSelect } from "@/components/ui/searchable-dropdown";
import { ConfirmDialog } from "@/components/confirm-dialog";


export interface Stage {
    id: number;
    name: string;
    hidePie: boolean;
    hideFunnel: boolean;
    isInitial: boolean;
    isNew?: boolean;
    opportunities_count?: number;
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
        { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true, isNew: true },
    ]);
    const [loading, setLoading] = useState(false);
    const [nameError, setNameError] = useState<string | null>(null);
    const [stageErrors, setStageErrors] = useState<Record<number, string>>({});
    const [draggedStage, setDraggedStage] = useState<Stage | null>(null);
    const [stageDeleteLoading, setStageDeleteLoading] = useState<{ stageId: number, loading: boolean }>({ stageId: 0, loading: false });
    const [duplicateNameError, setDuplicateNameError] = useState<string | null>(null);
    const [checkingName, setCheckingName] = useState(false);
    const [persistedStageIds, setPersistedStageIds] = useState<number[]>([]);
    const { t, i18n } = useTranslation();

    // New states for Copy Mode
    const [setupMode, setSetupMode] = useState<'create' | 'copy'>('create');
    const [templatePipelineId, setTemplatePipelineId] = useState<string | null>(null);
    const [templateStages, setTemplateStages] = useState<Stage[]>([]);
    const [selectedStageIds, setSelectedStageIds] = useState<Set<number>>(new Set());
    const [allowEditingAfterCopy, setAllowEditingAfterCopy] = useState(false);
    const [allPipelines, setAllPipelines] = useState<any[]>([]);
    const [fetchingStages, setFetchingStages] = useState(false);
    const [pipelineSearchResults, setPipelineSearchResults] = useState<{ label: string; value: string }[]>([]);
    const [isSearchingPipelines, setIsSearchingPipelines] = useState(false);
    const [isFetchingInitialPipelines, setIsFetchingInitialPipelines] = useState(true);
    const [confirmCopyOpen, setConfirmCopyOpen] = useState(false);
    const [confirmDeleteStageOpen, setConfirmDeleteStageOpen] = useState(false);
    const [stageToDelete, setStageToDelete] = useState<Stage | null>(null);
    const [transferStageId, setTransferStageId] = useState<number | null>(null);
    const [isTransferring, setIsTransferring] = useState(false);
    const [originalStages, setOriginalStages] = useState<Stage[]>([]);

    const fetchStageOpportunityIds = async (stageId: number, stageName: string) => {
        try {
            const params: any = {
                tenantname: identifier,
                pipeline_id: pipeline_id,
                stage_id: stageId,
                view: 'grid',
            };
            const response = await getOpportunitiesByStage(params);
            const stageData = response[stageName];
            const ids: number[] = [];
            if (stageData) {
                Object.keys(stageData).forEach(key => {
                    if (!isNaN(Number(key)) && stageData[key].opportunity_id) {
                        ids.push(Number(stageData[key].opportunity_id));
                    }
                });
            }
            return ids;
        } catch (error) {
            console.error("Failed to fetch stage opportunities:", error);
            return [];
        }
    };

    const handleTransferOpportunities = async () => {
        if (!stageToDelete || !transferStageId) return;

        setIsTransferring(true);
        try {
            const opportunityIds = await fetchStageOpportunityIds(stageToDelete.id, stageToDelete.name);

            if (opportunityIds.length > 0) {
                await bulkTransferOpportunities({
                    opportunity_ids: opportunityIds,
                    opportunity_stage_id: transferStageId
                });
                toast.success(t("opportunity.add_opportunity.transfer_success", "Opportunities transferred successfully"), { duration: 3000 });
            } else {
                toast.info(t("opportunity.add_opportunity.no_opportunities_to_transfer", "No opportunities found to transfer"), { duration: 3000 });
            }

            // Move counts locally
            const count = opportunityIds.length || (stageToDelete.opportunities_count ?? 0);
            setStages(prev => prev.map(s => {
                if (s.id === transferStageId) return { ...s, opportunities_count: (s.opportunities_count || 0) + count };
                if (s.id === stageToDelete.id) return { ...s, opportunities_count: 0 };
                return s;
            }));

            // Update stageToDelete to 0 count so UI moves to the next step
            setStageToDelete({ ...stageToDelete, opportunities_count: 0 });
        } catch (error) {
            console.error(error);
            toast.error(t("opportunity.transfer_failed", "Failed to transfer opportunities"), { duration: 3000 });
        } finally {
            setIsTransferring(false);
        }
    };

    const truncate = useCallback(
        (text: string, max = 30) => (text.length > max ? text.slice(0, max) + "..." : text),
        []
    );

    const fetchAllPipelines = useCallback(async () => {
        try {
            const data = await getPipelines({ limit: "" }, i18n.language);
            const filteredData = (data || []).filter((p: any) =>
                !(isEdit && editDataId && p.id?.toString() === editDataId.toString())
            );
            setAllPipelines(filteredData);
            setPipelineSearchResults(filteredData.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
        } catch (error) {
            console.error("Failed to fetch pipelines:", error);
        } finally {
            setIsFetchingInitialPipelines(false);
        }
    }, [i18n.language, truncate, isEdit, editDataId]);

    useEffect(() => {
        fetchAllPipelines();
    }, [fetchAllPipelines, isEdit, editDataId]);

    useEffect(() => {
        if (setupMode === 'copy') {
            fetchAllPipelines();
        }
    }, [setupMode, fetchAllPipelines]);

    const handlePipelineSearch = useCallback(async (query: string) => {
        setIsSearchingPipelines(true);
        try {
            const res = await getPipelines({ name: query, limit: 10 }, i18n.language);
            const filteredRes = (res || []).filter((p: any) =>
                !(isEdit && editDataId && p.id?.toString() === editDataId.toString())
            );
            setPipelineSearchResults(filteredRes.map((p: any) => ({ label: truncate(p.name), value: p.id.toString() })));
        } catch (error) {
            console.error("Failed to search pipelines", error);
        } finally {
            setIsSearchingPipelines(false);
        }
    }, [i18n.language, truncate, isEdit, editDataId]);

    const mergedPipelineOptions = useMemo(() => {
        const optionsMap = new Map<string, { label: string; value: string }>();

        if (templatePipelineId) {
            const inInitial = (allPipelines || []).find((p: any) => p.id.toString() === templatePipelineId.toString());
            const inSearch = (pipelineSearchResults || []).find((p: any) => p.value === templatePipelineId.toString());

            const pipe = inInitial || (inSearch ? { name: inSearch.label, id: inSearch.value } : null);

            if (pipe) {
                optionsMap.set(templatePipelineId.toString(), {
                    label: truncate((pipe as any).name || (pipe as any).label),
                    value: templatePipelineId.toString()
                });
            }
        }

        (pipelineSearchResults || []).forEach((opt) => {
            if (!optionsMap.has(opt.value)) {
                optionsMap.set(opt.value, opt);
            }
        });

        return Array.from(optionsMap.values());
    }, [templatePipelineId, allPipelines, pipelineSearchResults]);

    useEffect(() => {
        const fetchTemplateStages = async () => {
            if (setupMode === 'copy' && templatePipelineId) {
                setFetchingStages(true);
                try {
                    const data = await getByIdPipelines(templatePipelineId);
                    const stagesData = data.stages || [];
                    setTemplateStages(stagesData);
                    const allIds = new Set<number>(stagesData.map((s: any) => s.id));
                    setSelectedStageIds(allIds);

                    // If allow editing is checked, clone into the main stages state
                    if (allowEditingAfterCopy) {
                        setStages(stagesData.map((s: any, idx: number) => ({
                            id: s.id,
                            name: s.name,
                            hidePie: false,
                            hideFunnel: false,
                            isInitial: idx === 0,
                            isNew: true
                        })));
                    }
                } catch (error) {
                    console.error("Failed to fetch template stages:", error);
                    toast.error(t("opportunity.pipeline_load_failed"), { duration: 3000 });
                } finally {
                    setFetchingStages(false);
                }
            }
        };
        fetchTemplateStages();
    }, [templatePipelineId, setupMode, i18n.language]);

    useEffect(() => {
        // Re-validate form when language changes to update error messages
        if (nameError || Object.keys(stageErrors).length > 0) {
            validateForm();
        }
    }, [i18n.language]); // Trigger when language changes
    const validateForm = () => {
        let hasError = false;
        let newNameError: string | null = null;
        if (!pipelineName.trim()) {
            newNameError = t("opportunity.add_opportunity.pipeline_required");
        } else if (!/^[a-zA-Z0-9\s]+$/.test(pipelineName.trim())) {
            newNameError = "No special characters and emojis are allowed";
        }
        const newStageErrors: Record<number, string> = {};

        if (newNameError) {
            setNameError(newNameError);
            hasError = true;
        } else {
            setNameError(null);
        }

        const seenStageNames = new Set<string>();

        stages.forEach(stage => {
            if (!stage.name.trim()) {
                newStageErrors[stage.id] = t("opportunity.add_opportunity.stage_required");
                hasError = true;
            } else {
                const normalizedName = stage.name.trim().toLowerCase().replace(/\s+/g, ' ');
                if (seenStageNames.has(normalizedName)) {
                    newStageErrors[stage.id] = t("opportunity.add_opportunity.duplicate_stage_name") || "Duplicate stage name";
                    hasError = true;
                } else {
                    seenStageNames.add(normalizedName);
                }
            }
        });

        setStageErrors(newStageErrors);
        return !hasError;
    };
    const validatePipelineName = async (name: string) => {
        if (!name.trim()) {
            setDuplicateNameError(null);
            return true;
        }

        const normalizedInput = name.trim().toLowerCase().replace(/\s+/g, ' ');
        const isDuplicateLocal = allPipelines.some(
            (p: any) => p.name?.trim().toLowerCase().replace(/\s+/g, ' ') === normalizedInput
        );

        if (isDuplicateLocal) {
            setDuplicateNameError(t("opportunity.add_opportunity.duplicate_pipeline_name"));
            return false;
        }

        if (isEdit) {
            setDuplicateNameError(null);
            return true;
        }

        setCheckingName(true);
        try {
            const exists = await checkPipelineNameExists(name.trim());

            if (exists) {
                setDuplicateNameError(t("opportunity.add_opportunity.duplicate_pipeline_name"));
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
                            isNew: false,
                            opportunities_count: stage.opportunities_count || 0,
                        })) || [
                            { id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true, isNew: true },
                        ];
                    setStages(formattedStages);
                    setOriginalStages(formattedStages);
                    setPersistedStageIds(data.stages?.map((s: any) => s.id) || []);
                } catch {
                    toast.error("Failed to load pipeline data", { duration: 3000 });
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

    const hasOpportunitiesInCurrentPipeline = useMemo(() => {
        if (!isEdit) return false;
        return originalStages.some(
            (stage) => (stage.opportunities_count ?? 0) > 0
        );
    }, [isEdit, originalStages]);

    const resetForm = () => {
        setPipelineName("");
        setStages([{ id: 1, name: "", hidePie: false, hideFunnel: false, isInitial: true, isNew: true }]);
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
            isNew: true,
        };
        setStages([...stages, newStage]);
    };

    const executeDeleteStage = async (id: number) => {
        const stageToDeleteLocal = stages.find(s => s.id === id);
        const shouldDeleteFromServer =
            stageToDeleteLocal &&
            !stageToDeleteLocal.isNew &&
            !(setupMode === 'copy' && allowEditingAfterCopy);
        if (shouldDeleteFromServer) {
            setStageDeleteLoading({ stageId: id, loading: true })
            try {
                await deleteStages(id)
                setPersistedStageIds(prev => prev.filter(pid => pid !== id));
            } catch (error) {
                console.log(error);
                setStageDeleteLoading({ stageId: 0, loading: false });
                return;
            } finally {
                setStageDeleteLoading({ stageId: 0, loading: false })
            }
        }

        const updatedStages = stages.filter((stage) => stage.id !== id);
        const finalStages = updatedStages.map((stage, index) => {
            return {
                ...stage,
                isInitial: index === 0,
            };
        });
        setStages(finalStages);

        // Remove error for deleted stage
        setStageErrors(prev => {
            const newErrors = { ...prev };
            delete newErrors[id];
            return newErrors;
        });
        setStageToDelete(null);
        setTransferStageId(null);
        setConfirmDeleteStageOpen(false);
    };

    const handleDeleteStage = (id: number) => {
        if (stages.length <= 1) {
            toast.error("At least one stage is required", { duration: 3000 });
            return;
        }

        const stage = stages.find(s => s.id === id);
        if (stage) {
            setStageToDelete(stage);
            setTransferStageId(null);
            setConfirmDeleteStageOpen(true);
        }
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

    const handleSubmit = async (options?: { skipConfirm?: boolean }) => {
        const skipConfirm = options?.skipConfirm ?? false;
        let hasError = false;

        // Validate pipeline name
        if (!pipelineName.trim()) {
            setNameError(t("opportunity.add_opportunity.pipeline_required"));
            hasError = true;
        } else if (!/^[a-zA-Z0-9\s]+$/.test(pipelineName.trim())) {
            setNameError("No special characters and emojis are allowed");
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

        const newStageErrors: Record<number, string> = {};

        if (setupMode === 'create' || (setupMode === 'copy' && allowEditingAfterCopy)) {
            const seenStageNames = new Set<string>();
            stages.forEach(stage => {
                if (!stage.name.trim()) {
                    newStageErrors[stage.id] = t("opportunity.add_opportunity.stage_required");
                    hasError = true;
                } else {
                    const normalizedName = stage.name.trim().toLowerCase().replace(/\s+/g, ' ');
                    if (seenStageNames.has(normalizedName)) {
                        newStageErrors[stage.id] = t("opportunity.add_opportunity.duplicate_stage_name") || "Duplicate stage name";
                        hasError = true;
                    } else {
                        seenStageNames.add(normalizedName);
                    }
                }
            });
        } else {
            if (!templatePipelineId) {
                toast.error(t("opportunity.add_opportunity.select_pipeline_to_copy"), { duration: 3000 });
                hasError = true;
            } else if (selectedStageIds.size === 0) {
                toast.error(t("opportunity.add_opportunity.select_at_least_one_stage"), { duration: 3000 });
                hasError = true;
            }
        }
        setStageErrors(newStageErrors);

        if (hasError) return;

        if (!skipConfirm && setupMode === 'copy' && hasOpportunitiesInCurrentPipeline) {
            setConfirmCopyOpen(true);
            return;
        }

        let finalStagesPayload: any[];

        if (setupMode === 'create' || (setupMode === 'copy' && allowEditingAfterCopy)) {
            // Source of truth is the 'stages' state
            if (isEdit) {
                // For edit, existing stages have real IDs, new ones have id: 0
                // Point 1: Ensure new stages go to the end
                const existingStages = stages.filter(s => !s.isNew);
                const newlyAddedStages = stages.filter(s => s.isNew);

                finalStagesPayload = [
                    ...existingStages.map((s, index) => ({
                        id: s.id,
                        name: s.name.trim(),
                        order: index + 1
                    })),
                    ...newlyAddedStages.map((s, index) => ({
                        id: 0,
                        name: s.name.trim(),
                        order: existingStages.length + index + 1
                    }))
                ];
            } else {
                // For create mode, stages can be either strings or objects with order
                finalStagesPayload = stages.map((s, index) => ({
                    name: s.name.trim(),
                    order: index + 1
                }));
            }
        } else {
            // setupMode === 'copy' && !allowEditingAfterCopy
            // Source of truth is templateStages filtered by selectedStageIds
            const filteredTemplateStages = templateStages.filter(s => selectedStageIds.has(s.id));
            if (isEdit) {
                // These are newly copied stages for an existing pipeline, so they are new (id: 0)
                finalStagesPayload = filteredTemplateStages.map((s, index) => ({
                    id: 0,
                    name: s.name.trim(),
                    order: index + 1
                }));
            } else {
                finalStagesPayload = filteredTemplateStages.map((s, index) => ({
                    name: s.name.trim(),
                    order: index + 1
                }));
            }
        }

        const payload: any = {
            name: pipelineName.trim(),
            stages: finalStagesPayload,
        };

        if (isEdit && setupMode === 'copy') {
            payload.delete_stage_ids = persistedStageIds;
        }

        const orderPayloadItems = stages
            .filter(s => !s.isNew) // Only include stages that already exist in DB
            .map((stage, index) => ({
                id: stage.id,
                order: index + 1,
            }));

        const reorderPayload = (isEdit && (setupMode === 'create' || allowEditingAfterCopy) && orderPayloadItems.length > 0) ? {
            pipline_id: pipeline_id,
            order: orderPayloadItems,
        } : null

        setLoading(true);

        try {
            if (isEdit && editDataId) {
                const response = await updatePipeline(editDataId, payload)

                if (response && reorderPayload)
                    await updatePipelineStages(reorderPayload);
                toast.success(t("opportunity.pipeline_updated_successfully"), { duration: 3000 });
                setSelectedPipeline(editDataId)
            } else {
                const newPipeline = await CreatePiplines(payload)
                toast.success(t("opportunity.pipeline_added_successfully"), { duration: 3000 });
                if (newPipeline && newPipeline.id) {
                    setSelectedPipeline(newPipeline.id)
                }
            }

            await fetchAllPipelines();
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
            {(loading) ? (
                // <div className="fixed inset-0 bg-white bg-opacity-60 z-50 flex flex-col items-center justify-center rounded-2xl">
                //     <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                //     <p className="mt-2 text-gray-600 text-sm">
                //         {isEdit ? "Loading " : "Submitting"} pipeline data...
                //     </p>
                // </div>
                <Card className="w-full rounded-xl bg-white shadow-sm">
                    <CardContent className="grid grid-cols-12 gap-6 p-6">
                        {[...Array(12)].map((_, i) => (
                            <div key={i} className="col-span-12 sm:col-span-6 lg:col-span-4 2xl:col-span-3 flex flex-col gap-2">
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
                    <div className="space-y-6 overflow-y-auto max-h-[75vh] p-0 sm:p-2">
                        {/* Pipeline Name */}
                        <div className="space-y-2">
                            <Label className="text-sm font-medium"> {t("opportunity.add_opportunity.label_pipeline")}<span className="text-red-600">*</span></Label>
                            <Input
                                placeholder={t("dashboard.pipelineName")}
                                value={pipelineName}
                                maxLength={50}
                                className={`break-words h-[36px] ${nameError || duplicateNameError ? "border-destructive" : "border-gray-200"}`}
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

                        {/* Stage Setup Mode Selection - Only show in Create Mode */}
                        {!isEdit && (
                            <div className="space-y-3">
                                <Label className="text-sm font-medium">
                                    {t("opportunity.add_opportunity.pipeline_setup_mode")} <span className="text-red-600">*</span>
                                </Label>
                                <p className="text-xs text-gray-500">
                                    {t("opportunity.add_opportunity.setup_mode_description")}
                                </p>
                                <RadioGroup
                                    defaultValue="create"
                                    value={setupMode}
                                    onValueChange={(val: 'create' | 'copy') => setSetupMode(val)}
                                    className="flex flex-col sm:flex-row gap-6 mt-2"
                                >
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="create" id="r1" />
                                        <Label htmlFor="r1" className="font-normal cursor-pointer">
                                            {t("opportunity.add_opportunity.create_new_stages")}
                                        </Label>
                                    </div>
                                    <div className="flex items-center space-x-2">
                                        <RadioGroupItem value="copy" id="r2" disabled={!isFetchingInitialPipelines && allPipelines.length === 0} />
                                        <Label htmlFor="r2" className={cn("font-normal", (!isFetchingInitialPipelines && allPipelines.length === 0) ? "opacity-50 cursor-not-allowed" : "cursor-pointer")}>
                                            {t("opportunity.add_opportunity.copy_stages_from_existing")}
                                            {isFetchingInitialPipelines && <span className="ml-2 inline-block animate-spin h-3 w-3 border-2 border-gray-400 border-t-transparent rounded-full" />}
                                        </Label>
                                    </div>
                                </RadioGroup>
                                <p className="text-xs text-gray-400 mt-1">
                                    {t("opportunity.add_opportunity.reuse_stages_help")}
                                </p>
                            </div>
                        )}

                        <div className={cn("grid grid-cols-1 gap-6 pt-2", !isEdit && "md:grid-cols-2")}>
                            {/* LEFT COLUMN: CREATE MODE / EDITABLE LIST */}
                            <div className={cn(
                                "space-y-4 transition-all duration-300 rounded-xl border p-4 bg-gray-50/30",
                                (setupMode === 'copy' && !allowEditingAfterCopy) && "opacity-40 pointer-events-none grayscale-[0.5]"
                            )}>
                                <div className="space-y-3">
                                    {stages.map((stage, index) => (
                                        <div
                                            key={stage.id}
                                            className={cn(
                                                "flex flex-col gap-2 p-3 bg-white rounded-lg border border-gray-100 shadow-sm transition-all",
                                                draggedStage?.id === stage.id && "ring-2 ring-blue-500 scale-[1.02] shadow-md"
                                            )}
                                            draggable
                                            onDragStart={(e) => handleDragStart(e, stage)}
                                            onDragEnd={handleDragEnd}
                                            onDragOver={handleDragOver}
                                            onDragLeave={handleDragLeave}
                                            onDrop={(e) => handleDrop(e, stage)}
                                        >
                                            <div className="flex items-center justify-between">
                                                <div className="flex items-center gap-2">
                                                    <GripVertical className="w-4 h-4 text-gray-400 cursor-move" />
                                                    <span className="text-sm font-semibold">
                                                        {t("opportunity.add_opportunity.stage")} {index + 1}
                                                    </span>
                                                    {stage.isInitial && (
                                                        <span className="text-xs text-blue-500 font-medium">
                                                            ({t('common.initial_stage')})*
                                                        </span>
                                                    )}
                                                </div>
                                                {stages.length > 1 && (
                                                    <Button
                                                        variant="ghost"
                                                        size="icon"
                                                        className="h-7 w-7 text-gray-400 hover:text-red-500 hover:bg-red-50"
                                                        onClick={() => handleDeleteStage(stage.id)}
                                                        disabled={stageDeleteLoading.loading && stageDeleteLoading.stageId === stage.id}
                                                    >
                                                        {stageDeleteLoading.loading && stageDeleteLoading.stageId === stage.id ? (
                                                            <span className="animate-spin h-3 w-3 border-2 border-red-500 border-t-transparent rounded-full" />
                                                        ) : (
                                                            <Trash2 className="h-4 w-4" />
                                                        )}
                                                    </Button>
                                                )}
                                            </div>
                                            <div className="pl-6">
                                                <Input
                                                    placeholder={t("opportunity.add_opportunity.placeholder_stage_name")}
                                                    value={stage.name}
                                                    className={cn(
                                                        "h-[36px] text-sm shadow-none focus-visible:ring-1",
                                                        stageErrors[stage.id] && "border-destructive focus-visible:ring-destructive"
                                                    )}
                                                    onChange={(e) => {
                                                        setStages(stages.map(s => s.id === stage.id ? { ...s, name: e.target.value } : s));
                                                        if (stageErrors[stage.id]) {
                                                            const newErrors = { ...stageErrors };
                                                            delete newErrors[stage.id];
                                                            setStageErrors(newErrors);
                                                        }
                                                    }}
                                                    maxLength={50}
                                                />
                                                {stageErrors[stage.id] && (
                                                    <p className="text-[10px] text-destructive mt-1 ml-1 font-medium">
                                                        {stageErrors[stage.id]}
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                                <Button
                                    variant="ghost"
                                    className="w-full border-dashed border-2 hover:bg-blue-50 hover:text-blue-600 hover:border-blue-200 mt-2 h-11 transition-colors"
                                    onClick={handleAddStage}
                                >
                                    <img src="/images/pipeline/addpipline.svg" alt="add" className="w-4 h-4 mr-2" />
                                    {t("opportunity.add_opportunity.add_stage")}
                                </Button>
                            </div>

                            {/* RIGHT COLUMN: COPY MODE */}
                            <div className={cn(
                                "space-y-4 transition-opacity duration-200 rounded-xl border p-4 bg-gray-50/30",
                                setupMode === 'create' && "opacity-40 pointer-events-none"
                            )}>
                                <div className="space-y-2">
                                    <SearchableSelect
                                        value={templatePipelineId?.toString() || ""}
                                        onValueChange={(val) => setTemplatePipelineId(val)}
                                        onSearch={handlePipelineSearch}
                                        searchResults={mergedPipelineOptions}
                                        isLoading={isSearchingPipelines}
                                        placeholder={t("opportunity.switch_tab.select_a_pipeline")}
                                        searchPlaceholder={t("common.search_pipeline")}
                                        className="w-full"
                                    />
                                </div>

                                <div className="space-y-3 pt-2">
                                    <p className="text-xs text-gray-500 italic">
                                        {t("opportunity.add_opportunity.copy_warning")}
                                    </p>

                                    <div className="space-y-2 bg-white rounded-lg border border-gray-100 p-3 max-h-[300px] overflow-y-auto shadow-sm">
                                        {fetchingStages ? (
                                            <div className="flex flex-col gap-2 p-2">
                                                {[1, 2, 3].map(i => <div key={i} className="h-4 w-full bg-gray-100 animate-pulse rounded" />)}
                                            </div>
                                        ) : templateStages.length > 0 ? (
                                            templateStages.map((s) => (
                                                <div key={s.id} className="flex items-center space-x-3 py-1">
                                                    <Checkbox
                                                        id={`stage-${s.id}`}
                                                        checked={selectedStageIds.has(s.id)}
                                                        onCheckedChange={(checked) => {
                                                            const newSet = new Set(selectedStageIds);
                                                            if (checked) newSet.add(s.id);
                                                            else newSet.delete(s.id);
                                                            setSelectedStageIds(newSet);
                                                        }}
                                                    />
                                                    <Label htmlFor={`stage-${s.id}`} className="text-sm font-normal cursor-pointer select-none">
                                                        {s.name}
                                                    </Label>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-xs text-gray-400 py-4 text-center">
                                                {templatePipelineId ? t("common.no_data_found") : t("opportunity.add_opportunity.no_data_found")}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex items-center space-x-3 pt-2">
                                        <Checkbox
                                            id="allow-edit"
                                            checked={allowEditingAfterCopy}
                                            onCheckedChange={(val) => {
                                                const checked = !!val;
                                                setAllowEditingAfterCopy(checked);
                                                if (checked && templatePipelineId && templateStages.length > 0) {
                                                    // Immediately sync if template is already loaded
                                                    setStages(templateStages.filter(s => selectedStageIds.has(s.id)).map((s, idx) => ({
                                                        id: s.id,
                                                        name: s.name,
                                                        hidePie: false,
                                                        hideFunnel: false,
                                                        isInitial: idx === 0,
                                                        isNew: true
                                                    })));
                                                }
                                            }}
                                        />
                                        <Label htmlFor="allow-edit" className="text-xs font-normal cursor-pointer select-none">
                                            {t("opportunity.add_opportunity.allow_editing_after_copy")}
                                        </Label>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-end gap-3 pt-4 pt-6 border-t mt-6">
                        <Button
                            variant="outline"
                            onClick={() => {
                                resetForm();
                                navigate({ to: `/${identifier}/opportunities` });
                            }}
                            disabled={loading}
                            className=""
                        >
                            {t("common.cancel")}
                        </Button>

                        <Button
                            onClick={() => handleSubmit()}
                            disabled={loading || checkingName || !!duplicateNameError}
                            className="bg-(--crm-btn-color) hover:bg-(--crm-btnHover-color)"
                        >
                            {loading ? (
                                <span className="flex items-center gap-2">
                                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                                    {t("common.submitting")}
                                </span>
                            ) : isEdit ? t("common.update") : t("common.submit")}
                        </Button>
                    </div>
                </>
            )}
            <ConfirmDialog
                open={confirmCopyOpen}
                onOpenChange={setConfirmCopyOpen}
                title={t("opportunity.add_opportunity.copy_replace_title")}
                desc={t("opportunity.add_opportunity.copy_replace_desc")}
                cancelBtnText={t("common.cancel")}
                confirmText={t("common.continue")}
                disabled={loading}
                isLoading={loading}
                handleConfirm={() => {
                    setConfirmCopyOpen(false);
                    handleSubmit({ skipConfirm: true });
                }}
            />
            <ConfirmDialog
                open={confirmDeleteStageOpen}
                onOpenChange={setConfirmDeleteStageOpen}
                title={
                    (stageToDelete?.opportunities_count ?? 0) > 0
                        ? t('opportunity.add_opportunity.stage_has_opportunities_transfer_title')
                        : t('opportunity.add_opportunity.confirm_delete_stage')
                }
                desc={
                    (stageToDelete?.opportunities_count ?? 0) > 0
                        ? t('opportunity.add_opportunity.stage_has_opportunities_transfer_desc', "Before deleting, we'll check if there are any Deals associated with this stage. In that case we'll transfer those Deals to another stage you choose from the below drop-down.")
                        : t('opportunity.add_opportunity.stage_delete_confirm')
                }
                cancelBtnText={t("common.cancel")}
                confirmText={
                    (stageToDelete?.opportunities_count ?? 0) > 0
                        ? t("common.transfer", "Transfer")
                        : t("common.delete", "Delete")
                }
                destructive={(stageToDelete?.opportunities_count ?? 0) === 0}
                disabled={stageDeleteLoading.loading || isTransferring}
                isLoading={stageDeleteLoading.loading || isTransferring}
                handleConfirm={() => {
                    if (stageToDelete) {
                        const hasOpportunities = (stageToDelete.opportunities_count ?? 0) > 0;
                        if (hasOpportunities && !stageToDelete.isNew) {
                            if (!transferStageId) {
                                toast.error(t('opportunity.add_opportunity.select_transfer_stage_error', 'Please select a stage to transfer opportunities'), { duration: 3000 });
                                return;
                            }
                            handleTransferOpportunities();
                        } else {
                            executeDeleteStage(stageToDelete.id);
                        }
                    }
                }}
                className="bg-white"
            >
                {(stageToDelete?.opportunities_count ?? 0) > 0 && !stageToDelete?.isNew && (
                    <div className="mt-4">
                        <Label className="text-sm font-medium mb-2 block">
                            {t('opportunity.add_opportunity.transfer_to_stage', 'Transfer to Stage')} <span className="text-red-600">*</span>
                        </Label>
                        <SearchableSelect
                            value={transferStageId?.toString() || ""}
                            onValueChange={(val) => setTransferStageId(Number(val))}
                            options={stages
                                .filter(s => String(s.id) !== String(stageToDelete?.id) && !s.isNew)
                                .map(s => ({ label: s.name, value: s.id.toString() }))}
                            searchPlaceholder={t("common.search", "Search")}
                            placeholder={t("opportunity.add_opportunity.select_stage", "Select stage")}
                            isLoading={false}
                            className="w-full"
                        />
                    </div>
                )}
            </ConfirmDialog>
        </div>
    )
}
