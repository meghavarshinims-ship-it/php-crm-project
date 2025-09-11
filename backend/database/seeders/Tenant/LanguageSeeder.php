<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\Employee;
use App\Models\Tenant\Language;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class LanguageSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $language = Language::create([
            "name" => "English"
        ]);

        $employees = Employee::get();

        if ($employees->count()) {
            $employees->map(function ($employee) use ($language) {
                $employee->update([
                    "language_id" => $language->id
                ]);
            });
        }
    }
}
