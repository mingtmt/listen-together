/**
 * Bridge between the HTTP client and the auth store, kept separate so that
 * axiosClient does not import the store (which imports the services).
 */
let getToken: () => string | null = () => null;
let onUnauthorized: () => void = () => {};

export const sessionBridge = {
  token: () => getToken(),
  unauthorized: () => onUnauthorized(),
  register(handlers: { getToken: () => string | null; onUnauthorized: () => void }) {
    getToken = handlers.getToken;
    onUnauthorized = handlers.onUnauthorized;
  },
};
