<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class EmailTemplateResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            "id" => $this->id,
            "name" => $this->name,
            "subject" => $this->subject,
            "html_content" => $this->html_content,
            "email_template_folder_id" => $this->email_template_folder_id,
            "updated_at" => refactorDateTimezone($this->updated_at, "m/d/Y"),
            "updated_by" => new EmployeeResource(
                $this->createdBy
            ),
            "emailTemplateFolder" => new EmailTemplateFolderResource(
                $this->emailTemplateFolder
            ),
            'attachments' => $this->attachments,
            'category' => $this->category,
        ];
    }
}
