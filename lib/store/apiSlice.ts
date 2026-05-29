import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: '/api' }),
  tagTypes: ['Job', 'Profile', 'Application', 'Notification', 'SavedSearch'],
  endpoints: (builder) => ({
    // Jobs
    getJobs: builder.query({
      query: (params = '') => `/jobs${params}`,
      providesTags: ['Job'],
    }),
    getJobDetail: builder.query({
      query: (id) => `/jobs/${id}`,
      providesTags: (result, error, id) => [{ type: 'Job', id }],
    }),
    createJob: builder.mutation({
      query: (body) => ({
        url: '/jobs',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Job'],
    }),

    // Search Autocomplete
    getSearchAutocomplete: builder.query({
      query: (q) => `/jobs/autocomplete?q=${q}`,
    }),

    // Matching
    getMatchScore: builder.query({
      query: (jobId) => `/matching/score?jobId=${jobId}`,
      providesTags: (result, error, jobId) => [{ type: 'Job', id: jobId }],
    }),
    getSkillGapReport: builder.query({
      query: (jobId) => `/matching/skill-gap?jobId=${jobId}`,
      providesTags: (result, error, jobId) => [{ type: 'Job', id: jobId }],
    }),

    // Profile
    getProfile: builder.query({
      query: () => '/profile',
      providesTags: ['Profile'],
    }),
    updateProfile: builder.mutation({
      query: (body) => ({
        url: '/profile',
        method: 'PUT',
        body,
      }),
      invalidatesTags: ['Profile'],
    }),

    // Applications
    getApplications: builder.query({
      query: () => '/applications',
      providesTags: ['Application'],
    }),
    getMyApplications: builder.query({
      query: () => '/applications/my',
      providesTags: ['Application'],
    }),
    submitApplication: builder.mutation({
      query: (body) => ({
        url: '/applications',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['Application'],
    }),
    updateApplicationStatus: builder.mutation({
      query: ({ id, status }) => ({
        url: `/applications/${id}`,
        method: 'PUT',
        body: { status },
      }),
      invalidatesTags: ['Application'],
    }),

    // Notifications
    getNotifications: builder.query({
      query: () => '/notifications',
      providesTags: ['Notification'],
    }),
    markNotificationsRead: builder.mutation({
      query: (ids) => ({
        url: '/notifications',
        method: 'PUT',
        body: { ids },
      }),
      invalidatesTags: ['Notification'],
    }),
    clearNotifications: builder.mutation({
      query: () => ({
        url: '/notifications',
        method: 'DELETE',
      }),
      invalidatesTags: ['Notification'],
    }),

    // Saved Searches
    getSavedSearches: builder.query({
      query: () => '/saved-searches',
      providesTags: ['SavedSearch'],
    }),
    saveSearch: builder.mutation({
      query: (body) => ({
        url: '/saved-searches',
        method: 'POST',
        body,
      }),
      invalidatesTags: ['SavedSearch'],
    }),
    deleteSavedSearch: builder.mutation({
      query: (id) => ({
        url: `/saved-searches/${id}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['SavedSearch'],
    }),
  }),
});

export const {
  useGetJobsQuery,
  useGetJobDetailQuery,
  useCreateJobMutation,
  useGetSearchAutocompleteQuery,
  useGetMatchScoreQuery,
  useGetSkillGapReportQuery,
  useGetProfileQuery,
  useUpdateProfileMutation,
  useGetApplicationsQuery,
  useGetMyApplicationsQuery,
  useSubmitApplicationMutation,
  useUpdateApplicationStatusMutation,
  useGetNotificationsQuery,
  useMarkNotificationsReadMutation,
  useClearNotificationsMutation,
  useGetSavedSearchesQuery,
  useSaveSearchMutation,
  useDeleteSavedSearchMutation,
} = apiSlice;
