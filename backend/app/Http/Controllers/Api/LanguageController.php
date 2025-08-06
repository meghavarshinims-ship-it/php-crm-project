<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\LanguageRequest;
use App\Http\Resources\LanguageResource;
use App\Models\Tenant\Language;
use Illuminate\Http\Request;

class LanguageController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $languages = Language::applyFilters($request->all())
            ->paginateData($limit);

        $languages = LanguageResource::collection($languages);

        return apiResponse(200, "Languages retrived successfully", $languages);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(LanguageRequest $request)
    {
        $language = Language::createFromRequest($request);

        $language = new LanguageResource($language);

        return apiResponse(200, "Language saved successfully", $language);
    }

    /**
     * Display the specified resource.
     */
    public function show(Language $language)
    {
        $language = new LanguageResource($language);

        return apiResponse(200, "Language retrived successfully", $language);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(LanguageRequest $request, Language $language)
    {
        $language->updateFromRequest($request);

        $language = new LanguageResource($language);

        return apiResponse(200, "Language updated successfully", $language);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Language $language)
    {
        $language->delete();

        return apiResponse(200, "Language deleted successfully");
    }
}
