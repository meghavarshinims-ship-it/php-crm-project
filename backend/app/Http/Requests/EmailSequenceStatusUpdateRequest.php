<?php
 
namespace App\Http\Requests;
 
use Illuminate\Foundation\Http\FormRequest;
 
class EmailSequenceStatusUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }
 
    public function rules(): array
    {
        return [
            'emails_delivered' => 'nullable|integer|min:0',
            'emails_opened' => 'nullable|integer|min:0',
            'emails_clicked' => 'nullable|integer|min:0',
            'emails_replied' => 'nullable|integer|min:0',
            'emails_bounced' => 'nullable|integer|min:0',
            'allow_reentry' => 'nullable|boolean',
            'allow_multiple_opportunities' => 'nullable|boolean',
            'stop_on_response' => 'nullable|boolean',
            'timezone_id' => 'nullable|integer|exists:timezones,id',
            'specific_time' => 'nullable|boolean',
            'start_time' => 'nullable|date_format:H:i',
            'end_time' => 'nullable|date_format:H:i',
            'include_sunday' => 'nullable|boolean',
            'include_monday' => 'nullable|boolean',
            'include_tuesday' => 'nullable|boolean',
            'include_wednesday' => 'nullable|boolean',
            'include_thursday' => 'nullable|boolean',
            'include_friday' => 'nullable|boolean',
            'include_saturday' => 'nullable|boolean',
            'from_name' => 'nullable|string|max:191',
            'from_email' => 'nullable|email|max:191',
            'from_number' => 'nullable|string|max:191',
            'mark_as_read' => 'nullable|boolean',
        ];
    }
}
 