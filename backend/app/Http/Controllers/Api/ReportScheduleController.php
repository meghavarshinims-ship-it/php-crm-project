<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Tenant\ReportSchedule;
use App\Http\Requests\ReportScheduleRequest;
use Carbon\Carbon;
use Illuminate\Http\Request;
use App\Helpers\ApiResponse;

class ReportScheduleController extends Controller
{
    public function index(Request $request)
    {
        return ApiResponse::send(function () use ($request) {
            $limit = $request->input('limit', 10);
            $search = $request->input('search');

            $query = ReportSchedule::query();

            if ($search) {
                $query->where('report_name', 'like', "%{$search}%")
                      ->orWhere('report_type', 'like', "%{$search}%");
            }

            return $query->paginate($limit);
        });
    }

    public function show($id)
    {
        return ApiResponse::send(function () use ($id) {
            return ReportSchedule::findOrFail($id);
        }, 'Report schedule retrieved successfully');
    }

    public function store(ReportScheduleRequest $request)
    {
        $data = $request->validated();
        $data['created_by'] = auth()->id() ?? 1;
        $data['next_run_at'] = $this->calculateNextRunTime($data['duration_type']);

        $schedule = ReportSchedule::create($data);

        return response()->json(['data' => $schedule, 'message' => 'Report schedule created successfully']);
    }

    public function update(ReportScheduleRequest $request, $id)
    {
        $schedule = ReportSchedule::findOrFail($id);
        
        $data = $request->validated();
        
        // Recalculate next run if duration changed
        if (isset($data['duration_type']) && $data['duration_type'] !== $schedule->duration_type) {
            $data['next_run_at'] = $this->calculateNextRunTime($data['duration_type']);
        }

        $schedule->update($data);

        return response()->json(['data' => $schedule, 'message' => 'Report schedule updated successfully']);
    }

    public function destroy($id)
    {
        $schedule = ReportSchedule::findOrFail($id);
        $schedule->delete();

        return response()->json(['message' => 'Report schedule deleted']);
    }

    public function toggleStatus($id)
    {
        $schedule = ReportSchedule::findOrFail($id);
        $schedule->is_active = !$schedule->is_active;
        $schedule->save();

        return response()->json(['data' => $schedule, 'message' => 'Schedule status toggled']);
    }

    private function calculateNextRunTime($duration)
    {
        return match ($duration) {
            'daily' => now()->addDay()->startOfDay(),
            'weekly' => now()->addWeek()->startOfDay(),
            'monthly' => now()->addMonth()->startOfDay(),
            'yearly' => now()->addYear()->startOfDay(),
            default => now()->addDay()->startOfDay(),
        };
    }
}
