import { module, test } from 'qunit';
import { setupTest } from 'dummy/tests/helpers';

module('Unit | Adapter | starter-item', function (hooks) {
    setupTest(hooks);

    test('it sends items to the extension API', function (assert) {
        const adapter = this.owner.lookup('adapter:starter-item');
        assert.strictEqual(adapter.namespace, 'starter/int/v1');
        assert.strictEqual(adapter.pathForType('starter-item'), 'items');
    });
});
