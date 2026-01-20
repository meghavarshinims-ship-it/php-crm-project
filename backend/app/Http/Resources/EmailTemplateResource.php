<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;


class EmailTemplateResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
           $lang = $request->get('lang', 'en');
        $translate = $request->get('translation', false);
        
        // Apply translation only if translation flag is true
        $nameTranslation = $translate && $this->name ? DynamicTranslator::auto_translate($this->name, $lang) : $this->name;
        $subjectTranslation = $translate && $this->subject ? DynamicTranslator::auto_translate($this->subject, $lang) : $this->subject;
        $htmlContentTranslation = $translate && $this->html_content ? DynamicTranslator::auto_translate($this->html_content, $lang) : $this->html_content;
        $categoryTranslation = $translate && $this->category ? DynamicTranslator::auto_translate($this->category, $lang) : $this->category;
        $view = $request->get('view', 'listEmailTemplate'); // dropdown | detail
        if ($view === 'dropdown') {
            return [
                "id" => $this->id,
                "name" => $nameTranslation,
            ];
        }

        return [
            "id" => $this->id,
           "name" => $nameTranslation,
            "subject" =>$subjectTranslation,
            "html_content" => $htmlContentTranslation,
            "email_template_folder_id" => $this->email_template_folder_id,
            "updated_at" => refactorDateTimezone($this->updated_at, "m/d/Y"),
            "updated_by" => new EmployeeResource(
                $this->createdBy
            ),
            // "emailTemplateFolder" => new EmailTemplateFolderResource(
            //     $this->emailTemplateFolder
            // ),
            'attachments' => $this->attachments,
            'category' => $categoryTranslation,
        ];
    }
}