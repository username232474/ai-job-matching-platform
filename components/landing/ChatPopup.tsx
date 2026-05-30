'use client';

import { useState, useRef, useEffect } from 'react';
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
} from '@mui/material';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';

export default function ChatPopup() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [messages, setMessages] = useState([
    { text: "Hi there! 👋 I'm your AI assistant. How can I help you today?", isBot: true, time: new Date().toLocaleTimeString() },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    setMessages(prev => [...prev, { text: message, isBot: false, time: new Date().toLocaleTimeString() }]);
    setMessage('');
    setIsTyping(true);

    setTimeout(() => {
      const responses = [
        "Thanks for your message! Our AI matching technology can help you find the perfect job. Would you like to learn more?",
        "Great question! You can get started by creating a free account and building your profile.",
        "Our platform uses advanced AI to match your skills with the best job opportunities. Want to see how it works?",
        "I'd be happy to help! You can browse jobs or post a position if you're an employer.",
      ];
      const randomResponse = responses[Math.floor(Math.random() * responses.length)];
      setMessages(prev => [...prev, { text: randomResponse, isBot: true, time: new Date().toLocaleTimeString() }]);
      setIsTyping(false);
    }, 1500);
  };

  return (
    <>
      <Fab
        color="primary"
        aria-label="chat"
        onClick={() => setOpen(true)}
        sx={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          zIndex: 1000,
          bgcolor: '#2563eb',
          '&:hover': { bgcolor: '#1d4ed8', transform: 'scale(1.1)' },
          transition: 'all 0.3s',
        }}
      >
        <ChatIcon />
      </Fab>

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        sx={{
          '& .MuiDialog-paper': {
            height: '500px',
            borderRadius: 3,
            position: 'fixed',
            bottom: 80,
            right: 24,
            m: 0,
            maxWidth: '380px',
            width: '380px',
          },
        }}
      >
        <DialogTitle sx={{ bgcolor: '#2563eb', color: 'white', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <SmartToyIcon />
            <Typography variant="h6">AI Assistant</Typography>
          </Box>
          <IconButton onClick={() => setOpen(false)} sx={{ color: 'white' }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent sx={{ p: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <Box sx={{ flex: 1, overflowY: 'auto', maxHeight: '350px' }}>
            {messages.map((msg, idx) => (
              <Box
                key={idx}
                sx={{
                  display: 'flex',
                  justifyContent: msg.isBot ? 'flex-start' : 'flex-end',
                  mb: 2,
                }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: '80%',
                    bgcolor: msg.isBot ? '#f5f5f5' : '#2563eb',
                    color: msg.isBot ? '#333' : 'white',
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="body2">{msg.text}</Typography>
                  <Typography variant="caption" sx={{ opacity: 0.7, display: 'block', mt: 0.5 }}>
                    {msg.time}
                  </Typography>
                </Paper>
              </Box>
            ))}
            {isTyping && (
              <Box sx={{ display: 'flex', justifyContent: 'flex-start', mb: 2 }}>
                <Paper sx={{ p: 1.5, bgcolor: '#f5f5f5', borderRadius: 2 }}>
                  <Typography variant="body2">AI is typing...</Typography>
                </Paper>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: '1px solid #e0e0e0' }}>
          <TextField
            fullWidth
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
            size="small"
            variant="outlined"
          />
          <IconButton onClick={handleSendMessage} color="primary" disabled={!message.trim()}>
            <SendIcon />
          </IconButton>
        </DialogActions>
      </Dialog>
    </>
  );
}
