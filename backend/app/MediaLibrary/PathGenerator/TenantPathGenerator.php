<?php

namespace App\MediaLibrary\PathGenerator;

use Spatie\MediaLibrary\Support\PathGenerator\PathGenerator;
use Spatie\MediaLibrary\MediaCollections\Models\Media;
use App\Models\Tenant\Company;

class TenantPathGenerator implements PathGenerator
{
    protected string $tenantIdentifier;

    public function __construct()
    {
        $this->tenantIdentifier = $this->resolveTenantIdentifier();
    }

    /**
     * Determine current tenant identifier.
     *
     * Priority:
     * 1. From request header (x-tenant)
     * 2. From Company::first() (tenant DB)
     * 3. Fallback to 'unknown_tenant'
     */
    protected function resolveTenantIdentifier(): string
    {
        try {
            // 1️⃣ Try getting from request header (for API calls)
            $request = request();
            if ($request && $request->hasHeader('x-tenant')) {
                return $request->header('x-tenant');
            }

            // 2️⃣ Try getting from company table (for queued/background jobs)
            $company = Company::first();
            $company = $company?->masterCompany;
            if ($company && !empty($company->identifier)) {
                return $company->identifier;
            }

            // 3️⃣ Fallback (for local/testing contexts)
            return 'unknown_tenant';
        } catch (\Throwable $e) {
            return 'unknown_tenant';
        }
    }

    protected function tenantPath(Media $media): string
    {
        // Example: tenant_abc/documents/123/
        return "{$this->tenantIdentifier}/{$media->collection_name}/{$media->id}/";
    }

    public function getPath(Media $media): string
    {
        return $this->tenantPath($media);
    }

    public function getPathForConversions(Media $media): string
    {
        return "{$this->tenantPath($media)}conversions/";
    }

    public function getPathForResponsiveImages(Media $media): string
    {
        return "{$this->tenantPath($media)}responsive-images/";
    }
}
