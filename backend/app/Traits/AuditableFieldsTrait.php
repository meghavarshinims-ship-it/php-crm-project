<?php

namespace App\Traits;

use Illuminate\Support\Arr;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

trait AuditableFieldsTrait
{
    public static function bootAuditableFieldsTrait()
    {
        static::creating(function ($model) {
            if (!(method_exists($model, 'isAuditingDisabled') && $model->isAuditingDisabled())) {
                $userId = optional(Auth::user())->id;
                $model->created_by = $userId;
                $model->created_at = now();
                $model->created_ip = Request::ip();
            }
        });

        static::updating(function ($model) {
            if (!(method_exists($model, 'isAuditingDisabled') && $model->isAuditingDisabled())) {
                $userId = optional(Auth::user())->id;
                $model->updated_by = $userId;
                $model->updated_at = now();
                $model->updated_ip = Request::ip();
            }
        });

        static::deleting(function ($model) {
            if (!(method_exists($model, 'isAuditingDisabled') && $model->isAuditingDisabled())) {
                $userId = optional(Auth::user())->id;
                $model->record_status = 0;
                $model->deleted_by = $userId;
                $model->deleted_ip = Request::ip();
                $model->deleted_at = now();
            }

            // still let Laravel SoftDeletes handle deletion + save
            $model->save();
        });

        static::forceDeleted(function ($model) {
            // custom logic for permanent delete tracking if needed
        });
    }
}
