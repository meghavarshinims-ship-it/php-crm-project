import { useNavigate, useParams } from '@tanstack/react-router';
import { CheckCircle, FileText } from 'lucide-react';
import React from 'react';
import { useTranslation } from 'react-i18next';

interface UploadProgress {
  stage: 'uploading' | 'parsing' | 'mapping' | 'importing' | 'complete';
  percentage: number;
  message: string;
}

const ImportProgressStep: React.FC<{
  progress: UploadProgress;
}> = ({ progress }) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { identifier } = useParams({ strict: false });

  return (
    <div className="space-y-6">
      <div className="text-center py-8">
        {progress.stage === 'complete' ? (
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900">
              {t('upload.progress.complete_title')}
            </h3>
            <p className="text-gray-600">
              {t('upload.progress.complete_message')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="mx-auto w-16 h-16 bg-blue-100 rounded-full flex items-center justify-center">
              <FileText className="w-10 h-10 text-blue-600 animate-pulse" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900">
              {t('upload.progress.processing_title')}
            </h3>
            <p className="text-gray-600">{progress.message}</p>
          </div>
        )}
      </div>

      {/* <ProgressBar progress={progress.percentage} status={progress.stage} /> */}

      {progress.stage === 'complete' && (
        <div className="text-center pt-4">
          <button
            onClick={() => navigate({ to: `/${identifier}/contacts/bulk-actions` })}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            {t('upload.progress.done_button')}
          </button>
        </div>
      )}
    </div>
  );
};

export default ImportProgressStep;