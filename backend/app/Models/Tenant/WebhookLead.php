<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WebhookLead extends Model
{
    use HasFactory;
    protected $connection = 'tenant';
    protected $fillable = [
        'source',
        'lead_data',
        'metadata',
        'processed',
        'processing_notes',
        'processing_attempts',
        'processed_at',
        'next_retry_at'
    ];

    protected $casts = [
        'lead_data' => 'array',
        'metadata' => 'array',
        'processed' => 'boolean',
        'processed_at' => 'datetime',
        'next_retry_at' => 'datetime',
    ];

    // Scopes
    public function scopeUnprocessed($query)
    {
        return $query->where('processed', false);
    }

    public function scopeReadyForProcessing($query)
    {
        return $query->where('processed', false)
                    ->where(function($q) {
                        $q->whereNull('next_retry_at')
                          ->orWhere('next_retry_at', '<=', now());
                    });
    }

    public function scopeBySource($query, $source)
    {
        return $query->where('source', $source);
    }

    public function scopeFailed($query)
    {
        return $query->where('processing_attempts', '>=', 3)
                    ->where('processed', false);
    }

    // Methods
    public function markAsProcessed($notes = null)
    {
        $this->update([
            'processed' => true,
            'processed_at' => now(),
            'processing_notes' => $notes,
            'next_retry_at' => null
        ]);
    }

    public function markForRetry($errorMessage, $retryAfterMinutes = 5)
    {
        $this->update([
            'processing_attempts' => $this->processing_attempts + 1,
            'processing_notes' => $errorMessage,
            'next_retry_at' => now()->addMinutes($retryAfterMinutes)
        ]);
    }

    public function markAsFailed($errorMessage)
    {
        $this->update([
            'processing_notes' => "FAILED: {$errorMessage}",
            'next_retry_at' => null
        ]);
    }
}