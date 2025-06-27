<?php
namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class StatesTableSeeder extends Seeder
{
    public function run(): void
    {
        // India
        $india = DB::table('countries')->where('iso_code', 'IN')->first();
        if ($india) {
            $indianStates = [
                ['name' => 'Andhra Pradesh', 'iso_code' => 'AP'],
                ['name' => 'Arunachal Pradesh', 'iso_code' => 'AR'],
                ['name' => 'Assam', 'iso_code' => 'AS'],
                ['name' => 'Bihar', 'iso_code' => 'BR'],
                ['name' => 'Chhattisgarh', 'iso_code' => 'CG'],
                ['name' => 'Goa', 'iso_code' => 'GA'],
                ['name' => 'Gujarat', 'iso_code' => 'GJ'],
                ['name' => 'Haryana', 'iso_code' => 'HR'],
                ['name' => 'Himachal Pradesh', 'iso_code' => 'HP'],
                ['name' => 'Jharkhand', 'iso_code' => 'JH'],
                ['name' => 'Karnataka', 'iso_code' => 'KA'],
                ['name' => 'Kerala', 'iso_code' => 'KL'],
                ['name' => 'Madhya Pradesh', 'iso_code' => 'MP'],
                ['name' => 'Maharashtra', 'iso_code' => 'MH'],
                ['name' => 'Manipur', 'iso_code' => 'MN'],
                ['name' => 'Meghalaya', 'iso_code' => 'ML'],
                ['name' => 'Mizoram', 'iso_code' => 'MZ'],
                ['name' => 'Nagaland', 'iso_code' => 'NL'],
                ['name' => 'Odisha', 'iso_code' => 'OR'],
                ['name' => 'Punjab', 'iso_code' => 'PB'],
                ['name' => 'Rajasthan', 'iso_code' => 'RJ'],
                ['name' => 'Sikkim', 'iso_code' => 'SK'],
                ['name' => 'Tamil Nadu', 'iso_code' => 'TN'],
                ['name' => 'Telangana', 'iso_code' => 'TG'],
                ['name' => 'Tripura', 'iso_code' => 'TR'],
                ['name' => 'Uttar Pradesh', 'iso_code' => 'UP'],
                ['name' => 'Uttarakhand', 'iso_code' => 'UK'],
                ['name' => 'West Bengal', 'iso_code' => 'WB'],
                ['name' => 'Andaman and Nicobar Islands', 'iso_code' => 'AN'],
                ['name' => 'Chandigarh', 'iso_code' => 'CH'],
                ['name' => 'Dadra and Nagar Haveli and Daman and Diu', 'iso_code' => 'DN'],
                ['name' => 'Delhi', 'iso_code' => 'DL'],
                ['name' => 'Jammu and Kashmir', 'iso_code' => 'JK'],
                ['name' => 'Ladakh', 'iso_code' => 'LA'],
                ['name' => 'Lakshadweep', 'iso_code' => 'LD'],
                ['name' => 'Puducherry', 'iso_code' => 'PY'],
            ];

            foreach ($indianStates as $state) {
                DB::table('states')->insert([
                    'country_id' => $india->id,
                    'name' => $state['name'],
                    'iso_code' => $state['iso_code'],
                ]);
            }
        }

        // United Arab Emirates
        $uae = DB::table('countries')->where('iso_code', 'AE')->first();
        if ($uae) {
            $uaeStates = [
                ['name' => 'Abu Dhabi', 'iso_code' => 'AZ'],
                ['name' => 'Ajman', 'iso_code' => 'AJ'],
                ['name' => 'Dubai', 'iso_code' => 'DU'],
                ['name' => 'Fujairah', 'iso_code' => 'FU'],
                ['name' => 'Ras Al Khaimah', 'iso_code' => 'RK'],
                ['name' => 'Sharjah', 'iso_code' => 'SH'],
                ['name' => 'Umm Al Quwain', 'iso_code' => 'UQ'],
            ];

            foreach ($uaeStates as $state) {
                DB::table('states')->insert([
                    'country_id' => $uae->id,
                    'name' => $state['name'],
                    'iso_code' => $state['iso_code'],
                ]);
            }
        }
    }
}
