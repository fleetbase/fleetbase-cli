import { Widget, ExtensionComponent } from '@fleetbase/ember-core/contracts';

/*
 * Runs when the console boots, before this engine is downloaded. The console copies this file into
 * itself, so it may only import what the console has: @fleetbase/ember-core, @fleetbase/ember-ui and
 * @ember/* modules, never a relative path into this engine.
 */
export default {
    setupExtension(app, universe) {
        const menuService = universe.getService('menu');
        const widgetService = universe.getService('widget');

        // The module in the dock (and the header, in the classic layout). Its shortcuts are its pages: the dock's
        // menu lists them, the command palette finds them, and a settings route among them gets the settings rail.
        menuService.registerHeaderMenuItem('Starter', 'console.starter', {
            icon: 'layer-group',
            priority: 5,
            description: 'Sample starter extension for developing in Fleetbase.',
            color: '#0ea5e9',
            shortcuts: [
                {
                    title: 'Items',
                    description: 'Every item, with a sheet for each.',
                    icon: 'box',
                    route: 'console.starter.items',
                },
                {
                    title: 'Settings',
                    description: 'Defaults for new items.',
                    icon: 'gear',
                    route: 'console.starter.settings',
                },
            ],
        });

        // A widget people can add to the console dashboard. The grid draws its card; see components/widget/items-overview.
        widgetService.registerWidgets('dashboard', [
            new Widget({
                id: 'starter-items-overview',
                name: 'Starter items',
                description: 'How many items there are, and how many are active.',
                icon: 'box',
                component: new ExtensionComponent('@fleetbase/starter-engine', 'widget/items-overview'),
                grid_options: { w: 4, h: 6, minW: 3, minH: 5 },
                default: false,
            }),
        ]);
    },
};
