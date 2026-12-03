declare module '@fleetbase/installer' {
    export function installFleetbaseCommand(options: {
        host?: string;
        environment?: string;
        directory?: string;
        appName?: string;
        nonInteractive?: boolean;
    }): Promise<void>;
}
