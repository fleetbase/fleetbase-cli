<?php

use Fleetbase\Starter\Http\Controllers\ItemController;
use Fleetbase\Starter\Http\Controllers\SettingController;
use Fleetbase\Starter\Models\Item;

test('the item controller serves the item resource', function () {
    $defaults = (new ReflectionClass(ItemController::class))->getDefaultProperties();

    expect($defaults['resource'])->toBe('item');
});

test('items live in their own table with item public ids', function () {
    $defaults = (new ReflectionClass(Item::class))->getDefaultProperties();

    expect($defaults['table'])->toBe('starter_items')
        ->and($defaults['publicIdType'])->toBe('item');
});

test('every setting has a default', function () {
    expect(array_keys(SettingController::DEFAULTS))->toBe(['default_status', 'default_currency', 'show_archived']);
});
