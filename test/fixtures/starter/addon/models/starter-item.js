import Model, { attr } from '@ember-data/model';

/**
 * The sample record (`starter_items` on the server). Rename it, or replace it with your own.
 */
export default class StarterItemModel extends Model {
    /** @ids */
    @attr('string') public_id;
    @attr('string') company_uuid;
    @attr('string') created_by_uuid;

    /** @attributes */
    @attr('string') name;
    @attr('string') description;
    @attr('string', { defaultValue: 'active' }) status;
    /** In minor units (cents): what MoneyInput reads and writes. */
    @attr('number') price;
    @attr('string') currency;
    @attr('raw') meta;

    /** @dates */
    @attr('date') created_at;
    @attr('date') updated_at;

    /** The creation date as the table shows it. */
    get createdAt() {
        return this.created_at ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(this.created_at) : null;
    }
}
