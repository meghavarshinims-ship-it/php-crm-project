<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\Integration;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class OpenAISeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Integration::updateOrCreate(
        //     ['provider' => "OpenAI"],
        //     ['key' => "gpt-4.1-nano", 'value' => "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"]
        // );
    }
}
