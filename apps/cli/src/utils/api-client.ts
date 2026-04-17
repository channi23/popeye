import axios, { AxiosInstance } from 'axios';
import { loadConfig } from './config';

export function createClient(): AxiosInstance {
  const cfg = loadConfig();
  return axios.create({
    baseURL: cfg.apiUrl,
    headers: cfg.accessToken ? { Authorization: `Bearer ${cfg.accessToken}` } : {},
  });
}
