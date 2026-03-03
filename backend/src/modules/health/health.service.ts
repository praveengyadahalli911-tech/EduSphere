import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as os from 'os';

@Injectable()
export class HealthService {
  constructor(private dataSource: DataSource) {}

  async checkHealth(): Promise<{
    status: string;
    timestamp: string;
    uptime: number;
    services: Record<string, any>;
    system: Record<string, any>;
  }> {
    const dbHealth = await this.checkDatabase();

    const services = {
      database: dbHealth,
      api: { status: 'healthy', responseTime: '< 1ms' },
    };

    const allHealthy = Object.values(services).every(
      (s: any) => s.status === 'healthy',
    );

    return {
      status: allHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      services,
      system: {
        nodeVersion: process.version,
        platform: process.platform,
        memory: {
          total: os.totalmem(),
          free: os.freemem(),
          used: os.totalmem() - os.freemem(),
          usagePercent: Math.round(
            ((os.totalmem() - os.freemem()) / os.totalmem()) * 100,
          ),
        },
        cpu: {
          cores: os.cpus().length,
          model: os.cpus()[0]?.model || 'unknown',
          loadAvg: os.loadavg(),
        },
      },
    };
  }

  private async checkDatabase(): Promise<{ status: string; latency?: number; error?: string }> {
    const start = Date.now();
    try {
      await this.dataSource.query('SELECT 1');
      return {
        status: 'healthy',
        latency: Date.now() - start,
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        latency: Date.now() - start,
        error: error.message,
      };
    }
  }

  getReadiness(): { ready: boolean; checks: Record<string, boolean> } {
    return {
      ready: this.dataSource.isInitialized,
      checks: {
        database: this.dataSource.isInitialized,
      },
    };
  }

  getLiveness(): { alive: boolean; uptime: number } {
    return {
      alive: true,
      uptime: process.uptime(),
    };
  }
}
