import axios from 'axios';

export const API_BASE_URL =
  import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

let inMemoryToken = null;
let onUnauthorizedCallback = null;

export function setAccessToken(token) {
  inMemoryToken = token || null;
}

export function getAccessToken() {
  return inMemoryToken;
}

export function setUnauthorizedHandler(handler) {
  onUnauthorizedCallback = handler;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  if (inMemoryToken) {
    config.headers.Authorization = `Bearer ${inMemoryToken}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const reqUrl = error?.config?.url || '';
    const isAuthCredentialEndpoint =
      reqUrl.includes('/auth/login') || reqUrl.includes('/auth/register');

    if (status === 401 && !isAuthCredentialEndpoint && inMemoryToken) {
      inMemoryToken = null;
      if (typeof onUnauthorizedCallback === 'function') {
        onUnauthorizedCallback();
      }
    }
    return Promise.reject(error);
  }
);

/**
 * Extract structured error details from an Axios error response.
 */
export function extractApiError(err, fallbackMessage = 'Request failed') {
  const apiError = err?.response?.data?.error;
  if (apiError) {
    return {
      code: apiError.code || 'ERROR',
      message: apiError.message || fallbackMessage,
      fields: apiError.fields || {},
      status: err?.response?.status,
    };
  }
  return {
    code: 'NETWORK_ERROR',
    message: err?.message || fallbackMessage,
    fields: {},
    status: err?.response?.status,
  };
}
