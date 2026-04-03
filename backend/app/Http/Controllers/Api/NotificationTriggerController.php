<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationTriggerRequest;
use App\Models\Tenant\NotificationTrigger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Http\Resources\NotificationTriggerResource;

class NotificationTriggerController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $limit = min((int) $request->get('limit', config('crm.limit')), 100);
        $lang = $request->get('lang', 'en');
        $traslate = true;
        if ($lang == 'en') {
            $traslate = false;
        }
        $request->merge(['translation' => $traslate, 'lang' => $lang]);

        $triggers = NotificationTrigger::query()
            ->with(['employee:id,first_name,last_name'])
            ->applyFilters($request->all())
            ->latest()
            ->paginate($limit);

        return apiResponse(
            200,
            'Notification Triggers retrieved successfully',
            NotificationTriggerResource::collection($triggers)
        );
    }

    public function store(NotificationTriggerRequest $request)
    {
        $data = $request->validated();
        
        $data['created_by'] = Auth::id();
        $data['created_ip'] = $request->ip();
        $data['record_status'] = $data['record_status'] ?? 1;

        $trigger = NotificationTrigger::create($data);

        return apiResponse(
            200,
            'Notification Trigger created successfully',
            new NotificationTriggerResource($trigger->load('employee'))
        );
    }

    public function show($id)
    {
        $trigger = NotificationTrigger::with('employee')->findOrFail($id);
        
        return apiResponse(
            200,
            'Notification Trigger retrieved successfully',
            new NotificationTriggerResource($trigger)
        );
    }

    public function update(NotificationTriggerRequest $request, $id)
    {
        $trigger = NotificationTrigger::findOrFail($id);
        $data = $request->validated();
        
        $data['updated_by'] = Auth::id();
        $data['updated_ip'] = $request->ip();

        $trigger->update($data);

        return apiResponse(
            200,
            'Notification Trigger updated successfully',
            new NotificationTriggerResource($trigger->load('employee'))
        );
    }

    public function destroy($id)
    {
        $trigger = NotificationTrigger::findOrFail($id);
        
        $trigger->deleted_by = Auth::id();
        $trigger->deleted_ip = request()->ip();
        $trigger->save();
        
        $trigger->delete();

        return apiResponse(
            200,
            'Notification Trigger deleted successfully'
        );
    }
}
