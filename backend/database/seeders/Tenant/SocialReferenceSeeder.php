<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\SocialReference;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class SocialReferenceSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $socialReferences = [
            ["Google Search"],
            ["Facebook"],
            ["Instagram"],
            ["LinkedIn"],
            ["WhatsApp"],
            ["Referral (Friend/Family)"],
            ["Existing Customer"],
            ["Online Advertisement"],
            ["Event/Workshop/Webinar"],
            ["Others"],
        ];

        $data = array_map(fn($reference) => ['name' => $reference[0], 'created_at' => now(), 'updated_at' => now()], $socialReferences);

        SocialReference::insert($data);
    }
}
