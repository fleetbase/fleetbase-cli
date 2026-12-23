import ApplicationSerializer from '@fleetbase/ember-core/serializers/application';
import { underscore } from '@ember/string';

/**
 * Maps this extension's prefixed model names to the API's payload keys and back:
 * `starter-item` is sent as `item`, and `item` / `items` in a response load as `starter-item`.
 */
export default class StarterSerializer extends ApplicationSerializer {
    modelNameFromPayloadKey(key) {
        return `starter-${super.modelNameFromPayloadKey(key)}`;
    }

    payloadKeyFromModelName(modelName) {
        return underscore(modelName).replace(/^starter_/, '');
    }
}
