<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmailTemplateFolderRequest;
use App\Http\Resources\EmailTemplateFolderResource;
use App\Models\Tenant\EmailTemplateFolder;
use Illuminate\Http\Request;

class EmailTemplateFolderController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');
        $lang = $request->get('lang', 'en');

                $request->merge([
                        'translation' => true,
                        'lang' => $lang,
                    ]);
        $emailTemplateFolders = EmailTemplateFolder::applyFilters($request->all())
            ->paginateData($limit);
        $view = $request->get('view', 'listEmailTemplate'); // dropdown | detail

        // ✅ Merge view into request so Resources can read it
        $request->merge([
            'view' => $view,
        ]);    

        $emailTemplateFolders = EmailTemplateFolderResource::collection($emailTemplateFolders);

        return apiResponse(200, "Folders retrived successfully", $emailTemplateFolders);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(EmailTemplateFolderRequest $request)
    {
        $emailTemplateFolder = EmailTemplateFolder::createFromRequest($request);

        $emailTemplateFolder = new EmailTemplateFolderResource($emailTemplateFolder);

        return apiResponse(200, "Folder saved successfully", $emailTemplateFolder);
    }

    /**
     * Display the specified resource.
     */
public function show(Request $request, EmailTemplateFolder $emailTemplateFolder)
{
    // Force translation if not English
    $lang = $request->get('lang', 'en');
    if ($lang !== 'en' && !$request->has('translation')) {
        $request->merge(['translation' => true]);
    }
     $view = $request->get('view', 'listEmailTemplate'); // dropdown | detail

        // ✅ Merge view into request so Resources can read it
        $request->merge([
            'view' => $view,
        ]);
    
    $emailTemplateFolderResource = new EmailTemplateFolderResource($emailTemplateFolder);
    return apiResponse(200, "Folder retrieved successfully", $emailTemplateFolderResource->toArray($request));
}
    /**
     * Update the specified resource in storage.
     */
    public function update(EmailTemplateFolderRequest $request, EmailTemplateFolder $emailTemplateFolder)
    {
        $emailTemplateFolder = $emailTemplateFolder->updateFromRequest($request);

        $emailTemplateFolder = new EmailTemplateFolderResource($emailTemplateFolder);

        return apiResponse(200, "Folder updated successfully", $emailTemplateFolder);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(EmailTemplateFolder $emailTemplateFolder)
    {
        $emailTemplateFolder->emailTemplates()->delete();

        $emailTemplateFolder->delete();

        return apiResponse(200, "Folder deleted successfully");
    }
}
