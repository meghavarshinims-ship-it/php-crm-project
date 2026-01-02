<?php

namespace App\Http\Resources;

use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class NotificationResource extends JsonResource
{
    public function toArray($request)
    {
        $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);

        $title = $this->title;
        $description = $this->description;


            $title = DynamicTranslator::auto_translate($this->title, $lang);
            $description = DynamicTranslator::auto_translate($this->description, $lang);


        $relatedData = null;

        if ($this->related_model && $this->related_model_id) {
            $modelClass = 'App\\Models\\Tenant\\' . $this->related_model;

            if (class_exists($modelClass)) {
                $relatedInstance = $modelClass::find($this->related_model_id);

                if ($relatedInstance) {
                    switch ($this->related_model) {
                        case 'CalendarAppointment':
                            $relatedData = CalendarAppointmentResource::make($relatedInstance);
                            break;
                        case 'MessageLog':
                            $relatedData = MessageLogResource::make($relatedInstance);
                            break;
                        case 'EmailLog':
                            $relatedData = EmailLogResource::make($relatedInstance);
                            break;
                        default:
                            $relatedData = $relatedInstance;
                            break;
                    }
                }
            }
        }

        return [
            'id' => $this->id,
            'title' => $title,
            'description' => $description,
            'type' => $this->type,
            'related_model' => $this->related_model,
            'related_model_id' => $this->related_model_id,
            'created_by_user_id' => $this->created_by_user_id,
            'assigned_to_user_id' => $this->assigned_to_user_id,
            'related_data' => $relatedData,
            'is_read' => (bool) $this->is_read,
            'is_updated' => (bool) $this->is_updated,
            'is_deleted' => (bool) $this->is_deleted,
            'is_email_sent' => (bool) $this->is_email_sent,
            'is_active' => (bool) $this->is_active,
            'created_at' => refactorDateTimezoneHuman($this->created_at),
            'updated_at' => $this->updated_at?->format('Y-m-d H:i:s'),
        ];
    }
}
