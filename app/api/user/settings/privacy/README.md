# Privacy Settings API

## Overview

This API endpoint manages user privacy settings, specifically:
- **anonymousMode**: Controls whether the user's profile is shown anonymously
- **showProfileInSearch**: Controls whether the profile appears in search results

## Endpoints

### GET /api/user/settings/privacy

Fetches the current user's privacy settings.

**Authentication**: Required (JWT)

**Response**:
```json
{
  "anonymousMode": false,
  "showProfileInSearch": true
}
```

**Behavior**:
- Queries `user_settings` table for the 'privacy' setting
- Also checks `job_seeker_profiles.isAnonymous` field
- Returns default values if no settings exist:
  - `anonymousMode`: false
  - `showProfileInSearch`: true

### PUT /api/user/settings/privacy

Updates the current user's privacy settings.

**Authentication**: Required (JWT)

**Request Body**:
```json
{
  "anonymousMode": true,
  "showProfileInSearch": false
}
```

**Response**:
```json
{
  "success": true
}
```

**Behavior**:
1. Validates request body using Zod schema
2. Updates `job_seeker_profiles.isAnonymous` field (if profile exists)
3. Upserts settings to `user_settings` table with setting_key='privacy'
4. Stores settings as JSON string in setting_value column

**Error Responses**:

- **401 Unauthorized**: User not authenticated
- **400 Bad Request**: Invalid request body (validation failed)
- **500 Internal Server Error**: Database or server error

## Database Tables

### user_settings
- `id`: Primary key
- `user_id`: Reference to users table
- `setting_key`: 'privacy'
- `setting_value`: JSON string containing `{ anonymousMode, showProfileInSearch }`
- `created_at`, `updated_at`: Timestamps

### job_seeker_profiles
- `isAnonymous`: Boolean field synchronized with anonymousMode setting

## Implementation Notes

1. **Dual Storage**: The `anonymousMode` setting is stored in both:
   - `user_settings` table (as JSON)
   - `job_seeker_profiles.isAnonymous` (as boolean)
   
2. **Employer Handling**: Employers may not have a `job_seeker_profiles` entry. The PUT handler gracefully skips updating the profile if it doesn't exist.

3. **Default Values**: If no settings are stored, the GET endpoint returns sensible defaults rather than 404.

4. **Atomic Upsert**: The PUT handler uses UPSERT logic to avoid duplicate entries in user_settings.

## Testing

Unit tests are available at:
- `src/tests/unit/api/user-settings-privacy.test.ts`

Run tests:
```bash
npm test -- src/tests/unit/api/user-settings-privacy.test.ts
```
