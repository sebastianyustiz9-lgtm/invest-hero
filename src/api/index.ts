import { demoApi } from './demo';
import { httpApi } from './http';
import type { Api } from './types';
const url = import.meta.env.VITE_API_URL as string | undefined;
export const api: Api = url ? httpApi(url) : demoApi;
