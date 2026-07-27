declare interface RuntimeEnvironment {
    BACKEND_API_URL?: string;
    NODE_ENV?: string;
    PORT?: string;
}

interface Window {
    /** Runtime environment values exposed by the frontend host. */
    __ARDUBLOCKS_ENV__?: RuntimeEnvironment;
}
