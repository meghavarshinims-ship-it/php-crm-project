<?php

namespace App\Models\Tenant;

use App\Builders\EmailTemplateFolderBuilder;
use App\Http\Requests\EmailTemplateFolderRequest;
use Illuminate\Database\Eloquent\Model;

class EmailTemplateFolder extends Model
{
    protected $connection = 'tenant';

    protected $guarded = [
        'id'
    ];

    public function resolveRouteBinding($value, $field = null)
    {
        // Switch connection dynamically if not already switched
        $this->setConnection('tenant');

        return $this->where($field ?? $this->getRouteKeyName(), $value)->firstOrFail();
    }

    public function newEloquentBuilder($builder)
    {
        return new EmailTemplateFolderBuilder($builder);
    }

    public function emailTemplates()
    {
        return $this->hasMany(EmailTemplate::class);
    }

    public function createdBy()
    {
        return $this->belongsTo(Employee::class, 'created_by');
    }

    public static function createFromRequest(EmailTemplateFolderRequest $request)
    {
        $folder = self::create($request->getEmaiLtemplateFolderPayload());

        return $folder;
    }

    public function updateFromRequest(EmailTemplateFolderRequest $request)
    {
        $this->update($request->getEmaiLtemplateFolderPayload());

        return $this;
    }
}
