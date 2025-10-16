<?php


namespace App\Services;

use App\Models\Tenant\WhatsAppTemplate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Http\UploadedFile;
use App\Models\Tenant\Integration;
use Illuminate\Support\Facades\Http;
use App\Models\Tenant\WhatsAppWabaAccount;

class WhatsAppTemplateStoreService
{
    protected WhatsAppTemplateService $templateService;
    private array $currentMediaUrls = [];

    public function __construct(WhatsAppTemplateService $templateService)
    {
        $this->templateService = $templateService;
    }

    public function createTemplate(array $data): array
    {
        try {
            $selectedWaba = WhatsAppWabaAccount::getSelected();
            if (!$selectedWaba) {
                return [
                    'success' => false,
                    'message' => 'No WABA account selected.',
                    'error' => 'No WABA selected'
                ];
            }

            $processedComponents = $this->processComponents($data['components'] ?? []);

            $template = WhatsAppTemplate::create([
                'name' => $data['name'],
                'language' => $data['language'] ?? 'en_US',
                'category' => $data['category'],
                'components' => $processedComponents,
                'media_urls' => $this->currentMediaUrls,
                'business_account_id' => $selectedWaba->waba_id,
                'status' => WhatsAppTemplate::STATUS_PENDING
            ]);

            $whatsappResult = $this->templateService->createTemplate($template);

            if ($whatsappResult['success']) {
                return [
                    'success' => true,
                    'message' => 'Template created and submitted for approval',
                    'data' => [
                        'template' => $template->fresh(),
                        'media_urls' => $this->currentMediaUrls
                    ]
                ];
            }

            $this->cleanupUploadedFiles($processedComponents);
            $template->delete();

            return [
                'success' => false,
                'message' => $whatsappResult['message'] ?? 'Failed to submit template to WhatsApp',
                'error' => $whatsappResult['error'] ?? null
            ];
        } catch (\Exception $e) {
            Log::error('Error in WhatsApp template creation process', [
                'template_name' => $data['name'] ?? 'unknown',
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An unexpected error occurred while creating template',
                'error' => $e->getMessage()
            ];
        }
    }

    private function processComponents(array $components, bool $isUpdate = false): array
    {
        $processed = [];
        $this->currentMediaUrls = [];

        foreach ($components as $component) {
            $processedComponent = $component;

            if (($component['type'] ?? null) === 'HEADER' && isset($component['format'])) {
                switch ($component['format']) {
                    case 'IMAGE':
                    case 'VIDEO':
                    case 'DOCUMENT': {
                        $handleProvided = isset($component['example']['header_handle'][0]);
                        $value = $handleProvided ? $component['example']['header_handle'][0] : null;

                        if ($value instanceof UploadedFile) {
                            $file = $value;

                            $localUrl = $this->saveFileLocally($file, $component['format']);
                            $mediaResult = $this->uploadMediaToFacebook($file, $component['format']);

                            if ($mediaResult['success']) {
                                $processedComponent['example']['header_handle'] = [$mediaResult['upload_handle']];

                                $this->currentMediaUrls[$component['format']] = [
                                    'upload_handle' => $mediaResult['upload_handle'],
                                    'url' => $localUrl,
                                    'type' => strtolower($component['format']),
                                    'file_size' => $file->getSize(),
                                    'mime_type' => $file->getMimeType()
                                ];
                            } else {
                                throw new \Exception('Failed to upload media to Facebook: ' . ($mediaResult['error'] ?? 'Unknown error'));
                            }
                        } elseif (is_string($value) && trim($value) !== '') {
                            // Accept existing handle strings (mostly during update)
                            $processedComponent['example']['header_handle'][0] = $value;
                        } else {
                            // On update, allow keeping the existing handle (do not force upload)
                            if ($isUpdate) {
                                // Ensure we don't send an empty handle key
                                if (isset($processedComponent['example']['header_handle'])) {
                                    unset($processedComponent['example']['header_handle']);
                                }
                            } else {
                                throw new \Exception("Header component with format {$component['format']} requires a file upload");
                            }
                        }
                        break;
                    }

                    case 'TEXT':
                        if (isset($component['example']['header_text'])) {
                            $processedComponent['example']['header_text'] = $component['example']['header_text'];
                        }
                        break;

                    case 'LOCATION':
                        if (isset($component['example']['header_handle'][0])) {
                            if (is_array($component['example']['header_handle'][0])) {
                                $processedComponent['example']['header_handle'][0] = 'location_example';
                            }
                        } else {
                            if (!$isUpdate) {
                                throw new \Exception('LOCATION header requires header_handle[0]');
                            }
                        }
                        break;
                }
            }

            $processed[] = $processedComponent;
        }

        Log::info('Processed components for WhatsApp', ['components' => $processed]);
        return $processed;
    }
    private function carryOverExistingMediaHandles(array $existingComponents, array $incomingComponents): array
    {
        // Find existing header media handle (if any)
        $existingHeaderFormat = null;
        $existingHeaderHandle = null;

        foreach ($existingComponents as $comp) {
            if (($comp['type'] ?? null) === 'HEADER' && isset($comp['format'])) {
                $existingHeaderFormat = $comp['format'];
                $existingHeaderHandle = $comp['example']['header_handle'][0] ?? null;
                break;
            }
        }

        foreach ($incomingComponents as &$comp) {
            if (($comp['type'] ?? null) !== 'HEADER' || !isset($comp['format'])) {
                continue;
            }

            $format = $comp['format'];
            $value = $comp['example']['header_handle'][0] ?? null;

            // If update does not provide a new file/string and the format didn't change, reuse existing handle
            $isMedia = in_array($format, ['IMAGE', 'VIDEO', 'DOCUMENT'], true);
            $noNewMediaProvided = !($value instanceof UploadedFile) && !(is_string($value) && trim($value) !== '');

            if ($isMedia && $noNewMediaProvided && $existingHeaderHandle && $existingHeaderFormat === $format) {
                $comp['example']['header_handle'][0] = $existingHeaderHandle;
            }
        }
        unset($comp);

        return $incomingComponents;
    }

    private function uploadMediaToFacebook(UploadedFile $file, string $type): array
    {
        try {
            $accessToken = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'access_token');
            $appId = Integration::getValue(Integration::PROVIDER_WHATSAPP, 'app_id');

            if (!$accessToken || !$appId) {
                return ['success' => false, 'error' => 'WhatsApp configuration not found'];
            }

            // 1) Start session
            $session = $this->startUploadSession($appId, $file, $accessToken);
            if (!$session['success']) {
                return $session;
            }

            // 2) Upload chunks (using storage/app/tmp for temp files)
            $upload = $this->uploadFileToSession($session['upload_session_id'], $file, $accessToken);
            if (!$upload['success']) {
                return $upload;
            }

            return [
                'success' => true,
                'upload_handle' => $upload['upload_handle']
            ];
        } catch (\Exception $e) {
            Log::error('Media upload exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    private function startUploadSession(string $appId, UploadedFile $file, string $accessToken): array
    {
        try {
            $url = "https://graph.facebook.com/v23.0/{$appId}/uploads";

            $response = Http::timeout(90)
                ->connectTimeout(60)
                ->withHeaders(['Authorization' => 'Bearer ' . $accessToken])
                ->post($url, [
                    'file_name' => $file->getClientOriginalName(),
                    'file_length' => $file->getSize(),
                    'file_type' => $file->getMimeType(),
                ]);

            $data = $response->json();

            Log::info('Facebook upload session started', [
                'status' => $response->status(),
                'response' => $data
            ]);

            if ($response->successful() && isset($data['id'])) {
                return ['success' => true, 'upload_session_id' => $data['id']];
            }

            return ['success' => false, 'error' => $data['error']['message'] ?? 'Failed to start upload session'];
        } catch (\Exception $e) {
            Log::error('Start session exception', ['error' => $e->getMessage()]);
            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    // Create and ensure Laravel storage tmp directory
    private function ensureTmpDir(): string
    {
        $disk = Storage::disk('local'); // storage/app
        if (!$disk->exists('tmp')) {
            $disk->makeDirectory('tmp');
        }
        return $disk->path('tmp'); // absolute path to storage/app/tmp
    }

    // Write a chunk into storage/app/tmp and return absolute path
    private function writeChunkToTmp(string $binary, string $basename): string
    {
        $tmpDir = $this->ensureTmpDir();
        $tmpPath = $tmpDir . DIRECTORY_SEPARATOR . uniqid('fb_chunk_', true) . '_' . $basename;
        // Use file_put_contents to our storage path (not system tmp)
        file_put_contents($tmpPath, $binary);
        return $tmpPath;
    }

    // Safely delete temp file
    private function deleteTmp(string $path): void
    {
        try {
            if (is_file($path)) {
                @unlink($path);
            }
        } catch (\Throwable $e) {
            Log::warning('Failed to delete temp chunk', ['path' => $path, 'error' => $e->getMessage()]);
        }
    }

    /**
     * Chunked upload using storage/app/tmp for temp files
     * Returns final 'h' handle
     */
    private function uploadFileToSession(string $uploadSessionId, UploadedFile $file, string $accessToken): array
    {
        $url = "https://graph.facebook.com/v23.0/{$uploadSessionId}";
        $path = $file->getRealPath();
        $size = $file->getSize();
        $chunkSize = 2 * 1024 * 1024; // 2MB
        $offset = 0;
        $handle = null;

        try {
            $stream = fopen($path, 'rb');
            if ($stream === false) {
                return ['success' => false, 'error' => 'Failed to open file for reading'];
            }

            while (!feof($stream)) {
                $binary = fread($stream, $chunkSize);
                if ($binary === false) {
                    fclose($stream);
                    return ['success' => false, 'error' => 'Failed to read file chunk'];
                }

                $bytes = strlen($binary);
                if ($bytes === 0) {
                    break;
                }

                // Write chunk to Laravel storage tmp
                $tmpChunkPath = $this->writeChunkToTmp($binary, $file->getClientOriginalName());
                $resource = fopen($tmpChunkPath, 'rb');

                $response = Http::retry(2, 1000)
                    ->timeout(600)
                    ->connectTimeout(60)
                    ->withHeaders([
                        'Authorization' => 'Bearer ' . $accessToken,
                        'file_offset' => (string) $offset,
                    ])
                    // Attach chunk as file stream (no php tmpfile involved)
                    ->attach(
                        'file',
                        $resource,
                        $file->getClientOriginalName(),
                        ['Content-Type' => $file->getMimeType()]
                    )
                    ->post($url);

                // Close and delete temp chunk
                if (is_resource($resource)) {
                    fclose($resource);
                }
                $this->deleteTmp($tmpChunkPath);

                $data = $response->json();

                Log::info('Chunk uploaded', [
                    'status' => $response->status(),
                    'offset' => $offset,
                    'bytes' => $bytes,
                    'response' => $data
                ]);

                if (!$response->successful()) {
                    fclose($stream);
                    return [
                        'success' => false,
                        'error' => $data['error']['message'] ?? 'Failed to upload file chunk'
                    ];
                }

                // Final response should contain 'h'
                if (isset($data['h'])) {
                    $handle = $data['h'];
                    break;
                }

                $offset += $bytes;
            }

            fclose($stream);

            if ($handle) {
                return ['success' => true, 'upload_handle' => $handle];
            }

            return ['success' => false, 'error' => 'Upload completed without handle. No "h" returned by Graph.'];
        } catch (\Exception $e) {
            Log::error('Error uploading file to session', [
                'error' => $e->getMessage(),
                'session' => $uploadSessionId,
                'offset' => $offset
            ]);

            return ['success' => false, 'error' => $e->getMessage()];
        }
    }

    private function saveFileLocally(UploadedFile $file, string $type): ?string
    {
        try {
            $fileName = time() . '_' . $file->getClientOriginalName();
            $directory = "whatsapp/templates/" . strtolower($type);

            $file->storeAs($directory, $fileName, 'public');

            $url = Storage::disk('public')->url($directory . '/' . $fileName);

            Log::info('File saved locally for preview', [
                'file_name' => $fileName,
                'directory' => $directory,
                'url' => $url
            ]);

            return $url;
        } catch (\Exception $e) {
            Log::error('Error saving file locally for preview', [
                'error' => $e->getMessage(),
                'file_name' => $file->getClientOriginalName()
            ]);
            return null;
        }
    }

    private function cleanupUploadedFiles(array $components): void
    {
        foreach ($this->currentMediaUrls as $type => $mediaData) {
            if (isset($mediaData['url']) && str_contains($mediaData['url'], '/storage/')) {
                $relativePath = str_replace('/storage/', '', parse_url($mediaData['url'], PHP_URL_PATH));
                if (Storage::disk('public')->exists($relativePath)) {
                    Storage::disk('public')->delete($relativePath);
                    Log::info('Cleaned up local file', ['path' => $relativePath]);
                }
            }
        }
    }

    public function updateTemplate(WhatsAppTemplate $template, array $data): array
    {
        try {
            if (isset($data['components'])) {
                // Reuse existing header handle if no new media provided
                $data['components'] = $this->carryOverExistingMediaHandles(
                    $template->components ?? [],
                    $data['components']
                );

                $processedComponents = $this->processComponents($data['components'], true);
                $data['components'] = $processedComponents;
            }

            $updateData = array_filter([
                'name' => $data['name'] ?? null,
                'language' => $data['language'] ?? null,
                'category' => $data['category'] ?? null,
                'components' => $data['components'] ?? null
            ], fn($v) => $v !== null);

            if ($template->template_id) {
                $templateData = [
                    'name' => $data['name'] ?? $template->name,
                    'language' => $data['language'] ?? $template->language,
                    'category' => $data['category'] ?? $template->category,
                    'components' => $data['components'] ?? $template->components
                ];

                $facebookResult = $this->templateService->editTemplate($template->template_id, $templateData);

                if ($facebookResult['success']) {
                    $localUpdateData = $updateData;
                    $localUpdateData['status'] = WhatsAppTemplate::STATUS_PENDING;
                    if (!empty($this->currentMediaUrls)) {
                        $localUpdateData['media_urls'] = array_merge($template->media_urls ?? [], $this->currentMediaUrls);
                    }

                    $template->update($localUpdateData);

                    return [
                        'success' => true,
                        'message' => 'Template updated and resubmitted for approval',
                        'data' => [
                            'template' => $template->fresh(),
                            'media_urls' => $this->currentMediaUrls
                        ]
                    ];
                }

                return [
                    'success' => false,
                    'message' => 'Failed to update template on Facebook',
                    'error' => $facebookResult['error'] ?? null
                ];
            }

            $templateData = [
                'name' => $data['name'] ?? $template->name,
                'language' => $data['language'] ?? $template->language,
                'category' => $data['category'] ?? $template->category,
                'components' => $data['components'] ?? $template->components
            ];

            $facebookResult = $this->templateService->createTemplate((object) $templateData);

            if ($facebookResult['success']) {
                $localUpdateData = $updateData;
                $localUpdateData['status'] = WhatsAppTemplate::STATUS_PENDING;
                if (!empty($this->currentMediaUrls)) {
                    $localUpdateData['media_urls'] = array_merge($template->media_urls ?? [], $this->currentMediaUrls);
                }

                $template->update($localUpdateData);

                return [
                    'success' => true,
                    'message' => 'Template submitted to Facebook for approval',
                    'data' => [
                        'template' => $template->fresh(),
                        'media_urls' => $this->currentMediaUrls
                    ]
                ];
            }

            return [
                'success' => false,
                'message' => 'Failed to submit updated template to Facebook',
                'error' => $facebookResult['error'] ?? null
            ];
        } catch (\Exception $e) {
            Log::error('Error updating WhatsApp template', [
                'template_id' => $template->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while updating template',
                'error' => $e->getMessage()
            ];
        }
    }

    public function deleteTemplate(WhatsAppTemplate $template): array
    {
        try {
            if ($template->template_id) {
                $result = $this->templateService->deleteTemplate($template->template_id, $template->name);

                if (!$result['success']) {
                    return [
                        'success' => false,
                        'message' => $result['message'] ?? 'Failed to delete on WhatsApp',
                        'error' => $result['error'] ?? null
                    ];
                }
            }

            $template->delete();

            return ['success' => true, 'message' => 'Template deleted successfully'];
        } catch (\Exception $e) {
            Log::error('Error deleting WhatsApp template', [
                'template_id' => $template->id,
                'error' => $e->getMessage()
            ]);

            return [
                'success' => false,
                'message' => 'An error occurred while deleting template',
                'error' => $e->getMessage()
            ];
        }
    }

    public function getTemplateMediaUrl(string $uploadHandle): ?string
    {
        return null;
    }
}