<?php
namespace Database\Seeders\Tenant;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $this->call([
            RoleTableSeeder::class,
            SettingTableSeeder::class,
            // CountriesTableSeeder::class,
            // StatesTableSeeder::class,
            PriceRangeSeeder::class,
            SocialReferenceSeeder::class,
            HomeRequirementSeeder::class,
            //DefaultEmailTemplatePartsSeeder::class,
            PermissionsSeeder::class,
            AdditionalPermissionsSeeder::class,
            CompanyPermissionsSeeder::class,
            LanguageSeeder::class,
            OpportunityStatusSeeder::class,
            FollowUpSeeder::class,
            GalleryCategorySeeder::class,
            ProductTypeCategorySeeder::class,
            StatusesTableSeeder::class,
            LotStatusSeeder::class,
            OpenAISeeder::class,
            PriceRangeAdditionalRecordSeeder::class,
            HomeDesignStorySeeder::class,
            HomeDesignStatusSeeder::class,
            IndustrySeeder::class,
            CustomFolderSeeder::class,
        ]);
    }
}
