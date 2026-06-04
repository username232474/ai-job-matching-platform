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
        INSERT INTO recommendation_events ("userId", "jobId", "eventType", "matchScore", "createdAt")
        VALUES (${data.userId}, ${data.jobId}, ${data.eventType}, ${data.matchScore || 0}, NOW())
      `;
    } catch (error) {
      console.error('Error tracking recommendation event:', error);
    }
  }

  async getUserBehavioralProfile(userId: string) {
    try {
      const events = await sql`
        SELECT 
          "eventType",
          COUNT(*) as count,
          AVG("matchScore") as avgMatchScore
        FROM recommendation_events
        WHERE "userId" = ${userId}
        GROUP BY "eventType"
      `;

      const profile: Record<string, any> = {
        clickRate: 0,
        saveRate: 0,
        applyRate: 0,
        ignoreRate: 0,
        dismissRate: 0,
        avgMatchScore: 0,
      };

      let totalEvents = 0;
      let totalScore = 0;

      for (const event of events) {
        const eventType = event.eventType + 'Rate';
        profile[eventType] = event.count;
        totalEvents += event.count;
        totalScore += (event.avgMatchScore || 0) * event.count;
      }

      if (totalEvents > 0) {
        profile.avgMatchScore = totalScore / totalEvents;
      }

      return profile;
    } catch (error) {
      console.error('Error getting behavioral profile:', error);
      return null;
    }
  }

  async getJobPopularityScore(jobId: string): Promise<number> {
    try {
      const result = await sql`
        SELECT 
          COUNT(*) FILTER (WHERE "eventType" = 'click') as clicks,
          COUNT(*) FILTER (WHERE "eventType" = 'save') as saves,
          COUNT(*) FILTER (WHERE "eventType" = 'apply') as applications,
          COUNT(*) FILTER (WHERE "eventType" = 'ignore') as ignores
        FROM recommendation_events
        WHERE "jobId" = ${jobId}
      `;

      const row = result[0];
      if (!row) return 0;

      const total = row.clicks + row.saves + row.applications + row.ignores;
      if (total === 0) return 0;

      // Weight positive interactions more heavily
      const score = (
        (row.clicks * 1) +
        (row.saves * 2) +
        (row.applications * 3) -
        (row.ignores * 0.5)
      ) / total;

      return Math.max(0, Math.min(1, score));
    } catch (error) {
      console.error('Error getting job popularity:', error);
      return 0;
    }
  }

  async adjustRankingBasedOnBehavior(
    baseScore: number,
    userId: string,
    jobId: string
  ): Promise<number> {
    const [userProfile, jobPopularity] = await Promise.all([
      this.getUserBehavioralProfile(userId),
      this.getJobPopularityScore(jobId),
    ]);

    if (!userProfile) return baseScore;

    // Adjust based on user's average match score
    const userAdjustment = userProfile.avgMatchScore > 0.7 ? 0.1 : -0.05;

    // Adjust based on job popularity
    const popularityAdjustment = jobPopularity * 0.1;

    // Apply adjustments
    let adjustedScore = baseScore + userAdjustment + popularityAdjustment;

    // Ensure score stays within valid range
    return Math.max(0, Math.min(1, adjustedScore));
  }
}

export const behavioralLearning = new BehavioralLearningService();
