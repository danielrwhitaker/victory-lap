export function createRealtimeUrl(apiBaseUrl, path, params) {
    const url = new URL(apiBaseUrl);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
    url.pathname = path;
    url.search = new URLSearchParams(params).toString();
    return url.toString();
}
