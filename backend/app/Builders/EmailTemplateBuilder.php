<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class EmailTemplateBuilder extends Builder
{
    public function paginateData($limit)
    {
        $this->latest();

        if ($limit == 'all') {
            return $this->get();
        }

        return $this->paginate($limit);
    }

    public function whereName($name)
    {
        return $this->where(function ($query) use ($name) {
            $query->where('name', 'LIKE', '%' . $name . '%');
        });
    }

    public function whereEmailTemplateFolder($emailTemplateFolderId)
    {
        return $this->where('email_template_folder_id', $emailTemplateFolderId);
    }

    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->get('name')) {
            $this->whereName($filters->get('name'));
        }

        if ($filters->get('email_template_folder_id')) {
            $this->whereEmailTemplateFolder($filters->get('email_template_folder_id'));
        }

        if ($filters->get('category')) {
            $categories = explode(',', $filters->get('category'));
            $this->whereIn('category', $categories);
        }
        return $this;
    }
}
