<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Carbon\Carbon;
use App\Helpers\DynamicTranslator;

class GoogleDriveFolderResource extends JsonResource
{
    protected $view;
    
    public function __construct($resource, $view = '')
    {
        parent::__construct($resource);
        $this->view = $view;
    }
    
    public function toArray(Request $request): array
    {
        $lang = auth()->user()->preferred_language ?? 'en';
        
        if ($this->view == 'list') {
            // Simplified view for listing
            return [
                'id' => $this->resource['id'] ?? null,
                'name' => $this->resource['name'] 
                    ? DynamicTranslator::auto_translate($this->resource['name'], $lang)
                    : 'Untitled Folder',
                'timestamp' => $this->resource['timestamp'] ?? null,
                'type' => 'folder',
                'asset_count' => $this->resource['asset_count'] ?? 0,
            ];
        } else {
            // Detailed view
            $modifiedTime = $this->resource['timestamp'] ?? null;
            $formattedTime = null;
            $dateTime = null;
            
            if ($modifiedTime) {
                try {
                    $dateTime = Carbon::parse($modifiedTime);
                    $formattedTime = $dateTime->format('M d, Y h:i A');
                } catch (\Exception $e) {
                    $formattedTime = $modifiedTime;
                }
            }
            
            return [
                'id' => $this->resource['id'] ?? null,
                'name' => $this->resource['name'] 
                    ? DynamicTranslator::auto_translate($this->resource['name'], $lang)
                    : 'Untitled Folder',
                'timestamp' => $this->resource['timestamp'] ?? null,
                'modified_time' => $formattedTime,
                'datetime' => $dateTime ? $dateTime->toISOString() : null,
                'web_view_link' => $this->resource['webViewLink'] ?? null,
                'thumbnail_link' => $this->resource['thumbnailLink'] ?? null,
                'asset_count' => $this->resource['asset_count'] ?? 0,
                'is_folder' => true,
                'mime_type' => 'application/vnd.google-apps.folder',
                'type' => 'folder',
                'icon' => 'folder',
                'formatted_date' => $dateTime ? $dateTime->format('Y-m-d') : null,
                'formatted_time' => $dateTime ? $dateTime->format('H:i') : null,
                'size' => null,
                'size_formatted' => null,
                'extension' => null,
            ];
        }
    }
}