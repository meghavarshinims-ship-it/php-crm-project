<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class SendQmiEmailRequest extends FormRequest
{
    public function rules()
    {
        return [
            'to_email' => 'required|string',
            'subject' => 'required|string|max:255',
            'message' => 'required|string',
            'qmi_lot_id' => 'sometimes|required_without:qmi_lot_ids|integer',
            'qmi_lot_ids' => 'sometimes|required_without:qmi_lot_id|array',
            'qmi_lot_ids.*' => 'sometimes|integer',
        ];
    }

    public function messages()
    {
        return [
            'to_email.required' => 'Recipient email is required',
            'to_email.string' => 'Email must be a valid string',
            'subject.required' => 'Email subject is required',
            'message.required' => 'Email message is required',
            'qmi_lot_id.required_without' => 'QMI lot ID is required when not sending multiple lots',
            'qmi_lot_id.integer' => 'QMI lot ID must be a valid integer',
            'qmi_lot_id.exists' => 'The selected QMI lot does not exist',
            'qmi_lot_ids.required_without' => 'QMI lot IDs are required when not sending a single lot',
            'qmi_lot_ids.array' => 'QMI lot IDs must be an array',
            'qmi_lot_ids.*.integer' => 'Each QMI lot ID must be a valid integer',
            'qmi_lot_ids.*.exists' => 'One or more selected QMI lots do not exist',
        ];
    }

    /**
     * Configure the validator instance.
     *
     * @param  \Illuminate\Validation\Validator  $validator
     * @return void
     */
    public function withValidator($validator)
    {
        $validator->after(function ($validator) {
            $emails = $this->parseEmails($this->to_email);

            if (empty($emails)) {
                $validator->errors()->add('to_email', 'At least one valid email address is required.');
                return;
            }

            // Validate each email individually
            foreach ($emails as $index => $email) {
                if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
                    $validator->errors()->add('to_email', "The email '{$email}' is not valid.");
                }
            }

            // Validate that either qmi_lot_id or qmi_lot_ids is provided
            if (empty($this->qmi_lot_id) && empty($this->qmi_lot_ids)) {
                $validator->errors()->add('qmi_lot_id', 'Either a single QMI lot ID or multiple QMI lot IDs are required.');
            }

            // Validate that not both are provided
            if (!empty($this->qmi_lot_id) && !empty($this->qmi_lot_ids)) {
                $validator->errors()->add('qmi_lot_id', 'Please provide either a single QMI lot ID or multiple QMI lot IDs, not both.');
            }

            // Validate that qmi_lot_ids is not empty array
            if (is_array($this->qmi_lot_ids) && empty($this->qmi_lot_ids)) {
                $validator->errors()->add('qmi_lot_ids', 'At least one QMI lot ID is required.');
            }
        });
    }

    /**
     * Parse comma-separated emails into an array
     *
     * @param string $emailString
     * @return array
     */
    private function parseEmails($emailString)
    {
        if (empty($emailString)) {
            return [];
        }

        // Split by comma and remove empty values
        $emails = array_map('trim', explode(',', $emailString));

        // Filter out empty strings
        return array_filter($emails, function ($email) {
            return !empty($email);
        });
    }

    /**
     * Get the parsed emails array for controller use
     *
     * @return array
     */
    public function getParsedEmails()
    {
        return $this->parseEmails($this->to_email);
    }

    /**
     * Get the lot IDs for controller use - handles both single and multiple
     *
     * @return array
     */
    public function getLotIds()
    {
        if (!empty($this->qmi_lot_ids)) {
            return $this->qmi_lot_ids;
        }

        if (!empty($this->qmi_lot_id)) {
            return [$this->qmi_lot_id];
        }

        return [];
    }

    /**
     * Determine if the request is for multiple lots
     *
     * @return bool
     */
    public function isMultipleLots()
    {
        return !empty($this->qmi_lot_ids);
    }
}
