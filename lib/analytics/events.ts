type EventType = 
  | 'page_view'
  | 'job_view'
  | 'job_click'
  | 'job_apply'
  | 'job_save'
  | 'search'
  | 'recommendation_click'
  | 'profile_update'
  | 'resume_upload'
  | 'skill_add'
  | 'application_status_change'
  | 'login'
  | 'register'
  | 'logout';

interface AnalyticsEvent {
  type: EventType;
  userId?: string;
  properties: Record<string, any>;
  timestamp: Date;
}

class Analytics {
  private events: AnalyticsEvent[] = [];
  private sessionId: string;

  constructor() {
    this.sessionId = Math.random().toString(36).substring(7);
  }

  track(eventType: EventType, properties: Record<string, any> = {}) {
    const event: AnalyticsEvent = {
      type: eventType,
      properties,
      timestamp: new Date(),
    };

    this.events.push(event);
    
    // Send to backend if available
    if (typeof window !== 'undefined') {
      fetch('/api/analytics/track', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ event: eventType, properties, sessionId: this.sessionId }),
      }).catch(console.error);
    }

    console.log(`[Analytics] ${eventType}:`, properties);
  }

  // Page tracking
  trackPageView(page: string, properties?: Record<string, any>) {
    this.track('page_view', { page, ...properties });
  }

  // Job tracking
  trackJobView(jobId: number, jobTitle: string) {
    this.track('job_view', { jobId, jobTitle });
  }

  trackJobClick(jobId: number, jobTitle: string, position: number) {
    this.track('job_click', { jobId, jobTitle, position });
  }

  trackJobApply(jobId: number, jobTitle: string, matchScore: number) {
    this.track('job_apply', { jobId, jobTitle, matchScore });
  }

  trackJobSave(jobId: number, jobTitle: string) {
    this.track('job_save', { jobId, jobTitle });
  }

  // Search tracking
  trackSearch(query: string, resultsCount: number, filters?: Record<string, any>) {
    this.track('search', { query, resultsCount, filters });
  }

  // Recommendation tracking
  trackRecommendationClick(jobId: number, jobTitle: string, matchScore: number, position: number) {
    this.track('recommendation_click', { jobId, jobTitle, matchScore, position });
  }

  // Profile tracking
  trackProfileUpdate(fields: string[]) {
    this.track('profile_update', { fields });
  }

  trackResumeUpload(fileSize: number, fileType: string) {
    this.track('resume_upload', { fileSize, fileType });
  }

  trackSkillAdd(skillName: string, proficiency: string) {
    this.track('skill_add', { skillName, proficiency });
  }

  // Application tracking
  trackApplicationStatusChange(applicationId: number, oldStatus: string, newStatus: string) {
    this.track('application_status_change', { applicationId, oldStatus, newStatus });
  }

  // Auth tracking
  trackLogin(method: string) {
    this.track('login', { method });
  }

  trackRegister(role: string) {
    this.track('register', { role });
  }

  trackLogout() {
    this.track('logout', {});
  }

  getEvents() {
    return this.events;
  }

  clearEvents() {
    this.events = [];
  }

  // Get analytics summary
  getSummary() {
    const summary: Record<string, number> = {};
    for (const event of this.events) {
      summary[event.type] = (summary[event.type] || 0) + 1;
    }
    return summary;
  }
}

export const analytics = new Analytics();
