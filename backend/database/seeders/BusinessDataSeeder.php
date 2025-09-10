<?php

namespace Database\Seeders;

use App\Models\BusinessIndustry;
use App\Models\BusinessRegistrationType;
use App\Models\BusinessType;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class BusinessDataSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Business Types
        $businessTypes = [
            ['name' => 'Co-operative'],
            ['name' => 'Corporation'],  
            ['name' => 'Limited Liability Company Or Sole-Proprietorship'],
            ['name' => 'Non-profit Corporation'],
            ['name' => 'Partnership'],
        ];

        foreach ($businessTypes as $type) {
            BusinessType::create($type);
        }

        // Business Industries
        $businessIndustries = [
            ['name' => 'Online'],
            ['name' => 'Real Estate'],
            ['name' => 'Religion'],
            ['name' => 'Raw Materials'],
            ['name' => 'Retail'],
            ['name' => 'Jewelry'],
            ['name' => 'Technology'],
        ];

        foreach ($businessIndustries as $industry) {
            BusinessIndustry::create($industry);
        }

        $registrationIdTypes = [
            ['name' => 'USA: Employer Identification Number (EIN)'],
            ['name' => 'Canada: Canadian Corporation Number (CCN)'],
            ['name' => 'Great Britain: Company Number'],
            ['name' => 'Australia: Company Number from ASIC (ACN)'],
            ['name' => 'India: Corporate Identity Number'],
            ['name' => 'Estonia: VAT Number'],
            ['name' => 'Romania: VAT Registration Number'],
            ['name' => 'Israel: Registration Number'],
            ['name' => 'Africa'],
            ['name' => 'Other'],
        ];

        foreach ($registrationIdTypes as $idType) {
            BusinessRegistrationType::create($idType);
        }
    }
}
