<?php
namespace App\Models\Tenant;

use Illuminate\Database\Eloquent\Model;

class Email extends Model
{
    protected $connection = 'tenant';

    protected $fillable = ['subject', 'body', 'to_email'];

    public function emailable()
    {
        return $this->morphTo();
    }
}
