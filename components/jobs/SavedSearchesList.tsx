'use client';

import React, { useState, useEffect } from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  IconButton,
  CircularProgress,
  Box,
  Divider,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import BookmarkIcon from '@mui/icons-material/Bookmark';

export interface SavedSearch {
  id: string;
  name: string;
  query: string;
  filters: any;
}

interface SavedSearchesListProps {
  onSelectSearch: (query: string, filters: any) => void;
  refreshTrigger: number;
}

export function SavedSearchesList({ onSelectSearch, refreshTrigger }: SavedSearchesListProps) {
  const [searches, setSearches] = useState<SavedSearch[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSearches = async () => {
    try {
      const res = await fetch('/api/saved-searches');
      const data = await res.json();
      if (res.ok) {
        setSearches(data.savedSearches || []);
      }
    } catch (err) {
      console.error('Failed to fetch saved searches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSearches();
  }, [refreshTrigger]);

  const handleDelete = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const res = await fetch(`/api/saved-searches/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setSearches(searches.filter((s) => s.id !== id));
      }
    } catch (err) {
      console.error('Failed to delete saved search:', err);
    }
  };

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
        <CircularProgress size={24} />
      </Box>
    );
  }

  if (searches.length === 0) {
    return null;
  }

  return (
    <Paper sx={{ p: 2, mb: 3, border: '1px solid', borderColor: 'divider' }} elevation={0}>
      <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, display: 'flex', alignItems: 'center', gap: 1 }}>
        <BookmarkIcon color="primary" />
        Saved Searches & Filters
      </Typography>
      <Divider sx={{ mb: 1 }} />
      <List sx={{ p: 0 }}>
        {searches.map((s) => (
          <ListItem
            key={s.id}
            secondaryAction={
              <IconButton edge="end" aria-label="delete" onClick={(e) => handleDelete(s.id, e)} color="error" size="small">
                <DeleteIcon fontSize="small" />
              </IconButton>
            }
            disablePadding
          >
            <ListItemButton
              onClick={() => onSelectSearch(s.query, s.filters)}
              sx={{ py: 0.75, px: 1, borderRadius: 1 }}
            >
              <ListItemText
                primary={s.name}
                secondary={s.query ? `Query: "${s.query}"` : 'Filter only'}
                slotProps={{
                  primary: { variant: 'body2', sx: { fontWeight: 600 } },
                  secondary: { variant: 'caption' },
                }}
              />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </Paper>
  );
}
