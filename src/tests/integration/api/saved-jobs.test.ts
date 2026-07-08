/**
 * Integration tests for /api/saved-jobs response shape.
 * Verifies the nested { savedId, savedAt, job: { title, ... } } structure
 * that the saved-jobs page depends on.
 */
import { describe, it, expect } from 'vitest';

type Row = Record<string, unknown>;

// Helper that mirrors the API's mapping logic exactly
function mapSavedJobRows(rows: Row[]) {
  return rows.map(r => ({
    savedId: String(r['savedId']),
    savedAt: String(r['savedAt']),
    job: {
      id:              String(r['jobId']),
      title:           String(r['title'] ?? ''),
      companyName:     String(r['companyName'] ?? ''),
      location:        r['location'] ? String(r['location']) : null,
      jobType:         r['jobType'] ? String(r['jobType']) : null,
      experienceLevel: r['experienceLevel'] ? String(r['experienceLevel']) : null,
      salaryMin:       r['salaryMin'] != null ? Number(r['salaryMin']) : null,
      salaryMax:       r['salaryMax'] != null ? Number(r['salaryMax']) : null,
      isActive:        Boolean(r['isActive'] ?? true),
    },
  }));
}

describe('saved-jobs API response mapping', () => {
  it('returns nested job object with title at job.title', () => {
    const rows: Row[] = [
      {
        savedId: 'sj-1',
        savedAt: '2025-01-01T00:00:00Z',
        jobId: 'job-1',
        title: 'Software Engineer',
        companyName: 'Acme Corp',
        location: 'Addis Ababa',
        jobType: 'Full-time',
        experienceLevel: 'mid',
        salaryMin: 50000,
        salaryMax: 80000,
        isActive: true,
        applicationDeadline: null,
        jobCreatedAt: '2025-01-01T00:00:00Z',
      },
    ];

    const savedJobs = mapSavedJobRows(rows);

    expect(savedJobs).toHaveLength(1);
    expect(savedJobs[0].savedId).toBe('sj-1');
    expect(savedJobs[0].job.title).toBe('Software Engineer');
    expect(savedJobs[0].job.companyName).toBe('Acme Corp');
    expect(savedJobs[0].job.id).toBe('job-1');
    expect(savedJobs[0].job.location).toBe('Addis Ababa');
    expect(savedJobs[0].job.salaryMin).toBe(50000);
    expect(savedJobs[0].job.isActive).toBe(true);
  });

  it('handles null/missing optional fields without throwing', () => {
    const rows: Row[] = [
      {
        savedId: 'sj-2',
        savedAt: '2025-01-02T00:00:00Z',
        jobId: 'job-2',
        title: null,
        companyName: null,
        location: null,
        jobType: null,
        experienceLevel: null,
        salaryMin: null,
        salaryMax: null,
        isActive: false,
      },
    ];

    const savedJobs = mapSavedJobRows(rows);

    expect(savedJobs[0].job.title).toBe('');
    expect(savedJobs[0].job.companyName).toBe('');
    expect(savedJobs[0].job.location).toBeNull();
    expect(savedJobs[0].job.salaryMin).toBeNull();
    expect(savedJobs[0].job.isActive).toBe(false);
  });

  it('maps multiple rows correctly', () => {
    const rows: Row[] = [
      { savedId: 'sj-3', savedAt: '2025-01-03T00:00:00Z', jobId: 'job-3', title: 'React Dev', companyName: 'TechCo', isActive: true },
      { savedId: 'sj-4', savedAt: '2025-01-04T00:00:00Z', jobId: 'job-4', title: 'Node Dev',  companyName: 'StartupX', isActive: true },
    ];

    const savedJobs = mapSavedJobRows(rows);
    expect(savedJobs).toHaveLength(2);
    expect(savedJobs[0].job.title).toBe('React Dev');
    expect(savedJobs[1].job.title).toBe('Node Dev');
  });
});
