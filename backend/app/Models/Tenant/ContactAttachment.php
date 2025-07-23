<?php

namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;
use OwenIt\Auditing\Auditable;
use OwenIt\Auditing\Contracts\Auditable as AuditableContract;

class ContactAttachment extends Model implements AuditableContract
{
    use Auditable;

    protected $connection = 'tenant';

    protected $fillable = [
        'contact_id',
        'file_path',
        'file_name',
        'file_type',
    ];
    public function getFilePathAttribute($value)
    {
        if (!$value) {
            return null;
        }
        // If already a full URL, return as is
        if (filter_var($value, FILTER_VALIDATE_URL)) {
            return $value;
        }
        return asset('storage/' . ltrim($value, '/'));
    }

    public function contact()
    {
        return $this->belongsTo(Contact::class);
    }
}
