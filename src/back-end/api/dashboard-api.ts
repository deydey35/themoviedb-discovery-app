import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { getDashboardSummary } from '../database/dashboard-repository';

export function registerDashboardApi(
  app: Express,
  database: DatabaseSync,
): void {
  app.get('/api/dashboard', (_request, response) => {
    try {
      response.json(getDashboardSummary(database));
    } catch (error) {
      console.error('Error fetching dashboard summary:', error);
      response.status(500).json({
        error: 'Failed to fetch dashboard summary',
      });
    }
  });
}
