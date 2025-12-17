import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogDescription,
    DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2 } from "lucide-react";

interface Props {
    open: boolean;
    loading?: boolean;
    onCancel: () => void;
    onConfirm: () => void;
}

export default function SignOutAllConfirmDialog({
    open,
    loading = false,
    onCancel,
    onConfirm,
}: Props) {
    return (
        <Dialog open={open} onOpenChange={onCancel}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Sign out of all accounts?</DialogTitle>
                    <DialogDescription>
                        This will disconnect <strong>all connected email accounts </strong>
                        from this application. You’ll need to sign in again to use them.
                    </DialogDescription>
                </DialogHeader>

                <DialogFooter className="flex justify-end gap-2">
                    <Button
                        variant="outline"
                        onClick={onCancel}
                        disabled={loading}
                    >
                        Cancel
                    </Button>

                    <Button
                        variant="destructive"
                        onClick={onConfirm}
                        disabled={loading}
                    >
                        {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                        Sign out all
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
