<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\Tenant\Role;
use App\Models\Tenant\Permission;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Validation\ValidationException;

class RolePermissionController extends Controller
{
    // List all roles with their permissions
    public function listRoles()
    {
        try {
            $roles = Role::on('tenant')->with('permissions')->paginate();
            return apiResponse(200, 'Roles retrieved successfully', $roles);
        } catch (\Exception $e) {
            return apiResponse(500, 'Something went wrong', [
                'error' => $e->getMessage(),
            ]);
        }
    }

    // Create a new role
    public function createRole(Request $request)
    {
        try {
            $request->validate([
                'name'   => 'required|string|unique:tenant.roles,name',
                'slug'   => 'required|string|unique:tenant.roles,slug',
                'status' => 'required|in:active,inactive',
            ]);

            $role = Role::on('tenant')->create([
                'name'   => $request->name,
                'slug'   => $request->slug,
                'status' => $request->status,
            ]);

            return apiResponse(201, 'Role created successfully', $role);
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
                'permissions'   => 'required|array',
                'permissions.*' => 'exists:tenant.permissions,id',
            ]);

            $role = Role::on('tenant')
                ->with('permissions')
                ->findOrFail($roleId);

            $role->permissions()->sync($request->permissions);

            return apiResponse(200, 'Permissions assigned successfully', $role->load('permissions'));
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

    // List all permissions
    public function listPermissions()
    {
        try {
            $allPermissions = Permission::on('tenant')->get();
            return apiResponse(200, 'Permissions retrieved successfully', $allPermissions);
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
}
