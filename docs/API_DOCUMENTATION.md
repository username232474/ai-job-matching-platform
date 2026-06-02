# AI Job Matching Platform - API Documentation

## Authentication

All API endpoints (except `/api/login`, `/api/register`) require authentication via JWT token in the `Authorization` header.

```
Authorization: Bearer <your-jwt-token>
```

## Base URL
```
https://your-domain.com/api
```

## Endpoints

### Authentication

#### POST /api/login
Login user and receive JWT token.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**Response:**
```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "role": "candidate"
  }
}
```

#### POST /api/register
Register new user.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "password123",
  "name": "User Name",
  "role": "candidate"
}
```

**Response:**
```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "role": "candidate"
  }
}
```

#### POST /api/logout
Logout user and invalidate token.

**Headers:**
```
Authorization: Bearer <token>
```

#### POST /api/auth/refresh
Refresh JWT token.

**Request Body:**
```json
{
  "refreshToken": "refresh-token"
}
```

### Jobs

#### GET /api/jobs
Get all jobs with optional filtering.

**Query Parameters:**
- `id` (optional): Get specific job by ID
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search query
- `location` (optional): Filter by location
- `jobType` (optional): Filter by job type
- `experienceLevel` (optional): Filter by experience level

**Response:**
```json
{
  "jobs": [
    {
      "id": "job-id",
      "title": "Job Title",
      "description": "Job description",
      "location": "Location",
      "salaryMin": 50000,
      "salaryMax": 80000,
      "jobType": "full-time",
      "experienceLevel": "mid-level",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00Z",
      "company": "Company Name"
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 10,
    "total": 100,
    "totalPages": 10
  }
}
```

#### POST /api/jobs
Create new job (Employer only).

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "Job Title",
  "description": "Job description",
  "location": "Location",
  "salaryMin": 50000,
  "salaryMax": 80000,
  "jobType": "full-time",
  "experienceLevel": "mid-level"
}
```

**Response:**
```json
{
  "id": "job-id",
  "message": "Job created successfully"
}
```

#### GET /api/jobs/[id]
Get specific job details.

**Response:**
```json
{
  "job": {
    "id": "job-id",
    "title": "Job Title",
    "description": "Job description",
    "location": "Location",
    "salaryMin": 50000,
    "salaryMax": 80000,
    "jobType": "full-time",
    "experienceLevel": "mid-level",
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00Z",
    "company": "Company Name",
    "skills": [
      {
        "name": "JavaScript",
        "importance": "high"
      }
    ]
  }
}
```

#### PUT /api/jobs/[id]
Update job (Employer only, job owner).

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "title": "Updated Job Title",
  "description": "Updated description",
  "location": "Updated Location",
  "salaryMin": 60000,
  "salaryMax": 90000,
  "jobType": "full-time",
  "experienceLevel": "senior"
}
```

#### DELETE /api/jobs/[id]
Delete job (Employer only, job owner).

**Headers:**
```
Authorization: Bearer <token>
```

### Search

#### GET /api/search/semantic
Semantic search using AI embeddings.

**Query Parameters:**
- `query` (required): Search query
- `limit` (optional): Number of results (default: 10)
- `threshold` (optional): Similarity threshold (default: 0.7)

**Response:**
```json
{
  "results": [
    {
      "id": "job-id",
      "title": "Job Title",
      "similarity": 0.95,
      "description": "Job description"
    }
  ]
}
```

#### GET /api/search/autocomplete
Autocomplete suggestions for search.

**Query Parameters:**
- `query` (required): Partial search query
- `limit` (optional): Number of suggestions (default: 5)

**Response:**
```json
{
  "suggestions": [
    "software engineer",
    "software developer",
    "software architect"
  ]
}
```

### Recommendations

#### GET /api/recommendations
Get personalized job recommendations.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "recommendations": [
    {
      "jobId": "job-id",
      "title": "Job Title",
      "company": "Company Name",
      "score": 92,
      "reason": "High match based on your skills",
      "missingSkills": ["TypeScript"],
      "matchedSkills": ["JavaScript", "React"]
    }
  ]
}
```

### Applications

#### POST /api/applications
Apply for a job.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "jobId": "job-id",
  "coverLetter": "Cover letter text"
}
```

**Response:**
```json
{
  "id": "application-id",
  "message": "Application submitted successfully"
}
```

#### GET /api/applications
Get user's applications.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "applications": [
    {
      "id": "application-id",
      "jobId": "job-id",
      "jobTitle": "Job Title",
      "company": "Company Name",
      "status": "pending",
      "appliedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

### Profile

#### GET /api/profile
Get user profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "user": {
    "id": "user-id",
    "email": "user@example.com",
    "name": "User Name",
    "role": "candidate"
  },
  "profile": {
    "bio": "User bio",
    "location": "Location",
    "resumeUrl": "https://s3-bucket/resume.pdf"
  },
  "skills": [
    {
      "name": "JavaScript",
      "proficiency": "advanced"
    }
  ]
}
```

#### PUT /api/profile
Update user profile.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "bio": "Updated bio",
  "location": "Updated location",
  "phone": "+1234567890"
}
```

### Resume

#### POST /api/resume/upload
Upload resume.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Request Body:**
```
resume: <file>
```

**Response:**
```json
{
  "url": "https://s3-bucket/resume.pdf",
  "message": "Resume uploaded successfully"
}
```

### Saved Jobs

#### POST /api/saved-jobs
Save a job.

**Headers:**
```
Authorization: Bearer <token>
```

**Request Body:**
```json
{
  "jobId": "job-id"
}
```

#### GET /api/saved-jobs
Get saved jobs.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "savedJobs": [
    {
      "id": "saved-job-id",
      "jobId": "job-id",
      "jobTitle": "Job Title",
      "company": "Company Name",
      "savedAt": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### DELETE /api/saved-jobs/[id]
Remove saved job.

**Headers:**
```
Authorization: Bearer <token>
```

## Error Responses

All endpoints may return error responses:

```json
{
  "error": "Error message"
}
```

### HTTP Status Codes
- `200`: Success
- `201`: Created
- `400`: Bad Request
- `401`: Unauthorized
- `403`: Forbidden
- `404`: Not Found
- `429`: Too Many Requests (Rate limit exceeded)
- `500`: Internal Server Error

## Rate Limiting

API endpoints are rate limited:
- Auth endpoints: 10 requests per minute
- General API: 100 requests per minute
- Search endpoints: 30 requests per minute
- Upload endpoints: 5 requests per minute

Rate limit headers are included in responses:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1234567890
```
