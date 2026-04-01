<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class NotificationTriggerResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     */
    public function toArray($request)
    {
        $lang = $request->get('lang', 'en');
        $translate = (bool) $request->get('translation', false);

        return [
            'id' => $this->id,
            'column_name' => $this->column_name,
            'notification_title' => $translate
                ? DynamicTranslator::auto_translate($this->notification_title, $lang)
                : $this->notification_title,
            'notification_description' => $translate
                ? DynamicTranslator::auto_translate($this->notification_description, $lang)
                : $this->notification_description,
            'sent_type' => $this->sent_type,
            'recursive' => (bool) $this->recursive,
            'employee_id' => $this->employee_id,
            'employee' => $this->whenLoaded('employee', function () {
                return [
                    'id' => $this->employee->id,
                    'first_name' => $this->employee->first_name,
                    'last_name' => $this->employee->last_name,
                    'full_name' => trim($this->employee->first_name . ' ' . $this->employee->last_name),
                ];
            }),
            'days' => (int) $this->days,
            'record_status' => (int) $this->record_status,
            'created_at' => $this->created_at ? $this->created_at->toDateTimeString() : null,
            'updated_at' => $this->updated_at ? $this->updated_at->toDateTimeString() : null,
        ];
    }
}
