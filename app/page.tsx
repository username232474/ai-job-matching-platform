'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import {
  Container,
  Box,
  Typography,
  Button,
  Grid,
  Card,
  CardContent,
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
  CircularProgress,
  Fab,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CardMedia,
} from '@mui/material';
import { motion, useAnimation, useInView } from 'framer-motion';
import CountUp from 'react-countup';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import MenuIcon from '@mui/icons-material/Menu';
import WorkIcon from '@mui/icons-material/Work';
import PsychologyIcon from '@mui/icons-material/Psychology';
import PeopleIcon from '@mui/icons-material/People';
import StarIcon from '@mui/icons-material/Star';
import SearchIcon from '@mui/icons-material/Search';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CalculateIcon from '@mui/icons-material/Calculate';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive';
import AttachMoneyIcon from '@mui/icons-material/AttachMoney';
import TimelineIcon from '@mui/icons-material/Timeline';
import BoltIcon from '@mui/icons-material/Bolt';
import LinkedInIcon from '@mui/icons-material/LinkedIn';
import TwitterIcon from '@mui/icons-material/Twitter';
import FacebookIcon from '@mui/icons-material/Facebook';
import InstagramIcon from '@mui/icons-material/Instagram';
import DashboardIcon from '@mui/icons-material/Dashboard';
import PersonIcon from '@mui/icons-material/Person';
import LogoutIcon from '@mui/icons-material/Logout';
import LoginIcon from '@mui/icons-material/Login';
import AppRegistrationIcon from '@mui/icons-material/AppRegistration';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import VerifiedIcon from '@mui/icons-material/Verified';
import ChatIcon from '@mui/icons-material/Chat';
import CloseIcon from '@mui/icons-material/Close';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PlayCircleIcon from '@mui/icons-material/PlayCircle';
import PauseIcon from '@mui/icons-material/Pause';
import GoogleIcon from '@mui/icons-material/Google';
import AppleIcon from '@mui/icons-material/Apple';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import SecurityIcon from '@mui/icons-material/Security';
import AutoAwesomeIcon from '@mui/icons-material/AutoAwesome';
import FlagIcon from '@mui/icons-material/Flag';
import SwapHorizIcon from '@mui/icons-material/SwapHoriz';
import DescriptionIcon from '@mui/icons-material/Description';

// Animated Counter Component
const AnimatedCounter = ({ end, duration = 2.5, suffix = '' }: { end: number; duration?: number; suffix?: string }) => {
  return (
    <Typography variant="h2" sx={{ fontWeight: 800, color: '#2563eb' }}>
      <CountUp end={end} duration={duration} suffix={suffix} enableScrollSpy scrollSpyOnce />
    </Typography>
  );
};

// Section Animation Component
const SectionWrapper = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => {
  const controls = useAnimation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, amount: 0.1 });

  useEffect(() => {
    if (inView) {
      controls.start('visible');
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

// Animated Background with Slow Zoom Effect
const AnimatedBackground = () => {
  return (
    <motion.div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        overflow: 'hidden',
      }}
    >
      <motion.div
        style={{
          position: 'absolute',
          top: '-10%',
          left: '-10%',
          right: '-10%',
          bottom: '-10%',
          backgroundImage: 'url(https://images.unsplash.com/photo-1522071820081-009f0129c71c?w=1920&h=1080&fit=crop)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
        animate={{
          scale: [1, 1.05, 1],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: 'linear',
        }}
      />
      <motion.div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'linear-gradient(135deg, rgba(0,0,0,0.5) 0%, rgba(0,0,0,0.6) 100%)',
        }}
      />
    </motion.div>
  );
};

// Scrolling Companies Carousel
const ScrollingCompanies = () => {
  const companies = [
    'Google', 'Microsoft', 'Amazon', 'Meta', 'Apple', 'Netflix', 'Adobe', 'Salesforce',
    'Google', 'Microsoft', 'Amazon', 'Meta', 'Apple', 'Netflix', 'Adobe', 'Salesforce'
  ];

  return (
    <Box sx={{ overflow: 'hidden', py: 4, bgcolor: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
      <motion.div
        animate={{ x: [0, -1920] }}
        transition={{ duration: 30, repeat: Infinity, ease: 'linear' }}
        style={{ display: 'flex', gap: '48px', whiteSpace: 'nowrap' }}
      >
        {companies.map((company, index) => (
          <Typography
            key={index}
            variant="h6"
            sx={{ fontWeight: 600, color: '#94a3b8', display: 'inline-block', mx: 3 }}
          >
            {company}
          </Typography>
        ))}
      </motion.div>
    </Box>
  );
};

// Auto-Playing Video Demo Component
const VideoDemo = () => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(error => {
        console.log('Auto-play prevented:', error);
      });
    }
  }, []);

  return (
    <Card sx={{ overflow: 'hidden', borderRadius: 4, boxShadow: 8 }}>
      <video
        ref={videoRef}
        width="100%"
        height="auto"
        autoPlay
        loop
        muted
        playsInline
        style={{ display: 'block' }}
        poster="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=450&fit=crop"
      >
        <source src="https://assets.mixkit.co/videos/preview/mixkit-typing-on-laptop-keyboard-close-up-41580-large.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
    </Card>
  );
};

// Match Score Card Component
const MatchScoreCard = ({ score, title, company }: { score: number; title: string; company: string }) => {
  const getScoreColor = () => {
    if (score >= 80) return '#22c55e';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
  };

  return (
    <Card sx={{ p: 2, textAlign: 'center', '&:hover': { transform: 'translateY(-4px)', boxShadow: 6 }, transition: 'all 0.3s' }}>
      <Box sx={{ position: 'relative', display: 'inline-flex', mb: 1 }}>
        <CircularProgress
          variant="determinate"
          value={score}
          size={80}
          thickness={5}
          sx={{ color: getScoreColor() }}
        />
        <Box
          sx={{
            top: 0,
            left: 0,
            bottom: 0,
            right: 0,
            position: 'absolute',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Typography variant="h6" sx={{ fontWeight: 'bold' }}>{score}%</Typography>
        </Box>
      </Box>
      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{title}</Typography>
      <Typography variant="caption" color="text.secondary">{company}</Typography>
    </Card>
  );
};

// Feature Card with Image
const FeatureCard = ({ icon, title, description, color, image }: { icon: React.ReactNode; title: string; description: string; color: string; image: string }) => {
  return (
    <motion.div whileHover={{ y: -8 }} transition={{ duration: 0.3 }}>
      <Card sx={{ height: '100%', overflow: 'hidden', borderRadius: 3 }}>
        <CardMedia
          component="img"
          height="160"
          image={image}
          alt={title}
          sx={{ objectFit: 'cover' }}
        />
        <Box sx={{ p: 3 }}>
          <Box sx={{ mb: 2, color: color }}>{icon}</Box>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>{title}</Typography>
          <Typography variant="body2" sx={{ color: '#64748b' }}>{description}</Typography>
        </Box>
      </Card>
    </motion.div>
  );
};

// Job Card Component (like EthioJobs)
const JobCard = ({ title, company, type, date, deadline, description }: any) => {
  return (
    <Card sx={{ mb: 2, '&:hover': { transform: 'translateY(-2px)', boxShadow: 6 }, transition: 'all 0.3s' }}>
      <CardContent>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 1 }}>
          <Box>
            <Typography variant="caption" sx={{ color: '#2563eb', fontWeight: 600 }}>{type}</Typography>
            <Typography variant="h6" sx={{ fontWeight: 700 }}>{title}</Typography>
            <Typography variant="body2" color="text.secondary">{company}</Typography>
          </Box>
          <Typography variant="caption" color="text.secondary">{date}</Typography>
        </Box>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{description}</Typography>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Chip label={deadline} size="small" variant="outlined" />
          <Box>
            <Button size="small">Edit</Button>
            <Button size="small" sx={{ color: '#2563eb' }}>See More</Button>
          </Box>
        </Box>
      </CardContent>
    </Card>
  );
};

// Chat Popup Component - Fixed without PaperProps
const ChatPopup = () => {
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
};

// Screen Recording Demo Component
const ScreenRecordDemo = () => {
  return (
    <Box sx={{ position: 'relative', borderRadius: 4, overflow: 'hidden', boxShadow: 8 }}>
      <video
        autoPlay
        loop
        muted
        playsInline
        style={{ width: '100%', height: 'auto', display: 'block' }}
        poster="https://images.unsplash.com/photo-1557804506-669a67965ba0?w=800&h=450&fit=crop"
      >
        <source src="https://assets.mixkit.co/videos/preview/mixkit-software-engineer-working-on-code-in-the-office-32732-large.mp4" type="video/mp4" />
        Your browser does not support the video tag.
      </video>
      <Box
        sx={{
          position: 'absolute',
          bottom: 16,
          right: 16,
          bgcolor: 'rgba(0,0,0,0.7)',
          borderRadius: 2,
          px: 1.5,
          py: 0.5,
        }}
      >
        <Typography variant="caption" sx={{ color: 'white', display: 'flex', alignItems: 'center', gap: 0.5 }}>
          <PlayCircleIcon sx={{ fontSize: 14 }} /> Platform Demo
        </Typography>
      </Box>
    </Box>
  );
};

export default function LandingPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [email, setEmail] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);

  // Mark as mounted to avoid SSR mismatch
  useEffect(() => { setMounted(true); }, []);
  // Redirect authenticated users to dashboard
  useEffect(() => {
    if (mounted && user) {
      router.replace('/dashboard');
    }
  }, [mounted, user, router]);

  const handleMobileMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(event.currentTarget);
  }, []);

  const handleMobileMenuClose = useCallback(() => {
    setMobileMenuAnchor(null);
  }, []);

  const handleUserMenuOpen = useCallback((event: React.MouseEvent<HTMLElement>) => {
    setUserMenuAnchor(event.currentTarget);
  }, []);

  const handleUserMenuClose = useCallback(() => {
    setUserMenuAnchor(null);
  }, []);

  const handleLogout = useCallback(async () => {
    await logout();
    router.push('/');
    handleUserMenuClose();
  }, [logout, router, handleUserMenuClose]);

  const handleFaqChange = useCallback((panel: string) => (_event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  }, []);

  const sampleJobs = [
    { title: 'Junior Accountant', company: 'ETHIOJOBS', type: 'Accounting and Finance', date: '4 days ago', deadline: 'Deadline: May 5th 2024', description: 'Compify with all financial regulations and standards.' },
    { title: 'Admin Assistant', company: 'ETHIOJOBS', type: 'Administration', date: '2 days ago', deadline: 'Deadline: May 10th 2024', description: 'Provide administrative support to the team.' },
  ];

  const features = [
    { 
      icon: <PsychologyIcon sx={{ fontSize: 40 }} />, 
      title: 'Smart AI Matching', 
      description: 'Our AI understands your skills, experience, and career goals to find the perfect match.',
      color: '#2563eb',
      image: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400&h=160&fit=crop'
    },
    { 
      icon: <NotificationsActiveIcon sx={{ fontSize: 40 }} />, 
      title: 'Real-Time Alerts', 
      description: 'Get instant notifications when new jobs matching your profile are posted.',
      color: '#7c3aed',
      image: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?w=400&h=160&fit=crop'
    },
    { 
      icon: <AttachMoneyIcon sx={{ fontSize: 40 }} />, 
      title: 'Salary Insights', 
      description: 'Know your worth with real-time salary data and negotiation tips.',
      color: '#059669',
      image: 'https://images.unsplash.com/photo-1579621970588-a35d0e7ab9b6?w=400&h=160&fit=crop'
    },
    { 
      icon: <CalculateIcon sx={{ fontSize: 40 }} />, 
      title: 'Skills Gap Analysis', 
      description: 'Identify missing skills and get personalized learning recommendations.',
      color: '#ea580c',
      image: 'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?w=400&h=160&fit=crop'
    },
    { 
      icon: <BoltIcon sx={{ fontSize: 40 }} />, 
      title: 'One-Click Apply', 
      description: 'Apply to multiple jobs instantly with your saved profile.',
      color: '#dc2626',
      image: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=400&h=160&fit=crop'
    },
    { 
      icon: <TimelineIcon sx={{ fontSize: 40 }} />, 
      title: 'Career Path AI', 
      description: 'Visualize your career trajectory and see potential growth opportunities.',
      color: '#8b5cf6',
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?w=400&h=160&fit=crop'
    },
  ];

  const sampleMatches = [
    { score: 92, title: 'Senior React Developer', company: 'Google' },
    { score: 78, title: 'Frontend Engineer', company: 'Microsoft' },
    { score: 65, title: 'Full Stack Developer', company: 'Amazon' },
    { score: 88, title: 'UI/UX Designer', company: 'Apple' },
  ];

  const stats = [
    { number: 500, label: 'Active Users', suffix: 'K+' },
    { number: 95, label: 'Match Accuracy', suffix: '%' },
    { number: 10, label: 'Partner Companies', suffix: 'K+' },
    { number: 3, label: 'Faster Hiring', suffix: 'x' },
  ];

  const pricingPlans = [
    { name: 'Free', price: '$0', period: 'forever', features: ['Basic matching', '5 applications/month', 'Email support'], popular: false, buttonText: 'Get Started', buttonVariant: 'outlined' as const },
    { name: 'Pro', price: '$19', period: '/month', features: ['Advanced AI matching', 'Unlimited applications', 'Priority support', 'Salary insights'], popular: true, buttonText: 'Start Free Trial', buttonVariant: 'contained' as const },
    { name: 'Enterprise', price: 'Custom', period: '', features: ['All Pro features', 'Dedicated account manager', 'API access'], popular: false, buttonText: 'Contact Sales', buttonVariant: 'outlined' as const },
  ];

  const faqs = [
    { q: 'How does AI matching work?', a: 'Our AI analyzes your skills, experience, and career preferences using advanced machine learning algorithms.' },
    { q: 'Is my data private and secure?', a: 'Absolutely! We use enterprise-grade encryption and never share your personal information.' },
    { q: 'What types of jobs are available?', a: 'We have opportunities across tech, finance, healthcare, marketing, and more.' },
  ];

  const howItWorks = [
    { step: '01', title: 'Create Your Profile', description: 'Sign up and build your professional profile with skills and experience.', icon: <PeopleIcon sx={{ fontSize: 48 }} /> },
    { step: '02', title: 'AI Analyzes Your Skills', description: 'Our AI scans your profile and understands your unique strengths.', icon: <PsychologyIcon sx={{ fontSize: 48 }} /> },
    { step: '03', title: 'Get Matched Instantly', description: 'Receive personalized job recommendations that perfectly match your skills.', icon: <CheckCircleIcon sx={{ fontSize: 48 }} /> },
  ];

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
  ];

  return (
    <>
      {/* Navigation Bar */}
      <AppBar 
        position="sticky" 
        elevation={0}
        sx={{
          bgcolor: 'rgba(255,255,255,0.98)',
          backdropFilter: 'blur(10px)',
          borderBottom: '1px solid rgba(0,0,0,0.05)',
        }}
      >
        <Container maxWidth="xl">
          <Toolbar sx={{ justifyContent: 'space-between', py: 1 }}>
            <Box 
              sx={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => router.push('/')}
            >
              <WorkIcon sx={{ fontSize: 32, color: '#2563eb', mr: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, color: '#1e293b' }}>
                AI Job Match
              </Typography>
            </Box>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 3 }}>
              {navLinks.map((link) => (
                <Button key={link.label} href={link.href} sx={{ color: '#333', '&:hover': { color: '#2563eb' } }}>
                  {link.label}
                </Button>
              ))}
            </Box>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 2 }}>
              {user ? (
                <>
                  <Button variant="outlined" startIcon={<DashboardIcon />} onClick={() => router.push('/dashboard')} sx={{ borderColor: '#2563eb', color: '#2563eb' }}>
                    Dashboard
                  </Button>
                  <IconButton onClick={handleUserMenuOpen} sx={{ p: 0 }}>
                    <Avatar sx={{ bgcolor: '#2563eb', width: 40, height: 40 }}>
                      {user.name?.charAt(0).toUpperCase()}
                    </Avatar>
                  </IconButton>
                  <Menu anchorEl={userMenuAnchor} open={Boolean(userMenuAnchor)} onClose={handleUserMenuClose}>
                    <MenuItem onClick={() => { router.push('/profile'); handleUserMenuClose(); }}><PersonIcon sx={{ mr: 1 }} /> Profile</MenuItem>
                    <MenuItem onClick={() => { router.push('/dashboard'); handleUserMenuClose(); }}><DashboardIcon sx={{ mr: 1 }} /> Dashboard</MenuItem>
                    <MenuItem onClick={handleLogout}><LogoutIcon sx={{ mr: 1 }} /> Logout</MenuItem>
                  </Menu>
                </>
              ) : (
                <>
                  <Button variant="text" startIcon={<LoginIcon />} onClick={() => router.push('/login')} sx={{ color: '#2563eb' }}>Login</Button>
                  <Button variant="contained" startIcon={<AppRegistrationIcon />} onClick={() => router.push('/login')} sx={{ bgcolor: '#2563eb', '&:hover': { bgcolor: '#1d4ed8' } }}>Sign Up</Button>
                </>
              )}
            </Box>

            <IconButton onClick={handleMobileMenuOpen} sx={{ display: { xs: 'flex', md: 'none' } }}>
              <MenuIcon />
            </IconButton>

            <Menu anchorEl={mobileMenuAnchor} open={Boolean(mobileMenuAnchor)} onClose={handleMobileMenuClose}>
              {navLinks.map((link) => (
                <MenuItem key={link.label} onClick={() => { window.location.href = link.href; handleMobileMenuClose(); }}>
                  {link.label}
                </MenuItem>
              ))}
              {user ? (
                [
                  <MenuItem key="dashboard" onClick={() => { router.push('/dashboard'); handleMobileMenuClose(); }}>Dashboard</MenuItem>,
                  <MenuItem key="profile" onClick={() => { router.push('/profile'); handleMobileMenuClose(); }}>Profile</MenuItem>,
                  <MenuItem key="logout" onClick={handleLogout}>Logout</MenuItem>
                ]
              ) : (
                [
                  <MenuItem key="login" onClick={() => { router.push('/login'); handleMobileMenuClose(); }}>Login</MenuItem>,
                  <MenuItem key="signup" onClick={() => { router.push('/login'); handleMobileMenuClose(); }}>Sign Up</MenuItem>
                ]
              )}
            </Menu>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Hero Section */}
      <Box sx={{ position: 'relative', minHeight: '90vh', display: 'flex', alignItems: 'center', overflow: 'hidden' }}>
        <AnimatedBackground />
        
        <Container maxWidth="xl" sx={{ position: 'relative', zIndex: 2 }}>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, lg: 6 }}>
              <motion.div initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
                <Chip label="AI-Powered Platform" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', mb: 3, backdropFilter: 'blur(10px)' }} />
                <Typography sx={{ fontSize: { xs: '2.5rem', md: '3.5rem', lg: '4rem' }, fontWeight: 800, color: 'white', mb: 2, lineHeight: 1.2, textShadow: '0 2px 10px rgba(0,0,0,0.3)' }} component="h1">
                  UNLOCK YOUR
                  <br />
                  <span style={{ color: '#fbbf24' }}>CAREER POTENTIAL</span>
                </Typography>
                <Typography sx={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.95)', mb: 4, lineHeight: 1.5, textShadow: '0 1px 5px rgba(0,0,0,0.2)' }}>
                  Job offers at your fingertips. Find jobs that match your skills, get instant notifications, 
                  apply with one tap, and track your applications.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
                    <Button variant="contained" size="large" onClick={() => router.push('/login')} sx={{ bgcolor: 'white', color: '#2563eb', px: 5, py: 1.5 }}>Login</Button>
                  </motion.div>
                  <motion.div whileHover={{ scale: 1.05 }} transition={{ duration: 0.2 }}>
                    <Button variant="outlined" size="large" onClick={() => router.push('/login')} sx={{ borderColor: 'white', color: 'white', px: 5, py: 1.5 }}>Sign Up</Button>
                  </motion.div>
                </Stack>
                <Box sx={{ mt: 4, display: 'flex', gap: 2, flexWrap: 'wrap' }}>
                  <Button variant="outlined" startIcon={<GoogleIcon />} sx={{ borderColor: 'white', color: 'white' }}>Google Play</Button>
                  <Button variant="outlined" startIcon={<AppleIcon />} sx={{ borderColor: 'white', color: 'white' }}>App Store</Button>
                </Box>
              </motion.div>
            </Grid>

            <Grid size={{ xs: 12, lg: 6 }}>
              <motion.div initial={{ opacity: 0, scale: 0.8, y: 50 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.3 }}>
                <Paper elevation={24} sx={{ p: 3, borderRadius: 4, background: 'rgba(255,255,255,0.95)' }}>
                  <Typography variant="h6" sx={{ fontWeight: 600, mb: 2, display: 'flex', alignItems: 'center', gap: 1 }}>
                    <TrendingUpIcon sx={{ color: '#2563eb' }} /> Latest Jobs
                  </Typography>
                  {sampleJobs.map((job, idx) => (
                    <JobCard key={idx} {...job} />
                  ))}
                  <Button fullWidth variant="text" sx={{ mt: 1, color: '#2563eb' }}>View All Jobs →</Button>
                </Paper>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Scrolling Trusted Companies */}
      <ScrollingCompanies />

      {/* Stats Section */}
      <SectionWrapper>
        <Box sx={{ bgcolor: '#2563eb', py: 8, color: 'white' }}>
          <Container>
            <Grid container spacing={4}>
              {stats.map((stat, index) => (
                <Grid size={{ xs: 12, sm: 6, md: 3 }} key={index} sx={{ textAlign: 'center' }}>
                  <AnimatedCounter end={stat.number} suffix={stat.suffix} />
                  <Typography variant="body1" sx={{ opacity: 0.9, mt: 1 }}>{stat.label}</Typography>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* How It Works with Auto-Playing Video */}
      <SectionWrapper>
        <Container sx={{ py: 8 }} id="how-it-works">
          <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>How It Works</Typography>
          <Typography variant="h6" align="center" sx={{ color: '#64748b', mb: 6 }}>Watch our platform demo to see how easy it is</Typography>
          <Grid container spacing={6}>
            <Grid size={{ xs: 12, md: 6 }}>
              <ScreenRecordDemo />
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Grid container spacing={3}>
                {howItWorks.map((step, index) => (
                  <Grid size={{ xs: 12 }} key={index}>
                    <Card sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
                      <Box sx={{ width: 50, height: 50, borderRadius: '50%', bgcolor: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                        {step.icon}
                      </Box>
                      <Box>
                        <Typography variant="h6" sx={{ fontWeight: 600 }}>{step.title}</Typography>
                        <Typography variant="body2" color="text.secondary">{step.description}</Typography>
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
        <Box sx={{ bgcolor: '#f8fafc', py: 8 }} id="features">
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>Powerful Features</Typography>
            <Typography variant="h6" align="center" sx={{ color: '#64748b', mb: 6 }}>Everything you need to advance your career</Typography>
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
          <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>Simple Pricing</Typography>
          <Typography variant="h6" align="center" sx={{ color: '#64748b', mb: 6 }}>Choose the plan that works for you</Typography>
          <Grid container spacing={4} sx={{ justifyContent: 'center' }}>
            {pricingPlans.map((plan, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={index}>
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                  <Card sx={{ p: 4, textAlign: 'center', height: '100%', position: 'relative', border: plan.popular ? '2px solid #2563eb' : 'none' }}>
                    {plan.popular && <Chip label="Most Popular" color="primary" sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)', bgcolor: '#2563eb' }} />}
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>{plan.name}</Typography>
                    <Typography variant="h2" sx={{ fontWeight: 800, mb: 1 }}>{plan.price}</Typography>
                    <Typography variant="body2" sx={{ color: '#64748b', mb: 3 }}>{plan.period}</Typography>
                    <Box component="ul" sx={{ p: 0, listStyle: 'none', mb: 3 }}>
                      {plan.features.map((feature, i) => (
                        <Box key={i} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                          <CheckCircleIcon sx={{ fontSize: 16, color: '#22c55e' }} />
                          <Typography variant="body2">{feature}</Typography>
                        </Box>
                      ))}
                    </Box>
                    <Button variant={plan.buttonVariant} fullWidth onClick={() => router.push('/login')} sx={plan.popular ? { bgcolor: '#2563eb' } : {}}>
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
        <Box sx={{ bgcolor: '#f8fafc', py: 8 }}>
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2, color: '#1a1a2e' }}>
              Career Path Intelligence
            </Typography>
            <Typography variant="body1" align="center" sx={{ color: '#6c757d', mb: 6 }}>
              Visual roadmap showing where you are → where you can go
            </Typography>
            <Grid container spacing={3} sx={{ justifyContent: 'center' }}>
              <Grid size={{ xs: 12, md: 10 }}>
                <Card sx={{ p: 4, bgcolor: 'white', borderRadius: 4 }}>
                  <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                    <Box sx={{ textAlign: 'center', flex: 1 }}>
                      <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1 }}>
                        <PeopleIcon sx={{ color: '#2563eb' }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Junior Dev</Typography>
                      <Typography variant="caption" color="text.secondary">You are here</Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: 'center' }}>
                      <TrendingUpIcon sx={{ color: '#2563eb', fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: 'center', flex: 1 }}>
                      <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: '#d4edda', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1 }}>
                        <WorkIcon sx={{ color: '#22c55e' }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Mid-Level Dev</Typography>
                      <Typography variant="caption" color="text.secondary">2-3 years</Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: 'center' }}>
                      <TrendingUpIcon sx={{ color: '#2563eb', fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: 'center', flex: 1 }}>
                      <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: '#d4edda', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1 }}>
                        <EmojiEventsIcon sx={{ color: '#22c55e' }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Senior Dev</Typography>
                      <Typography variant="caption" color="text.secondary">3-5 years</Typography>
                    </Box>
                    <Box sx={{ flex: 0.5, textAlign: 'center' }}>
                      <TrendingUpIcon sx={{ color: '#2563eb', fontSize: 40 }} />
                    </Box>
                    <Box sx={{ textAlign: 'center', flex: 1 }}>
                      <Box sx={{ width: 60, height: 60, borderRadius: '50%', bgcolor: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 1 }}>
                        <StarIcon sx={{ color: '#f59e0b' }} />
                      </Box>
                      <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>Lead/Architect</Typography>
                      <Typography variant="caption" color="text.secondary">5+ years</Typography>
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
        <Box sx={{ bgcolor: '#f8fafc', py: 8 }} id="faq">
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 6, color: '#1a1a2e' }}>Frequently Asked Questions</Typography>
            <Grid container spacing={3} sx={{ justifyContent: 'center' }}>
              <Grid size={{ xs: 12, md: 8 }}>
                {faqs.map((faq, index) => (
                  <Accordion key={index} expanded={expandedFaq === `panel${index}`} onChange={handleFaqChange(`panel${index}`)} sx={{ mb: 2, '&:before': { display: 'none' } }}>
                    <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                      <Typography variant="h6" sx={{ fontWeight: 600 }}>{faq.q}</Typography>
                    </AccordionSummary>
                    <AccordionDetails>
                      <Typography variant="body2" sx={{ color: '#64748b' }}>{faq.a}</Typography>
                    </AccordionDetails>
                  </Accordion>
                ))}
              </Grid>
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* Final CTA */}
      <Box sx={{ background: 'linear-gradient(135deg, #1e293b 0%, #0f172a 100%)', color: 'white', py: 10, textAlign: 'center' }}>
        <Container>
          <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>Ready to Find Your Dream Job?</Typography>
          <Typography variant="h6" sx={{ mb: 4, opacity: 0.9 }}>Join thousands of job seekers who found their perfect match</Typography>
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
            <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2 }}>
              <TextField placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ bgcolor: 'white', borderRadius: 2, width: { xs: '100%', sm: 300 } }} />
              <Button variant="contained" size="large" onClick={() => router.push('/login')} sx={{ bgcolor: '#fbbf24', color: '#1e293b', px: 4 }}>Get Started Free</Button>
            </Box>
            <Box>
              <Typography variant="body2" sx={{ mb: 1, opacity: 0.7 }}>Available Now</Typography>
              <Box sx={{ display: 'flex', gap: 2, justifyContent: 'center' }}>
                <Button variant="outlined" startIcon={<GoogleIcon />} sx={{ borderColor: '#fbbf24', color: '#fbbf24' }}>Google Play</Button>
                <Button variant="outlined" startIcon={<AppleIcon />} sx={{ borderColor: '#fbbf24', color: '#fbbf24' }}>App Store</Button>
              </Box>
            </Box>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: '#0f172a', color: 'white', py: 6 }}>
        <Container>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <WorkIcon sx={{ fontSize: 28, color: '#2563eb', mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>AI Job Match</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: '#94a3b8', mb: 2 }}>The intelligent way to find your perfect career match.</Typography>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <IconButton href="#" sx={{ color: '#94a3b8' }}><LinkedInIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#94a3b8' }}><TwitterIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#94a3b8' }}><FacebookIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#94a3b8' }}><InstagramIcon /></IconButton>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Job Seekers</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Browse Jobs</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Career Advice</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Employers</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Post a Job</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Find Talent</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>Resources</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Blog</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Help Center</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>Company</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>About</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#94a3b8', mb: 1 }}>Contact</Typography></li>
              </Box>
            </Grid>
          </Grid>
          <Box sx={{ borderTop: '1px solid #334155', mt: 4, pt: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: '#94a3b8' }}>© 2024 AI Job Match. All rights reserved.</Typography>
          </Box>
        </Container>
      </Box>

      {/* Chat Popup */}
      <ChatPopup />
    </>
  );
}