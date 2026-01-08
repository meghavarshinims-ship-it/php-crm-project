<?php

namespace App\Builders;

use Illuminate\Database\Eloquent\Builder;

class CustomFolderBuilder extends Builder
{
    public function applyFilters($request)
    {
        if ($request->filled('type')) {
            $this->where('type', $request->type);
        }

        if ($request->filled('key')) {
            $this->where('key', 'like', '%' . $request->key . '%');
        }

        if ($request->filled('label')) {
            $label = $request->label;

            $this->where(function ($q) use ($label) {
                $q->where('fields->label', 'like', '%' . $label . '%')
                    ->orWhere('fields->labels->default', 'like', '%' . $label . '%')
                    ->orWhere('fields->labels->homeBuilder', 'like', '%' . $label . '%');
            });
        }

        return $this;
    }
}
