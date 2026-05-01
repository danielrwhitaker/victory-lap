import React from "react";
function normalizeBuildVariant(value) {
    switch (value) {
        case "preview":
        case "showcase":
        case "production":
        case "sample":
            return value;
        default:
            return "development";
    }
}
function getDefaultPresentationMode(appVariant) {
    if (appVariant === "production") {
        return "release";
    }
    if (appVariant === "showcase") {
        return "showcase";
    }
    return "preview";
}
export function createMobileRuntimeConfig(appVariant = normalizeBuildVariant(process.env.EXPO_PUBLIC_APP_VARIANT ?? process.env.APP_VARIANT), presentationMode = getDefaultPresentationMode(appVariant)) {
    const isReleasePresentation = presentationMode === "release";
    const isShowcasePresentation = presentationMode === "showcase";
    const isPreviewPresentation = presentationMode === "preview";
    return {
        apiBaseUrl: process.env.EXPO_PUBLIC_API_BASE_URL ?? "http://127.0.0.1:4000",
        easProjectId: process.env.EXPO_PUBLIC_EAS_PROJECT_ID ?? "",
        appVariant,
        presentationMode,
        defaultPresentationMode: getDefaultPresentationMode(appVariant),
        supportsDevTools: appVariant !== "production",
        isSampleVariant: appVariant === "sample",
        isPreviewPresentation,
        isShowcasePresentation,
        isReleasePresentation,
        usesPolishedCopy: isShowcasePresentation || isReleasePresentation,
        hidesOperationalChrome: isShowcasePresentation || isReleasePresentation,
        isNilEnabled: !isReleasePresentation
    };
}
export const mobileConfig = createMobileRuntimeConfig();
export const MobileRuntimeConfigContext = React.createContext(mobileConfig);
export function useMobileRuntimeConfig() {
    return React.useContext(MobileRuntimeConfigContext);
}
