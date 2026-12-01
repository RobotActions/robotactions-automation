import { config as baseConfig, capabilityFor, tagExpressionFor } from './wdio.conf';
import { specsFor } from './platform';

// Workers inherit the launcher's environment, so step hooks that read PLATFORM
// (hooks.ts skips app activation for browser runs) see this value too.
process.env.PLATFORM = 'web';

/**
 * Desktop browser on a grid node (BROWSER=chrome by default) against robotactions.com.
 * Same as `PLATFORM=web npm test`, pinned so it shows up as its own entry in
 * VS Code's Testing view. Hooks, reporting and grid connection come from
 * wdio.conf.ts.
 * Run with: npm run test:web
 */
export const config = {
    ...baseConfig,
    specs: specsFor('web'),
    capabilities: [capabilityFor('web')],
    cucumberOpts: {
        ...baseConfig.cucumberOpts,
        tagExpression: tagExpressionFor('web'),
        timeout: 180000,
    },
};
