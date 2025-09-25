<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\EmailLogRequest;
use App\Http\Requests\UpdateEmailLogStatusRequest;
use App\Http\Resources\EmailLogResource;
use App\Models\Tenant\EmailLog;
use Illuminate\Http\Request;

class EmailLogController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = $request->has('limit') ? $request->limit : config('crm.limit');

        $emailLogs = EmailLog::applyFilters($request->all())
            ->where("contact_id", $request->contact_id)
            ->whereNull('parent_id') 
            ->paginateData($limit);

        $emailLogs = (EmailLogResource::collection($emailLogs));

        return apiResponse(200, "Emails retrived successfully", $emailLogs);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(EmailLogRequest $request)
    {
        $emailLog = EmailLog::createFromRequest($request);

        $emailLog = new EmailLogResource($emailLog);

        return apiResponse(200, "Email sent successfully", $emailLog);
    }

    /**
     * Display the specified resource.
     */
    public function show(EmailLog $emailLog)
    {
        $emailLog = new EmailLogResource($emailLog);

        return apiResponse(200, "Email Log retrived successfully", $emailLog);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(UpdateEmailLogStatusRequest $request, EmailLog $emailLog)
    {
        $emailLog->updateFromRequest($request);

        $emailLog = new EmailLogResource($emailLog);

        return apiResponse(200, "Email updated successfully", $emailLog);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(EmailLog $emailLog)
    {
        $emailLog->delete();

        return apiResponse(200, "Email Deleted successfully");
    }
}
