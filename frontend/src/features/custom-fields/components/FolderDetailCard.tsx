import { Folder } from '../types/custom-fields.types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FolderOpen, Lock, Unlock } from 'lucide-react';
import { useTranslation } from 'react-i18next';

interface FolderDetailCardProps {
    folder: Folder;
}

export function FolderDetailCard({ folder }: FolderDetailCardProps) {
    const { t } = useTranslation();

    const getLabel = () => {
        return folder.fields.label ||
            folder.fields.labels?.default ||
            folder.fields.labels?.homeBuilder ||
            folder.key;
    };

    const hasIndustrySpecific = folder.fields.industry_type &&
        folder.fields.industry_type.length > 0;

    return (
        <Card>
            <CardHeader>
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-lg bg-blue-50">
                            <FolderOpen className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                            <CardTitle className="text-lg">{getLabel()}</CardTitle>
                            <p className="text-sm text-gray-500 font-mono mt-1">{folder.key}</p>
                        </div>
                    </div>

                    <div className="flex gap-2">
                        {folder.deletable ? (
                            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                                <Unlock className="h-3 w-3 mr-1" />
                                {t('custom_fields.form.custom')}
                            </Badge>
                        ) : (
                            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                                <Lock className="h-3 w-3 mr-1" />
                                {t('custom_fields.form.system')}
                            </Badge>
                        )}
                    </div>
                </div>
            </CardHeader>

            <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                        <p className="text-gray-500 mb-1">{t('custom_fields.table.object')}</p>
                        <p className="font-medium capitalize">{t(`custom_fields.objects.${folder.type}`, { defaultValue: folder.type })}</p>
                    </div>

                    <div>
                        <p className="text-gray-500 mb-1">{t('custom_fields.form.default_state')}</p>
                        <p className="font-medium">
                            {folder.fields.collapsed ? t('custom_fields.form.collapsed') : t('custom_fields.form.expanded')}
                        </p>
                    </div>

                    {hasIndustrySpecific && (
                        <div className="col-span-2">
                            <p className="text-gray-500 mb-1">{t('custom_fields.form.industry_specific')}</p>
                            <div className="flex gap-2 flex-wrap">
                                {folder.fields.industry_type?.map((industry) => (
                                    <Badge key={industry} variant="secondary">
                                        {industry}
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    {folder.fields.labels && (
                        <div className="col-span-2">
                            <p className="text-gray-500 mb-2">{t('custom_fields.form.custom_labels')}</p>
                            <div className="space-y-2">
                                {Object.entries(folder.fields.labels).map(([key, value]) => (
                                    <div key={key} className="flex items-center justify-between text-sm">
                                        <span className="text-gray-600 capitalize">{key}:</span>
                                        <span className="font-medium">{value as string}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {folder.fields.condition && (
                        <div className="col-span-2">
                            <p className="text-gray-500 mb-1">{t('custom_fields.form.conditions')}</p>
                            <pre className="text-xs bg-gray-50 p-2 rounded">
                                {JSON.stringify(folder.fields.condition, null, 2)}
                            </pre>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>
    );
}