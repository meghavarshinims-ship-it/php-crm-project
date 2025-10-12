import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, ChevronRight, Building2, Phone, Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"
import type { WhatsAppWabaAccount } from "@/api/whatsapp"

interface WabaSelectionModalProps {
    wabaAccounts: WhatsAppWabaAccount[];
    isOpen: boolean;
    onSelect: (waba: WhatsAppWabaAccount) => void;
    onCancel: () => void;
    isLoading?: boolean;
}

export function WabaSelectionModal({ 
    wabaAccounts, 
    isOpen, 
    onSelect, 
    onCancel,
    isLoading = false
}: WabaSelectionModalProps) {
    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && !isLoading && onCancel()}>
            <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden">
                <DialogHeader>
                    <DialogTitle className="flex items-center gap-2">
                        <Building2 className="w-5 h-5" />
                        Select WhatsApp Business Account
                    </DialogTitle>
                    <DialogDescription>
                        You have multiple WhatsApp Business Accounts (WABA). Please select the one you want to connect to your CRM.
                    </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {wabaAccounts.map((waba) => (
                        <div
                            key={waba.waba_id}
                            className={cn(
                                "p-4 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors",
                                waba.is_recommended && "border-primary bg-primary/5 ring-1 ring-primary/20",
                                isLoading && "opacity-50 cursor-not-allowed"
                            )}
                            onClick={() => !isLoading && onSelect(waba)}
                        >
                            <div className="flex items-start justify-between">
                                <div className="flex-1">
                                    <div className="flex items-center gap-2 mb-2">
                                        <h4 className="font-semibold text-base">{waba.business_name}</h4>
                                        {waba.is_recommended && (
                                            <Badge variant="default" className="text-xs bg-primary/10 text-primary border-primary/20">
                                                ⭐ Recommended
                                            </Badge>
                                        )}
                                        {waba.verification_status === 'verified' && (
                                            <Badge variant="secondary" className="text-xs bg-green-100 text-green-700 border-green-200">
                                                <CheckCircle className="w-3 h-3 mr-1" />
                                                Verified
                                            </Badge>
                                        )}
                                    </div>
                                    
                                    <div className="space-y-2">
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Building2 className="w-4 h-4" />
                                            <span>WABA: {waba.waba_name}</span>
                                            <Badge variant="outline" className="text-xs">
                                                {waba.ownership_type}
                                            </Badge>
                                        </div>
                                        
                                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                            <Phone className="w-4 h-4" />
                                            <span>{waba.phone_count} phone number(s)</span>
                                        </div>
                                        
                                        {waba.phone_numbers.slice(0, 2).map((phone, idx) => (
                                            <div key={idx} className="pl-6 text-sm">
                                                <span className="font-mono">📱 {phone.display_phone_number}</span>
                                                {phone.verified_name && (
                                                    <span className="text-muted-foreground ml-2">
                                                        ({phone.verified_name})
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                        
                                        {waba.phone_count > 2 && (
                                            <div className="pl-6 text-xs text-muted-foreground">
                                                +{waba.phone_count - 2} more phone number(s)...
                                            </div>
                                        )}
                                        
                                        <div className="flex items-center gap-4 text-xs text-muted-foreground pt-1">
                                            <span>Currency: {waba.currency}</span>
                                            <span>Timezone: {waba.timezone_id}</span>
                                        </div>
                                    </div>
                                </div>
                                
                                <div className="flex flex-col items-center gap-2 ml-4">
                                    {!isLoading ? (
                                        <ChevronRight className="w-5 h-5 text-muted-foreground" />
                                    ) : (
                                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
                
                <DialogFooter className="border-t pt-4">
                    <div className="flex items-center justify-between w-full">
                        <div className="text-sm text-muted-foreground">
                            Select a WABA to continue with WhatsApp integration
                        </div>
                        <Button 
                            variant="outline" 
                            onClick={onCancel}
                            disabled={isLoading}
                        >
                            Cancel
                        </Button>
                    </div>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}