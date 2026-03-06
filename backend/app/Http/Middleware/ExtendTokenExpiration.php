<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Laravel\Sanctum\PersonalAccessToken;
use Symfony\Component\HttpFoundation\Response;

class ExtendTokenExpiration
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // After the request is handled, if the user is authenticated via Sanctum, extend the token life
        if (($user = $request->user()) && $request->bearerToken()) {
            $token = $user->currentAccessToken();

            // If the token has an expiration date, extend it by another 24 hours from now
            if ($token instanceof PersonalAccessToken && $token->expires_at !== null) {
                // Update the database record directly
                $token->update(['expires_at' => now()->addDay()]);
            }
        }

        return $response;
    }
}
