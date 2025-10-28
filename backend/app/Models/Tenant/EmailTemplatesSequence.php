<?php
 
namespace App\Models\Tenant;
 
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
 
class EmailTemplatesSequence extends Model
{
    use HasFactory, SoftDeletes;
 
    protected $table = 'email_templates_sequences';
    protected $connection = 'tenant';
 
    protected $fillable = [
        'template_name',
        'folder',
        'subject',
        'content',
        'record_status',
        'created_by',
        'created_ip',
        'updated_by',
        'updated_ip',
        'deleted_by',
        'deleted_ip',
    ];
    public function steps()
    {
        return $this->hasMany(EmailSequencesStep::class, 'template_id');
    }
}