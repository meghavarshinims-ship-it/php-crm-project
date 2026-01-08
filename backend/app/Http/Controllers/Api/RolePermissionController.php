<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\Role;
use App\Models\Tenant\Permission;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Validation\ValidationException;
use Illuminate\Support\Str;
use App\Helpers\DynamicTranslator;


class RolePermissionController extends Controller
{
    // List all roles with their permissions
    public function listRoles(Request $request)
    {
        try {
            // Get search keyword from request
            $search = $request->get('q', null);
            $companyDetails = getUserParentCompanyDetails();
            $rolesQuery = Role::on('tenant')
                ->with('permissions')
                ->where('slug', '!=', 'super_admin')
                ->orderBy('name', 'asc');
            // if ($companyDetails->crm_type !== 'homeBuilder') {
            //     $rolesQuery->whereNotIn('slug', ['supervisor', 'sales_agent']);
            // }
            // Apply search if provided
            if ($search) {
                $rolesQuery->where(function($query) use ($search) {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            }

            $roles = $rolesQuery->paginate();
            
            $lang = $request->get('lang', 'en');

            $roles->getCollection()->transform(function ($role) use ($lang) {
                // dd($role->name,$lang);
                $role->name = DynamicTranslator::auto_translate($role->name, $lang);
                // dd($role);
                // $role->slug = DynamicTranslator::auto_translate($role->slug, $lang);

                // if ($role->permissions) {
                //     $role->permissions->transform(function ($permission) use ($lang) {
                //         $permission->module = DynamicTranslator::auto_translate($permission->name, $lang);
                //         return $permission;
                //     });
                // }

                return $role;
            });

            return apiResponse(200, 'Roles retrieved successfully', $roles);
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function rolesList(Request $request)
    {
        try {
            $search = $request->get('q');
            $lang = $request->get('lang', 'en');
            $translate = $lang !== 'en';

            $roles = Role::on('tenant')
                ->select([
                    'id',
                    'name',
                    'is_protected',
                ])
                ->where('slug', '!=', 'super_admin')
                ->when($search, function ($q) use ($search) {
                    $q->where(function ($query) use ($search) {
                        $query->where('name', 'LIKE', "%{$search}%")
                            ->orWhere('slug', 'LIKE', "%{$search}%");
                    });
                })
                ->orderBy('name')
                ->get();

            /**
             * FAST transform
             */
            $data = $roles->map(function ($role) use ($translate, $lang) {
                return [
                    'id' => $role->id,
                    'name' => $translate
                        ? DynamicTranslator::auto_translate($role->name, $lang)
                        : $role->name,
                    'is_protected' => (bool) $role->is_protected,
                ];
            });

            return apiResponse(
                200,
                'Roles retrieved successfully',
                $data
            );

        } catch (\Throwable $e) {
            \Log::error('Roles list failed', [
                'error' => $e->getMessage(),
            ]);

            return apiResponse(500, 'Failed to retrieve roles');
        }
    }


    public function getAuthUserRolesAndPermissions(Request $request)
    {
        try {
            $user = auth()->user();

            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Unauthorized'
                ], 403);
            }

            // ✅ Load role and permissions (already related in your login code)
            $user->load(['role.permissions']);

            // ✅ Build response
            $data = [
                'user' => [
                    'id' => $user->id,
                    'name' => $user->first_name . ' ' . $user->last_name,
                    'email' => $user->work_email ?? $user->email,
                ],
                'role' => $user->role ? [
                    'id' => $user->role->id,
                    'name' => $user->role->name,
                    'slug' => $user->role->slug,
                ] : null,
                'permissions' => $user->role
                    ? $user->role->permissions->pluck('name')->toArray()
                    : [],
            ];

            return response()->json([
                'success' => true,
                'message' => 'Authenticated user role and permissions fetched successfully',
                'data' => $data,
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Failed to fetch role and permissions: ' . $e->getMessage(),
            ], 500);
        }
    }

    // Create a new role
    public function createRole(Request $request)
    {
        try {
            $request->validate([
                'name'          => 'required|string|unique:tenant.roles,name',
                'permissions'   => 'nullable|array',
                'permissions.*' => 'exists:tenant.permissions,id',
            ]);

            // Base slug
            $baseSlug = Str::slug($request->name);
            $slug = $baseSlug;
            $counter = 1;

            // Ensure slug is unique in DB
            while (Role::on('tenant')->where('slug', $slug)->exists()) {
                $slug = $baseSlug . '-' . $counter++;
            }

            // Create role with default active status
            $role = Role::on('tenant')->create([
                'name'   => $request->name,
                'slug'   => $slug,
                'status' => 'active',
            ]);

            // Sync permissions if provided and not empty
            if ($request->filled('permissions') && count($request->permissions) > 0) {
                $role->permissions()->sync($request->permissions);
            }

            return apiResponse(201, 'Role created successfully', $role->load('permissions'));
        } catch (ValidationException $e) {
            return apiResponse(422, 'Validation failed', $e->errors());
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    // Assign permissions to a role
    public function assignPermissions(Request $request, $roleId)
    {
        try {
            $request->validate([
                'role_name'     => 'required|string|unique:tenant.roles,name,' . $roleId,
                'permissions'   => 'nullable|array',
                'permissions.*' => 'exists:tenant.permissions,id',
            ]);

            // Fetch role
            $role = Role::on('tenant')->findOrFail($roleId);

            // Base slug from role_name
            $baseSlug = Str::slug($request->role_name);
            $slug = $baseSlug;
            $counter = 1;

            // Ensure slug is unique except for current role
            while (
                Role::on('tenant')
                    ->where('slug', $slug)
                    ->where('id', '!=', $role->id)
                    ->exists()
            ) {
                $slug = $baseSlug . '-' . $counter++;
            }

            // Update name and slug
            $role->name = $request->role_name;
            $role->slug = $slug;
            $role->save();

            // Sync permissions if provided
            if ($request->filled('permissions')) {
                $role->permissions()->sync($request->permissions);
            }

            return apiResponse(200, 'Role updated successfully', $role->load('permissions'));
        } catch (ModelNotFoundException $e) {
            return apiResponse(404, 'Role is not existing');
        } catch (ValidationException $e) {
            return apiResponse(422, 'Validation failed', $e->errors());
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    // List all permissions
    public function listPermissions(Request $request)
    {
        try {
            $lang = $request->get('lang', 'en');

            // ✅ Define ONCE before usage
            $parentCompanyDetails = getUserParentCompanyDetails();

            $permissions = Permission::on('tenant')
                ->select('id', 'name', 'display_name', 'module', 'action')
                ->orderBy('module', 'asc')
                ->orderBy('action', 'asc')
                ->get();

            // Group permissions by full module name
            $modules = $permissions->groupBy('module')->map(function ($moduleGroup) use ($lang) {
                $accessPermission = $moduleGroup->firstWhere('action', 'access');
                return [
                    'module' => $moduleGroup->first()->module,
                    'display_name' => $accessPermission
                        ? DynamicTranslator::auto_translate($accessPermission->display_name, $lang)
                        : DynamicTranslator::auto_translate(ucfirst($moduleGroup->first()->module), $lang),
                    'permissions' => $moduleGroup->values(),
                ];
            });

            $groupedByParent = [];

            foreach ($modules as $module => $data) {

                $parts = explode('.', $data['module']);
                $rawParentKey = $parts[0]; // home_builders, calendar, dashboard

                // 🚫 Skip Home Builder if not allowed
                if (
                    $parentCompanyDetails->crm_type !== 'homeBuilder' &&
                    $rawParentKey === 'home_builders'
                ) {
                    continue;
                }

                // ✅ Translate ONLY for display
                $translatedParentKey = DynamicTranslator::auto_translate(
                    ucfirst(str_replace('_', ' ', $rawParentKey)),
                    $lang
                );

                if (!isset($groupedByParent[$translatedParentKey])) {
                    $groupedByParent[$translatedParentKey] = [];
                }

                $groupedByParent[$translatedParentKey][] = $data;
            }

            return apiResponse(200, 'Permissions retrieved successfully', $groupedByParent);

        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function getRolePermissions($roleId)
    {
        try {
            $role = Role::on('tenant')->with('permissions')->findOrFail($roleId);
            return apiResponse(200, 'Role permissions retrieved successfully', [
                'role' => $role->only(['id', 'name', 'slug','status']),
                'permissions' => $role->permissions,
            ]);
        } catch (ModelNotFoundException $e) {
            return apiResponse(404, 'Role not found');
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function updateRoleStatus(Request $request)
    {
        try {
            $request->validate([
                'role_id' => 'required|exists:tenant.roles,id',
                'status'  => 'required|in:active,inactive',
            ]);

            $role = Role::on('tenant')->findOrFail($request->role_id);
            if ($role->is_protected) {
                return apiResponse(403, 'This role is protected and cannot be inactivated.');
            }
            $role->status = $request->status;
            $role->save();

            return apiResponse(200, 'Role status updated successfully', [
                'id'     => $role->id,
                'name'   => $role->name,
                'slug'   => $role->slug,
                'status' => $role->status,
            ]);
        } catch (ModelNotFoundException $e) {
            return apiResponse(404, 'Role not found');
        } catch (ValidationException $e) {
            return apiResponse(422, 'Validation failed', $e->errors());
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    public function deleteRole($roleId)
    {
        try {
            $role = Role::on('tenant')->findOrFail($roleId);

            if ($role->is_protected) {
                return apiResponse(403, 'This role is protected and cannot be deleted.');
            }

            // Find the general_user role
            $generalUserRole = Role::on('tenant')->where('slug', 'general_user')->first();
            if (!$generalUserRole) {
                return apiResponse(404, 'General User role not found. Please create it first.');
            }

            // Update employees with this role → assign general_user role
            \App\Models\Tenant\Employee::on('tenant')
                ->where('role_id', $role->id)
                ->update(['role_id' => $generalUserRole->id]);

            // Detach permissions first (to avoid orphan pivot records)
            $role->permissions()->detach();

            // Delete role
            $role->delete();

            return apiResponse(200, 'Role deleted successfully. All affected employees moved to General User role.');
        } catch (ModelNotFoundException $e) {
            return apiResponse(404, 'Role not found');
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }
}
