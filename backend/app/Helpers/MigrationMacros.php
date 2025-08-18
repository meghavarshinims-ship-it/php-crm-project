<?php

namespace App\Helpers;

use Illuminate\Database\Schema\Blueprint;

class MigrationMacros
{
    public static function register()
    {
        Blueprint::macro('defaultAuditColumns', function () {
            // Laravel default created_at and updated_at
            $this->timestamps();

            // Laravel SoftDeletes deleted_at column
            $this->softDeletes();

            // Custom audit and status fields
            $this->tinyInteger('record_status')
                ->default(1)
                ->comment('0=deleted, 1=active');
            $this->unsignedBigInteger('created_by')->nullable();
            $this->string('created_ip', 100)->nullable();

            $this->unsignedBigInteger('updated_by')->nullable();
            $this->string('updated_ip', 100)->nullable();

            $this->unsignedBigInteger('deleted_by')->nullable();
            $this->string('deleted_ip', 100)->nullable();
        });
    }
}

