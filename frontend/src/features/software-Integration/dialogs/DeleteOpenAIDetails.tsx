import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useIntegration } from "./IntegrationContext";
import { useTranslation } from "react-i18next";

interface ConfirmDeleteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function DeleteOpenAIDetails({
  open,
  onOpenChange,
  onConfirm,
}: ConfirmDeleteDialogProps) {
  const { t } = useTranslation();
  const { setOpenAIConnected } = useIntegration(); // ✅ grab from context

  const handleDelete = () => {
    onConfirm(); // API + parent logic
    setOpenAIConnected(false); // ✅ reset OpenAI state globally
    onOpenChange(false); // close dialog
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[400px]">
        <DialogHeader>
          <DialogTitle>{t('software_integration.common.delete_confirmation')}</DialogTitle>
          <DialogDescription>
            {t('software_integration.openai.confirm_delete_config')}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex gap-2 justify-end">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('software_integration.common.cancel')}
          </Button>
          <Button variant="destructive" onClick={handleDelete}>
            {t('software_integration.common.delete')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
