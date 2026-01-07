<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class SystemCount extends Model
{
    use HasFactory;

    protected $connection = 'tenant';

    protected $fillable = ['type', 'count'];

    public static function incrementCount($type)
    {
        $record = self::firstOrCreate(
            ['type' => $type],
            ['count' => 0]
        );
        $record->increment('count');
    }

    public static function decrementCount($type)
    {
        $record = self::firstOrCreate(
            ['type' => $type],
            ['count' => 0]
        );
        // Prevent negative counts
        if ($record->count > 0) {
            $record->decrement('count');
        }
    }
    
    // Optional: Sync method to reset counts based on actual data
    public static function syncCount($type, $actualCount)
    {
        self::updateOrCreate(
            ['type' => $type],
            ['count' => $actualCount]
        );
    }
}
