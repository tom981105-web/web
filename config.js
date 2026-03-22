(function() {
    const FIREBASE_BACKEND_ORIGIN = 'https://website-friend.web.app';
    const currentOrigin = window.location.origin;
    const hostname = window.location.hostname;

    const shouldUseCurrentOrigin =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.endsWith('.web.app') ||
        hostname.endsWith('.firebaseapp.com');

    const backendOrigin = shouldUseCurrentOrigin ? currentOrigin : FIREBASE_BACKEND_ORIGIN;

    window.APP_CONFIG = {
        firebaseBackendOrigin: FIREBASE_BACKEND_ORIGIN,
        backendOrigin,
        api(path) {
            const normalizedPath = path.startsWith('/') ? path : '/' + path;
            return backendOrigin + normalizedPath;
        }
    };
})();
