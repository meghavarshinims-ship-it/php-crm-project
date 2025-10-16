<?php

namespace Database\Seeders\Tenant;

use App\Models\Tenant\GalleryCategory;
use Illuminate\Database\Seeder;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;

class GalleryCategorySeeder extends Seeder
{
    public function run(): void
    {
        $data = [
            // Categories that apply to ALL types
            [
                'name' => 'Main image',
                'image_size' => '900X900',
                'type' => ['model_home', 'home_design', 'community'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interior',
                'image_size' => '900X900',
                'type' => ['model_home', 'home_design'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Exterior',
                'image_size' => '900X900',
                'type' => ['model_home', 'home_design'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // Community specific categories
            [
                'name' => 'Photos',
                'image_size' => '900X900',
                'type' => ['community'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],

            // Home design specific
            [
                'name' => 'Floor Plan',
                'image_size' => '900X900',
                'type' => ['home_design'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            // Additional categories that might be needed
            /* [
                'name' => 'Floor Plan',
                'image_size' => '900X900',
                'type' => ['model_home', 'home_design'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Site Plan',
                'image_size' => '900X900',
                'type' => ['model_home', 'community'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Amenities',
                'image_size' => '900X900',
                'type' => ['community'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Location Map',
                'image_size' => '900X900',
                'type' => ['model_home', 'home_design', 'community'],
                'is_default' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ], */
        ];

        // Delete old categories that are no longer needed
        $oldCategories = [
            'Fact Sheet(900x1150)',
            'Subdivision Map(1100x900)',
            'Photos (900X900)',
            'Full View(1100x900)',
            'Banner (900X900)',
            'Interior Photos (900X900)',
            'Floor Plans (900X900)',
            'Elevation (900X900)',
            // Add the additional categories you want to remove
            //'Floor Plan',
            'Site Plan',
            'Amenities',
            'Location Map',
        ];

        GalleryCategory::whereIn('name', $oldCategories)->delete();

        // Create or update categories
        foreach ($data as $item) {
            GalleryCategory::updateOrCreate(
                [
                    'name' => $item['name']
                ],
                [
                    'image_size' => $item['image_size'],
                    'type' => $item['type'],
                    'is_default' => $item['is_default'],
                    'created_at' => $item['created_at'],
                    'updated_at' => $item['updated_at']
                ]
            );
        }

        // Display summary
        $this->command->info('Gallery categories seeded successfully!');
        $this->command->info('Total categories: ' . GalleryCategory::count());

        // Show breakdown by type
        $this->command->info('Categories by type:');
        $this->command->info('- Model Home: ' . GalleryCategory::modelHome()->count());
        $this->command->info('- Home Design: ' . GalleryCategory::homeDesign()->count());
        $this->command->info('- Community: ' . GalleryCategory::community()->count());
    }
}
