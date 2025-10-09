<?php

namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;
use App\Models\Tenant\GalleryCategory;

class GalleryCategorySeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            // Model homes photo category
            [
                'name' => 'Elevation (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Floor Plans (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interior Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Banner (900X900)',
                'image_size' => '900X900',
                'type' => 'model_home',
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // Homes design photo category
            [
                'name' => 'Elevation (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Floor Plans (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interior Photos (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Banner (900X900)',
                'image_size' => '900X900',
                'type' => 'home_design',
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // Community photo category

            [
                'name' => 'Photos',
                'image_size' => '900X900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Main image',
                'image_size' => '900X900',
                'type' => 'community',
                'created_at' => now(),
                'updated_at' => now(),
            ],
        ];

        foreach ($data as $item) {
            GalleryCategory::whereIn('name',['Fact Sheet(900x1150)','Subdivision Map(1100x900)','Photos (900X900)',
            'Full View(1100x900)', 'Banner (900X900)'])->where('type', 'community')->delete();
            GalleryCategory::updateOrCreate(
                ['name' => $item['name'], 'type' => $item['type']],
                ['image_size' => $item['image_size'], 'updated_at' => $item['updated_at']]
            );
        }
    }
}
