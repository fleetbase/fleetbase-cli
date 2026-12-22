<?php

namespace Fleetbase\Starter\Http\Controllers;

use Fleetbase\Http\Controllers\Controller;
use Fleetbase\Models\Permission;
use Fleetbase\Models\Setting;
use Fleetbase\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * `starter/int/v1/settings`: the organization's settings, read and saved by the Settings page.
 */
class SettingController extends Controller
{
    /**
     * The settings key, per organization.
     */
    public const KEY = 'starter-settings';

    /**
     * Every setting with its default.
     */
    public const DEFAULTS = [
        'default_status'   => 'active',
        'default_currency' => 'USD',
        'show_archived'    => false,
    ];

    /**
     * The organization's settings.
     */
    public function show(Request $request): JsonResponse
    {
        $this->authorizeFor($request, 'view');

        return response()->json(['settings' => $this->current()]);
    }

    /**
     * Save the organization's settings. Unknown keys are dropped.
     */
    public function save(Request $request): JsonResponse
    {
        $this->authorizeFor($request, 'update');

        $request->validate([
            'settings'                  => 'required|array',
            'settings.default_status'   => 'sometimes|in:active,archived',
            'settings.default_currency' => 'sometimes|string|size:3',
            'settings.show_archived'    => 'sometimes|boolean',
        ]);

        $input    = $request->input('settings');
        $settings = array_merge($this->current(), array_intersect_key(is_array($input) ? $input : [], self::DEFAULTS));
        Setting::configureCompany(self::KEY, $settings);

        return response()->json(['settings' => $settings]);
    }

    /**
     * This controller is not a resource controller, so the permission guard does not check it: admins, and people
     * given `starter <action> settings` in IAM, may read or change the settings.
     */
    protected function authorizeFor(Request $request, string $action): void
    {
        $user        = $request->user();
        $permissions = Permission::findByNames(["starter {$action} settings", 'starter * settings', 'starter *']);
        $allowed     = $user instanceof User && ($user->isAdmin() || ($permissions->isNotEmpty() && $user->hasPermissions($permissions)));

        abort_unless($allowed, 403);
    }

    /**
     * The saved settings over the defaults.
     *
     * @return array<mixed>
     */
    protected function current(): array
    {
        $saved = Setting::lookupFromCompany(self::KEY, []);

        return array_merge(self::DEFAULTS, is_array($saved) ? $saved : []);
    }
}
