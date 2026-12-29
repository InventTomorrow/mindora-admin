import 'server-only';
import { backendFetch } from '@/lib/server/backend';
import type { DashboardSummary } from './types';

export const getDashboardSummary = () => backendFetch<DashboardSummary>('/admin/dashboard');
