<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use App\Models\Tenant\Product;

use Illuminate\Contracts\Validation\Validator;
use Illuminate\Http\Exceptions\HttpResponseException;

class ProductRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $productId = $this->route('product') ?? $this->route('id');

        return [
            'product_name' => [
                'required',
                'string',
                'max:255',
                \Illuminate\Validation\Rule::unique(Product::class, 'product_name')->ignore($productId),
            ],
            'product_code' => [
                'required',
                'string',
                'max:255',
                \Illuminate\Validation\Rule::unique(Product::class, 'product_code')->ignore($productId),
            ],
            'is_active' => 'required|boolean',
            'owner_id' => 'required|exists:tenant.employees,id',
            'vendor_name' => 'nullable|string|max:255',
            'manufacturer' => 'nullable|string|max:255',
            'category_id' => 'nullable|exists:tenant.product_type_categories,id',
            'sales_start_date' => 'nullable|date',
            'sales_end_date' => 'nullable|date|after_or_equal:sales_start_date',
            'support_start_date' => 'nullable|date',
            'support_end_date' => 'nullable|date|after_or_equal:support_start_date',
            'unit_price' => 'nullable|numeric|min:0',
            'tax' => 'nullable|string',
            'commission_rate' => 'nullable|numeric|min:0|max:100',
            'taxable' => 'boolean',
            'charge_unit' => 'nullable|string',
            'quantity_in_stock' => 'nullable|integer|min:0',
            'qty_ordered' => 'nullable|integer|min:0',
            'reorder_level' => 'nullable|integer|min:0',
            'quantity_in_demand' => 'nullable|integer|min:0',
            'handler_id' => 'nullable|exists:tenant.employees,id',
            'description' => 'nullable|string',
            'image' => 'nullable|image|max:10240', // 10MB
        ];
    }
    public function messages(): array
    {
        return [
            'sales_end_date.after_or_equal' => 'Sales end date cannot be earlier than the sales start date.',
            'support_end_date.after_or_equal' => 'Support End Date cannot be earlier than Support Start Date.',
            'product_name.unique' => 'Product Name already exists.',
            'product_code.unique' => 'Product Code already exists.',
        ];
    }

    protected function failedValidation(Validator $validator)
    {
        throw new HttpResponseException(response()->json([
            'status' => 'error',
            'message' => 'Validation errors',
            'errors' => $validator->errors()
        ], 422));
    }
}
