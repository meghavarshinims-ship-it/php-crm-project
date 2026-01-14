<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use App\Helpers\DynamicTranslator;

class ProductResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $lang = $request->get('translation_lang', 'en');
        $translate = $request->get('translation_enabled', false);
        $view = $request->get('view', 'detail');

        if ($view === 'list') {
            return [
                'id' => $this->id,
                'product_code' => $this->product_code,
                'product_name' => $translate 
                    ? DynamicTranslator::auto_translate($this->product_name, $lang) 
                    : $this->product_name,
                'is_active' => $this->is_active,
                'image_url' => $this->product_image ? url($this->product_image) : null,
                'owner' => $this->whenLoaded('owner', function() use ($translate, $lang) {
                    return $this->owner ? ($this->owner->first_name . ' ' . $this->owner->last_name) : null;
                }),
            ];
        }
        
        if ($view === 'detaillist') {
            return [
                'id' => $this->id,
                'product_code' => $this->product_code,
                'product_name' => $translate 
                    ? DynamicTranslator::auto_translate($this->product_name, $lang) 
                    : $this->product_name,
                'vendor_name' => $translate && $this->vendor_name
                    ? DynamicTranslator::auto_translate($this->vendor_name, $lang)
                    : $this->vendor_name,
                'manufacturer' => $translate && $this->manufacturer
                    ? DynamicTranslator::auto_translate($this->manufacturer, $lang)
                    : $this->manufacturer,
                'description' => $translate && $this->description
                    ? DynamicTranslator::auto_translate($this->description, $lang)
                    : $this->description,
                'charge_unit' => $this->charge_unit,
                'owner_id' => $this->owner_id,
                'handler_id' => $this->handler_id,
                'category_id' => $this->category_id,
                'unit_price' => $this->unit_price,
                'commission_rate' => $this->commission_rate,
                'quantity_in_stock' => $this->quantity_in_stock,
                'qty_ordered' => $this->qty_ordered,
                'reorder_level' => $this->reorder_level,
                'quantity_in_demand' => $this->quantity_in_demand,
                'is_active' => $this->is_active,
                'taxable' => $this->taxable,
                'tax' => $this->tax,
                'sales_start_date' => $this->sales_start_date,
                'sales_end_date' => $this->sales_end_date,
                'support_start_date' => $this->support_start_date,
                'support_end_date' => $this->support_end_date,
                'image_url' => $this->product_image ? url($this->product_image) : null,
                
                // Relationships - simplified
                'owner' => $this->whenLoaded('owner', function() use ($translate, $lang) {
                    $name = trim($this->owner->first_name . ' ' . $this->owner->last_name);
                    return [
                        'id' => $this->owner->id,
                        'name' => $translate 
                            ? DynamicTranslator::auto_translate($name, $lang)
                            : $name
                    ];
                }),
                'handler' => $this->whenLoaded('handler', function() use ($translate, $lang) {
                    $name = trim($this->handler->first_name . ' ' . $this->handler->last_name);
                    return [
                        'id' => $this->handler->id,
                        'name' => $translate 
                            ? DynamicTranslator::auto_translate($name, $lang)
                            : $name
                    ];
                }),
                'category' => $this->whenLoaded('category', function() use ($translate, $lang) {
                    return [
                        'id' => $this->category->id,
                        'name' => $translate 
                            ? DynamicTranslator::auto_translate($this->category->name, $lang)
                            : $this->category->name
                    ];
                }),
            ];
        }

        // Default view
        return [
            'id' => $this->id,
            'product_code' => $this->product_code,
            'product_name' => $translate 
                ? DynamicTranslator::auto_translate($this->product_name, $lang) 
                : $this->product_name,
            'vendor_name' => $translate && $this->vendor_name
                ? DynamicTranslator::auto_translate($this->vendor_name, $lang)
                : $this->vendor_name,
            'manufacturer' => $translate && $this->manufacturer
                ? DynamicTranslator::auto_translate($this->manufacturer, $lang)
                : $this->manufacturer,
            'description' => $translate && $this->description
                ? DynamicTranslator::auto_translate($this->description, $lang)
                : $this->description,
            'charge_unit' => $this->charge_unit,
            'owner_id' => $this->owner_id,
            'handler_id' => $this->handler_id,
            'category_id' => $this->category_id,
            'unit_price' => $this->unit_price,
            'commission_rate' => $this->commission_rate,
            'quantity_in_stock' => $this->quantity_in_stock,
            'qty_ordered' => $this->qty_ordered,
            'reorder_level' => $this->reorder_level,
            'quantity_in_demand' => $this->quantity_in_demand,
            'is_active' => $this->is_active,
            'taxable' => $this->taxable,
            'tax' => $this->tax,
            'sales_start_date' => $this->sales_start_date,
            'sales_end_date' => $this->sales_end_date,
            'support_start_date' => $this->support_start_date,
            'support_end_date' => $this->support_end_date,
            'image_url' => $this->product_image,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
            
            // Relationships
            'owner' => new EmployeeResource($this->whenLoaded('owner')),
            'handler' => new EmployeeResource($this->whenLoaded('handler')),
            'category' => $this->whenLoaded('category'),
        ];
    }
}
