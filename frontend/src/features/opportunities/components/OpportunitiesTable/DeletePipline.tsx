import { DeletePipeline } from '@/api/Opportunity';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast-utils'
import { Loader2 } from 'lucide-react';
import { Dispatch, SetStateAction, useState } from 'react';
import { useTranslation } from "react-i18next"

type Pipeline = {
    id: number | string;
    name: string;
    opportunities_count?: number;
};

function DeletePipline(props: {
    isOpen: boolean;
    onOpenChange: Dispatch<SetStateAction<boolean>>;
    pipeline: Pipeline | null;
    onDeleteSuccess?: () => void;
}) {
    const { isOpen, onOpenChange, pipeline, onDeleteSuccess } = props;
    const [loading, setLoading] = useState(false)
    const { t } = useTranslation();


    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle> {t("opportunity.delete_pipeline")}</DialogTitle>
                    <DialogDescription>
                        {(pipeline?.opportunities_count ?? 0) > 0
                            ? t("opportunity.alert_pipeline_with_opportunities")
                            : `${t("opportunity.alert_pipeline")} "${pipeline?.name ?? 'No Name'}"?`}
                    </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        {t("common.cancel")}
                    </Button>
                    <Button
                        className="bg-red-600 text-white"
                        variant="destructive" disabled={loading}
                        onClick={async () => {
                            try {
                                if (pipeline) {
                                    setLoading(true);
                                    await DeletePipeline(pipeline.id, { name: pipeline.name });
                                    onOpenChange(false);
                                    onDeleteSuccess?.();
                                    toast.success(t("opportunity.sucess_pipeline"), { duration: 3000 });
                                }
                            } catch (error) {
                                toast.error(t("opportunity.fail_pipeline"), { duration: 3000 });
                            } finally {
                                setLoading(false);
                            }
                        }}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                {t("common.deleting")}
                            </>
                        ) : (
                            t("common.delete")
                        )}
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default DeletePipline