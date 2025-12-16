import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface Props {
    open: boolean;
    email: string | null;
    loading?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
}

export default function DisconnectConfirmDialog({
    open,
    email,
    loading,
    onConfirm,
    onCancel,
}: Props) {
    return (
        <AlertDialog open={open} onOpenChange={(v) => !v && onCancel()}>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>Disconnect account?</AlertDialogTitle>
                    <AlertDialogDescription>
                        Are you sure you want to disconnect{" "}
                        <span className="font-medium text-gray-900">{email}</span>?
                        <br />
                        You will stop receiving emails from this account.
                    </AlertDialogDescription>
                </AlertDialogHeader>

                <AlertDialogFooter>
                    <AlertDialogCancel disabled={loading}>
                        Cancel
                    </AlertDialogCancel>
                    <AlertDialogAction
                        onClick={onConfirm}
                        disabled={loading}
                        className="bg-red-600 hover:bg-red-700"
                    >
                        {loading ? "Disconnecting..." : "Disconnect"}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}
