/*eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import {
  Container,
  Box,
  Typography,
  Button,
  Grid,
  Card,
  Chip,
  Avatar,
  Stack,
  TextField,
  IconButton,
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Paper,
  AppBar,
  Toolbar,
  Menu,
  MenuItem,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CardMedia,
  Popover,
  Divider,
  Badge,
} from "@mui/material";
import { motion, useAnimation, useInView } from "framer-motion";
import CountUp from "react-countup";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import MenuIcon from "@mui/icons-material/Menu";
import WorkIcon from "@mui/icons-material/Work";
import PsychologyIcon from "@mui/icons-material/Psychology";
import PeopleIcon from "@mui/icons-material/People";
import StarIcon from "@mui/icons-material/Star";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CalculateIcon from "@mui/icons-material/Calculate";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import AttachMoneyIcon from "@mui/icons-material/AttachMoney";
import TimelineIcon from "@mui/icons-material/Timeline";
import BoltIcon from "@mui/icons-material/Bolt";
import LinkedInIcon from "@mui/icons-material/LinkedIn";
import TwitterIcon from "@mui/icons-material/Twitter";
import FacebookIcon from "@mui/icons-material/Facebook";
import InstagramIcon from "@mui/icons-material/Instagram";
import DashboardIcon from "@mui/icons-material/Dashboard";
import PersonIcon from "@mui/icons-material/Person";
import LogoutIcon from "@mui/icons-material/Logout";
import LoginIcon from "@mui/icons-material/Login";
import AppRegistrationIcon from "@mui/icons-material/AppRegistration";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import SmartToyIcon from "@mui/icons-material/SmartToy";
import PlayCircleIcon from "@mui/icons-material/PlayCircle";
import GoogleIcon from "@mui/icons-material/Google";
import AppleIcon from "@mui/icons-material/Apple";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";

// Hero Background — pure CSS animated gradient, no broken external video
const HeroBackground = () => {
  return (
    <Box sx={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {/* Base dark gradient */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(135deg, #020617 0%, #0f172a 40%, #1e1040 70%, #0c1a2e 100%)",
          zIndex: 0,
        }}
      />
      {/* Animated color orbs */}
      <Box
        component={motion.div}
        animate={{ scale: [1, 1.15, 1], opacity: [0.18, 0.28, 0.18] }}
        transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        sx={{
          position: "absolute",
          top: "-10%",
          left: "-5%",
          width: "55%",
          height: "70%",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.55) 0%, transparent 70%)",
          zIndex: 0,
          filter: "blur(40px)",
        }}
      />
      <Box
        component={motion.div}
        animate={{ scale: [1, 1.2, 1], opacity: [0.14, 0.22, 0.14] }}
        transition={{ duration: 9, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        sx={{
          position: "absolute",
          top: "20%",
          right: "-10%",
          width: "45%",
          height: "60%",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(124,58,237,0.5) 0%, transparent 70%)",
          zIndex: 0,
          filter: "blur(50px)",
        }}
      />
      <Box
        component={motion.div}
        animate={{ scale: [1, 1.1, 1], opacity: [0.12, 0.2, 0.12] }}
        transition={{ duration: 11, repeat: Infinity, ease: "easeInOut", delay: 4 }}
        sx={{
          position: "absolute",
          bottom: "-10%",
          left: "30%",
          width: "40%",
          height: "50%",
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(16,185,129,0.4) 0%, transparent 70%)",
          zIndex: 0,
          filter: "blur(45px)",
        }}
      />
      {/* Subtle grid overlay */}
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          backgroundImage: `linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)`,
          backgroundSize: "60px 60px",
          zIndex: 1,
        }}
      />
      {/* Ethiopian flag accent bar at bottom */}
      <Box
        sx={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: "4px",
          background: "linear-gradient(90deg, #10b981 0%, #fbbf24 50%, #ef4444 100%)",
          zIndex: 3,
        }}
      />
    </Box>
  );
};


// Section Animation Component
const SectionWrapper = ({
  children,
  delay = 0,
}: {
  children: React.ReactNode;
  delay?: number;
}) => {
  const controls = useAnimation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.1 });

  useEffect(() => {
    if (inView) {
      controls.start("visible");
    }
  }, [controls, inView]);

  return (
    <motion.div
      ref={ref}
      animate={controls}
      initial="hidden"
      variants={{
        hidden: { opacity: 0, y: 50 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.6, delay } },
      }}
    >
      {children}
    </motion.div>
  );
};

// Scrolling Companies Carousel — Ethiopian & African companies
const ScrollingCompanies = () => {
  const companies = [
    "Ethio Telecom", "CBE", "Safaricom", "Dashen Bank", "Awash Bank",
    "Commercial Bank", "Ethiopian Airlines", "Flutterwave", "Andela",
    "Jumia", "mPharma", "Paystack", "Iceaddis", "iCog Labs",
    "Ethio Telecom", "CBE", "Safaricom", "Dashen Bank", "Awash Bank",
    "Ethiopian Airlines", "Flutterwave", "Andela", "Jumia", "Iceaddis",
  ];

  return (
    <Box
      sx={{
        overflow: "hidden",
        py: 4,
        bgcolor: "#f8fafc",
        borderBottom: "1px solid #e2e8f0",
      }}
    >
      <motion.div
        animate={{ x: [0, -1920] }}
        transition={{ duration: 30, repeat: Infinity, ease: "linear" }}
        style={{ display: "flex", gap: "48px", whiteSpace: "nowrap" }}
      >
        {companies.map((company, index) => (
          <Typography
            key={index}
            variant="h6"
            sx={{
              fontWeight: 600,
              color: "#94a3b8",
              display: "inline-block",
              mx: 3,
            }}
          >
            {company}
          </Typography>
        ))}
      </motion.div>
    </Box>
  );
};

// SVG Illustration for Feature Cards — no external images needed
const FeatureIllustration = ({ type, color }: { type: string; color: string }) => {
  const illustrations: Record<string, React.ReactNode> = {
    ai: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        <circle cx="80" cy="50" r="28" fill={color + '25'} />
        <circle cx="80" cy="50" r="16" fill={color + '40'} />
        <circle cx="80" cy="50" r="7" fill={color} />
        {[0,60,120,180,240,300].map((deg,i) => (
          <g key={i} transform={`rotate(${deg} 80 50)`}>
            <circle cx="80" cy="22" r="4" fill={color} opacity="0.7" />
            <line x1="80" y1="34" x2="80" y2="43" stroke={color} strokeWidth="1.5" opacity="0.5" />
          </g>
        ))}
        <text x="80" y="85" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">AI MATCHING</text>
      </svg>
    ),
    notification: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        <rect x="45" y="20" width="70" height="50" rx="8" fill={color + '20'} stroke={color} strokeWidth="1.5" />
        <circle cx="120" cy="25" r="10" fill="#ef4444" />
        <text x="120" y="29" textAnchor="middle" fontSize="11" fill="white" fontWeight="700">3</text>
        <rect x="56" y="33" width="48" height="4" rx="2" fill={color} opacity="0.6" />
        <rect x="56" y="42" width="36" height="4" rx="2" fill={color} opacity="0.4" />
        <rect x="56" y="51" width="42" height="4" rx="2" fill={color} opacity="0.3" />
        <path d="M75 70 L85 80 L95 70" stroke={color} strokeWidth="2" fill="none" />
        <text x="80" y="89" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">REAL-TIME ALERTS</text>
      </svg>
    ),
    salary: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        {[{h:30,x:30},{h:45,x:55},{h:38,x:80},{h:58,x:105},{h:50,x:130}].map((b,i)=>(
          <rect key={i} x={b.x-10} y={65-b.h} width="18" height={b.h} rx="3" fill={color} opacity={0.4+i*0.1} />
        ))}
        <path d="M20 65 L140 65" stroke={color} strokeWidth="1.5" opacity="0.4" />
        <path d="M20 10 L20 65" stroke={color} strokeWidth="1.5" opacity="0.4" />
        <circle cx="130" cy="15" r="8" fill={color} />
        <text x="130" y="19" textAnchor="middle" fontSize="11" fill="white" fontWeight="700">↑</text>
        <text x="80" y="85" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">SALARY INSIGHTS</text>
      </svg>
    ),
    skills: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        {[{l:'React',w:80,y:20},{l:'Node.js',w:55,y:34},{l:'Python',w:70,y:48},{l:'AI/ML',w:40,y:62}].map((s,i)=>(
          <g key={i}>
            <rect x="25" y={s.y} width={s.w} height="10" rx="5" fill={color} opacity={0.25+i*0.1} />
            <rect x="25" y={s.y} width={s.w*0.7} height="10" rx="5" fill={color} opacity={0.5} />
            <text x="22" y={s.y+8} textAnchor="end" fontSize="8" fill={color} opacity="0.8">{s.l}</text>
          </g>
        ))}
        <circle cx="125" cy="42" r="20" fill="none" stroke={color} strokeWidth="2" opacity="0.3" />
        <circle cx="125" cy="42" r="20" fill="none" stroke={color} strokeWidth="4" strokeDasharray="75 50" opacity="0.7" />
        <text x="125" y="46" textAnchor="middle" fontSize="11" fill={color} fontWeight="700">72%</text>
        <text x="80" y="85" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">SKILL ANALYSIS</text>
      </svg>
    ),
    apply: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        <rect x="35" y="15" width="90" height="55" rx="6" fill={color + '20'} stroke={color} strokeWidth="1.5" />
        <rect x="45" y="28" width="50" height="5" rx="2.5" fill={color} opacity="0.6" />
        <rect x="45" y="38" width="36" height="5" rx="2.5" fill={color} opacity="0.4" />
        <rect x="45" y="48" width="44" height="5" rx="2.5" fill={color} opacity="0.3" />
        <rect x="95" y="55" width="24" height="12" rx="6" fill={color} />
        <text x="107" y="65" textAnchor="middle" fontSize="9" fill="white" fontWeight="700">APPLY</text>
        <circle cx="120" cy="28" r="10" fill="#10b981" opacity="0.9" />
        <path d="M115 28 L119 32 L125 24" stroke="white" strokeWidth="2" strokeLinecap="round" fill="none" />
        <text x="80" y="88" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">ONE-CLICK APPLY</text>
      </svg>
    ),
    career: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        <path d="M25 70 Q55 30 80 45 Q105 60 135 15" stroke={color} strokeWidth="2.5" fill="none" strokeLinecap="round" />
        <circle cx="25" cy="70" r="5" fill={color} opacity="0.6" />
        <circle cx="80" cy="45" r="5" fill={color} opacity="0.8" />
        <circle cx="135" cy="15" r="5" fill={color} />
        <text x="25" y="83" textAnchor="middle" fontSize="8" fill={color} opacity="0.7">Junior</text>
        <text x="80" y="58" textAnchor="middle" fontSize="8" fill={color} opacity="0.8">Mid</text>
        <text x="135" y="28" textAnchor="middle" fontSize="8" fill={color}>Senior</text>
        <text x="80" y="89" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">CAREER PATH</text>
      </svg>
    ),
  };
  return (
    <Box sx={{ width: '100%', height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      {illustrations[type] ?? illustrations['ai']}
    </Box>
  );
};

// Feature Card with SVG Illustration — no external images
const FeatureCard = ({
  icon,
  title,
  description,
  color,
  illustrationType,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  color: string;
  illustrationType: string;
  image?: string; // kept for backward compat but not used
}) => {
  return (
    <motion.div whileHover={{ y: -8 }} transition={{ duration: 0.3 }}>
      <Card sx={{ height: '100%', overflow: 'hidden', borderRadius: 3, border: `1px solid ${color}22` }}>
        <FeatureIllustration type={illustrationType} color={color} />
        <Box sx={{ p: 3, pt: 1 }}>
          <Box sx={{ mb: 1.5, color: color }}>{icon}</Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{title}</Typography>
          <Typography variant="body2" sx={{ color: '#64748b', lineHeight: 1.6 }}>{description}</Typography>
        </Box>
      </Card>
    </motion.div>
  );
};

// Animated AI Chat FAB
const AIChatFab = ({ onClick }: { onClick: () => void }) => {
  return (
    <Box
      sx={{
        position: "fixed",
        bottom: 28,
        right: 28,
        zIndex: 1000,
        cursor: "pointer",
      }}
      onClick={onClick}
      aria-label="Open AI chat"
      role="button"
    >
      {/* Outer slow orbit ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
        style={{
          position: "absolute",
          inset: -10,
          borderRadius: "50%",
          border: "2px dashed rgba(96,165,250,0.45)",
        }}
      />
      {/* Middle ping ring */}
      <motion.div
        animate={{ scale: [1, 1.55, 1], opacity: [0.5, 0, 0.5] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "absolute",
          inset: -6,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.35) 0%, transparent 70%)",
        }}
      />
      {/* Inner fast orbit dot */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
        style={{
          position: "absolute",
          inset: -5,
          borderRadius: "50%",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            top: "2px",
            left: "50%",
            transform: "translateX(-50%)",
            width: 8,
            height: 8,
            borderRadius: "50%",
            bgcolor: "#a78bfa",
            boxShadow: "0 0 6px 2px rgba(167,139,250,0.7)",
          }}
        />
      </motion.div>
      {/* Main FAB button */}
      <motion.div
        whileHover={{ scale: 1.12 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: "spring", stiffness: 300 }}
      >
        <Box
          sx={{
            width: 58,
            height: 58,
            borderRadius: "50%",
            background: "linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 4px 20px rgba(37,99,235,0.55), 0 0 0 3px rgba(37,99,235,0.15)",
            position: "relative",
          }}
        >
          <SmartToyIcon sx={{ color: "white", fontSize: 26 }} />
          {/* Unread dot */}
          <Box
            sx={{
              position: "absolute",
              top: 6,
              right: 6,
              width: 10,
              height: 10,
              borderRadius: "50%",
              bgcolor: "#22c55e",
              border: "2px solid white",
            }}
          />
        </Box>
      </motion.div>
    </Box>
  );
};

// Chat Popup Component
const ChatPopup = () => {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([
    {
      text: "Hi there! 👋 I'm your AI assistant. How can I help you today?",
      isBot: true,
      time: new Date().toLocaleTimeString(),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<null | HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!message.trim()) return;

    const userText = message;
    setMessages((prev) => [
      ...prev,
      { text: userText, isBot: false, time: new Date().toLocaleTimeString() },
    ]);
    setMessage("");
    setIsTyping(true);

    try {
      const history = messages
        .slice(-6)
        .map((m) => ({ role: m.isBot ? "assistant" : "user", content: m.text }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: userText, history }),
      });
      const data = await res.json();
      const reply = data.reply || "Sorry, I couldn't process that request.";
      setMessages((prev) => [
        ...prev,
        { text: reply, isBot: true, time: new Date().toLocaleTimeString() },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { text: "Something went wrong. Please try again.", isBot: true, time: new Date().toLocaleTimeString() },
      ]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      <AIChatFab onClick={() => setOpen(true)} />

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="sm"
        fullWidth
        sx={{
          "& .MuiDialog-paper": {
            height: "500px",
            borderRadius: 3,
            position: "fixed",
            bottom: 80,
            right: 24,
            m: 0,
            maxWidth: "380px",
            width: "380px",
          },
        }}
      >
        <DialogTitle
          sx={{
            bgcolor: "#2563eb",
            color: "white",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <SmartToyIcon />
            <Typography variant="h6">AI Assistant</Typography>
          </Box>
          <IconButton onClick={() => setOpen(false)} sx={{ color: "white" }}>
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent
          sx={{ p: 2, display: "flex", flexDirection: "column", gap: 2 }}
        >
          <Box sx={{ flex: 1, overflowY: "auto", maxHeight: "350px" }}>
            {messages.map((msg, idx) => (
              <Box
                key={idx}
                sx={{
                  display: "flex",
                  justifyContent: msg.isBot ? "flex-start" : "flex-end",
                  mb: 2,
                }}
              >
                <Paper
                  sx={{
                    p: 1.5,
                    maxWidth: "80%",
                    bgcolor: msg.isBot ? "#f5f5f5" : "#2563eb",
                    color: msg.isBot ? "#333" : "white",
                    borderRadius: 2,
                  }}
                >
                  <Typography variant="body2">{msg.text}</Typography>
                  <Typography
                    variant="caption"
                    sx={{ opacity: 0.7, display: "block", mt: 0.5 }}
                  >
                    {msg.time}
                  </Typography>
                </Paper>
              </Box>
            ))}
            {isTyping && (
              <Box
                sx={{ display: "flex", justifyContent: "flex-start", mb: 2 }}
              >
                <Paper sx={{ p: 1.5, bgcolor: "#f5f5f5", borderRadius: 2 }}>
                  <Typography variant="body2">AI is typing...</Typography>
                </Paper>
              </Box>
            )}
            <div ref={messagesEndRef} />
          </Box>
        </DialogContent>
        <DialogActions sx={{ p: 2, borderTop: "1px solid #e0e0e0" }}>
          <TextField
            fullWidth
            placeholder="Type your message..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && handleSendMessage()}
            size="small"
            variant="outlined"
          />
          <IconButton
            onClick={handleSendMessage}
            color="primary"
            disabled={!message.trim()}
          >
            <SendIcon />
          </IconButton>
        </DialogActions>
      </Dialog>
    </>
  );
};

// Platform Demo Illustration — replaces external video
const ScreenRecordDemo = () => {
  return (
    <Box sx={{ position: 'relative', borderRadius: 4, overflow: 'hidden', boxShadow: 8, bgcolor: '#0f172a', p: 0 }}>
      {/* Fake browser chrome */}
      <Box sx={{ bgcolor: '#1e293b', px: 2, py: 1.2, display: 'flex', alignItems: 'center', gap: 1 }}>
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#ef4444' }} />
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#fbbf24' }} />
        <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: '#10b981' }} />
        <Box sx={{ ml: 2, flex: 1, bgcolor: '#334155', borderRadius: 1, px: 1.5, py: 0.4 }}>
          <Typography variant="caption" sx={{ color: '#94a3b8' }}>ai-job-match.vercel.app/dashboard</Typography>
        </Box>
      </Box>
      {/* Platform UI mockup */}
      <Box sx={{ p: 2.5, bgcolor: '#0f172a' }}>
        {/* Header row */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Typography sx={{ color: '#60a5fa', fontWeight: 700, fontSize: 14 }}>🎯 AI Job Match</Typography>
          <Box sx={{ display: 'flex', gap: 1 }}>
            <Box sx={{ bgcolor: '#1e293b', borderRadius: 1, px: 1.5, py: 0.5 }}><Typography variant="caption" sx={{ color: '#94a3b8' }}>Jobs</Typography></Box>
            <Box sx={{ bgcolor: '#2563eb', borderRadius: 1, px: 1.5, py: 0.5 }}><Typography variant="caption" sx={{ color: 'white' }}>Dashboard</Typography></Box>
          </Box>
        </Box>
        {/* Stats row */}
        <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mb: 2 }}>
          {[['87%', 'Match Score', '#10b981'], ['4', 'Applications', '#3b82f6'], ['12', 'New Jobs', '#8b5cf6']].map(([val, label, color]) => (
            <Box key={label} sx={{ bgcolor: '#1e293b', borderRadius: 2, p: 1.5, textAlign: 'center' }}>
              <Typography sx={{ color, fontWeight: 700, fontSize: 18 }}>{val}</Typography>
              <Typography variant="caption" sx={{ color: '#64748b' }}>{label}</Typography>
            </Box>
          ))}
        </Box>
        {/* Job cards */}
        {[
          { title: 'Senior React Developer', company: 'TechCorp Ethiopia', match: '94%', tag: 'Full-time' },
          { title: 'Backend Node.js Engineer', company: 'Safaricom', match: '87%', tag: 'Remote' },
          { title: 'Full-Stack Next.js Dev', company: 'Awash Bank', match: '81%', tag: 'Full-time' },
        ].map((job, i) => (
          <Box key={i} sx={{ bgcolor: '#1e293b', borderRadius: 2, p: 1.5, mb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', border: i === 0 ? '1px solid #2563eb44' : 'none' }}>
            <Box>
              <Typography sx={{ color: '#e2e8f0', fontWeight: 600, fontSize: 12 }}>{job.title}</Typography>
              <Typography variant="caption" sx={{ color: '#64748b' }}>{job.company}</Typography>
            </Box>
            <Box sx={{ textAlign: 'right' }}>
              <Box sx={{ bgcolor: '#10b98122', borderRadius: 1, px: 1, py: 0.3, mb: 0.5 }}>
                <Typography variant="caption" sx={{ color: '#10b981', fontWeight: 700 }}>{job.match}</Typography>
              </Box>
              <Typography variant="caption" sx={{ color: '#475569' }}>{job.tag}</Typography>
            </Box>
          </Box>
        ))}
        {/* Bottom CTA */}
        <Box sx={{ mt: 1.5, bgcolor: '#2563eb', borderRadius: 2, p: 1, textAlign: 'center' }}>
          <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>✨ 8 more AI-matched jobs found</Typography>
        </Box>
      </Box>
      {/* Live badge */}
      <Box sx={{ position: 'absolute', top: 48, right: 12, bgcolor: 'rgba(16,185,129,0.9)', borderRadius: 2, px: 1.2, py: 0.4, display: 'flex', alignItems: 'center', gap: 0.5 }}>
        <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: 'white', animation: 'pulse 1.5s infinite' }} />
        <Typography variant="caption" sx={{ color: 'white', fontWeight: 600 }}>LIVE</Typography>
      </Box>
    </Box>
  );
};


export default function LandingPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState("");
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(
    null,
  );
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(
    null,
  );

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleMobileMenuOpen = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      setMobileMenuAnchor(event.currentTarget);
    },
    [],
  );

  const handleMobileMenuClose = useCallback(() => {
    setMobileMenuAnchor(null);
  }, []);

  const handleUserMenuOpen = useCallback(
    (event: React.MouseEvent<HTMLElement>) => {
      setUserMenuAnchor(event.currentTarget);
    },
    [],
  );

  const handleUserMenuClose = useCallback(() => {
    setUserMenuAnchor(null);
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    router.push("/");
    handleUserMenuClose();
  }, [logout, router, handleUserMenuClose]);

  const [jobsPopoverAnchor, setJobsPopoverAnchor] =
    useState<null | HTMLElement>(null);

  const handleJobsPopoverOpen = useCallback(
    (e: React.MouseEvent<HTMLElement>) => {
      setJobsPopoverAnchor(e.currentTarget);
    },
    [],
  );

  const handleJobsPopoverClose = useCallback(() => {
    setJobsPopoverAnchor(null);
  }, []);

  const handleFaqChange = useCallback(
    (panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
      setExpandedFaq(isExpanded ? panel : false);
    },
    [],
  );

  const [latestJobs, setLatestJobs] = useState<
    Array<{
      title: string;
      company: string;
      type: string;
      date: string;
      deadline: string;
      description: string;
      id: string;
    }>
  >([]);
  const [jobsLoading, setJobsLoading] = useState(true);

  useEffect(() => {
    const fetchLatestJobs = async () => {
      try {
        const res = await fetch("/api/jobs?limit=3");
        if (res.ok) {
          const data = await res.json();
          const jobs = (data.jobs || [])
            .slice(0, 3)
            .map((j: Record<string, unknown>) => ({
              id: String(j.id ?? ""),
              title: String(j.title ?? ""),
              company: String(
                j.company ?? j.companyName ?? j.employer_company ?? "Company",
              ),
              type: String(j.jobType ?? j.job_type ?? "Full-time"),
              date:
                j.createdAt || j.created_at
                  ? (() => {
                      const diff = Math.floor(
                        (Date.now() -
                          new Date(
                            String(j.createdAt ?? j.created_at),
                          ).getTime()) /
                          86400000,
                      );
                      return diff === 0
                        ? "Today"
                        : diff === 1
                          ? "1 day ago"
                          : `${diff} days ago`;
                    })()
                  : "Recently",
              deadline: j.applicationDeadline
                ? `Deadline: ${new Date(String(j.applicationDeadline)).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`
                : "Open until filled",
              description:
                String(j.description ?? "").slice(0, 100) +
                (String(j.description ?? "").length > 100 ? "…" : ""),
            }));
          setLatestJobs(jobs);
        }
      } catch {
        // silently fail
      } finally {
        setJobsLoading(false);
      }
    };
    fetchLatestJobs();
  }, []);

  const features = [
    {
      icon: <PsychologyIcon sx={{ fontSize: 40 }} />,
      title: "Smart AI Matching",
      description: "Our AI understands your skills, experience, and career goals to find the perfect match — powered by semantic embeddings.",
      color: "#2563eb",
      illustrationType: "ai",
    },
    {
      icon: <NotificationsActiveIcon sx={{ fontSize: 40 }} />,
      title: "Real-Time Alerts",
      description: "Get instant notifications when new jobs matching your profile are posted. Never miss an opportunity.",
      color: "#7c3aed",
      illustrationType: "notification",
    },
    {
      icon: <AttachMoneyIcon sx={{ fontSize: 40 }} />,
      title: "Salary Insights",
      description: "Know your worth with real-time salary data from Ethiopian and East African job market trends.",
      color: "#059669",
      illustrationType: "salary",
    },
    {
      icon: <CalculateIcon sx={{ fontSize: 40 }} />,
      title: "Skills Gap Analysis",
      description: "See exactly which skills you're missing for your dream job and get personalized learning recommendations.",
      color: "#ea580c",
      illustrationType: "skills",
    },
    {
      icon: <BoltIcon sx={{ fontSize: 40 }} />,
      title: "One-Click Apply",
      description: "Apply to multiple jobs instantly with your saved profile. Track every application in one place.",
      color: "#dc2626",
      illustrationType: "apply",
    },
    {
      icon: <TimelineIcon sx={{ fontSize: 40 }} />,
      title: "Career Path AI",
      description: "Visualize your career trajectory, see what roles are achievable next, and plan your growth.",
      color: "#8b5cf6",
      illustrationType: "career",
    },
  ];

  const pricingPlans = [
    {
      name: "Free",
      price: "$0",
      period: "forever",
      features: ["Basic matching", "5 applications/month", "Email support"],
      popular: false,
      buttonText: "Get Started",
      buttonVariant: "outlined" as const,
    },
    {
      name: "Pro",
      price: "$19",
      period: "/month",
      features: [
        "Advanced AI matching",
        "Unlimited applications",
        "Priority support",
        "Salary insights",
      ],
      popular: true,
      buttonText: "Start Free Trial",
      buttonVariant: "contained" as const,
    },
    {
      name: "Enterprise",
      price: "Custom",
      period: "",
      features: ["All Pro features", "Dedicated account manager", "API access"],
      popular: false,
      buttonText: "Contact Sales",
      buttonVariant: "outlined" as const,
    },
  ];

  const faqs = [
    {
      q: "How does AI matching work?",
      a: "Our AI analyzes your skills, experience, and career preferences using advanced machine learning algorithms.",
    },
    {
      q: "Is my data private and secure?",
      a: "Absolutely! We use enterprise-grade encryption and never share your personal information.",
    },
    {
      q: "What types of jobs are available?",
      a: "We have opportunities across tech, finance, healthcare, marketing, and more.",
    },
  ];

  const howItWorks = [
    {
      step: "01",
      title: "Create Your Profile",
      description:
        "Sign up and build your professional profile with skills and experience.",
      icon: <PeopleIcon sx={{ fontSize: 48 }} />,
    },
    {
      step: "02",
      title: "AI Analyzes Your Skills",
      description:
        "Our AI scans your profile and understands your unique strengths.",
      icon: <PsychologyIcon sx={{ fontSize: 48 }} />,
    },
    {
      step: "03",
      title: "Get Matched Instantly",
      description:
        "Receive personalized job recommendations that perfectly match your skills.",
      icon: <CheckCircleIcon sx={{ fontSize: 48 }} />,
    },
  ];

  const navLinks = [
    { label: "Features", href: "#features" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Pricing", href: "/pricing" },
    { label: "Blog", href: "/blog" },
    { label: "FAQ", href: "/faq" },
  ];

  return (
    <>
      {/* Navigation Bar */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: "rgba(255,255,255,0.98)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid rgba(0,0,0,0.05)",
        }}
      >
        <Container maxWidth="xl">
          <Toolbar sx={{ justifyContent: "space-between", py: 1 }}>
            <Box
              sx={{ display: "flex", alignItems: "center", cursor: "pointer" }}
              onClick={() => router.push("/")}
            >
              <WorkIcon sx={{ fontSize: 32, color: "#2563eb", mr: 1 }} />
              <Typography
                variant="h6"
                sx={{ fontWeight: 800, color: "#1e293b" }}
              >
                AI Job Match
              </Typography>
            </Box>

            <Box
              sx={{
                display: { xs: "none", md: "flex" },
                alignItems: "center",
                gap: 3,
              }}
            >
              {navLinks.map((link) => (
                <Button
                  key={link.label}
                  href={link.href}
                  sx={{ color: "#333", "&:hover": { color: "#2563eb" } }}
                >
                  {link.label}
                </Button>
              ))}
            </Box>

            <Box
              sx={{
                display: { xs: "none", md: "flex" },
                alignItems: "center",
                gap: 2,
              }}
            >
              {/* Live Jobs Bell */}
              <Popover
                open={Boolean(jobsPopoverAnchor)}
                anchorEl={jobsPopoverAnchor}
                onClose={handleJobsPopoverClose}
                anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
                transformOrigin={{ vertical: "top", horizontal: "right" }}
                slotProps={{
                  paper: {
                    sx: {
                      mt: 1,
                      width: 340,
                      borderRadius: 3,
                      boxShadow: "0 8px 32px rgba(0,0,0,0.15)",
                      overflow: "hidden",
                    },
                  },
                }}
              >
                <Box
                  sx={{
                    px: 2.5,
                    py: 2,
                    bgcolor: "#2563eb",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Box
                      sx={{
                        width: 7,
                        height: 7,
                        borderRadius: "50%",
                        bgcolor: "#22c55e",
                        animation: "pulse2 1.5s infinite",
                      }}
                    />
                    <Typography
                      variant="subtitle2"
                      sx={{ fontWeight: 700, color: "white" }}
                    >
                      Latest Openings
                    </Typography>
                  </Box>
                  <Chip
                    label="LIVE"
                    size="small"
                    sx={{
                      bgcolor: "rgba(255,255,255,0.2)",
                      color: "white",
                      fontSize: "0.6rem",
                      fontWeight: 700,
                      height: 18,
                    }}
                  />
                </Box>
                <Box
                  sx={{
                    p: 1.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 0.5,
                  }}
                >
                  {jobsLoading ? (
                    [1, 2, 3].map((i) => (
                      <Box
                        key={i}
                        sx={{
                          display: "flex",
                          gap: 1.5,
                          p: 1.5,
                          borderRadius: 2,
                          bgcolor: "#f8fafc",
                        }}
                      >
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 1.5,
                            bgcolor: "#e2e8f0",
                            flexShrink: 0,
                          }}
                        />
                        <Box sx={{ flex: 1 }}>
                          <Box
                            sx={{
                              height: 10,
                              bgcolor: "#e2e8f0",
                              borderRadius: 1,
                              mb: 1,
                              width: "60%",
                            }}
                          />
                          <Box
                            sx={{
                              height: 8,
                              bgcolor: "#f1f5f9",
                              borderRadius: 1,
                              width: "40%",
                            }}
                          />
                        </Box>
                      </Box>
                    ))
                  ) : latestJobs.length > 0 ? (
                    latestJobs.map((job, idx) => (
                      <Box
                        key={idx}
                        onClick={() => {
                          router.push("/jobs");
                          handleJobsPopoverClose();
                        }}
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          gap: 1.5,
                          p: 1.5,
                          borderRadius: 2,
                          cursor: "pointer",
                          transition: "all 0.15s",
                          "&:hover": { bgcolor: "#f0f7ff" },
                        }}
                      >
                        <Avatar
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: 1.5,
                            bgcolor: ["#dbeafe", "#ede9fe", "#dcfce7"][idx % 3],
                            color: ["#2563eb", "#7c3aed", "#16a34a"][idx % 3],
                            fontWeight: 700,
                            fontSize: "0.85rem",
                            flexShrink: 0,
                          }}
                        >
                          {job.company.charAt(0)}
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="body2"
                            sx={{
                              fontWeight: 600,
                              color: "#1e293b",
                              whiteSpace: "nowrap",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                            }}
                          >
                            {job.title}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "#64748b" }}
                          >
                            {job.company} · {job.date}
                          </Typography>
                        </Box>
                        <Chip
                          label={job.type}
                          size="small"
                          sx={{
                            fontSize: "0.6rem",
                            height: 18,
                            bgcolor: "#eff6ff",
                            color: "#2563eb",
                            fontWeight: 600,
                            flexShrink: 0,
                          }}
                        />
                      </Box>
                    ))
                  ) : (
                    <Box sx={{ p: 3, textAlign: "center" }}>
                      <Typography variant="body2" color="text.secondary">
                        No jobs yet — check back soon!
                      </Typography>
                    </Box>
                  )}
                </Box>
                <Divider />
                <Box
                  onClick={() => {
                    router.push("/jobs");
                    handleJobsPopoverClose();
                  }}
                  sx={{
                    px: 2.5,
                    py: 1.5,
                    display: "flex",
                    justifyContent: "center",
                    cursor: "pointer",
                    "&:hover": { bgcolor: "#f8fafc" },
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{ fontWeight: 600, color: "#2563eb" }}
                  >
                    Browse all open positions →
                  </Typography>
                </Box>
              </Popover>
              <IconButton
                onClick={handleJobsPopoverOpen}
                sx={{
                  color: "#2563eb",
                  border: "1px solid #e2e8f0",
                  borderRadius: 2,
                  px: 1.5,
                  gap: 0.5,
                  "&:hover": { bgcolor: "#eff6ff" },
                }}
              >
                <Badge
                  badgeContent={latestJobs.length > 0 ? latestJobs.length : null}
                  color="error"
                  max={9}
                >
                  <WorkIcon sx={{ fontSize: 20 }} />
                </Badge>
                <Typography
                  variant="caption"
                  sx={{
                    fontWeight: 600,
                    color: "#2563eb",
                    display: { xs: "none", lg: "block" },
                  }}
                >
                  Jobs
                </Typography>
              </IconButton>
              {user ? (
                <>
                  <Button
                    variant="outlined"
                    startIcon={<DashboardIcon />}
                    onClick={() => router.push("/dashboard")}
                    sx={{ borderColor: "#2563eb", color: "#2563eb" }}
                  >
                    Dashboard
                  </Button>
                  <IconButton onClick={handleUserMenuOpen} sx={{ p: 0 }}>
                    <Avatar sx={{ bgcolor: "#2563eb", width: 40, height: 40 }}>
                      {user.name?.charAt(0).toUpperCase()}
                    </Avatar>
                  </IconButton>
                  <Menu
                    anchorEl={userMenuAnchor}
                    open={Boolean(userMenuAnchor)}
                    onClose={handleUserMenuClose}
                  >
                    <MenuItem
                      onClick={() => {
                        router.push("/profile");
                        handleUserMenuClose();
                      }}
                    >
                      <PersonIcon sx={{ mr: 1 }} /> Profile
                    </MenuItem>
                    <MenuItem
                      onClick={() => {
                        router.push("/dashboard");
                        handleUserMenuClose();
                      }}
                    >
                      <DashboardIcon sx={{ mr: 1 }} /> Dashboard
                    </MenuItem>
                    <MenuItem onClick={handleLogout}>
                      <LogoutIcon sx={{ mr: 1 }} /> Logout
                    </MenuItem>
                  </Menu>
                </>
              ) : (
                <>
                  <Button
                    variant="text"
                    startIcon={<LoginIcon />}
                    onClick={() => router.push("/login")}
                    sx={{ color: "#2563eb" }}
                  >
                    Login
                  </Button>
                  <Button
                    variant="contained"
                    startIcon={<AppRegistrationIcon />}
                    onClick={() => router.push("/login")}
                    sx={{
                      bgcolor: "#2563eb",
                      "&:hover": { bgcolor: "#1d4ed8" },
                    }}
                  >
                    Sign Up
                  </Button>
                </>
              )}
            </Box>

            <IconButton
              onClick={handleMobileMenuOpen}
              sx={{ display: { xs: "flex", md: "none" } }}
            >
              <MenuIcon />
            </IconButton>

            <Menu
              anchorEl={mobileMenuAnchor}
              open={Boolean(mobileMenuAnchor)}
              onClose={handleMobileMenuClose}
            >
              {navLinks.map((link) => (
                <MenuItem
                  key={link.label}
                  onClick={() => {
                    window.location.href = link.href;
                    handleMobileMenuClose();
                  }}
                >
                  {link.label}
                </MenuItem>
              ))}
              {user
                ? [
                    <MenuItem
                      key="dashboard"
                      onClick={() => {
                        router.push("/dashboard");
                        handleMobileMenuClose();
                      }}
                    >
                      Dashboard
                    </MenuItem>,
                    <MenuItem
                      key="profile"
                      onClick={() => {
                        router.push("/profile");
                        handleMobileMenuClose();
                      }}
                    >
                      Profile
                    </MenuItem>,
                    <MenuItem key="logout" onClick={handleLogout}>
                      Logout
                    </MenuItem>,
                  ]
                : [
                    <MenuItem
                      key="login"
                      onClick={() => {
                        router.push("/login");
                        handleMobileMenuClose();
                      }}
                    >
                      Login
                    </MenuItem>,
                    <MenuItem
                      key="signup"
                      onClick={() => {
                        router.push("/login");
                        handleMobileMenuClose();
                      }}
                    >
                      Sign Up
                    </MenuItem>,
                  ]}
            </Menu>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Hero Section with Video Background (Like Upwork) */}
      <Box
        sx={{
          position: "relative",
          minHeight: "90vh",
          display: "flex",
          alignItems: "center",
          overflow: "hidden",
        }}
      >
        <HeroBackground />

        <Container maxWidth="xl" sx={{ position: "relative", zIndex: 2 }}>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <motion.div
                initial={{ opacity: 0, x: -50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.8 }}
              >
                <Chip
                  label="✦ AI-Powered Recruitment"
                  sx={{
                    bgcolor: "rgba(37,99,235,0.25)",
                    color: "#93c5fd",
                    mb: 3,
                    border: "1px solid rgba(147,197,253,0.3)",
                    fontWeight: 600,
                    letterSpacing: 0.5,
                  }}
                />
                <Typography
                  component="h1"
                  sx={{
                    fontSize: { xs: "2.6rem", md: "3.6rem", lg: "4.2rem" },
                    fontWeight: 900,
                    color: "white",
                    mb: 2.5,
                    lineHeight: 1.15,
                    letterSpacing: "-0.02em",
                    textShadow:
                      "0 2px 20px rgba(0,0,0,0.8), 0 1px 4px rgba(0,0,0,0.9)",
                  }}
                >
                  Find Work That{" "}
                  <Box
                    component="span"
                    sx={{
                      background: "linear-gradient(90deg, #60a5fa, #a78bfa)",
                      WebkitBackgroundClip: "text",
                      WebkitTextFillColor: "transparent",
                    }}
                  >
                    Actually Fits
                  </Box>
                </Typography>
                <Typography
                  sx={{
                    fontSize: "1.15rem",
                    color: "rgba(255,255,255,0.95)",
                    mb: 5,
                    lineHeight: 1.7,
                    maxWidth: 580,
                    textShadow: "0 1px 8px rgba(0,0,0,0.8)",
                  }}
                >
                  Our AI matches your skills and goals to the right
                  opportunities — not just keywords. Get personalized job
                  recommendations, track applications, and grow your career
                  faster.
                </Typography>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2}>
                  <motion.div
                    whileHover={{ scale: 1.04 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Button
                      variant="contained"
                      size="large"
                      onClick={() => router.push("/register")}
                      sx={{
                        bgcolor: "#2563eb",
                        color: "white",
                        px: 5,
                        py: 1.6,
                        borderRadius: 2,
                        fontWeight: 700,
                        fontSize: "1rem",
                        boxShadow: "0 4px 20px rgba(37,99,235,0.5)",
                        "&:hover": { bgcolor: "#1d4ed8" },
                      }}
                    >
                      Get Started Free
                    </Button>
                  </motion.div>
                  <motion.div
                    whileHover={{ scale: 1.04 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Button
                      variant="outlined"
                      size="large"
                      onClick={() => router.push("/jobs")}
                      sx={{
                        borderColor: "rgba(255,255,255,0.35)",
                        color: "white",
                        px: 5,
                        py: 1.6,
                        borderRadius: 2,
                        fontWeight: 600,
                        "&:hover": {
                          borderColor: "white",
                          bgcolor: "rgba(255,255,255,0.08)",
                        },
                      }}
                    >
                      Browse Jobs
                    </Button>
                  </motion.div>
                </Stack>
                <Box
                  sx={{
                    mt: 5,
                    display: "flex",
                    alignItems: "center",
                    gap: 3,
                    flexWrap: "wrap",
                  }}
                >
                  {[
                    { label: "No credit card required", icon: "✓" },
                    { label: "Free for job seekers", icon: "✓" },
                    { label: "AI-matched results", icon: "✓" },
                  ].map((item) => (
                    <Box
                      key={item.label}
                      sx={{ display: "flex", alignItems: "center", gap: 0.75 }}
                    >
                      <Typography
                        sx={{
                          color: "#4ade80",
                          fontWeight: 700,
                          fontSize: "0.9rem",
                        }}
                      >
                        {item.icon}
                      </Typography>
                      <Typography
                        sx={{
                          color: "rgba(255,255,255,0.6)",
                          fontSize: "0.85rem",
                        }}
                      >
                        {item.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>

                {/* Stats row — moved from standalone section into hero */}
                <Box
                  sx={{
                    mt: 5,
                    pt: 4,
                    borderTop: "1px solid rgba(255,255,255,0.1)",
                    display: "grid",
                    gridTemplateColumns: "repeat(4, 1fr)",
                    gap: 2,
                  }}
                >
                  {[
                    { number: 500, suffix: "K+", label: "Active Users" },
                    { number: 95, suffix: "%", label: "Match Accuracy" },
                    { number: 10, suffix: "K+", label: "Partner Companies" },
                    { number: 3, suffix: "×", label: "Faster Hiring" },
                  ].map((stat) => (
                    <Box key={stat.label} sx={{ textAlign: "center" }}>
                      <Typography
                        sx={{
                          fontWeight: 900,
                          fontSize: { xs: "1.6rem", md: "2rem" },
                          background: "linear-gradient(90deg, #60a5fa, #a78bfa)",
                          WebkitBackgroundClip: "text",
                          WebkitTextFillColor: "transparent",
                          letterSpacing: "-0.02em",
                          lineHeight: 1.1,
                        }}
                      >
                        <CountUp
                          end={stat.number}
                          duration={2.5}
                          suffix={stat.suffix}
                          enableScrollSpy
                          scrollSpyOnce
                        />
                      </Typography>
                      <Typography
                        sx={{
                          color: "rgba(255,255,255,0.5)",
                          fontSize: "0.75rem",
                          fontWeight: 500,
                          mt: 0.3,
                        }}
                      >
                        {stat.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </motion.div>
            </Grid>

            <Grid
              size={{ xs: 12, lg: 5 }}
              sx={{ display: { xs: "none", lg: "flex" }, alignItems: "center", justifyContent: "center" }}
            >
              <motion.div
                initial={{ opacity: 0, x: 50 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.9, delay: 0.4 }}
                style={{ width: "100%", maxWidth: 380 }}
              >
                {/* AI Match Score highlight card */}
                <motion.div
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
                >
                  <Box
                    sx={{
                      bgcolor: "rgba(255,255,255,0.07)",
                      backdropFilter: "blur(16px)",
                      border: "1px solid rgba(255,255,255,0.13)",
                      borderRadius: 3,
                      p: 3,
                      mb: 2,
                    }}
                  >
                    <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                      <Typography sx={{ color: "rgba(255,255,255,0.7)", fontSize: 13, fontWeight: 600 }}>
                        🎯 Top AI Match
                      </Typography>
                      <Chip label="94% match" size="small" sx={{ bgcolor: "rgba(16,185,129,0.2)", color: "#4ade80", fontWeight: 700, border: "1px solid rgba(74,222,128,0.3)" }} />
                    </Box>
                    <Typography sx={{ color: "white", fontWeight: 700, fontSize: 16, mb: 0.5 }}>
                      Senior React Developer
                    </Typography>
                    <Typography sx={{ color: "rgba(255,255,255,0.55)", fontSize: 13, mb: 2 }}>
                      Ethiopian Airlines · Addis Ababa · Full-time
                    </Typography>
                    <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap" }}>
                      {["React", "TypeScript", "Node.js"].map(s => (
                        <Chip key={s} label={s} size="small" sx={{ bgcolor: "rgba(37,99,235,0.25)", color: "#93c5fd", fontSize: 11, border: "1px solid rgba(147,197,253,0.2)" }} />
                      ))}
                    </Box>
                  </Box>
                </motion.div>

                {/* Live stats row */}
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
                >
                  <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 1.5, mb: 2 }}>
                    {[
                      { val: "94%", label: "Match score", color: "#4ade80" },
                      { val: "2.4k", label: "Jobs today", color: "#60a5fa" },
                      { val: "3×", label: "Faster hired", color: "#a78bfa" },
                    ].map(({ val, label, color }) => (
                      <Box key={label} sx={{ bgcolor: "rgba(255,255,255,0.06)", backdropFilter: "blur(10px)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 2, p: 1.5, textAlign: "center" }}>
                        <Typography sx={{ color, fontWeight: 800, fontSize: 20 }}>{val}</Typography>
                        <Typography sx={{ color: "rgba(255,255,255,0.5)", fontSize: 11 }}>{label}</Typography>
                      </Box>
                    ))}
                  </Box>
                </motion.div>

                {/* Activity feed card */}
                <motion.div
                  animate={{ y: [0, -7, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut", delay: 1.5 }}
                >
                  <Box
                    sx={{
                      bgcolor: "rgba(255,255,255,0.06)",
                      backdropFilter: "blur(16px)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 3,
                      p: 2,
                    }}
                  >
                    <Typography sx={{ color: "rgba(255,255,255,0.5)", fontSize: 11, fontWeight: 600, mb: 1.5, textTransform: "uppercase", letterSpacing: 1 }}>
                      Live activity
                    </Typography>
                    {[
                      { icon: "✅", text: "Aisha matched Backend Engineer at Safaricom", time: "2m ago" },
                      { icon: "📨", text: "New application viewed by Dashen Bank", time: "5m ago" },
                      { icon: "🚀", text: "Yonas got interview at iCog Labs", time: "12m ago" },
                    ].map((item, i) => (
                      <Box key={i} sx={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", mb: i < 2 ? 1.2 : 0 }}>
                        <Typography sx={{ color: "rgba(255,255,255,0.7)", fontSize: 12, flex: 1 }}>
                          {item.icon} {item.text}
                        </Typography>
                        <Typography sx={{ color: "rgba(255,255,255,0.3)", fontSize: 11, ml: 1, flexShrink: 0 }}>
                          {item.time}
                        </Typography>
                      </Box>
                    ))}
                  </Box>
                </motion.div>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Scrolling Trusted Companies */}
      <ScrollingCompanies />

      {/* How It Works */}
      <SectionWrapper>
        <Container sx={{ py: 8 }} id="how-it-works">
          <Typography
            variant="h3"
            align="center"
            sx={{ fontWeight: 800, mb: 2 }}
          >
            How It Works
          </Typography>
          <Typography
            variant="h6"
            align="center"
            sx={{ color: "#64748b", mb: 6 }}
          >
            Watch our platform demo to see how easy it is
          </Typography>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, md: 6 }}>
              <ScreenRecordDemo />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Grid container spacing={3}>
                {howItWorks.map((step, index) => (
                  <Grid size={{ xs: 12 }} key={index}>
                    <Card
                      sx={{
                        p: 2,
                        display: "flex",
                        alignItems: "center",
                        gap: 2,
                      }}
                    >
                      <Box
                        sx={{
                          width: 50,
                          height: 50,
                          borderRadius: "50%",
                          bgcolor: "#e0e7ff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "#2563eb",
                        }}
                      >
                        {step.icon}
                      </Box>
                      <Box>
                        <Typography
                          variant="caption"
                          sx={{ color: "#2563eb", fontWeight: 600 }}
                        >
                          {step.step}
                        </Typography>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>
                          {step.title}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {step.description}
                        </Typography>
                      </Box>
                    </Card>
                  </Grid>
                ))}
              </Grid>
            </Grid>
          </Grid>
        </Container>
      </SectionWrapper>

      {/* Features with Images */}
      <SectionWrapper>
        <Box sx={{ bgcolor: "#f8fafc", py: 8 }} id="features">
          <Container>
            <Typography
              variant="h3"
              align="center"
              sx={{ fontWeight: 800, mb: 2 }}
            >
              Powerful Features
            </Typography>
            <Typography
              variant="h6"
              align="center"
              sx={{ color: "#64748b", mb: 6 }}
            >
              Everything you need to advance your career
            </Typography>
            <Grid container spacing={4}>
              {features.map((feature, index) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                  <FeatureCard {...feature} />
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* Pricing */}
      <SectionWrapper>
        <Container sx={{ py: 8 }} id="pricing">
          <Typography
            variant="h3"
            align="center"
            sx={{ fontWeight: 800, mb: 2 }}
          >
            Simple Pricing
          </Typography>
          <Typography
            variant="h6"
            align="center"
            sx={{ color: "#64748b", mb: 6 }}
          >
            Choose the plan that works for you
          </Typography>
          <Grid container spacing={4} sx={{ justifyContent: "center" }}>
            {pricingPlans.map((plan, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={index}>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card
                    sx={{
                      p: 4,
                      textAlign: "center",
                      height: "100%",
                      position: "relative",
                      border: plan.popular ? "2px solid #2563eb" : "none",
                    }}
                  >
                    {plan.popular && (
                      <Chip
                        label="Most Popular"
                        color="primary"
                        sx={{
                          position: "absolute",
                          top: -12,
                          left: "50%",
                          transform: "translateX(-50%)",
                          bgcolor: "#2563eb",
                        }}
                      />
                    )}
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>
                      {plan.name}
                    </Typography>
                    <Typography variant="h2" sx={{ fontWeight: 800, mb: 1 }}>
                      {plan.price}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{ color: "#64748b", mb: 3 }}
                    >
                      {plan.period}
                    </Typography>
                    <Box component="ul" sx={{ p: 0, listStyle: "none", mb: 3 }}>
                      {plan.features.map((feature, i) => (
                        <Box
                          key={i}
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            gap: 1,
                            mb: 1,
                          }}
                        >
                          <CheckCircleIcon
                            sx={{ fontSize: 16, color: "#22c55e" }}
                          />
                          <Typography variant="body2">{feature}</Typography>
                        </Box>
                      ))}
                    </Box>
                    <Button
                      variant={plan.buttonVariant}
                      fullWidth
                      onClick={() => router.push("/login")}
                      sx={plan.popular ? { bgcolor: "#2563eb" } : {}}
                    >
                      {plan.buttonText}
                    </Button>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </SectionWrapper>

      {/* Career Path Intelligence Section */}
      <SectionWrapper>
        <Box sx={{ bgcolor: "#f8fafc", py: 8 }}>
          <Container>
            <Typography
              variant="h3"
              align="center"
              sx={{ fontWeight: 800, mb: 2, color: "#1a1a2e" }}
            >
              Career Path Intelligence
            </Typography>
            <Typography
              variant="body1"
              align="center"
              sx={{ color: "#6c757d", mb: 6 }}
            >
              Visual roadmap showing where you are → where you can go
            </Typography>
            <Grid container spacing={3} sx={{ justifyContent: "center" }}>
              <Grid size={{ xs: 12, md: 10 }}>
                <Card sx={{ p: 4, bgcolor: "white", borderRadius: 4 }}>
                  <Box
                    sx={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: 2,
                    }}
                  >
                    <Box sx={{ textAlign: "center", flex: 1 }}>
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          borderRadius: "50%",
                          bgcolor: "#e0e7ff",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          mx: "auto",
                          mb: 1,
                        }}
                      >
                        <PeopleIcon sx={{ color: "#2563eb" }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Junior Dev
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        You are here
                      </Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: "center" }}>
                      <TrendingUpIcon sx={{ color: "#2563eb", fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: "center", flex: 1 }}>
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          borderRadius: "50%",
                          bgcolor: "#d4edda",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          mx: "auto",
                          mb: 1,
                        }}
                      >
                        <WorkIcon sx={{ color: "#22c55e" }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Mid-Level Dev
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        2-3 years
                      </Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: "center" }}>
                      <TrendingUpIcon sx={{ color: "#2563eb", fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: "center", flex: 1 }}>
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          borderRadius: "50%",
                          bgcolor: "#d4edda",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          mx: "auto",
                          mb: 1,
                        }}
                      >
                        <EmojiEventsIcon sx={{ color: "#22c55e" }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Senior Dev
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        3-5 years
                      </Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: "center" }}>
                      <TrendingUpIcon sx={{ color: "#2563eb", fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: "center", flex: 1 }}>
                      <Box
                        sx={{
                          width: 60,
                          height: 60,
                          borderRadius: "50%",
                          bgcolor: "#fef3c7",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          mx: "auto",
                          mb: 1,
                        }}
                      >
                        <StarIcon sx={{ color: "#f59e0b" }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>
                        Lead/Architect
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        5+ years
                      </Typography>
                    </Box>
                  </Box>
                </Card>
              </Grid>
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* FAQ Section */}
      <SectionWrapper>
        <Box sx={{ bgcolor: "#f8fafc", py: 8 }} id="faq">
          <Container>
            <Typography
              variant="h3"
              align="center"
              sx={{ fontWeight: 800, mb: 6, color: "#1a1a2e" }}
            >
              Frequently Asked Questions
            </Typography>
            <Grid container spacing={3} sx={{ justifyContent: "center" }}>
              <Grid size={{ xs: 12, md: 8 }}>
                {faqs.map((faq, index) => (
                  <Accordion
                    key={index}
                    expanded={expandedFaq === `panel${index}`}
                    onChange={handleFaqChange(`panel${index}`)}
                    sx={{ mb: 2, "&:before": { display: "none" } }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>
                        {faq.q}
                      </Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography variant="body2" sx={{ color: "#64748b" }}>
                        {faq.a}
                      </Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Grid>
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* Final CTA */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
          color: "white",
          py: 10,
          textAlign: "center",
        }}
      >
        <Container>
          <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>
            Ready to Find Your Dream Job?
          </Typography>
          <Typography variant="h6" sx={{ mb: 4, opacity: 0.9 }}>
            Join thousands of job seekers who found their perfect match
          </Typography>
          <Box
            sx={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 3,
            }}
          >
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                gap: 2,
              }}
            >
              <TextField
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                sx={{
                  bgcolor: "white",
                  borderRadius: 2,
                  width: { xs: "100%", sm: 300 },
                }}
              />
              <Button
                variant="contained"
                size="large"
                onClick={() => router.push("/login")}
                sx={{ bgcolor: "#fbbf24", color: "#1e293b", px: 4 }}
              >
                Get Started Free
              </Button>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, opacity: 0.7 }}>
                Available Now
              </Typography>
              <Box sx={{ display: "flex", gap: 2, justifyContent: "center" }}>
                <Button
                  variant="outlined"
                  startIcon={<GoogleIcon />}
                  sx={{ borderColor: "#fbbf24", color: "#fbbf24" }}
                >
                  Google Play
                </Button>
                <Button
                  variant="outlined"
                  startIcon={<AppleIcon />}
                  sx={{ borderColor: "#fbbf24", color: "#fbbf24" }}
                >
                  App Store
                </Button>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: "#0f172a", color: "white", py: 6 }}>
        <Container>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: "flex", alignItems: "center", mb: 2 }}>
                <WorkIcon sx={{ fontSize: 28, color: "#2563eb", mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>
                  AI Job Match
                </Typography>
              </Box>
              <Typography variant="body2" sx={{ color: "#94a3b8", mb: 2 }}>
                The intelligent way to find your perfect career match.
              </Typography>
              <Box sx={{ display: "flex", gap: 2 }}>
                <IconButton href="#" sx={{ color: "#94a3b8" }}>
                  <LinkedInIcon />
                </IconButton>
                <IconButton href="#" sx={{ color: "#94a3b8" }}>
                  <TwitterIcon />
                </IconButton>
                <IconButton href="#" sx={{ color: "#94a3b8" }}>
                  <FacebookIcon />
                </IconButton>
                <IconButton href="#" sx={{ color: "#94a3b8" }}>
                  <InstagramIcon />
                </IconButton>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                For Job Seekers
              </Typography>
              <Box component="ul" sx={{ listStyle: "none", p: 0 }}>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/jobs")}>
                    Browse Jobs
                  </Typography>
                </li>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/blog")}>
                    Career Advice
                  </Typography>
                </li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                For Employers
              </Typography>
              <Box component="ul" sx={{ listStyle: "none", p: 0 }}>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/jobs/create")}>
                    Post a Job
                  </Typography>
                </li>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/pricing")}>
                    Pricing
                  </Typography>
                </li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                Resources
              </Typography>
              <Box component="ul" sx={{ listStyle: "none", p: 0 }}>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/blog")}>
                    Blog
                  </Typography>
                </li>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/faq")}>
                    Help Center / FAQ
                  </Typography>
                </li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>
                Company
              </Typography>
              <Box component="ul" sx={{ listStyle: "none", p: 0 }}>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/about")}>
                    About
                  </Typography>
                </li>
                <li>
                  <Typography variant="body2" sx={{ color: "#94a3b8", mb: 1, cursor: "pointer" }}
                    onClick={() => router.push("/contact")}>
                    Contact
                  </Typography>
                </li>
              </Box>
            </Grid>
          </Grid>
          <Box
            sx={{
              borderTop: "1px solid #334155",
              mt: 4,
              pt: 4,
              textAlign: "center",
            }}
          >
            <Typography variant="body2" sx={{ color: "#94a3b8" }}>
              © 2024 AI Job Match. All rights reserved.
            </Typography>
          </Box>
        </Container>
      </Box>

      {/* Chat Popup */}
      <ChatPopup />
    </>
  );
}
