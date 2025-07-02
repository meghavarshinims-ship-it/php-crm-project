<?php
namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class ContactProperty extends Model
{
    protected $fillable = [
        'contact_id', 'employee_id', 'subdivision', 'address1', 'address2', 'zip',
        'starting_super', 'closing_super', 'is_active'
    ];

    public function images()
    {
        return $this->hasMany(ContactPropertyImage::class);
    }
}
