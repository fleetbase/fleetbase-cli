import Route from '@ember/routing/route';
import { inject as service } from '@ember/service';

/**
 * A page another extension registered in this module's menu:
 * `menuService.registerMenuItem('engine:starter', new MenuItem({ title, slug, section, component }))`.
 */
export default class VirtualRoute extends Route {
    @service universe;
    @service('universe/menu-service') menuService;
    @service notifications;
    @service hostRouter;
    @service abilities;
    @service intl;

    queryParams = { view: { refreshModel: true } };

    model({ section = null, slug }, transition) {
        return this.menuService.lookupMenuItem('engine:starter', slug, this.universe.getViewFromTransition(transition), section);
    }

    afterModel(menuItem) {
        if (!menuItem) {
            return this.hostRouter.transitionTo('console.starter.home');
        }
        if (menuItem.permission && this.abilities.cannot(menuItem.permission)) {
            this.notifications.warning(this.intl.t('common.unauthorized-access'));
            return this.hostRouter.transitionTo('console.starter.home');
        }
    }
}
