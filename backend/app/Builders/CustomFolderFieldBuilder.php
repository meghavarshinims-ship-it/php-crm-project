<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class CustomFolderFieldBuilder extends Builder
{
    public function applyFilters(array $filters)
    {
        $filters = collect($filters);

        if ($filters->has('custom_folder_id')) {
            $this->whereCustomFolderId($filters->get('custom_folder_id'));
        }

        if ($filters->has('label')) {
            $this->whereLabel($filters->get('label'));
        }

        if ($filters->has('type')) {
            $this->whereType($filters->get('type'));
        }

        return $this;
    }

    private function whereCustomFolderId($id)
    {
        return $this->where('custom_folder_id', $id);
    }

    private function whereLabel($label)
    {
        return $this->where('label', 'like', '%' . $label . '%');
    }

    private function whereType($type)
    {
        return $this->whereRelation('customFolder', 'type', $type);
    }
}
