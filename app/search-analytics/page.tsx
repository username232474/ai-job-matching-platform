'use client';

import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import {
  Typography,
  Box,
  Alert,
  CircularProgress,
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Chip,
  Button,
  TextField,
} from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '@/contexts/AuthContext';
import { AppShell } from '@/components/layout/AppShell';

interface SearchEvent {
  id: string;
  userId: string | null;
  query: string;
  filters: string | null;
  resultCount: number;
  page: number;
  createdAt: string;
}

export default function SearchAnalyticsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<SearchEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [limit, setLimit] = useState(50);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/search/analytics?limit=${limit}`);
      if (res.status === 403) {
        setError('Admin access required');
        return;
      }
      if (!res.ok) throw new Error('Failed to load analytics');
      const data = await res.json();
      setEvents(data.events ?? []);
    } catch {
      setError('Failed to load search analytics');
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  useEffect(() => {
    if (user) loadEvents();
  }, [user, loadEvents]);

  if (authLoading || !user) return null;

  const isAdmin = user.role.toUpperCase().includes('ADMIN');

  if (!isAdmin) {
    return (
      <AppShell>
        <Alert severity="error">Admin access required to view search analytics.</Alert>
      </AppShell>
    );
  }

  return (
    <AppShell maxWidth="xl">
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 3 }}>
        <Box>
          <Typography variant="h4" gutterBottom>
            Search Analytics
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Recent search events from all users.
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
          <TextField
            label="Limit"
            type="number"
            size="small"
            value={limit}
            onChange={(e) => setLimit(Math.max(1, Math.min(200, Number(e.target.value))))}
            sx={{ width: 100 }}
          />
          <Button
            variant="outlined"
            startIcon={<RefreshIcon />}
            onClick={loadEvents}
            disabled={loading}
          >
            Refresh
          </Button>
        </Box>
      </Box>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {loading ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <CircularProgress />
        </Box>
      ) : events.length === 0 ? (
        <Alert severity="info">No search events recorded yet.</Alert>
      ) : (
        <TableContainer component={Paper}>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Time</TableCell>
                <TableCell>Query</TableCell>
                <TableCell>Filters</TableCell>
                <TableCell align="right">Results</TableCell>
                <TableCell align="right">Page</TableCell>
                <TableCell>User</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {events.map((event) => {
                let filtersObj: Record<string, unknown> = {};
                try {
                  filtersObj = event.filters ? JSON.parse(event.filters) : {};
                } catch {
                  filtersObj = {};
                }
                const activeFilters = Object.entries(filtersObj).filter(
                  ([, v]) => v !== null && v !== '' && v !== false
                );

                return (
                  <TableRow key={event.id} hover>
                    <TableCell sx={{ whiteSpace: 'nowrap' }}>
                      <Typography variant="caption">
                        {new Date(event.createdAt).toLocaleString()}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      {event.query ? (
                        <Typography variant="body2">{event.query}</Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          (empty)
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
                        {activeFilters.map(([k, v]) => (
                          <Chip
                            key={k}
                            label={`${k}: ${String(v)}`}
                            size="small"
                            variant="outlined"
                          />
                        ))}
                      </Box>
                    </TableCell>
                    <TableCell align="right">
                      <Chip
                        label={event.resultCount}
                        size="small"
                        color={event.resultCount > 0 ? 'success' : 'default'}
                      />
                    </TableCell>
                    <TableCell align="right">{event.page}</TableCell>
                    <TableCell>
                      <Typography variant="caption" color="text.secondary">
                        {event.userId ? event.userId.slice(0, 12) + '…' : 'anonymous'}
                      </Typography>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}
    </AppShell>
  );
}
