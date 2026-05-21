'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import Image from 'next/image';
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
import FormatQuoteIcon from '@mui/icons-material/FormatQuote';

// Animated Counter Component
const AnimatedCounter = ({ end, duration = 2.5, suffix = '' }: { end: number; duration?: number; suffix?: string }) => {
  return (
    <Typography variant="h2" sx={{ fontWeight: 800, color: '#667eea' }}>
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

export default function LandingPage() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [expandedFaq, setExpandedFaq] = useState<string | false>(false);
  const [mobileMenuAnchor, setMobileMenuAnchor] = useState<null | HTMLElement>(null);
  const [userMenuAnchor, setUserMenuAnchor] = useState<null | HTMLElement>(null);

  const handleMobileMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setMobileMenuAnchor(event.currentTarget);
  };

  const handleMobileMenuClose = () => {
    setMobileMenuAnchor(null);
  };

  const handleUserMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setUserMenuAnchor(event.currentTarget);
  };

  const handleUserMenuClose = () => {
    setUserMenuAnchor(null);
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
    handleUserMenuClose();
  };

  const handleFaqChange = (panel: string) => (event: React.SyntheticEvent, isExpanded: boolean) => {
    setExpandedFaq(isExpanded ? panel : false);
  };

  const features = [
    { icon: <PsychologyIcon sx={{ fontSize: 40 }} />, title: 'Smart AI Matching', description: 'Our AI understands your skills, experience, and career goals.', color: '#667eea' },
    { icon: <NotificationsActiveIcon sx={{ fontSize: 40 }} />, title: 'Real-Time Alerts', description: 'Get instant notifications when new jobs match your profile.', color: '#f093fb' },
    { icon: <AttachMoneyIcon sx={{ fontSize: 40 }} />, title: 'Salary Insights', description: 'Know your worth with real-time salary data.', color: '#4facfe' },
    { icon: <CalculateIcon sx={{ fontSize: 40 }} />, title: 'Skills Gap Analysis', description: 'Identify missing skills and get recommendations.', color: '#43e97b' },
    { icon: <BoltIcon sx={{ fontSize: 40 }} />, title: 'One-Click Apply', description: 'Apply to multiple jobs instantly.', color: '#fa709a' },
    { icon: <TimelineIcon sx={{ fontSize: 40 }} />, title: 'Career Path AI', description: 'Visualize your career trajectory.', color: '#f6d365' },
  ];

  const testimonials = [
    { name: 'Sarah Johnson', role: 'Senior Software Engineer', company: 'Google', content: 'I found my dream job in just 2 weeks! The AI matching was incredibly accurate.', avatar: 'SJ', rating: 5, matchScore: 98, image: '/testimonials/sarah.jpg' },
    { name: 'Michael Chen', role: 'Product Manager', company: 'Microsoft', content: 'The skill gap analysis showed me exactly what I needed to learn to get promoted.', avatar: 'MC', rating: 5, matchScore: 95, image: '/testimonials/michael.jpg' },
    { name: 'Emily Rodriguez', role: 'Data Scientist', company: 'Amazon', content: 'Best platform ever! The recommendations are spot on and saved me hours of searching.', avatar: 'ER', rating: 5, matchScore: 97, image: '/testimonials/emily.jpg' },
  ];

  const trustedCompanies = [
    { name: 'Google', logo: '/companies/google.svg' },
    { name: 'Microsoft', logo: '/companies/microsoft.svg' },
    { name: 'Amazon', logo: '/companies/amazon.svg' },
    { name: 'Meta', logo: '/companies/meta.svg' },
    { name: 'Apple', logo: '/companies/apple.svg' },
    { name: 'Netflix', logo: '/companies/netflix.svg' },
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
    { name: 'Enterprise', price: 'Custom', period: '', features: ['All Pro features', 'Dedicated account manager', 'API access', 'Custom integrations'], popular: false, buttonText: 'Contact Sales', buttonVariant: 'outlined' as const },
  ];

  const faqs = [
    { q: 'How does AI matching work?', a: 'Our AI analyzes your skills, experience, and career preferences using advanced machine learning algorithms to find jobs that match your unique profile.' },
    { q: 'Is my data private and secure?', a: 'Absolutely! We use enterprise-grade encryption and never share your personal information without your consent. You control your privacy settings.' },
    { q: 'What types of jobs are available?', a: 'We have opportunities across tech, finance, healthcare, marketing, design, sales, and more. From entry-level to executive positions.' },
  ];

  const howItWorks = [
    { step: '01', title: 'Create Your Profile', description: 'Sign up and build your professional profile with skills, experience, and career preferences.', icon: <PeopleIcon sx={{ fontSize: 48 }} /> },
    { step: '02', title: 'AI Analyzes Your Skills', description: 'Our AI scans your profile and understands your unique strengths and career trajectory.', icon: <PsychologyIcon sx={{ fontSize: 48 }} /> },
    { step: '03', title: 'Get Matched Instantly', description: 'Receive personalized job recommendations that perfectly match your skills and goals.', icon: <CheckCircleIcon sx={{ fontSize: 48 }} /> },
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
              <WorkIcon sx={{ fontSize: 32, color: '#667eea', mr: 1 }} />
              <Typography variant="h6" sx={{ fontWeight: 800, background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' }}>
                AI Job Match
              </Typography>
            </Box>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 3 }}>
              {navLinks.map((link) => (
                <Button key={link.label} href={link.href} sx={{ color: '#333', '&:hover': { color: '#667eea' } }}>
                  {link.label}
                </Button>
              ))}
            </Box>

            <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 2 }}>
              {user ? (
                <>
                  <Button variant="outlined" startIcon={<DashboardIcon />} onClick={() => router.push('/dashboard')} sx={{ borderColor: '#667eea', color: '#667eea' }}>
                    Dashboard
                  </Button>
                  <IconButton onClick={handleUserMenuOpen} sx={{ p: 0 }}>
                    <Avatar sx={{ bgcolor: '#667eea', width: 40, height: 40 }}>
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
                  <Button variant="text" startIcon={<LoginIcon />} onClick={() => router.push('/login')} sx={{ color: '#667eea' }}>Login</Button>
                  <Button variant="contained" startIcon={<AppRegistrationIcon />} onClick={() => router.push('/login')} sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>Sign Up</Button>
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

      {/* Hero Section with Professional Image */}
      <Box sx={{ position: 'relative', minHeight: '90vh', display: 'flex', alignItems: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', overflow: 'hidden' }}>
        {/* Background Pattern */}
        <Box sx={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.1 }}>
          <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
            <defs>
              <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M 40 0 L 0 0 0 40" fill="none" stroke="white" strokeWidth="1"/>
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#grid)" />
          </svg>
        </Box>
        
        <Container maxWidth="lg" sx={{ position: 'relative', zIndex: 2 }}>
          <Grid container spacing={6} sx={{ alignItems: 'center' }}>
            <Grid size={{ xs: 12, lg: 7 }}>
              <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                <Chip label="AI-Powered Platform" sx={{ bgcolor: 'rgba(255,255,255,0.2)', color: 'white', mb: 3, backdropFilter: 'blur(10px)' }} />
                <Typography sx={{ fontSize: { xs: '2.5rem', md: '3.5rem', lg: '4.5rem' }, fontWeight: 800, color: 'white', mb: 2, lineHeight: 1.2 }} component="h1">
                  Your Dream Job,
                  <br />
                  <span style={{ background: 'linear-gradient(135deg, #fff, #e0e0e0)', backgroundClip: 'text', WebkitBackgroundClip: 'text', color: 'transparent' }}>
                    Matched by AI
                  </span>
                </Typography>
                <Typography sx={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.9)', mb: 4, lineHeight: 1.5 }}>
                  Stop searching endlessly. Our intelligent AI finds your perfect career match based on your skills, experience, and aspirations.
                </Typography>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <Button variant="contained" size="large" onClick={() => router.push('/login')} sx={{ bgcolor: 'white', color: '#667eea', px: 5, py: 1.5, '&:hover': { transform: 'translateY(-2px)', boxShadow: '0 10px 30px rgba(0,0,0,0.2)' } }}>
                    Start Matching Free
                  </Button>
                  <Button variant="outlined" size="large" sx={{ borderColor: 'white', color: 'white', px: 5, py: 1.5, '&:hover': { borderColor: 'white', bgcolor: 'rgba(255,255,255,0.1)' } }}>
                    Watch Demo
                  </Button>
                </Stack>
                <Paper elevation={24} sx={{ p: 1, display: 'flex', alignItems: 'center', bgcolor: 'white', borderRadius: 3, mt: 4 }}>
                  <SearchIcon sx={{ ml: 2, color: '#667eea' }} />
                  <TextField fullWidth placeholder="Search for jobs..." variant="standard" slotProps={{ input: { disableUnderline: true } }} sx={{ mx: 2 }} />
                  <Button variant="contained" sx={{ bgcolor: '#667eea', borderRadius: 2, px: 4 }}>Search</Button>
                </Paper>
              </motion.div>
            </Grid>

            <Grid size={{ xs: 12, lg: 5 }}>
              <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.8, delay: 0.2 }}>
                <Paper elevation={24} sx={{ p: 4, borderRadius: 4, background: 'rgba(255,255,255,0.95)', textAlign: 'center' }}>
                  <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>Get Started Free</Typography>
                  <TextField fullWidth label="Email address" value={email} onChange={(e) => setEmail(e.target.value)} sx={{ mb: 2 }} />
                  <Button fullWidth variant="contained" size="large" onClick={() => router.push('/login')} sx={{ bgcolor: '#667eea', mb: 2 }}>Create Account</Button>
                  <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>No credit card required. Free forever plan available.</Typography>
                </Paper>
              </motion.div>
            </Grid>
          </Grid>
        </Container>
      </Box>

      {/* Trusted Companies with Logos */}
      <Box sx={{ py: 4, bgcolor: '#f8f9fa', borderBottom: '1px solid #e0e0e0' }}>
        <Container>
          <Typography variant="body2" align="center" sx={{ color: 'text.secondary', mb: 3 }}>TRUSTED BY INDUSTRY LEADERS</Typography>
          <Grid container spacing={3} sx={{ justifyContent: 'center', alignItems: 'center' }}>
            {trustedCompanies.map((company, index) => (
              <Grid size={{ xs: 6, sm: 4, md: 2 }} key={index}>
                <Typography variant="h6" sx={{ fontWeight: 600, color: '#666', opacity: 0.7, textAlign: 'center' }}>
                  {company.name}
                </Typography>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      {/* How It Works with Icons */}
      <SectionWrapper>
        <Container sx={{ py: 8 }} id="how-it-works">
          <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>How It Works</Typography>
          <Typography variant="h6" align="center" sx={{ color: 'text.secondary', mb: 6 }}>Three simple steps to your dream job</Typography>
          <Grid container spacing={4}>
            {howItWorks.map((step, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={index}>
                <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.2 }} viewport={{ once: true }}>
                  <Card sx={{ textAlign: 'center', p: 4, height: '100%', '&:hover': { transform: 'translateY(-8px)', boxShadow: 8 }, transition: 'all 0.3s' }}>
                    <Box sx={{ width: 80, height: 80, borderRadius: '50%', background: 'linear-gradient(135deg, #667eea20, #764ba220)', display: 'flex', alignItems: 'center', justifyContent: 'center', mx: 'auto', mb: 2, color: '#667eea' }}>
                      {step.icon}
                    </Box>
                    <Typography variant="h4" sx={{ fontWeight: 800, color: '#667eea20', mb: 1 }}>{step.step}</Typography>
                    <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>{step.title}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary' }}>{step.description}</Typography>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </SectionWrapper>

      {/* Features with Icons */}
      <SectionWrapper>
        <Box sx={{ bgcolor: '#f8f9fa', py: 8 }} id="features">
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>Powerful Features</Typography>
            <Typography variant="h6" align="center" sx={{ color: 'text.secondary', mb: 6 }}>Everything you need to advance your career</Typography>
            <Grid container spacing={4}>
              {features.map((feature, index) => (
                <Grid size={{ xs: 12, sm: 6, md: 4 }} key={index}>
                  <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }} viewport={{ once: true }}>
                    <Card sx={{ p: 3, height: '100%', '&:hover': { transform: 'translateY(-5px)', boxShadow: 6 }, transition: 'all 0.3s' }}>
                      <Box sx={{ mb: 2, color: feature.color }}>{feature.icon}</Box>
                      <Typography variant="h6" sx={{ fontWeight: 600, mb: 1 }}>{feature.title}</Typography>
                      <Typography variant="body2" sx={{ color: 'text.secondary' }}>{feature.description}</Typography>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Container>
        </Box>
      </SectionWrapper>

      {/* Stats Counter */}
      <SectionWrapper>
        <Box sx={{ bgcolor: '#667eea', py: 8, color: 'white' }}>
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

      {/* Testimonials with Quotes */}
      <SectionWrapper>
        <Box sx={{ bgcolor: '#f8f9fa', py: 8 }}>
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>What Our Users Say</Typography>
            <Typography variant="h6" align="center" sx={{ color: 'text.secondary', mb: 6 }}>Join thousands of satisfied job seekers</Typography>
            <Grid container spacing={4}>
              {testimonials.map((testimonial, index) => (
                <Grid size={{ xs: 12, md: 4 }} key={index}>
                  <Card sx={{ p: 3, height: '100%', position: 'relative', '&:hover': { transform: 'translateY(-5px)', boxShadow: 6 }, transition: 'all 0.3s' }}>
                    <FormatQuoteIcon sx={{ position: 'absolute', top: 20, right: 20, fontSize: 48, color: '#667eea20' }} />
                    <Box sx={{ display: 'flex', mb: 2 }}>
                      {[...Array(testimonial.rating)].map((_, i) => (<StarIcon key={i} sx={{ color: '#ffc107' }} />))}
                    </Box>
                    <Typography variant="body2" sx={{ mb: 2, fontStyle: 'italic', lineHeight: 1.6 }}>
                      &quot;{testimonial.content}&quot;
                    </Typography>
                    <Box sx={{ display: 'flex', alignItems: 'center', mt: 2 }}>
                      <Avatar sx={{ bgcolor: '#667eea', mr: 2, width: 48, height: 48 }}>{testimonial.avatar}</Avatar>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 600 }}>{testimonial.name}</Typography>
                        <Typography variant="caption" sx={{ color: 'text.secondary', display: 'block' }}>{testimonial.role} at {testimonial.company}</Typography>
                        <Chip label={`${testimonial.matchScore}% Match`} size="small" color="success" sx={{ mt: 0.5 }} />
                      </Box>
                    </Box>
                  </Card>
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
          <Typography variant="h6" align="center" sx={{ color: 'text.secondary', mb: 6 }}>Choose the plan that works for you</Typography>
          <Grid container spacing={4} sx={{ justifyContent: 'center' }}>
            {pricingPlans.map((plan, index) => (
              <Grid size={{ xs: 12, md: 4 }} key={index}>
                <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.1 }}>
                  <Card sx={{ p: 4, textAlign: 'center', height: '100%', position: 'relative', border: plan.popular ? '2px solid #667eea' : 'none', '&:hover': { transform: 'translateY(-5px)', boxShadow: 8 }, transition: 'all 0.3s' }}>
                    {plan.popular && <Chip label="Most Popular" color="primary" sx={{ position: 'absolute', top: -12, left: '50%', transform: 'translateX(-50%)' }} />}
                    <Typography variant="h5" sx={{ fontWeight: 600, mb: 2 }}>{plan.name}</Typography>
                    <Typography variant="h2" sx={{ fontWeight: 800, mb: 1 }}>{plan.price}</Typography>
                    <Typography variant="body2" sx={{ color: 'text.secondary', mb: 3 }}>{plan.period}</Typography>
                    <Box component="ul" sx={{ p: 0, listStyle: 'none', mb: 3 }}>
                      {plan.features.map((feature, i) => (
                        <Box key={i} sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mb: 1 }}>
                          <CheckCircleIcon sx={{ fontSize: 16, color: '#43e97b' }} />
                          <Typography variant="body2">{feature}</Typography>
                        </Box>
                      ))}
                    </Box>
                    <Button variant={plan.buttonVariant} fullWidth onClick={() => router.push('/login')} sx={plan.popular ? { bgcolor: '#667eea', '&:hover': { bgcolor: '#5a67d8' } } : {}}>
                      {plan.buttonText}
                    </Button>
                  </Card>
                </motion.div>
              </Grid>
            ))}
          </Grid>
        </Container>
      </SectionWrapper>

      {/* FAQ */}
      <SectionWrapper>
        <Box sx={{ bgcolor: '#f8f9fa', py: 8 }} id="faq">
          <Container>
            <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 6 }}>Frequently Asked Questions</Typography>
            {faqs.map((faq, index) => (
              <Accordion key={index} expanded={expandedFaq === `panel${index}`} onChange={handleFaqChange(`panel${index}`)} sx={{ mb: 2, '&:before': { display: 'none' }, '&:hover': { boxShadow: 2 } }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>{faq.q}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" sx={{ color: 'text.secondary' }}>{faq.a}</Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Container>
        </Box>
      </SectionWrapper>

      {/* Final CTA */}
      <Box sx={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', py: 10, textAlign: 'center' }}>
        <Container>
          <Typography variant="h3" sx={{ fontWeight: 800, mb: 2 }}>Start Your Journey Today</Typography>
          <Typography variant="h6" sx={{ mb: 4, opacity: 0.9 }}>Join thousands of job seekers who found their dream jobs</Typography>
          <Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: 2, justifyContent: 'center' }}>
            <TextField 
              placeholder="Enter your email" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              sx={{ bgcolor: 'white', borderRadius: 2, width: { xs: '100%', sm: 300 } }}
              slotProps={{ input: { sx: { borderRadius: 2 } } }}
            />
            <Button 
              variant="contained" 
              size="large" 
              onClick={() => router.push('/login')} 
              sx={{ bgcolor: 'white', color: '#667eea', px: 4, '&:hover': { bgcolor: '#f5f5f5', transform: 'translateY(-2px)' }, transition: 'all 0.3s' }}
            >
              Get Started Free
            </Button>
          </Box>
        </Container>
      </Box>

      {/* Footer */}
      <Box sx={{ bgcolor: '#1a1a2e', color: 'white', py: 6 }}>
        <Container>
          <Grid container spacing={4}>
            <Grid size={{ xs: 12, md: 4 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
                <WorkIcon sx={{ fontSize: 28, color: '#667eea', mr: 1 }} />
                <Typography variant="h6" sx={{ fontWeight: 800 }}>AI Job Match</Typography>
              </Box>
              <Typography variant="body2" sx={{ color: '#aaa', mb: 2 }}>The intelligent way to find your perfect career match.</Typography>
              <Box sx={{ display: 'flex', gap: 2 }}>
                <IconButton href="#" sx={{ color: '#aaa', '&:hover': { color: '#667eea' } }}><LinkedInIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#aaa', '&:hover': { color: '#667eea' } }}><TwitterIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#aaa', '&:hover': { color: '#667eea' } }}><FacebookIcon /></IconButton>
                <IconButton href="#" sx={{ color: '#aaa', '&:hover': { color: '#667eea' } }}><InstagramIcon /></IconButton>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Job Seekers</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Browse Jobs</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Career Advice</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Salary Calculator</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>For Employers</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Post a Job</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Find Talent</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Pricing</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>Resources</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Blog</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Help Center</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Community</Typography></li>
              </Box>
            </Grid>
            <Grid size={{ xs: 6, md: 2 }}>
              <Typography variant="subtitle2" sx={{ fontWeight: 600, mb: 2 }}>Company</Typography>
              <Box component="ul" sx={{ listStyle: 'none', p: 0 }}>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>About</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Contact</Typography></li>
                <li><Typography variant="body2" sx={{ color: '#aaa', mb: 1, cursor: 'pointer' }}>Privacy</Typography></li>
              </Box>
            </Grid>
          </Grid>
          <Box sx={{ borderTop: '1px solid #333', mt: 4, pt: 4, textAlign: 'center' }}>
            <Typography variant="body2" sx={{ color: '#aaa' }}>© 2024 AI Job Match. All rights reserved. Made with ❤️ for your career.</Typography>
          </Box>
        </Container>
      </Box>
    </>
  );
}
