import { useState, useEffect } from 'react';
import { X, Download, ZoomIn, ZoomOut, FileText, AlertCircle } from 'lucide-react';

export const DocumentViewer = ({ file, isOpen, onClose, module }: { file: any; isOpen: boolean; onClose: (e: any) => void, module: any }) => {
    const [content, setContent] = useState(null as any | null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null as string | null);
    const [zoom, setZoom] = useState(100);

    useEffect(() => {
        if (isOpen && file) {
            loadDocument();
        }
        return () => {
            setContent(null);
            setError(null);
            setZoom(100);
        };
    }, [file, isOpen]);

    const getFileType = (filename: any) => {
        const ext = filename.split('.').pop().toLowerCase();
        if (['jpg', 'jpeg', 'png', 'gif', 'svg'].includes(ext)) return 'image';
        if (ext === 'pdf') return 'pdf';
        if (['doc', 'docx'].includes(ext)) return 'document';
        if (['csv'].includes(ext)) return 'csv';
        return 'unsupported';
    };

    const loadDocument = async () => {
        setLoading(true);
        setError(null);
        try {
            const name = module === 'contacts' ? file.name : file.file_name;
            const fileType = getFileType(name);

            if (fileType === 'image') {
                setContent({ type: 'image', url: file.url });
            } else if (fileType === 'pdf') {
                setContent({ type: 'pdf', url: file.url });
            } else if (fileType === 'csv') {
                const response = await fetch(file.url);
                const text = await response.text();
                const rows = text.split('\n').map(row => row.split(','));
                setContent({ type: 'csv', data: rows });
            } else if (fileType === 'document') {
                // For .doc/.docx files, show a message with download option
                setContent({ type: 'document', url: file.url });
            } else {
                setError('File type not supported for preview');
            }
        } catch (err: any) {
            setError('Failed to load document: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const handleZoomIn = () => setZoom(prev => Math.min(prev + 25, 200));
    const handleZoomOut = () => setZoom(prev => Math.max(prev - 25, 50));

    const handleDownload = async () => {
        try {
            // Fetch the file as a blob to force download
            const response = await fetch(file.url);
            const blob = await response.blob();
            const blobUrl = window.URL.createObjectURL(blob);

            const link = document.createElement('a');
            link.href = blobUrl;
            link.download = module === 'contacts' ? file.name : file.file_name;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Clean up the blob URL
            setTimeout(() => window.URL.revokeObjectURL(blobUrl), 100);
        } catch (error) {
            console.error('Download failed:', error);
            // Fallback to direct link
            const link = document.createElement('a');
            link.href = file.url;
            link.download = module === 'contacts' ? file.name : file.file_name;
            link.target = '_blank';
            link.click();
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 bg-opacity-50">
            <div className="bg-white rounded-lg shadow-xl w-[90vw] h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex items-center justify-between px-3 md:px-6 py-4 border-b">
                    <div className="flex items-center gap-3">
                        <FileText className="w-5 h-5 text-gray-600 hidden sm:block" />
                        <h2 className="text-xs md:text-lg font-semibold text-gray-900">{file.name}</h2>
                    </div>
                    <div className="flex items-center gap-1">
                        {content?.type === 'image' && (
                            <>
                                <button
                                    onClick={handleZoomOut}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    title="Zoom Out"
                                >
                                    <ZoomOut className="w-5 h-5" />
                                </button>
                                <span className="text-sm text-gray-600 min-w-[40px] text-center">
                                    {zoom}%
                                </span>
                                <button
                                    onClick={handleZoomIn}
                                    className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                                    title="Zoom In"
                                >
                                    <ZoomIn className="w-5 h-5" />
                                </button>
                                <div className="w-px h-6 bg-gray-300 mx-2" />
                            </>
                        )}
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                e.preventDefault();
                                handleDownload();
                            }}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Download"
                        >
                            <Download className="w-5 h-5" />
                        </button>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                            title="Close"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-auto p-6 bg-gray-50">
                    {loading ? (
                        <div className="flex items-center justify-center h-full">
                            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                        </div>
                    ) : error ? (
                        <div className="flex flex-col items-center justify-center h-full gap-4">
                            <AlertCircle className="w-16 h-16 text-red-500" />
                            <p className="text-red-600 font-medium">{error}</p>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    e.preventDefault();
                                    handleDownload();
                                }}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                            >
                                Download File Instead
                            </button>
                        </div>
                    ) : content ? (
                        <>
                            {content.type === 'image' && (
                                <div className="flex items-center justify-center h-full">
                                    <img
                                        src={content.url}
                                        alt={file.name}
                                        style={{ transform: `scale(${zoom / 100})` }}
                                        className="max-w-full max-h-full object-contain transition-transform"
                                    />
                                </div>
                            )}

                            {content.type === 'pdf' && (
                                <iframe
                                    src={content.url}
                                    className="w-full h-full rounded-lg border border-gray-300"
                                    title={file.name}
                                />
                            )}

                            {content.type === 'csv' && (
                                <div className="bg-white rounded-lg border border-gray-300 overflow-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                {content.data[0]?.map((header: any, i: number) => (
                                                    <th
                                                        key={i}
                                                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider"
                                                    >
                                                        {header}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {content.data.slice(1).map((row: any, i: number) => (
                                                <tr key={i} className="hover:bg-gray-50">
                                                    {row.map((cell: any, j: number) => (
                                                        <td key={j} className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                                                            {cell}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                            {content.type === 'document' && (
                                <div className="flex flex-col items-center justify-center h-full gap-4">
                                    <FileText className="w-16 h-16 text-blue-600" />
                                    <h3 className="text-xl font-semibold text-gray-900">
                                        Word Document Preview
                                    </h3>
                                    <p className="text-gray-600 text-center max-w-md">
                                        Preview not available for .doc/.docx files in the browser.
                                        Download the file to view its contents.
                                    </p>
                                    <button
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            e.preventDefault();
                                            handleDownload();
                                        }}
                                        className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
                                    >
                                        Download Document
                                    </button>
                                </div>
                            )}
                        </>
                    ) : null}
                </div>
            </div>
        </div>
    );
};