<?php

namespace App\Http\Controllers\Api;
use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Crypt;
use App\Models\Company;

class AttachmentController extends Controller
{
    public function download($token)
    {
        try {
            // Restore URL-safe Base64
            $token = strtr($token, '-_', '+/');

            // Restore padding
            $pad = strlen($token) % 4;
            if ($pad > 0) {
                $token .= str_repeat('=', 4 - $pad);
            }

            // Decode and decrypt
            $decodedToken = base64_decode($token);
   
            if (!$decodedToken) {
                abort(404, 'Invalid token format');
            }
    
            // Decrypt the token
            $data = decrypt($decodedToken);
    
            // Validate payload
            if (!isset($data['expires_at'], $data['file'], $data['tenant_identifier'])) {
                abort(404, 'Invalid download token');
            }
    
            // Check expiration
            if (now()->timestamp > $data['expires_at']) {
                return $this->showExpiredPage();
            }
    
            // Tenant validation
            $tenantPrefix = 'tenant_' . $data['tenant_identifier'] . '/';
            $filePath = $data['file'];
    
            if (!str_starts_with($filePath, $tenantPrefix)) {
                abort(403, 'Invalid file access');
            }
    
            // File existence
            $disk = Storage::disk('crm_attachments');
    
            if (!$disk->exists($filePath)) {
                abort(404, 'File not found');
            }
    
            // Get file info
            $fileContent = $disk->get($filePath);
            $mimeType = $disk->mimeType($filePath);
            $originalName = $this->getOriginalFileName($filePath);
            $downloadName = $this->cleanDownloadFilename($originalName);
    
            // Headers (NO X-FRAME-OPTIONS!)
            $headers = [
                'Content-Type' => $mimeType ?: 'application/octet-stream',
                'Content-Disposition' => 'attachment; filename="'.$downloadName.'"',
                'Content-Length' => $disk->size($filePath),
                'Cache-Control' => 'private, no-cache, no-store, must-revalidate',
                'Pragma' => 'no-cache',
                'Expires' => '0',
            ];
    
            return response($fileContent, 200, $headers);
    
        } catch (\Illuminate\Contracts\Encryption\DecryptException $e) {
            abort(404, 'Invalid download token');
        } catch (\Throwable $e) {
            logger()->error('Attachment download error: '.$e->getMessage(), [
                'token' => $token
            ]);
            abort(500, 'Download error');
        }
    }
    
    
    /**
     * Show expired link page
     */
    private function showExpiredPage()
    {
        $html = <<<HTML
        <!DOCTYPE html>
        <html>
        <head>
            <title>Download Link Expired</title>
            <style>
                body { font-family: Arial, sans-serif; text-align: center; padding: 50px; }
                .container { max-width: 600px; margin: 0 auto; }
                .error { color: #d32f2f; font-size: 24px; margin-bottom: 20px; }
                .message { color: #666; font-size: 16px; margin-bottom: 30px; }
                .contact { color: #999; font-size: 14px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="error">⚠️ Download Link Expired</div>
                <div class="message">
                    This download link has expired (30 days limit).<br>
                    Please contact the sender for a new download link.
                </div>
                <div class="contact">
                    If you believe this is an error, please check the link or contact support.
                </div>
            </div>
        </body>
        </html>
        HTML;
        
        return response($html, 410);
    }
    
    /**
     * Extract original filename from stored filename
     */
    private function getOriginalFileName($storedFileName)
    {
        // Get just the filename without the tenant path
        $filename = basename($storedFileName);
        
        // Remove the unique ID suffix we added
        $parts = explode('_', $filename);
        if (count($parts) > 1) {
            // Remove the last part (unique ID) and extension
            $uniqueIdPart = array_pop($parts);
            $nameWithoutId = implode('_', $parts);
            
            // Get extension from the uniqueIdPart
            $uniqueIdParts = explode('.', $uniqueIdPart);
            $extension = end($uniqueIdParts);
            
            return $nameWithoutId . '.' . $extension;
        }
        
        return $filename;
    }
    
    /**
     * Clean filename for download (remove special characters)
     */
    private function cleanDownloadFilename($filename)
    {
        // Remove any path information
        $filename = basename($filename);
        
        // Replace spaces with underscores
        $filename = str_replace(' ', '_', $filename);
        
        // Remove any non-ASCII characters
        $filename = preg_replace('/[^\x00-\x7F]/', '', $filename);
        
        // Remove any problematic characters
        $filename = preg_replace('/[<>:"\/\\|?*]/', '', $filename);
        
        return $filename;
    }
}