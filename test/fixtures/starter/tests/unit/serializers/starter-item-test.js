import { module, test } from 'qunit';
import { setupTest } from 'dummy/tests/helpers';

module('Unit | Serializer | starter-item', function (hooks) {
    setupTest(hooks);

    test('it maps the API payload keys to the prefixed model', function (assert) {
        const serializer = this.owner.lookup('serializer:starter-item');
        assert.strictEqual(serializer.payloadKeyFromModelName('starter-item'), 'item');
        assert.strictEqual(serializer.modelNameFromPayloadKey('items'), 'starter-item');
    });
});
