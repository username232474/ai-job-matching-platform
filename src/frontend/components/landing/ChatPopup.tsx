'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  IconButton,
  Paper,
  Box,
  Typography,
  CircularProgress,
  Chip,
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';

interface Message {
  text: string;
  isBot: boolean;
  time: string;
}

const QUICK_PROMPTS = [
  'How does AI matching work?',
  'Find me jobs',
  'What is a skill gap?',
  'How do I get started?',
];

export default function ChatPopup() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    {
      text: "Hi there! 👋 I'm your AI career assistant. I can help you find jobs, understand your skill gaps, or explain how our AI matching works. What would you like to know?",
      isBot: true,
      time: new Date().toLocaleTimeString(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [history, setHistory] = useState<{ role: string; content: string }[]>([]);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [open]);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isTyping) return;

    const userMsg: Message = {
      text: trimmed,
      isBot: false,
      time: new Date().toLocaleTimeString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setMessage('');
    setIsTyping(true);

    const newHistory = [...history, { role: 'user', content: trimmed }];

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: trimmed, history }),
        credentials: 'include',
      });

      const data = await res.json();
      const reply = data.reply ?? "I'm having trouble connecting right now. Please try again in a moment.";

      setHistory([...newHistory, { role: 'assistant', content: reply }]);
      setMessages((prev) => [
        ...prev,
        { text: reply, isBot: true, time: new Date().toLocaleTimeString() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          text: "Sorry, I couldn't connect to the server. Please check your connection and try again.",
          isBot: true,
          time: new Date().toLocaleTimeString(),
        },
      ]);
    } finally {
      setIsTyping(false);
    }
  }, [history, isTyping]);

  const handleSend = useCallback(() => {
    sendMessage(message);
  }, [message, sendMessage]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleSend();
      }
    },
    [handleSend]
  );

  return (
    <>
      {/* Floating Action Button */}
      <Fab
        color="primary"
        aria-label="Open AI chat assistant"
        onClick={() => setOpen(true)}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1000,
          bgcolor: '#4f46e5',
          '&:hover': { bgcolor: '#4338ca', transform: 'scale(1.1)' },
          transition: 'all 0.3s',
          boxShadow: '0 4px 20px rgba(37,99,235,0.4)',
        }}
      >
        <ChatIcon />
      </Fab>

      {/* Chat Dialog */}
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        aria-labelledby="chat-dialog-title"
        sx={{
          '& .MuiDialog-paper': {
            height: 520,
            borderRadius: 3,
            position: 'fixed',
            bottom: 88,
            right: 24,
            m: 0,
            maxWidth: 380,
            width: 380,
            display: 'flex',
            flexDirection: 'column',
          },
        }}
      >
        {/* Header */}
        <DialogTitle
          id="chat-dialog-title"
          sx={{
            bgcolor: '#4f46e5',
            color: 'white',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            py: 1.5,
            flexShrink: 0,
          }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SmartToyIcon />
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
                AI Career Assistant
              </Typography>
              <Typography variant="caption" sx={{ opacity: 0.85 }}>
                Powered by platform intelligence
              </Typography>
            </Box>
          </Box>
          <IconButton onClick={() => setOpen(false)} sx={{ color: 'white' }} aria-label="Close chat">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        {/* Messages */}
        <DialogContent
          sx={{
            p: 2,
            flex: 1,
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          {messages.map((msg, idx) => (
            <Box
              key={idx}
              sx={{
                display: 'flex',
                justifyContent: msg.isBot ? 'flex-start' : 'flex-end',
              }}
            >
              <Paper
                elevation={0}
                sx={{
                  p: 1.5,
                  maxWidth: '82%',
                  bgcolor: msg.isBot ? '#f1f5f9' : '#4f46e5',
                  color: msg.isBot ? '#1e293b' : 'white',
                  borderRadius: msg.isBot ? '4px 16px 16px 16px' : '16px 4px 16px 16px',
                }}
              >
                <Typography variant="body2" sx={{ lineHeight: 1.5 }}>
                  {msg.text}
                </Typography>
                <Typography
                  variant="caption"
                  sx={{ opacity: 0.6, display: 'block', mt: 0.5, fontSize: '0.65rem' }}
                >
                  {msg.time}
                </Typography>
              </Paper>
            </Box>
          ))}

          {isTyping && (
            <Box sx={{ display: 'flex', justifyContent: 'flex-start' }}>
              <Paper
                elevation={0}
                sx={{ p: 1.5, bgcolor: '#f1f5f9', borderRadius: '4px 16px 16px 16px' }}
              >
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                  <CircularProgress size={12} thickness={5} />
                  <Typography variant="caption" color="text.secondary">
                    Thinking...
                  </Typography>
                </Box>
              </Paper>
            </Box>
          )}

          <div ref={messagesEndRef} />
        </DialogContent>

        {/* Quick prompts — only show when no conversation yet */}
        {messages.length <= 1 && (
          <Box sx={{ px: 2, pb: 1, display: 'flex', gap: 0.5, flexWrap: 'wrap', flexShrink: 0 }}>
            {QUICK_PROMPTS.map((prompt) => (
              <Chip
                key={prompt}
                label={prompt}
                size="small"
                onClick={() => sendMessage(prompt)}
                sx={{
                  cursor: 'pointer',
                  fontSize: '0.7rem',
                  bgcolor: '#e0e7ff',
                  color: '#4f46e5',
                  '&:hover': { bgcolor: '#c7d2fe' },
                }}
              />
            ))}
          </Box>
        )}

        {/* Input */}
        <DialogActions
          sx={{ p: 1.5, borderTop: '1px solid #e2e8f0', gap: 1, flexShrink: 0 }}
        >
          <TextField
            inputRef={inputRef}
            fullWidth
            placeholder="Ask me anything about jobs..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            size="small"
            variant="outlined"
            disabled={isTyping}
            multiline
            maxRows={3}
            sx={{
              '& .MuiOutlinedInput-root': {
                borderRadius: 3,
                fontSize: '0.875rem',
              },
            }}
          />
          <IconButton
            onClick={handleSend}
            color="primary"
            disabled={!message.trim() || isTyping}
            sx={{
              bgcolor: '#4f46e5',
              color: 'white',
              '&:hover': { bgcolor: '#4338ca' },
              '&:disabled': { bgcolor: '#e2e8f0', color: '#94a3b8' },
              flexShrink: 0,
            }}
            aria-label="Send message"
          >
            <SendIcon fontSize="small" />
          </IconButton>
        </DialogActions>
      </Dialog>
    </>
  );
}
