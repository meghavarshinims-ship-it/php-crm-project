<?php

namespace App\Models\Tenant;

use Spatie\MediaLibrary\MediaCollections\Models\Media as BaseMedia;

class Media extends BaseMedia
{
    protected $connection = 'tenant'; // ✅ set your tenant DB connection

    protected $table = 'media'; // optional if table name is same
}