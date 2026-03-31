"use client"

import { useEffect, useState, useRef, useCallback, useMemo, createContext, useContext } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"
// import MessageSquareMoreIcon from '@/assets/Opportunity/MessageSquareMoreIcon.svg'
// import TaskIcon from '@/assets/Opportunity/TaskIcon.svg'
// import NotesIcon from '@/assets/Opportunity/NotesIcon.svg'
// import EmailIcon from '@/assets/Opportunity/EmailIcon.svg'
import DollorIcon from '@/assets/Opportunity/dollorIcon.svg'
import BusinessName from '@/assets/Opportunity/businessName.svg'
import BusinessSource from '@/assets/Opportunity/businessSource.svg'
import OpportunityAmount from '@/assets/Opportunity/opportunityAmount.svg'
import { CirclePlus, Loader2, Mail, MessageSquareMore, Notebook, NotepadText, Phone, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useNavigate, useParams } from '@tanstack/react-router'
import { getOpportunitiesByStage, getOpportunityStages, reorderOpportunity, updateOpportunity, deleteOpportunity } from "@/api/Opportunity"
import { toast } from "sonner"
import { useOpportunitiesStore } from "@/stores/opportunitiesStore"
import { AddOpportunityDialog } from "./AddOpportunityDialog"
import { EmptyCardState } from "@/features/contacts/components/EmptyCard/EmptyState"
import showEmptyIconOpportunity from "@/assets/Opportunity/tableListEmptyOpportunity.svg"
import { Separator } from "@/components/ui/separator"
import { useMutation, useQuery, useQueryClient, keepPreviousData } from "@tanstack/react-query"
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip"
import { buildApiParams } from "./FiltersPanel"
import { useTranslation } from "react-i18next"
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"

// Context to pass delete handler down to DraggableCard without prop drilling
const KanbanDeleteContext = createContext<(dealId: string, dealName: string) => void>(() => {});


type Deal = {
    id: string
    name: string
    opp_name: string
    business: string
    value: string
    owner: { name: string; avatar: string; fallback: string }
    status: "Open" | "Lost" | "Abandon" | "Won"
    avatar: string
    contact_id: string
    source: string
    email?: string
    phone_no?: string
}

type Column = {
    id: string
    title: string
    color: string
    deals: Deal[]
    pipeline: {
        id: number
        name: string
        stages: { id: number; name: string }[]
    }
    totalAmount: number
    count: number
    currentPage: number
    hasMore: boolean
    isLoadingMore: boolean
}

// Drag state tracker
let dragInProgress = false;

// Module-level drag clone cleanup — works even if the component unmounts during drop
function cleanupAllDragClones() {
    document.querySelectorAll('[data-drag-clone="true"]').forEach(el => {
        if (document.body.contains(el)) {
            document.body.removeChild(el);
        }
    });
    // Also restore opacity on any dimmed source cards
    document.querySelectorAll('[data-drag-source="true"]').forEach(el => {
        (el as HTMLElement).style.opacity = '1';
        el.removeAttribute('data-drag-source');
    });
}

// Throttle utility function
function throttle<T extends (...args: any[]) => any>(
    func: T,
    delay: number
): (...args: Parameters<T>) => void {
    let timeoutId: NodeJS.Timeout | null = null;
    let lastRan = 0;

    return function (this: ThisParameterType<T>, ...args: Parameters<T>) {
        const now = Date.now();

        if (now - lastRan >= delay) {
            func.apply(this, args);
            lastRan = now;
        } else {
            if (timeoutId) clearTimeout(timeoutId);
            timeoutId = setTimeout(() => {
                func.apply(this, args);
                lastRan = Date.now();
            }, delay - (now - lastRan));
        }
    };
}

// Auto-scroll hook using document-level dragover listener for reliability
// This approach works regardless of which child element the cursor is over
function useAutoScroll(
    scrollRef: React.RefObject<HTMLElement | null>,
    direction: 'horizontal' | 'vertical' = 'vertical',
    edgeThreshold: number = 80,
    maxSpeed: number = 18
) {
    const rafRef = useRef<number | null>(null);
    const speedRef = useRef(0);
    const activeRef = useRef(false);

    const computeSpeed = useCallback((clientX: number, clientY: number) => {
        const el = scrollRef.current;
        if (!el) return 0;

        const rect = el.getBoundingClientRect();

        // Check if cursor is within the element bounds (with some tolerance)
        const isWithinBounds = direction === 'horizontal'
            ? (clientX >= rect.left - 10 && clientX <= rect.right + 10 && clientY >= rect.top && clientY <= rect.bottom)
            : (clientX >= rect.left && clientX <= rect.right && clientY >= rect.top - 10 && clientY <= rect.bottom + 10);

        if (!isWithinBounds) return 0;

        if (direction === 'horizontal') {
            const distFromLeft = clientX - rect.left;
            const distFromRight = rect.right - clientX;

            if (distFromLeft < edgeThreshold && el.scrollLeft > 0) {
                return -maxSpeed * Math.pow(1 - distFromLeft / edgeThreshold, 1.5);
            } else if (distFromRight < edgeThreshold && el.scrollLeft < el.scrollWidth - el.clientWidth) {
                return maxSpeed * Math.pow(1 - distFromRight / edgeThreshold, 1.5);
            }
        } else {
            const distFromTop = clientY - rect.top;
            const distFromBottom = rect.bottom - clientY;

            if (distFromTop < edgeThreshold && el.scrollTop > 0) {
                return -maxSpeed * Math.pow(1 - distFromTop / edgeThreshold, 1.5);
            } else if (distFromBottom < edgeThreshold && el.scrollTop < el.scrollHeight - el.clientHeight) {
                return maxSpeed * Math.pow(1 - distFromBottom / edgeThreshold, 1.5);
            }
        }
        return 0;
    }, [scrollRef, direction, edgeThreshold, maxSpeed]);

    const startTick = useCallback(() => {
        if (rafRef.current) return;
        const tick = () => {
            const el = scrollRef.current;
            if (!el || speedRef.current === 0 || !activeRef.current) {
                rafRef.current = null;
                return;
            }
            if (direction === 'horizontal') {
                el.scrollLeft += speedRef.current;
            } else {
                el.scrollTop += speedRef.current;
            }
            rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
    }, [scrollRef, direction]);

    const activate = useCallback(() => {
        activeRef.current = true;

        const handleDragOver = (e: DragEvent) => {
            const speed = computeSpeed(e.clientX, e.clientY);
            speedRef.current = speed;
            if (speed !== 0) {
                startTick();
            } else if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };

        const handleDragEnd = () => {
            deactivate();
        };

        const deactivate = () => {
            activeRef.current = false;
            speedRef.current = 0;
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            document.removeEventListener('dragover', handleDragOver);
            document.removeEventListener('dragend', handleDragEnd);
            document.removeEventListener('drop', handleDragEnd);
        };

        document.addEventListener('dragover', handleDragOver);
        document.addEventListener('dragend', handleDragEnd);
        document.addEventListener('drop', handleDragEnd);

        return deactivate;
    }, [computeSpeed, startTick]);

    const deactivate = useCallback(() => {
        activeRef.current = false;
        speedRef.current = 0;
        if (rafRef.current) {
            cancelAnimationFrame(rafRef.current);
            rafRef.current = null;
        }
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            activeRef.current = false;
            if (rafRef.current) {
                cancelAnimationFrame(rafRef.current);
            }
        };
    }, []);

    return { activate, deactivate };
}


interface DraggableCardProps {
    deal: Deal;
    index: number;
    onDrop: (e: React.DragEvent, index: number) => void;
}

function DraggableCard({ deal, index, onDrop }: DraggableCardProps) {
    const onDeleteDeal = useContext(KanbanDeleteContext);
    const navigate = useNavigate();
    const { identifier } = useParams({ strict: false });
    const [isDragging, setIsDragging] = useState(false);
    const setEditOpportunityActiveTab = useOpportunitiesStore((state) => state.setEditOpportunityActiveTab)

    const colorClasses = [
        'bg-[#027A48] text-white',
        'bg-[#175CD3] text-white',
        'bg-[#C11574] text-white',
    ];

    const cardRef = useRef<HTMLDivElement>(null);

    const handleDragStart = (e: React.DragEvent) => {
        // Clean up any stale clones from previous drags
        cleanupAllDragClones();

        setIsDragging(true);
        dragInProgress = true;

        e.dataTransfer.setData("dealId", deal.id);
        e.dataTransfer.setData("stageName", deal.id); // Store for later use
        e.dataTransfer.effectAllowed = "move";

        // Hide the default browser drag ghost with a transparent 1x1 pixel
        const emptyImg = document.createElement('canvas');
        emptyImg.width = 1;
        emptyImg.height = 1;
        e.dataTransfer.setDragImage(emptyImg, 0, 0);

        // Create a floating clone that follows the cursor (fully visible, no browser dimming)
        if (cardRef.current) {
            const cardEl = cardRef.current;
            const rect = cardEl.getBoundingClientRect();
            const offsetX = e.clientX - rect.left;
            const offsetY = e.clientY - rect.top;

            const clone = cardEl.cloneNode(true) as HTMLElement;
            clone.style.position = 'fixed';
            clone.style.left = `${e.clientX - offsetX}px`;
            clone.style.top = `${e.clientY - offsetY}px`;
            clone.style.width = `${cardEl.offsetWidth}px`;
            clone.style.opacity = '1';
            clone.style.transform = 'rotate(2deg) scale(1.02)';
            clone.style.boxShadow = '0 12px 30px rgba(93, 91, 212, 0.3), 0 4px 12px rgba(0,0,0,0.1)';
            clone.style.borderRadius = '12px';
            clone.style.zIndex = '99999';
            clone.style.pointerEvents = 'none';
            clone.style.transition = 'none';
            clone.style.willChange = 'left, top';
            clone.setAttribute('data-drag-clone', 'true');
            document.body.appendChild(clone);

            // Follow cursor via document-level dragover
            const moveClone = (ev: DragEvent) => {
                if (ev.clientX !== 0 && ev.clientY !== 0) {
                    clone.style.left = `${ev.clientX - offsetX}px`;
                    clone.style.top = `${ev.clientY - offsetY}px`;
                }
            };

            document.addEventListener('dragover', moveClone);

            // Cleanup on drag end (document-level as backup)
            const cleanupOnEnd = () => {
                document.removeEventListener('dragover', moveClone);
                document.removeEventListener('dragend', cleanupOnEnd);
                cleanupAllDragClones();
            };
            document.addEventListener('dragend', cleanupOnEnd);

            // Mark the source card so we can restore its opacity even if the component re-renders
            cardEl.setAttribute('data-drag-source', 'true');
        }

        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "0.35";
        }
    };

    const handleDragEnd = (e: React.DragEvent) => {
        setIsDragging(false);

        if (e.currentTarget instanceof HTMLElement) {
            e.currentTarget.style.opacity = "1";
            e.currentTarget.removeAttribute('data-drag-source');
        }

        // Always clean up all drag clones (module-level, works even after re-render)
        cleanupAllDragClones();

        setTimeout(() => {
            dragInProgress = false;
        }, 100);
    };

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const cardElement = e.currentTarget as HTMLElement;
        const rect = cardElement.getBoundingClientRect();
        const midY = rect.top + rect.height / 2;
        const clientY = e.clientY;

        if (clientY < midY) {
            onDrop(e, index); // Insert before
        } else {
            onDrop(e, index + 1); // Insert after
        }
    };

    const handleClick = (e: React.MouseEvent, tab?: string) => {
        e.stopPropagation();
        if (!isDragging) {
            if (tab) setEditOpportunityActiveTab(tab);
            navigate({
                to: `/${identifier}/opportunities/edit/opportunity?id=${deal.id}&contact_id=${deal.contact_id}${tab ? `&tab=${tab}` : ""}`
            });
        }
    };
    const { t } = useTranslation();

    return (
        <div
            ref={cardRef}
            draggable
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onDragOver={handleDragOver}
            onDrop={handleDrop}
            onClick={handleClick}
            className={cn(
                "transition-all duration-200 ease-in-out cursor-grab active:cursor-grabbing",
                isDragging && "opacity-50"
            )}
        >
            <Card className="shadow-none rounded-xl border-[1.5px] border-[#F4F3FF] hover:border-[#5D5BD4] w-[308px] bg-white py-3">
                <div className="relative px-3 bg-white">
                    <Badge
                        className={cn(
                            "absolute top-2 right-2 rounded-md text-[10px] px-2 py-1",
                            deal.status === "Open" && "bg-blue-100 text-blue-700",
                            deal.status === "Lost" && "bg-red-100 text-red-700",
                            deal.status === "Abandon" && "bg-yellow-100 text-yellow-700",
                            deal.status === "Won" && "bg-green-100 text-green-700"
                        )}
                    >
                        {deal.status}
                    </Badge>

                    <div className="flex flex-col gap-3">
                        <div className="flex items-center gap-2">
                            <TooltipProvider>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <p className="font-medium text-lg capitalize max-w-[240px] truncate">{deal.opp_name}</p>
                                    </TooltipTrigger>
                                    <TooltipContent>
                                        {deal.opp_name}
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>

                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessName} alt="" />
                            <p className="text-xs text-gray-500">
                                {deal?.business ? "Business Name: " : t("opportunity.list_opportunity.name")}:&nbsp;
                                <span className="text-black font-semibold">
                                    {deal?.business || deal?.name || t("common.na")}
                                </span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={BusinessSource} alt="" />
                            <p className="text-xs text-gray-500">
                                {t("opportunity.list_opportunity.opportunity_source")}: <span className="text-black font-semibold">{deal.source || t("common.na")}</span>
                            </p>
                        </div>

                        <div className="flex items-center gap-2">
                            <img src={OpportunityAmount} alt="amt" />
                            <p className="text-xs text-gray-500">
                                {t("opportunity.list_opportunity.opportunity_amount")}: <span className="font-semibold text-black">$ {formatAmount(Number(deal?.value?.split("$")[1] ?? 0))}</span>
                            </p>
                        </div>

                        <Separator />

                        <div className="flex items-center justify-between">
                            <div className="flex items-center mt-1 gap-3">
                                <Avatar className="h-6 w-6">
                                    <AvatarImage src={deal.owner.avatar} />
                                    <AvatarFallback className={colorClasses[Math.floor(Math.random() * colorClasses.length)]}>
                                        {deal.owner.fallback}
                                    </AvatarFallback>
                                </Avatar>
                            </div>
                            <TooltipProvider>
                                <div className="flex items-center gap-4">
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                handleClick(e, "calls")
                                            }}>
                                                <Phone className="w-3 h-3 text-[#505050]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>    {t("opportunity.list_opportunity.call")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                handleClick(e, "text")
                                            }}>
                                                <MessageSquareMore className="w-3 h-3 text-[#505050]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p> {t("opportunity.opportunity_tab.text")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                handleClick(e, "email")
                                            }}>
                                                <Mail className="w-3 h-3 text-[#505050]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.email")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                handleClick(e, "notes")
                                            }}>
                                                <Notebook className="w-3 h-3 text-[#505050]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.notes")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button variant="ghost" className="h-6 w-6 p-0" onClick={(e) => {
                                                handleClick(e, "tasks")
                                            }}>
                                                <NotepadText className="w-3 h-3 text-[#505050]" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t("opportunity.list_opportunity.task")}</p>
                                        </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                className="h-6 w-6 p-0 hover:bg-red-50"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    onDeleteDeal(deal.id, deal.opp_name);
                                                }}
                                            >
                                                <Trash2 className="w-3 h-3 text-red-500" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Delete</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </div>
                            </TooltipProvider>
                        </div>
                    </div>
                </div>
            </Card>
        </div>
    )
}

function formatAmount(value: number) {
    return new Intl.NumberFormat('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    }).format(value);
}


function Column({
    column,
    onDrop,
    onAddOpportunity,
    onLoadMore,
}: {
    column: Column
    onDrop: (e: React.DragEvent, stageName: string, index?: number) => void
    onAddOpportunity: () => void
    onLoadMore: () => void
}) {
    const [isOver, setIsOver] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);
    const observerRef = useRef<IntersectionObserver | null>(null);
    const loadMoreRef = useRef<HTMLDivElement>(null);
    const dragLeaveTimeoutRef = useRef<NodeJS.Timeout | null>(null);

    // Vertical auto-scroll within column during drag (document-level listener)
    const { activate: activateVerticalScroll, deactivate: deactivateVerticalScroll } = useAutoScroll(
        scrollRef, 'vertical', 80, 16
    );

    // Activate vertical auto-scroll when a drag enters this column
    const verticalScrollCleanupRef = useRef<(() => void) | null>(null);

    const clearColumnHighlight = useCallback(() => {
        setIsOver(false);
        if (verticalScrollCleanupRef.current) {
            verticalScrollCleanupRef.current();
            verticalScrollCleanupRef.current = null;
        }
        deactivateVerticalScroll();
    }, [deactivateVerticalScroll]);

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";

        // Cancel any pending drag leave timeout (cursor is still in this column)
        if (dragLeaveTimeoutRef.current) {
            clearTimeout(dragLeaveTimeoutRef.current);
            dragLeaveTimeoutRef.current = null;
        }

        if (!isOver) {
            setIsOver(true);
            // Activate document-level auto-scroll for this column
            verticalScrollCleanupRef.current = activateVerticalScroll();
        }
    };

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault();

        // Use a small timeout to distinguish between leaving the column vs entering a child
        // If handleDragOver fires again within the timeout, the cursor is still in this column
        if (dragLeaveTimeoutRef.current) {
            clearTimeout(dragLeaveTimeoutRef.current);
        }
        dragLeaveTimeoutRef.current = setTimeout(() => {
            clearColumnHighlight();
            dragLeaveTimeoutRef.current = null;
        }, 50);
    };

    const handleColumnDrop = (e: React.DragEvent) => {
        e.preventDefault();
        if (dragLeaveTimeoutRef.current) {
            clearTimeout(dragLeaveTimeoutRef.current);
            dragLeaveTimeoutRef.current = null;
        }
        clearColumnHighlight();
        // If dropped on the column background, append to the end
        onDrop(e, column.title, column.deals.length);
    };

    const handleCardDrop = (e: React.DragEvent, index: number) => {
        onDrop(e, column.title, index);
    }

    // Keep track of latest props to avoid stale closures in throttled function
    const latestProps = useRef({ column, onLoadMore });
    useEffect(() => {
        latestProps.current = { column, onLoadMore };
    });

    // Throttled load more function (500ms throttle)
    const throttledLoadMore = useMemo(
        () => throttle(() => {
            const { column, onLoadMore } = latestProps.current;
            if (column.hasMore && !column.isLoadingMore) {
                onLoadMore();
            }
        }, 500),
        []
    );

    // Intersection Observer for infinite scroll
    useEffect(() => {
        if (!loadMoreRef.current || !column.hasMore || column.isLoadingMore) return;

        observerRef.current = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    throttledLoadMore();
                }
            },
            {
                threshold: 0.1,
                rootMargin: '50px' // Start loading slightly before reaching the end
            }
        );

        observerRef.current.observe(loadMoreRef.current);

        return () => {
            if (observerRef.current) {
                observerRef.current.disconnect();
            }
        };
    }, [column.hasMore, column.isLoadingMore, throttledLoadMore]);
    const { t } = useTranslation();

    return (
        <Card
            ref={scrollRef}
            className={cn(
                "min-w-[340px] p-2 shadow-sm min-h-[75vh] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-[#F9F9FF] rounded-md gap-3 transition-all duration-200 cursor-pointer",
                isOver && "ring-2 ring-[#5D5BD4] bg-[#F3F4FF]"
            )}
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleColumnDrop}
            onClick={onAddOpportunity}
        >
            {/* Header */}
            <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-[#F9F9FF]">
                <div className="w-full">
                    <div className="flex items-center justify-between">
                        <div className="flex flex-col">
                            <h3 className="text-xs font-semibold text-[#64748B] uppercase pb-1">
                                {column.title}
                            </h3>
                            <div className="flex items-center justify-between w-full">
                                <h3>
                                    <div className="flex items-center gap-2 text-xs">
                                        <p className="flex items-center gap-2">
                                            <img src={DollorIcon} className="w-4 h-4" alt="price" />
                                            <span className="text-black font-semibold">$ {formatAmount(Number(column?.totalAmount?.toFixed(2)))}</span>
                                        </p>
                                        <span className="text-[#64748B]">{column.count}  {t("opportunity.list_opportunity.leads")}</span>
                                    </div>
                                </h3>
                            </div>
                        </div>
                        <CirclePlus
                            className="h-5 w-5 cursor-pointer hover:scale-110 transition-transform"
                            onClick={(e) => {
                                e.stopPropagation();
                                onAddOpportunity();
                            }}
                        />
                    </div>
                </div>
            </div>

            {/* Cards */}
            <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                {column.deals.length === 0 && !column.isLoadingMore ? (
                    <div className="text-sm text-gray-400 text-center py-8">
                        {t("opportunity.list_opportunity.drop_here")}
                    </div>
                ) : (
                    <>
                        {column.deals.map((deal, index) => (
                            <DraggableCard
                                key={deal.id}
                                deal={deal}
                                index={index}
                                onDrop={handleCardDrop}
                            />
                        ))}

                        {/* Load more trigger */}
                        {column.hasMore && (
                            <div ref={loadMoreRef} className="w-full py-4 flex justify-center">
                                {column.isLoadingMore && (
                                    <Loader2 className="h-6 w-6 animate-spin text-[#5D5BD4]" />
                                )}
                            </div>
                        )}
                    </>
                )}
            </div>
        </Card>
    )
}

// Transform API data to Deal format
function transformApiDataToDeal(apiDeal: Record<string, any>): Deal {
    return {
        id: String(apiDeal.opportunity_id),
        opp_name: apiDeal.opportunity_name || "Untitled",
        business: apiDeal.business_name || "",
        name: apiDeal.contact_name || "",
        value: `$${parseFloat(apiDeal.opportunity_amount || 0).toFixed(2)}`,
        owner: {
            name: apiDeal.owner_name || "Unknown",
            avatar: apiDeal.owner_avatar || "",
            fallback: (apiDeal.owner_name?.[0] || "U").toUpperCase(),
        },
        status: apiDeal.status || "Open",
        avatar: "",
        contact_id: apiDeal.contact_id || "",
        source: apiDeal.source || "",
        email: apiDeal.email || "",
        phone_no: apiDeal.phone_no || ""
    };
}

export function KanbanBoardSkeleton() {
    return (
        <div className="flex gap-4 overflow-x-auto p-6 pl-4 animate-pulse">
            {Array.from({ length: 5 }).map((_, colIdx) => (
                <div
                    key={colIdx}
                    className="min-w-[340px] p-2 shadow-sm min-h-[836px] h-fit overflow-y-auto max-h-[75vh] border-none pt-0 bg-gray-100 rounded-md gap-3"
                >
                    <div className="flex items-center justify-between sticky top-0 z-10 pt-5 bg-gray-100" />
                    <div className="flex flex-col gap-3 mt-3 justify-center items-center">
                        {Array.from({ length: 1 }).map((_, i) => (
                            <div
                                key={i}
                                className="shadow-none border-[1.5px] border-[#F4F3FF] w-[308px] bg-white py-3 rounded-md h-[191px]"
                            />
                        ))}
                    </div>
                </div>
            ))}
        </div>
    );
}

// Main Board
export default function KanbanBoard() {
    const [columns, setColumns] = useState<Column[]>([]);
    const selectedPipeline = useOpportunitiesStore((state) => state.selectedPipeline);
    const [openAddDialog, setOpenAddDialog] = useState<boolean>(false);
    const [columnData, setColumnData] = useState<any>(null);
    const { identifier } = useParams({ strict: false });
    const { i18n, t } = useTranslation();
    // Delete confirmation state
    const [deleteConfirm, setDeleteConfirm] = useState<{ open: boolean; dealId: string; dealName: string }>(
        { open: false, dealId: '', dealName: '' }
    );
    const queryClient = useQueryClient();
    const boardScrollRef = useRef<HTMLDivElement>(null);
    const horizontalScrollCleanupRef = useRef<(() => void) | null>(null);

    // Horizontal auto-scroll for the board during drag (document-level listener)
    const { activate: activateHorizontalScroll, deactivate: deactivateHorizontalScroll } = useAutoScroll(
        boardScrollRef, 'horizontal', 120, 22
    );

    const activeFilters = useOpportunitiesStore((state) => state.activeFilters)

    // Fetch stages
    const { data: stages, isLoading: stagesLoading } = useQuery({
        queryKey: ['opportunity-stages', selectedPipeline, i18n.language],
        queryFn: async () => {
            if (!selectedPipeline) return [];
            return await getOpportunityStages(selectedPipeline, "all", i18n.language);
        },
        enabled: !!selectedPipeline,
    });

    const searchedValue = useOpportunitiesStore((state) => state.searchedValue);

    // Fetch initial opportunities
    const { data: opportunitiesData, isLoading: opportunitiesLoading } = useQuery({
        queryKey: ['opportunities-kanban', selectedPipeline, identifier, activeFilters, searchedValue, i18n.language],
        queryFn: async () => {
            if (!selectedPipeline || !identifier) return null;

            // ⭐ CHANGED: Use buildApiParams with activeFilters
            const params: any = buildApiParams(
                activeFilters,
                selectedPipeline,
                'grid',
                identifier,
                1,
                i18n.language
            );

            // Add search value
            if (searchedValue) {
                if (typeof searchedValue === 'string') {
                    params.opportunity_name = searchedValue;
                } else {
                    if (searchedValue.opportunity_name) {
                        params.opportunity_name = searchedValue.opportunity_name;
                    }
                    if (searchedValue.name) {
                        params.name = searchedValue.name;
                    }
                }
            }

            const response = await getOpportunitiesByStage(params as any);
            return response;
        },
        enabled: !!selectedPipeline && !!identifier,
        staleTime: 30000,
        refetchOnWindowFocus: false,
        placeholderData: keepPreviousData,
    });

    // Initialize columns from stages and opportunities data
    useEffect(() => {
        if (!stages || !opportunitiesData) return;

        const stageColors: string[] = [
            "bg-blue-500",
            "bg-yellow-500",
            "bg-red-800",
            "bg-green-500",
            "bg-gray-400",
        ];

        const newColumns: Column[] = stages.map((stage: any, index: number) => {
            const stageName = stage.name;
            const stageData = opportunitiesData[stageName];

            const deals: Deal[] = [];
            let total = 0;
            let count = 0;

            if (stageData) {
                total = parseFloat(stageData.total || "0");
                count = stageData.count || 0;

                // Extract deals from numeric keys
                Object.keys(stageData).forEach(key => {
                    if (!isNaN(Number(key))) {
                        deals.push(transformApiDataToDeal(stageData[key]));
                    }
                });
            }

            return {
                id: String(stage.id),
                title: stageName,
                color: stageColors[index % 5],
                deals,
                pipeline: {
                    id: stage.pipeline_id || 0,
                    name: stage.pipeline_name || "",
                    stages: stages
                },
                totalAmount: total,
                count: count,
                currentPage: 1,
                hasMore: deals.length < count,
                isLoadingMore: false
            };
        });

        setColumns(newColumns);
    }, [stages, opportunitiesData, i18n.language]);

    // Load more opportunities for a specific stage with throttling
    const loadMoreForStage = useCallback(async (stageName: string) => {
        const column = columns.find(col => col.title === stageName);
        if (!column || !column.hasMore || column.isLoadingMore || !selectedPipeline) return;

        const nextPage = column.currentPage + 1;

        setColumns(prev => prev.map(col =>
            col.title === stageName
                ? { ...col, isLoadingMore: true }
                : col
        ));

        try {
            // ⭐ CHANGED: Use buildApiParams with activeFilters
            const params: any = buildApiParams(
                activeFilters,
                selectedPipeline,
                'grid',
                identifier as string,
                nextPage,
                i18n.language
            );
            params.stage_id = Number(column.id); // Pass stage_id to trigger specific stage pagination

            // Add search value
            if (searchedValue) {
                if (typeof searchedValue === 'string') {
                    params.opportunity_name = searchedValue;
                } else {
                    if (searchedValue.opportunity_name) {
                        params.opportunity_name = searchedValue.opportunity_name;
                    }
                    if (searchedValue.name) {
                        params.name = searchedValue.name;
                    }
                }
            }

            const response = await getOpportunitiesByStage(params as any);
            const newStageData = response[stageName];

            if (newStageData) {
                const newDeals: Deal[] = [];
                Object.keys(newStageData).forEach(key => {
                    if (!isNaN(Number(key))) {
                        newDeals.push(transformApiDataToDeal(newStageData[key]));
                    }
                });

                setColumns(prev => prev.map(col => {
                    if (col.title === stageName) {
                        // Deduplicate
                        const existingIds = new Set(col.deals.map(d => d.id));
                        const uniqueNewDeals = newDeals.filter(d => !existingIds.has(d.id));

                        const updatedDeals = [...col.deals, ...uniqueNewDeals];
                        return {
                            ...col,
                            deals: updatedDeals,
                            currentPage: nextPage,
                            hasMore: uniqueNewDeals.length > 0 && updatedDeals.length < col.count, // Updated condition
                            isLoadingMore: false
                        };
                    }
                    return col;
                }));
            } else {
                setColumns(prev => prev.map(col =>
                    col.title === stageName
                        ? { ...col, hasMore: false, isLoadingMore: false }
                        : col
                ));
            }
        } catch (_error) {
            // console.error("Error loading more opportunities:", _error);
            toast.error(t("opportunity.kanban_view.load_more_opportunities_failed"), { duration: 3000 });

            setColumns(prev => prev.map(col =>
                col.title === stageName
                    ? { ...col, isLoadingMore: false }
                    : col
            ));
        }
    }, [columns, selectedPipeline, identifier, activeFilters, i18n.language, searchedValue, t]);

    // Mutation for deleting an opportunity
    const deleteMutation = useMutation({
        mutationFn: async (dealId: string) => {
            return await deleteOpportunity(dealId);
        },
        onSuccess: (_, dealId) => {
            toast.success(t("opportunity.kanban_view.opportunity_deleted", { defaultValue: "Opportunity deleted successfully" }), { duration: 3000 });
            // Optimistically remove from UI
            setColumns(prev => prev.map(col => ({
                ...col,
                deals: col.deals.filter(d => String(d.id) !== String(dealId)),
                count: col.deals.some(d => String(d.id) === String(dealId)) ? col.count - 1 : col.count,
            })));
            queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] });
        },
        onError: () => {
            toast.error(t("opportunity.kanban_view.opportunity_delete_failed", { defaultValue: "Failed to delete opportunity" }), { duration: 3000 });
        }
    });

    const handleDeleteDeal = useCallback((dealId: string, dealName: string) => {
        setDeleteConfirm({ open: true, dealId, dealName });
    }, []);

    // Mutation for reordering deals
    const reorderMutation = useMutation({
        mutationFn: async ({ stageId, order }: { stageId: string; order: any[] }) => {
            return await reorderOpportunity({
                opportunity_stage_id: stageId,
                order: order
            });
        },
        onError: (_error) => {
            // console.error("Reorder error:", _error);
            toast.error(t("opportunity.kanban_view.reorder_deals_failed"), { duration: 3000 });
        }
    });

    // Mutation for updating opportunity stage
    const updateStageMutation = useMutation({
        mutationFn: async ({ dealId, stageId, contact_id, opportunity_name, email, phone_no }: {
            dealId: number;
            stageId: string;
            contact_id?: string
            opportunity_name?: string
            email?: string
            phone_no?: string
        }) => {
            return await updateOpportunity(dealId, {
                opportunity_stage_id: stageId,
                opportunity_name: opportunity_name,
                contact_id: contact_id,
                email: email,
                phone_no: phone_no,
                _method: "PUT"
            });
        },
        onSuccess: (_, variables) => {
            const stageName = columns.find(col => col.id === variables.stageId)?.title;
            // toast.success(`Successfully moved to ${stageName}`, { duration: 3000 });
            toast.success(
                t("opportunity.kanban_view.deal_moved_successfully", { stage: stageName }),
                { duration: 3000 }
            );


            // Refetch to get updated data
            queryClient.invalidateQueries({ queryKey: ['opportunities-kanban'] });
        },
        onError: (_error) => {
            // console.error("Update stage error:", _error);
            toast.error(t("opportunity.kanban_view.opportunity_stage_update_failed"), { duration: 3000 });
        }
    });

    const handleDrop = async (e: React.DragEvent, targetStageName: string, dropIndex?: number | any) => {
        e.preventDefault();
        e.stopPropagation();

        // Clean up the drag clone immediately on drop (before React re-renders)
        cleanupAllDragClones();

        if (dragInProgress === false) return;

        const dealId = e.dataTransfer.getData("dealId");
        if (!dealId) return;

        let sourceStageName: string | null = null;
        let draggedDeal: Deal | null = null;
        let sourceIndex: number = -1;

        const previousColumns = [...columns];

        // Find the source column and deal
        for (const col of previousColumns) {
            const dealIndex = col.deals.findIndex((d) => String(d.id) === String(dealId));
            if (dealIndex !== -1) {
                draggedDeal = col.deals[dealIndex];
                sourceStageName = col.title;
                sourceIndex = dealIndex;
                break;
            }
        }

        if (!draggedDeal || !sourceStageName) {
            console.error("Invalid drag operation");
            return;
        }

        // If dropped in the same column, reorder
        if (sourceStageName === targetStageName) {
            const targetColumn = previousColumns.find(col => col.title === targetStageName);
            if (!targetColumn) return;

            // If no dropIndex provided or same position, do nothing
            if (dropIndex === undefined || dropIndex === sourceIndex) {
                // But wait, if sourceIndex < dropIndex, dropping at same numerical index might mean moving it down?
                // Example: A(0), B(1). Drag A(0) drop on B(1). dropIndex=1.
                // Correct logic adjusts dropIndex.
                // If sourceIndex == dropIndex, it means dropping on self.
                if (dropIndex === sourceIndex) return;
            }

            // Adjustment for 'Insert Before' behavior when moving down items in same list
            let adjustedDropIndex: any = dropIndex;
            if (sourceIndex < dropIndex) {
                adjustedDropIndex -= 1;
            }

            if (adjustedDropIndex === sourceIndex) return; // No change after adjustment

            // Create a new array with reordered deals
            const reorderedDeals = [...targetColumn.deals];
            const [removed] = reorderedDeals.splice(sourceIndex, 1);
            reorderedDeals.splice(adjustedDropIndex, 0, removed);

            // Optimistic update
            const newColumns = previousColumns.map((col) => {
                if (col.title === targetStageName) {
                    return {
                        ...col,
                        deals: reorderedDeals
                    };
                }
                return col;
            });

            setColumns(newColumns);

            try {
                // Send reorder request with updated positions
                const orderData = reorderedDeals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                await reorderMutation.mutateAsync({
                    stageId: targetColumn.id,
                    order: orderData
                });
            } catch (error) {
                console.error("Error during reorder:", error);
                // Revert to previous state on error
                setColumns(previousColumns);
            }

            return;
        }

        // Different column - move deal
        const targetColumn = previousColumns.find(col => col.title === targetStageName);
        if (!targetColumn) return;

        // Optimistic UI update: Move deal to new column
        const newColumns = previousColumns.map((col) => {
            if (col.title === sourceStageName) {
                return {
                    ...col,
                    deals: col.deals.filter((d) => String(d.id) !== String(dealId)),
                    count: col.count - 1,
                    totalAmount: col.totalAmount - parseFloat(draggedDeal!.value.replace('$', ''))
                };
            } else if (col.title === targetStageName) {
                const newDeals = [...col.deals];
                // Insert at specific position if dropIndex provided, otherwise append
                if (dropIndex !== undefined) {
                    newDeals.splice(dropIndex, 0, draggedDeal!);
                } else {
                    newDeals.push(draggedDeal!);
                }

                return {
                    ...col,
                    deals: newDeals,
                    count: col.count + 1,
                    totalAmount: col.totalAmount + parseFloat(draggedDeal!.value.replace('$', ''))
                };
            }
            return col;
        });

        setColumns(newColumns);

        try {
            const targetColumnData = newColumns.find(col => col.title === targetStageName);

            if (targetColumnData) {
                // First update the stage
                await updateStageMutation.mutateAsync({
                    dealId: Number(dealId),
                    stageId: targetColumnData.id,
                    contact_id: draggedDeal?.contact_id,
                    opportunity_name: draggedDeal?.opp_name,
                    email: draggedDeal?.email,
                    phone_no: draggedDeal?.phone_no
                });

                // Then reorder in the target column
                const orderData = targetColumnData.deals.map((d, i) => ({
                    id: Number(d.id),
                    order: i + 1,
                }));

                await reorderMutation.mutateAsync({
                    stageId: targetColumnData.id,
                    order: orderData
                });
            }

        } catch (error) {
            // console.error("Error during drag and drop:", error);
            // Revert to previous state on error
            setColumns(previousColumns);
        }
    };

    if (stagesLoading || opportunitiesLoading) {
        return <KanbanBoardSkeleton />;
    }

    return (
        <KanbanDeleteContext.Provider value={handleDeleteDeal}>
        <div>
            {columns.length === 0 ? (
                <div className="flex items-center justify-center h-40">
                    <EmptyCardState
                        imageSrc={showEmptyIconOpportunity}
                        title={t("opportunity.add_opportunity.no_opportunities_found")}
                    />
                </div>
            ) : (
                <div
                    ref={boardScrollRef}
                    className="flex gap-4 pt-1 px-3 pb-4 overflow-x-auto"
                    onDragEnter={(e) => {
                        e.preventDefault();
                        if (!horizontalScrollCleanupRef.current) {
                            horizontalScrollCleanupRef.current = activateHorizontalScroll();
                        }
                    }}
                    onDragOver={(e) => {
                        e.preventDefault();
                        if (!horizontalScrollCleanupRef.current) {
                            horizontalScrollCleanupRef.current = activateHorizontalScroll();
                        }
                    }}
                    onDrop={() => {
                        if (horizontalScrollCleanupRef.current) {
                            horizontalScrollCleanupRef.current();
                            horizontalScrollCleanupRef.current = null;
                        }
                        deactivateHorizontalScroll();
                    }}
                    onDragEnd={() => {
                        if (horizontalScrollCleanupRef.current) {
                            horizontalScrollCleanupRef.current();
                            horizontalScrollCleanupRef.current = null;
                        }
                        deactivateHorizontalScroll();
                    }}
                >
                    {columns.map((col, _) => (
                        <Column
                            key={col.id}
                            column={col}
                            onDrop={(e, stageName, dropIndex) => {
                                if (horizontalScrollCleanupRef.current) {
                                    horizontalScrollCleanupRef.current();
                                    horizontalScrollCleanupRef.current = null;
                                }
                                deactivateHorizontalScroll();
                                handleDrop(e, stageName, dropIndex);
                            }}
                            onAddOpportunity={() => {
                                setColumnData({ pipeline: col.pipeline, stageId: col.id });
                                setOpenAddDialog(true);
                            }}
                            onLoadMore={() => loadMoreForStage(col.title)}
                        />
                    ))}
                </div>
            )}

            {openAddDialog && columnData && (
                <AddOpportunityDialog
                    pipeline={columnData.pipeline}
                    stageId={columnData.stageId}
                    open={openAddDialog}
                    onOpenChange={setOpenAddDialog}
                />
            )}

            {/* Delete Confirmation Dialog */}
            <AlertDialog open={deleteConfirm.open} onOpenChange={(open) => setDeleteConfirm(prev => ({ ...prev, open }))}>
                <AlertDialogContent className="bg-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Opportunity</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <span className="font-semibold">&ldquo;{deleteConfirm.dealName}&rdquo;</span>? This action cannot be undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setDeleteConfirm({ open: false, dealId: '', dealName: '' })}>
                            Cancel
                        </AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-red-600 hover:bg-red-700 text-white"
                            onClick={() => {
                                deleteMutation.mutate(deleteConfirm.dealId);
                                setDeleteConfirm({ open: false, dealId: '', dealName: '' });
                            }}
                        >
                            {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

        </div>
        </KanbanDeleteContext.Provider>
    );
}