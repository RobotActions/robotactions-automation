import { config as baseConfig, capabilityFor, tagExpressionFor } from './wdio.conf';
import { specsFor } from './platform';

// Workers inherit the launcher's environment, so step hooks that read PLATFORM
// (hooks.ts skips app activation for browser runs) see this value too.
process.env.PLATFORM = 'ios-mobileweb';

/**
 * Safari on a real iPhone against robotactions.com.
 * Same as `PLATFORM=ios-mobileweb npm test`, pinned so it shows up as its own entry in
 * VS Code's Testing view. Hooks, reporting and grid connection come from
 * wdio.conf.ts.
 * Run with: npm run test:mobileweb:ios
 */
export const config = {
    ...baseConfig,
    specs: specsFor('ios-mobileweb'),
    capabilities: [capabilityFor('ios-mobileweb')],
    cucumberOpts: {
        ...baseConfig.cucumberOpts,
        tagExpression: tagExpressionFor('ios-mobileweb'),
        timeout: 180000,
    },
};
