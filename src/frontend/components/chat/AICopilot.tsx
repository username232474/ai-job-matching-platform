'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Box,
  IconButton,
  Typography,
  TextField,
  CircularProgress,
  Paper,
  Chip,
  Tooltip,
  Fade,
  Avatar,
} from '@mui/material';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import MinimizeIcon from '@mui/icons-material/Remove';
import { brandGradient } from '@frontend/lib/theme/brand';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  source?: string;
}

const QUICK_PROMPTS = [
  'Find me React jobs',
  'Analyze my profile',
  'Show my skill gap',
  'Recommend jobs for me',
  'My career roadmap',
];

function MarkdownText({ text }: { text: string }) {
  // Simple inline markdown renderer — bold, code, links, line breaks
  const lines = text.split('\n');

  return (
    <Box component="div" sx={{ '& > *': { mb: 0.25 } }}>
      {lines.map((line, i) => {
        // Heading
        if (line.startsWith('## ')) {
          return (
            <Typography key={i} variant="subtitle2" sx={{ fontWeight: 700, mt: 1, mb: 0.5 }}>
              {renderInline(line.replace(/^## /, ''))}
            </Typography>
          );
        }
        if (line.startsWith('# ')) {
          return (
            <Typography key={i} variant="subtitle1" sx={{ fontWeight: 800, mt: 1, mb: 0.5 }}>
              {renderInline(line.replace(/^# /, ''))}
            </Typography>
          );
        }
        // Empty line
        if (line.trim() === '') return <Box key={i} sx={{ height: 6 }} />;
        // Bullet
        if (line.startsWith('• ') || line.startsWith('- ')) {
          return (
            <Typography key={i} variant="body2" component="div" sx={{ pl: 1.5, lineHeight: 1.5 }}>
              {renderInline(line)}
            </Typography>
          );
        }
        return (
          <Typography key={i} variant="body2" component="div" sx={{ lineHeight: 1.6 }}>
            {renderInline(line)}
          </Typography>
        );
      })}
    </Box>
  );
}

function renderInline(text: string): React.ReactNode {
  // Split on bold (**text**), inline code (`text`), and markdown links [text](url)
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*(.+?)\*\*)|(`(.+?)`)|(\[([^\]]+)\]\(([^)]+)\))/g;
  let last = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) {
      parts.push(text.slice(last, match.index));
    }
    if (match[1]) {
      // Bold
      parts.push(
        <Box key={match.index} component="strong" sx={{ fontWeight: 700 }}>
          {match[2]}
        </Box>
      );
    } else if (match[3]) {
      // Code
      parts.push(
        <Box
          key={match.index}
          component="code"
          sx={{
            bgcolor: 'action.hover',
            px: 0.5,
            py: 0.1,
            borderRadius: 0.5,
            fontSize: '0.75rem',
            fontFamily: 'monospace',
          }}
        >
          {match[4]}
        </Box>
      );
    } else if (match[5]) {
      // Link
      parts.push(
        <Box
          key={match.index}
          component="a"
          href={match[7]}
          sx={{ color: 'primary.main', textDecoration: 'underline', cursor: 'pointer' }}
          onClick={(e: React.MouseEvent) => {
            e.preventDefault();
            window.location.href = match![7];
          }}
        >
          {match[6]}
        </Box>
      );
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts.length === 1 && typeof parts[0] === 'string' ? parts[0] : <>{parts}</>;
}

export function AICopilot() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        "Hi! I'm your AI career assistant. I can **search jobs**, **analyze your profile**, show your **skill gap**, and map your **career path**.\n\nWhat would you like to do?",
      timestamp: new Date(),
    },
  ]);

  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && !minimized) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open, minimized]);

  useEffect(() => {
    if (open && !minimized) {
      setTimeout(() => inputRef.current?.focus(), 150);
    }
  }, [open, minimized]);

  const sendMessage = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || loading) return;

      const userMsg: Message = {
        id: Date.now().toString(),
        role: 'user',
        content: trimmed,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, userMsg]);
      setInput('');
      setLoading(true);

      try {
        const history = messages
          .filter((m) => m.id !== 'welcome')
          .slice(-8)
          .map((m) => ({ role: m.role, content: m.content }));

        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message: trimmed, history }),
        });

        const data = await res.json();
        const reply = data.reply || 'Sorry, I could not process that request.';

        const assistantMsg: Message = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: reply,
          timestamp: new Date(),
          source: data.source,
        };

        setMessages((prev) => [...prev, assistantMsg]);
      } catch {
        setMessages((prev) => [
          ...prev,
          {
            id: (Date.now() + 1).toString(),
            role: 'assistant',
            content: 'Something went wrong. Please try again.',
            timestamp: new Date(),
          },
        ]);
      } finally {
        setLoading(false);
      }
    },
    [loading, messages]
  );

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  return (
    <>
      {/* Floating button */}
      <Tooltip title="AI Career Assistant" placement="left">
        <Box
          sx={{
            position: 'fixed',
            bottom: 24,
            right: 24,
            zIndex: 1300,
          }}
        >
          <IconButton
            onClick={() => {
              setOpen((v) => !v);
              setMinimized(false);
            }}
            aria-label="Open AI Career Assistant"
            sx={{
              width: 56,
              height: 56,
              background: brandGradient,
              color: 'white',
              boxShadow: 4,
              '&:hover': {
                background: brandGradient,
                opacity: 0.9,
                transform: 'scale(1.05)',
              },
              transition: 'all 0.2s',
            }}
          >
            {open ? <CloseIcon /> : <AutoAwesomeIcon />}
          </IconButton>
        </Box>
      </Tooltip>

      {/* Chat window */}
      <Fade in={open}>
        <Paper
          elevation={8}
          sx={{
            position: 'fixed',
            bottom: 92,
            right: 24,
            width: { xs: 'calc(100vw - 32px)', sm: 400 },
            maxWidth: 420,
            height: minimized ? 56 : 520,
            zIndex: 1299,
            borderRadius: 3,
            display: open ? 'flex' : 'none',
            flexDirection: 'column',
            overflow: 'hidden',
            transition: 'height 0.2s ease',
          }}
        >
          {/* Header */}
          <Box
            sx={{
              background: brandGradient,
              px: 2,
              py: 1.25,
              display: 'flex',
              alignItems: 'center',
              gap: 1,
              flexShrink: 0,
              cursor: minimized ? 'pointer' : 'default',
            }}
            onClick={minimized ? () => setMinimized(false) : undefined}
          >
            <Avatar sx={{ width: 28, height: 28, bgcolor: 'rgba(255,255,255,0.2)' }}>
              <AutoAwesomeIcon sx={{ fontSize: 16, color: 'white' }} />
            </Avatar>
            <Box sx={{ flexGrow: 1 }}>
              <Typography variant="subtitle2" sx={{ color: 'white', fontWeight: 700, lineHeight: 1.2 }}>
                AI Copilot
              </Typography>
              {!minimized && (
                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.8)' }}>
                  Powered by your platform data
                </Typography>
              )}
            </Box>
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                setMinimized((v) => !v);
              }}
              sx={{ color: 'white', opacity: 0.8 }}
              aria-label={minimized ? 'Expand chat' : 'Minimize chat'}
            >
              <MinimizeIcon fontSize="small" />
            </IconButton>
            <IconButton
              size="small"
              onClick={() => setOpen(false)}
              sx={{ color: 'white', opacity: 0.8 }}
              aria-label="Close chat"
            >
              <CloseIcon fontSize="small" />
            </IconButton>
          </Box>

          {!minimized && (
            <>
              {/* Messages */}
              <Box
                sx={{
                  flexGrow: 1,
                  overflowY: 'auto',
                  px: 2,
                  py: 1.5,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 1.5,
                  bgcolor: 'background.default',
                }}
              >
                {messages.map((msg) => (
                  <Box
                    key={msg.id}
                    sx={{
                      display: 'flex',
                      justifyContent: msg.role === 'user' ? 'flex-end' : 'flex-start',
                    }}
                  >
                    <Box
                      sx={{
                        maxWidth: '88%',
                        px: 1.5,
                        py: 1,
                        borderRadius: msg.role === 'user' ? '16px 16px 4px 16px' : '16px 16px 16px 4px',
                        bgcolor: msg.role === 'user' ? 'primary.main' : 'background.paper',
                        color: msg.role === 'user' ? 'white' : 'text.primary',
                        boxShadow: 1,
                      }}
                    >
                      {msg.role === 'user' ? (
                        <Typography variant="body2">{msg.content}</Typography>
                      ) : (
                        <MarkdownText text={msg.content} />
                      )}
                    </Box>
                  </Box>
                ))}

                {loading && (
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, pl: 0.5 }}>
                    <CircularProgress size={14} />
                    <Typography variant="caption" color="text.secondary">
                      Thinking...
                    </Typography>
                  </Box>
                )}

                <div ref={bottomRef} />
              </Box>

              {/* Quick prompts — only shown when only the welcome message is present */}
              {messages.length === 1 && (
                <Box
                  sx={{
                    px: 2,
                    pb: 1,
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: 0.75,
                    bgcolor: 'background.default',
                  }}
                >
                  {QUICK_PROMPTS.map((p) => (
                    <Chip
                      key={p}
                      label={p}
                      size="small"
                      variant="outlined"
                      onClick={() => sendMessage(p)}
                      sx={{ cursor: 'pointer', fontSize: '0.7rem' }}
                    />
                  ))}
                </Box>
              )}

              {/* Input */}
              <Box
                sx={{
                  px: 2,
                  py: 1.5,
                  borderTop: 1,
                  borderColor: 'divider',
                  display: 'flex',
                  gap: 1,
                  alignItems: 'flex-end',
                  bgcolor: 'background.paper',
                  flexShrink: 0,
                }}
              >
                <TextField
                  inputRef={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask anything about your job search..."
                  multiline
                  maxRows={3}
                  fullWidth
                  size="small"
                  variant="outlined"
                  disabled={loading}
                  slotProps={{
                    input: {
                      sx: { borderRadius: 3, fontSize: '0.85rem' },
                    },
                  }}
                />
                <IconButton
                  onClick={() => sendMessage(input)}
                  disabled={!input.trim() || loading}
                  color="primary"
                  aria-label="Send message"
                  sx={{
                    bgcolor: 'primary.main',
                    color: 'white',
                    '&:hover': { bgcolor: 'primary.dark' },
                    '&:disabled': { bgcolor: 'action.disabledBackground', color: 'action.disabled' },
                    flexShrink: 0,
                    width: 36,
                    height: 36,
                  }}
                >
                  <SendIcon fontSize="small" />
                </IconButton>
              </Box>
            </>
          )}
        </Paper>
      </Fade>
    </>
  );
}
