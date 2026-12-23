<?php

namespace Fleetbase\Starter\Auth\Schemas;

/**
 * The extension's permissions, shown in IAM. Each resource gets the standard actions (create, read, update, delete,
 * list, view, see, export, import) as `starter <action> <resource>`, e.g. `starter update item`.
 */
class Starter
{
    /**
     * The permission schema name: the first word of every permission.
     */
    public string $name = 'starter';

    /**
     * The permission schema policy name.
     */
    public string $policyName = 'Starter';

    /**
     * Guards these permissions apply to.
     *
     * @var array<int, string>
     */
    public array $guards = ['sanctum'];

    /**
     * The permission schema resources.
     *
     * @var array<int, array{name: string, actions: array<int, string>, remove_actions?: array<int, string>}>
     */
    public array $resources = [
        [
            'name'    => 'item',
            'actions' => [],
        ],
        [
            'name'           => 'settings',
            'actions'        => [],
            'remove_actions' => ['create', 'delete', 'export', 'import', 'list'],
        ],
    ];
}
