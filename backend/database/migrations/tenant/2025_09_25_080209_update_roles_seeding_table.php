<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Tenant\Role;
use App\Models\Tenant\Permission;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        return ;
        // // Create Administrator role if it doesn't exist
        // $adminRole = Role::firstOrCreate(
        //     ['slug' => 'administrator'],
        //     ['name' => 'Administrator']
        // );

        // // Protect the Administrator role
        // $adminRole->is_protected = true;
        // $adminRole->save();

        // // Update 'employee' role to 'general_user'
        // Role::where('slug', 'employee')->update([
        //     'slug' => 'general_user',
        //     'name' => 'General User',
        // ]);

        // // Assign all permissions to Administrator
        // $allPermissions = Permission::all();
        // $adminRole->permissions()->sync($allPermissions->pluck('id'));
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert 'general_user' role back to 'employee'
        Role::where('slug', 'general_user')->update([
            'slug' => 'employee',
            'name' => 'Employee',
        ]);

        // Optionally, you can detach permissions from Administrator
        $adminRole = Role::where('slug', 'administrator')->first();
        if ($adminRole) {
            $adminRole->permissions()->detach();
        }
    }
};
