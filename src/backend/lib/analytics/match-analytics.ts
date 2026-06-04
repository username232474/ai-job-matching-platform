import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export interface MatchAnalytics {
  totalRecommendations: number;
  clickThroughRate: number;
  saveRate: number;
  applyRate: number;
  ignoreRate: number;
  averageMatchScore: number;
  topPerformingJobs: any[];
  userEngagementTrends: any[];
}

export class MatchAnalyticsService {
  async getRecommendationAnalytics(userId?: string, days: number = 30): Promise<MatchAnalytics> {
    try {
      const dateFilter = days > 0 
        ? `AND re."createdAt" >= NOW() - INTERVAL '${days} days'`
        : '';

      const userFilter = userId 
        ? `AND re."userId" = ${userId}`
        : '';

      // Get total recommendations and events
      const stats = await sql`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE "eventType" = 'click') as clicks,
          COUNT(*) FILTER (WHERE "eventType" = 'save') as saves,
          COUNT(*) FILTER (WHERE "eventType" = 'apply') as applies,
          COUNT(*) FILTER (WHERE "eventType" = 'ignore') as ignores,
          AVG("matchScore") as avgScore
        FROM recommendation_events re
        WHERE 1=1 ${userFilter} ${dateFilter}
      `;

      const row = stats[0];
      const total = row.total || 0;

      // Get top performing jobs
      const topJobs = await sql`
        SELECT 
          j.title,
          j.id,
          COUNT(*) FILTER (WHERE "eventType" = 'apply') as applications,
          AVG("matchScore") as avgMatchScore
        FROM recommendation_events re
        JOIN jobs j ON re."jobId" = j.id
        WHERE 1=1 ${userFilter} ${dateFilter}
        GROUP BY j.id, j.title
        ORDER BY applications DESC
        LIMIT 10
      `;

      // Get user engagement trends
      const trends = await sql`
        SELECT 
          DATE_TRUNC('day', "createdAt") as date,
          COUNT(*) as events,
          COUNT(*) FILTER (WHERE "eventType" = 'apply') as applications
        FROM recommendation_events re
        WHERE 1=1 ${userFilter} ${dateFilter}
        GROUP BY DATE_TRUNC('day', "createdAt")
        ORDER BY date DESC
        LIMIT 30
      `;

      return {
        totalRecommendations: total,
        clickThroughRate: total > 0 ? (row.clicks / total) * 100 : 0,
        saveRate: total > 0 ? (row.saves / total) * 100 : 0,
        applyRate: total > 0 ? (row.applies / total) * 100 : 0,
        ignoreRate: total > 0 ? (row.ignores / total) * 100 : 0,
        averageMatchScore: row.avgScore || 0,
        topPerformingJobs: topJobs,
        userEngagementTrends: trends,
      };
    } catch (error) {
      console.error('Error getting match analytics:', error);
      throw error;
    }
  }

  async getSearchAnalytics(userId?: string, days: number = 30): Promise<any> {
    try {
      const dateFilter = days > 0 
        ? `AND se."createdAt" >= NOW() - INTERVAL '${days} days'`
        : '';

      const userFilter = userId 
        ? `AND se."userId" = ${userId}`
        : '';

      const analytics = await sql`
        SELECT 
          COUNT(*) as totalSearches,
          AVG("resultCount") as avgResults,
          COUNT(DISTINCT "userId") as uniqueUsers
        FROM search_events se
        WHERE 1=1 ${userFilter} ${dateFilter}
      `;

      const topQueries = await sql`
        SELECT 
          query,
          COUNT(*) as count,
          AVG("resultCount") as avgResults
        FROM search_events se
        WHERE 1=1 ${userFilter} ${dateFilter}
        GROUP BY query
        ORDER BY count DESC
        LIMIT 10
      `;

      return {
        ...analytics[0],
        topQueries,
      };
    } catch (error) {
      console.error('Error getting search analytics:', error);
      throw error;
    }
  }

  async getRecommendationQualityMetrics(): Promise<any> {
    try {
      const metrics = await sql`
        SELECT 
          COUNT(*) as totalRecommendations,
          AVG("matchScore") as avgMatchScore,
          STDDEV("matchScore") as scoreVariance,
          COUNT(*) FILTER (WHERE "matchScore" > 0.8) as highQuality,
          COUNT(*) FILTER (WHERE "matchScore" BETWEEN 0.5 AND 0.8) as mediumQuality,
          COUNT(*) FILTER (WHERE "matchScore" < 0.5) as lowQuality
        FROM recommendation_events
        WHERE "eventType" = 'click'
      `;

      const row = metrics[0];
      const total = row.totalRecommendations || 0;

      return {
        totalRecommendations: total,
        averageMatchScore: row.avgMatchScore || 0,
        scoreVariance: row.scoreVariance || 0,
        qualityDistribution: {
          high: total > 0 ? (row.highQuality / total) * 100 : 0,
          medium: total > 0 ? (row.mediumQuality / total) * 100 : 0,
          low: total > 0 ? (row.lowQuality / total) * 100 : 0,
        },
      };
    } catch (error) {
      console.error('Error getting recommendation quality metrics:', error);
      throw error;
    }
  }

  async getUserEngagementScore(userId: string): Promise<number> {
    try {
      const result = await sql`
        SELECT 
          COUNT(*) FILTER (WHERE "eventType" = 'apply') as applies,
          COUNT(*) FILTER (WHERE "eventType" = 'save') as saves,
          COUNT(*) FILTER (WHERE "eventType" = 'click') as clicks,
          COUNT(*) FILTER (WHERE "eventType" = 'ignore') as ignores
        FROM recommendation_events
        WHERE "userId" = ${userId}
          AND "createdAt" >= NOW() - INTERVAL '30 days'
      `;

      const row = result[0];
      const total = row.applies + row.saves + row.clicks + row.ignores;

      if (total === 0) return 0;

      // Calculate engagement score
      const score = (
        (row.applies * 3) +
        (row.saves * 2) +
        (row.clicks * 1) -
        (row.ignores * 0.5)
      ) / total;

      return Math.max(0, Math.min(100, score * 100));
    } catch (error) {
      console.error('Error calculating engagement score:', error);
      return 0;
    }
  }

  async getSkillDemandAnalytics(): Promise<any> {
    try {
      const skillDemand = await sql`
        SELECT 
          s.name as skill,
          COUNT(js."skillId") as demand,
          AVG(j."salaryMin") as avgSalary,
          COUNT(DISTINCT j."employerId") as companyCount
        FROM job_skills js
        JOIN skills s ON js."skillId" = s.id
        JOIN jobs j ON js."jobId" = j.id
        WHERE j."isActive" = true
        GROUP BY s.id, s.name
        ORDER BY demand DESC
        LIMIT 20
      `;

      return skillDemand;
    } catch (error) {
      console.error('Error getting skill demand analytics:', error);
      return [];
    }
  }
}

export const matchAnalytics = new MatchAnalyticsService();
