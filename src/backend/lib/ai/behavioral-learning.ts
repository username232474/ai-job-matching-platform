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
      await sql`
        INSERT INTO recommendation_events (user_id, job_id, event_type, match_score, created_at)
        VALUES (${data.userId}, ${data.jobId}, ${data.eventType}, ${data.matchScore || 0}, NOW())
      `;
    } catch (error) {
      console.error('Error tracking recommendation event:', error);
    }
  }

  async getUserBehavioralProfile(userId: string) {
    try {
      const events = await sql`
        SELECT event_type, COUNT(*) as count, AVG(match_score) as avg_match_score
        FROM recommendation_events
        WHERE user_id = ${userId}
        GROUP BY event_type
      `;

      const profile: Record<string, any> = {
        clickRate: 0, saveRate: 0, applyRate: 0,
        ignoreRate: 0, dismissRate: 0, avgMatchScore: 0,
      };
      let totalEvents = 0, totalScore = 0;
      for (const e of events) {
        profile[e.event_type + 'Rate'] = e.count;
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
          COUNT(*) FILTER (WHERE event_type = 'click') as clicks,
          COUNT(*) FILTER (WHERE event_type = 'save') as saves,
          COUNT(*) FILTER (WHERE event_type = 'apply') as applications,
          COUNT(*) FILTER (WHERE event_type = 'ignore') as ignores
        FROM recommendation_events WHERE job_id = ${jobId}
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
    const userAdj = userProfile.avgMatchScore > 0.7 ? 0.1 : -0.05;
    const popAdj = jobPopularity * 0.1;
    return Math.max(0, Math.min(1, baseScore + userAdj + popAdj));
  }
}

export const behavioralLearning = new BehavioralLearningService();
