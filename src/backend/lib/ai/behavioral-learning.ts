import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL!);

export class BehavioralLearningService {
  async trackRecommendationEvent(data: {
    userId: string;
    jobId: string;
    eventType: 'click' | 'save' | 'apply' | 'ignore' | 'dismiss';
    matchScore?: number;
  }) {
    try {
      const { newId } = await import('@backend/lib/db/ids');
      await sql`
        INSERT INTO recommendation_events (id, "userId", "jobId", "eventType", "matchScore", "createdAt")
        VALUES (${newId('re')}, ${data.userId}, ${data.jobId}, ${data.eventType}, ${data.matchScore ?? 0}, NOW())
        ON CONFLICT DO NOTHING
      `;
    } catch (error) {
      console.error('Error tracking recommendation event:', error);
    }
  }

  async getUserBehavioralProfile(userId: string) {
    try {
      const events = await sql`
        SELECT "eventType", COUNT(*) as count, AVG("matchScore") as avg_match_score
        FROM recommendation_events
        WHERE "userId" = ${userId}
        GROUP BY "eventType"
      `;

      const profile: Record<string, number> = {
        clickRate: 0, saveRate: 0, applyRate: 0,
        ignoreRate: 0, dismissRate: 0, avgMatchScore: 0,
      };
      let totalEvents = 0, totalScore = 0;
      for (const e of events) {
        const key = String(e.eventType) + 'Rate';
        profile[key] = Number(e.count);
        totalEvents += Number(e.count);
        totalScore += (Number(e.avg_match_score) || 0) * Number(e.count);
      }
      if (totalEvents > 0) profile.avgMatchScore = totalScore / totalEvents;
      return profile;
    } catch (error) {
      console.error('Error getting behavioral profile:', error);
      return null;
    }
  }

  async getJobPopularityScore(jobId: string): Promise<number> {
    try {
      const [row] = await sql`
        SELECT
          COUNT(*) FILTER (WHERE "eventType" = 'click')   AS clicks,
          COUNT(*) FILTER (WHERE "eventType" = 'save')    AS saves,
          COUNT(*) FILTER (WHERE "eventType" = 'apply')   AS applications,
          COUNT(*) FILTER (WHERE "eventType" = 'ignore')  AS ignores
        FROM recommendation_events WHERE "jobId" = ${jobId}
      `;
      if (!row) return 0;
      const total = Number(row.clicks) + Number(row.saves) + Number(row.applications) + Number(row.ignores);
      if (total === 0) return 0;
      const score = (Number(row.clicks) * 1 + Number(row.saves) * 2 + Number(row.applications) * 3 - Number(row.ignores) * 0.5) / total;
      return Math.max(0, Math.min(1, score));
    } catch (error) {
      console.error('Error getting job popularity:', error);
      return 0;
    }
  }

  async adjustRankingBasedOnBehavior(baseScore: number, userId: string, jobId: string): Promise<number> {
    const [userProfile, jobPopularity] = await Promise.all([
      this.getUserBehavioralProfile(userId),
      this.getJobPopularityScore(jobId),
    ]);
    if (!userProfile) return baseScore;
    const userAdj = (userProfile.avgMatchScore || 0) > 0.7 ? 0.05 : -0.02;
    const popAdj = jobPopularity * 0.08;
    return Math.max(0, Math.min(1, baseScore + userAdj + popAdj));
  }

  async getRecentlyInteractedJobIds(userId: string, limit = 50): Promise<string[]> {
    try {
      const rows = await sql`
        SELECT DISTINCT "jobId" FROM recommendation_events
        WHERE "userId" = ${userId}
        ORDER BY "jobId" LIMIT ${limit}
      `;
      return rows.map((r) => String(r.jobId));
    } catch { return []; }
  }
}

export const behavioralLearning = new BehavioralLearningService();
