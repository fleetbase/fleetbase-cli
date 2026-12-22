import ApplicationAdapter from '@fleetbase/ember-core/adapters/application';
import { pluralize } from 'ember-inflector';
import { dasherize } from '@ember/string';

/**
 * Sends this extension's models to its own API: `starter-item` → `starter/int/v1/items`.
 */
export default class StarterAdapter extends ApplicationAdapter {
    namespace = 'starter/int/v1';

    pathForType(modelName) {
        return pluralize(dasherize(modelName)).replace(/^starter-/, '');
    }
}
