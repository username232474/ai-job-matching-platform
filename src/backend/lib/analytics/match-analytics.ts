import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export class MatchAnalyticsService {
  async getRecommendationAnalytics(userId?: string, days = 30) {
    try {
      const stats = await sql`
        SELECT
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE event_type = 'click') as clicks,
          COUNT(*) FILTER (WHERE event_type = 'save') as saves,
          COUNT(*) FILTER (WHERE event_type = 'apply') as applies,
          COUNT(*) FILTER (WHERE event_type = 'ignore') as ignores,
          AVG(match_score) as avg_score
        FROM recommendation_events
        WHERE (${userId ?? null} IS NULL OR user_id = ${userId ? parseInt(userId, 10) : null})
          AND (${days} = 0 OR created_at >= NOW() - (${days} || ' days')::interval)
      `;
      const row = stats[0];
      const total = Number(row?.total ?? 0);
      return {
        totalRecommendations: total,
        clickThroughRate: total > 0 ? (Number(row.clicks) / total) * 100 : 0,
        saveRate: total > 0 ? (Number(row.saves) / total) * 100 : 0,
        applyRate: total > 0 ? (Number(row.applies) / total) * 100 : 0,
        ignoreRate: total > 0 ? (Number(row.ignores) / total) * 100 : 0,
        averageMatchScore: Number(row?.avg_score ?? 0),
      };
    } catch (error) {
      console.error('Error getting match analytics:', error);
      return { totalRecommendations: 0, clickThroughRate: 0, saveRate: 0, applyRate: 0, ignoreRate: 0, averageMatchScore: 0 };
    }
  }

  async getRecommendationQualityMetrics() {
    try {
      const [row] = await sql`
        SELECT
          COUNT(*) as total,
          AVG(match_score) as avg_score,
          STDDEV(match_score) as score_variance,
          COUNT(*) FILTER (WHERE match_score > 0.8) as high_quality,
          COUNT(*) FILTER (WHERE match_score BETWEEN 0.5 AND 0.8) as medium_quality,
          COUNT(*) FILTER (WHERE match_score < 0.5) as low_quality
        FROM recommendation_events WHERE event_type = 'click'
      `;
      const total = Number(row?.total ?? 0);
      return {
        totalRecommendations: total,
        averageMatchScore: Number(row?.avg_score ?? 0),
        scoreVariance: Number(row?.score_variance ?? 0),
        qualityDistribution: {
          high: total > 0 ? (Number(row.high_quality) / total) * 100 : 0,
          medium: total > 0 ? (Number(row.medium_quality) / total) * 100 : 0,
          low: total > 0 ? (Number(row.low_quality) / total) * 100 : 0,
        },
      };
    } catch (error) {
      console.error('Error getting quality metrics:', error);
      return null;
    }
  }

  async getSkillDemandAnalytics() {
    try {
      return await sql`
        SELECT s.name as skill, COUNT(js.skill_id) as demand, AVG(j.salary_min) as avg_salary,
          COUNT(DISTINCT j.employer_id) as company_count
        FROM job_skills js JOIN skills s ON s.id = js.skill_id JOIN jobs j ON j.id = js.job_id
        WHERE j.is_active = true GROUP BY s.id, s.name ORDER BY demand DESC LIMIT 20
      `;
    } catch { return []; }
  }

  async getUserEngagementScore(userId: string): Promise<number> {
    try {
      const [row] = await sql`
        SELECT
          COUNT(*) FILTER (WHERE event_type = 'apply') as applies,
          COUNT(*) FILTER (WHERE event_type = 'save') as saves,
          COUNT(*) FILTER (WHERE event_type = 'click') as clicks,
          COUNT(*) FILTER (WHERE event_type = 'ignore') as ignores
        FROM recommendation_events
        WHERE user_id = ${parseInt(userId, 10)} AND created_at >= NOW() - INTERVAL '30 days'
      `;
      const total = Number(row.applies) + Number(row.saves) + Number(row.clicks) + Number(row.ignores);
      if (total === 0) return 0;
      return Math.max(0, Math.min(100, ((Number(row.applies) * 3 + Number(row.saves) * 2 + Number(row.clicks) - Number(row.ignores) * 0.5) / total) * 100));
    } catch { return 0; }
  }
}

export const matchAnalytics = new MatchAnalyticsService();
