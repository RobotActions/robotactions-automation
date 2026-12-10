import SpecReporter from '@wdio/spec-reporter';

/**
 * The stock spec reporter, but a device session is labelled with the friendly model name the RobotActions
 * grid returns as `ra:deviceModelName` ("Galaxy S21 Ultra" rather than "SM-G998W"). Without that cap (an
 * older grid, a desktop browser) the label is exactly the stock one.
 *
 * Only the label changes: `appium:deviceName` in the session is left alone, because the grid matches
 * devices on it.
 *
 * Plain .mjs on purpose: @wdio/spec-reporter is ESM-only and the wdio configs load as CommonJS, so the
 * configs reference this file by absolute path (wdio loads an absolute reporter path with import()).
 */
export default class RaSpecReporter extends SpecReporter {
    getEnviromentCombo(capability, verbose = true, isMultiremote = false) {
        if (!isMultiremote && capability) {
            const caps = 'alwaysMatch' in capability ? capability.alwaysMatch : capability;
            const friendly = caps['ra:deviceModelName'];
            if (typeof friendly === 'string' && friendly && caps['appium:deviceName']) {
                return super.getEnviromentCombo({ ...caps, 'appium:deviceName': friendly }, verbose, false);
            }
        }
        return super.getEnviromentCombo(capability, verbose, isMultiremote);
    }
}
