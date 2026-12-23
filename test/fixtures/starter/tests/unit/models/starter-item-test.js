import { module, test } from 'qunit';
import { setupTest } from 'dummy/tests/helpers';

module('Unit | Model | starter-item', function (hooks) {
    setupTest(hooks);

    test('a new item is active, with its price in minor units', function (assert) {
        const item = this.owner.lookup('service:store').createRecord('starter-item', { name: 'Pallet jack', price: 1999 });
        assert.strictEqual(item.status, 'active');
        assert.strictEqual(item.price, 1999);
        assert.strictEqual(item.createdAt, null);
    });
});
