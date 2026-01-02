import { DeletePipeline } from '@/api/Opportunity';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/lib/toast-utils'
import { Dispatch, SetStateAction } from 'react';
import { useTranslation } from 'react-i18next';

type Pipeline = {
    id: number | string;
    name: string;
};

function DeletePipline(props: {
    isOpen: boolean;
    onOpenChange: Dispatch<SetStateAction<boolean>>;
    pipeline: Pipeline | null;
    onDeleteSuccess?: () => void;
}) {
    const { isOpen, onOpenChange, pipeline, onDeleteSuccess } = props;
    const { t } = useTranslation();

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-[425px]">
                <DialogHeader>
                    <DialogTitle>Delete Pipeline</DialogTitle>
                    <DialogDescription>
                        Are you sure you want to delete the pipeline "{pipeline?.name ?? 'No Name'}"?
                    </DialogDescription>
                </DialogHeader>
                <div className="flex justify-end gap-2 mt-4">
                    <Button variant="outline" onClick={() => onOpenChange(false)}>
                        Cancel
                    </Button>
                    <Button
                        className="bg-red-600 text-white"
                        onClick={async () => {
                            try {
                                if (pipeline) {
                                    await DeletePipeline(pipeline.id, { name: pipeline.name });
                                    onOpenChange(false);
                                    onDeleteSuccess?.();
                                    toast.success(t('opportunity.pipeline_deleted_successfully'), { duration: 3000 });
                                }
                            } catch (error) {
                                toast.error('Failed to delete pipeline', { duration: 3000 });
                            } finally {
                                
                            }
                        }}
                    >
                        Delete
                    </Button>
                </div>
            </DialogContent>
        </Dialog>
    );
}

export default DeletePipline