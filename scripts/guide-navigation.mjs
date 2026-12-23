// SPDX-License-Identifier: MPL-2.0
import {addGuideNavigation as applyNavigation} from '@kubohiroya/turbowarp-plus-guides-template/src/guide-navigation.mjs';

export function addGuideNavigation(root, course) {
    return applyNavigation(root, course, {includeScripts: true});
}
