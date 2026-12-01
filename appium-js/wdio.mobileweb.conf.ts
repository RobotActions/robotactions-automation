import { config as baseConfig, capabilityFor, tagExpressionFor } from './wdio.conf';
import { specsFor } from './platform';

// Workers inherit the launcher's environment, so step hooks that read PLATFORM
// (hooks.ts skips app activation for browser runs) see this value too.
process.env.PLATFORM = 'mobileweb';

/**
 * Chrome on a real Android phone against robotactions.com.
 * Same as `PLATFORM=mobileweb npm test`, pinned so it shows up as its own entry in
 * VS Code's Testing view. Hooks, reporting and grid connection come from
 * wdio.conf.ts.
 * Run with: npm run test:mobileweb
 */
export const config = {
    ...baseConfig,
    specs: specsFor('mobileweb'),
    capabilities: [capabilityFor('mobileweb')],
    cucumberOpts: {
        ...baseConfig.cucumberOpts,
        tagExpression: tagExpressionFor('mobileweb'),
        timeout: 180000,
    },
};
