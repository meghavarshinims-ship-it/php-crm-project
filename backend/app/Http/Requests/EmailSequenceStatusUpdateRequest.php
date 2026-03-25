<?php
 
namespace App\Http\Requests;
 
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;
 
class EmailSequenceStatusUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }
 
    public function rules(): array
    {
        return [
            // 'emails_delivered' => 'nullable|integer|min:0',
            // 'emails_opened' => 'nullable|integer|min:0',
            // 'emails_clicked' => 'nullable|integer|min:0',
            // 'emails_replied' => 'nullable|integer|min:0',
            // 'emails_bounced' => 'nullable|integer|min:0',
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
            'record_status' => 'nullable|integer|in:0,1',
            'publish_at'=>'nullable|integer|in:0,1',
        ];
    }

    public function messages(): array
    {
        return [
            // Integer field validations
            'emails_delivered.integer' => 'Emails delivered must be an integer.',
            'emails_opened.integer' => 'Emails opened must be an integer.',
            'emails_clicked.integer' => 'Emails clicked must be an integer.',
            'emails_replied.integer' => 'Emails replied must be an integer.',
            'emails_bounced.integer' => 'Emails bounced must be an integer.',

            // Boolean field validations
            'allow_reentry.boolean' => 'Allow reentry must be true or false.',
            'allow_multiple_opportunities.boolean' => 'Allow multiple opportunities must be true or false.',
            'stop_on_response.boolean' => 'Stop on response must be true or false.',
            'specific_time.boolean' => 'Specific time must be true or false.',
            'include_sunday.boolean' => 'Include Sunday must be true or false.',
            'include_monday.boolean' => 'Include Monday must be true or false.',
            'include_tuesday.boolean' => 'Include Tuesday must be true or false.',
            'include_wednesday.boolean' => 'Include Wednesday must be true or false.',
            'include_thursday.boolean' => 'Include Thursday must be true or false.',
            'include_friday.boolean' => 'Include Friday must be true or false.',
            'include_saturday.boolean' => 'Include Saturday must be true or false.',
            'mark_as_read.boolean' => 'Mark as read must be true or false.',

            // Email & string validations
            'from_email.email' => 'The from email must be a valid email address.',
            'from_name.string' => 'The from name must be a valid string.',
            'from_number.string' => 'The from number must be a valid string.',

            // Time format validations
            'start_time.date_format' => 'The start time must be in HH:MM format.',
            'end_time.date_format' => 'The end time must be in HH:MM format.',

            // Foreign key validation
            'timezone_id.exists' => 'The selected timezone does not exist.',
            'record_status.in' => 'The record status must be either 0 (inactive) or 1 (active).',
            'publish_at.in' => 'The publish at field must be either 0 or 1.',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'success' => false,
            'message' => 'Validation failed.',
            'errors'  => $validator->errors(),
        ], 422));
    }
}
 
