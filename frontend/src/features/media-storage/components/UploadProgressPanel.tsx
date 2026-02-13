import { Card, CardContent } from "@/components/ui/card";
import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion";
  import { useEffect } from "react";

import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTranslation } from "react-i18next";


export function UploadProgressPanel({
  progress,
  onClose,
}: {
  progress: object;
  onClose: () => void;
}) {

  const { t } = useTranslation();
  const entries = Object.entries(progress);
  
  const totalFiles = entries.length;
  const completedFiles = entries.filter(([, pct]) => (Number(pct) >= 100 || Number(pct) === -1)).length;

  const allCompleted = completedFiles === totalFiles;

  useEffect(() => {
    if (allCompleted && totalFiles > 0) {
      const timer = setTimeout(() => {
        onClose();
      }, 5000); // Auto close after 5 seconds
      return () => clearTimeout(timer);
    }
  }, [allCompleted, totalFiles, onClose]);

  if (entries.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 w-80 z-50">
      <Card className="shadow-2xl border rounded-xl">

        {/* Header with conditional close button */}
        <div className="flex justify-between items-center px-4 py-2 border-b">
          <span className="text-sm font-medium">{t("common.upload_files")}</span>
          <span className="text-xs text-gray-500">
            {completedFiles}/{totalFiles} {t("common.done")}
          </span>

          {/* Show close button only when all files are uploaded */}
          {allCompleted && (
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => onClose()}
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Accordion type="single" collapsible defaultValue="upload-panel">
          <AccordionItem value="upload-panel" className="border-b-0">
            <AccordionTrigger className="w-full px-4 py-2 text-sm flex justify-between items-center hover:no-underline">
              {t('common.show_details')}
            </AccordionTrigger>
          <AccordionContent className="overflow-visible">
            <CardContent className="pt-2">
              <div className="space-y-4 max-h-64 overflow-y-auto pr-2">
                {entries.map(([fileName, pct]) => {
                  const safePct = Number(pct);
                  const isError = safePct === -1;
                  const isCompleted = safePct >= 100;

                  return (
                    <div key={fileName} className="mb-3">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium text-gray-700 truncate max-w-[150px]">
                          {fileName}
                        </span>
                        <span className={`text-sm font-medium ${isError ? "text-red-500" : "text-gray-700"}`}>
                          {isError ? '' : (isCompleted ? t('common.completed') : `${safePct}%`)}
                        </span>
                      </div>

                      <div className="w-full bg-gray-200 rounded h-2">
                        <div
                          className={`h-2 rounded transition-all duration-300 ${
                            isError ? "bg-red-500" : (isCompleted ? "bg-green-600" : "bg-blue-600")
                          }`}
                          style={{ width: isError ? "100%" : `${safePct}%` }}
                        ></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </AccordionContent>



          </AccordionItem>
        </Accordion>

      </Card>
    </div>
  );
}
