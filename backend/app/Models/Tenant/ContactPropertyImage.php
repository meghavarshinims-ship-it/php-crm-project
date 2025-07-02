<?php
namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ContactPropertyImage extends Model
{
    protected $fillable = ['contact_property_id', 'file_path','file_name', 'file_type'];

    public function getFilePathAttribute($value)
    {
        if (!$value) return null;
        if (filter_var($value, FILTER_VALIDATE_URL)) return $value;
        return asset('storage/' . ltrim($value, '/'));
    }

    public function property()
    {
        return $this->belongsTo(ContactProperty::class, 'contact_property_id');
    }
}
