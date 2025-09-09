<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    public function handle(Request $request, Closure $next, string $permission): Response
    {
        if (!auth()->check()) {
            return response()->json(['message' => 'Unauthorized'], 401);
        }

        $user = auth()->user();

        // Super admin automatically has all permissions
        if ($user->isSuperAdmin()) {
            return $next($request);
        }

        // Check specific permission for other roles
        if (!$user->hasPermission($permission)) {
            return response()->json([
                'message' => 'Access denied. You do not have permission to perform this action.',
                'required_permission' => $permission,
                'user_role' => $user->role?->slug
            ], 403);
        }

        return $next($request);
    }
}
