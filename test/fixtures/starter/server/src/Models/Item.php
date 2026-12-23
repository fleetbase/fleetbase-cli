<?php

namespace Fleetbase\Starter\Models;

use Fleetbase\Models\Model;
use Fleetbase\Traits\HasApiModelBehavior;
use Fleetbase\Traits\HasMetaAttributes;
use Fleetbase\Traits\HasPublicId;
use Fleetbase\Traits\HasUuid;
use Fleetbase\Traits\Searchable;

/**
 * The sample record: what the Items list, the item sheet and the dashboard widget show.
 * Rename it, or replace it with your extension's own records.
 */
class Item extends Model
{
    use HasUuid;
    use HasPublicId;
    use HasApiModelBehavior;
    use HasMetaAttributes;
    use Searchable;

    /**
     * The database table used by the model.
     *
     * @var string
     */
    protected $table = 'starter_items';

    /**
     * The type of public id to generate (`item_xxxxxxx`).
     *
     * @var string
     */
    protected $publicIdType = 'item';

    /**
     * The key the record is sent and received under (`{"item": {...}}`).
     *
     * @var string
     */
    protected $payloadKey = 'item';

    /**
     * The attributes that are mass assignable.
     *
     * @var array<int, string>
     */
    protected $fillable = ['company_uuid', 'created_by_uuid', 'name', 'description', 'status', 'price', 'currency', 'meta'];

    /**
     * The attributes that can be searched with `?query=`.
     *
     * @var array<int, string>
     */
    protected $searchableColumns = ['name', 'description', 'public_id'];

    /**
     * The attributes that should be cast to native types.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'price' => 'integer',
        'meta'  => 'array',
    ];
}
