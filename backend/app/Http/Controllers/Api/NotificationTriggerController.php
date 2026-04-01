<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\NotificationTriggerRequest;
use App\Models\Tenant\NotificationTrigger;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class NotificationTriggerController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $triggers = NotificationTrigger::with('employee')->latest()->get();
        return response()->json($triggers);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(NotificationTriggerRequest $request)
    {
        $data = $request->validated();
        
        $data['created_by'] = Auth::id();
        $data['created_ip'] = $request->ip();
        $data['record_status'] = $data['record_status'] ?? 1;

        $trigger = NotificationTrigger::create($data);

        return response()->json([
            'success' => true,
            'message' => 'Notification Trigger created successfully.',
            'data' => $trigger->load('employee')
        ]);
    }

    /**
     * Display the specified resource.
     */
    public function show($id)
    {
        $trigger = NotificationTrigger::with('employee')->findOrFail($id);
        return response()->json($trigger);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(NotificationTriggerRequest $request, $id)
    {
        $trigger = NotificationTrigger::findOrFail($id);
        $data = $request->validated();
        
        $data['updated_by'] = Auth::id();
        $data['updated_ip'] = $request->ip();

        $trigger->update($data);

        return response()->json([
            'success' => true,
            'message' => 'Notification Trigger updated successfully.',
            'data' => $trigger->load('employee')
        ]);
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy($id)
    {
        $trigger = NotificationTrigger::findOrFail($id);
        
        $trigger->deleted_by = Auth::id();
        $trigger->deleted_ip = request()->ip();
        $trigger->save();
        
        $trigger->delete();

        return response()->json([
            'success' => true,
            'message' => 'Notification Trigger deleted successfully.'
        ]);
    }
}
