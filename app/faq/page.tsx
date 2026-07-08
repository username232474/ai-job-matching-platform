"use client";

import {
  Container, Box, Typography, Accordion, AccordionSummary, AccordionDetails,
  Grid, Card, Chip, TextField, InputAdornment, Button,
} from "@mui/material";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import SearchIcon from "@mui/icons-material/Search";
import PersonIcon from "@mui/icons-material/Person";
import BusinessIcon from "@mui/icons-material/Business";
import BuildIcon from "@mui/icons-material/Build";
import SecurityIcon from "@mui/icons-material/Security";
import PaymentIcon from "@mui/icons-material/Payment";
import { useRouter } from "next/navigation";
import { PublicNavbar } from "@/components/layout/PublicNavbar";

type Category = "all" | "seekers" | "employers" | "technical" | "privacy" | "billing";

const faqs: { id: string; q: string; a: string; category: Category }[] = [
  // For Job Seekers
  { id: "s1", q: "Is AI Job Match free for job seekers?", a: "Yes — completely free. Job seekers get unlimited access to AI job matching, skill gap analysis, career path visualization, and application tracking at absolutely no cost. We monetize through employer subscriptions, not job seekers.", category: "seekers" },
  { id: "s2", q: "How does the AI match score work?", a: "When you apply to or view a job, our AI compares your profile's skills, experience level, and preferences against the job requirements using semantic embeddings (384-dimensional vectors). The result is a match score from 0–100%. Importantly, our AI understands synonyms — React.js and ReactJS are treated as the same skill.", category: "seekers" },
  { id: "s3", q: "What is skill gap analysis?", a: "Skill gap analysis compares your current skills against the requirements of any job or career path. It shows you: which skills you already have (✅), which you're partially matching (⚠️), and which are completely missing (❌). For each missing skill, we suggest courses and estimate how long it takes to learn.", category: "seekers" },
  { id: "s4", q: "How do I improve my match score?", a: "Complete your profile fully (bio, skills, work experience, education), upload your resume, and add detailed skills with proficiency levels. Each section you complete improves your AI profile embedding. You can also check the 'Resume Intelligence Report' for personalized recommendations.", category: "seekers" },
  { id: "s5", q: "Can I apply anonymously?", a: "Yes. Turn on 'Anonymous Profile Mode' in your Profile → Privacy Settings. Employers will see your skills and experience but not your name, photo, or contact information until you explicitly reveal yourself or accept their contact request.", category: "seekers" },
  { id: "s6", q: "How does the career roadmap work?", a: "Our Career Roadmap analyzes your current skills and experience level, then maps you to one of five stages: Entry → Mid → Senior → Lead/Manager → Architect/Director. It shows the skills you need for each stage, salary estimates (in ETB), and recommended learning resources.", category: "seekers" },
  { id: "s7", q: "Can I save jobs and set alerts?", a: "Yes. Click the bookmark icon on any job to save it. You can also save your search criteria (filters + keywords) as a named search and receive email notifications when new matching jobs are posted.", category: "seekers" },
  // For Employers
  { id: "e1", q: "How do I post a job?", a: "Go to Employer Dashboard → Post a Job. Our AI Job Generator can create a professional job description from a brief prompt. Fill in the required details, add required and nice-to-have skills, set salary range, and publish. Free accounts get 3 posts/month; Professional gets 20.", category: "employers" },
  { id: "e2", q: "How does AI candidate ranking work?", a: "When candidates apply to your job, our AI automatically calculates a match score for each applicant based on their skills, experience level, and profile. Candidates are ranked by this score, saving you hours of manual screening. You can also see a detailed breakdown of why each candidate scored the way they did.", category: "employers" },
  { id: "e3", q: "What is the Talent Pool?", a: "The Talent Pool is a database of promising candidates you've saved from previous applications or searches. You can add notes, tags, and match scores to each candidate. When new jobs are posted, the system automatically checks if talent pool candidates match.", category: "employers" },
  { id: "e4", q: "Can I compare candidates side by side?", a: "Yes. In the Employer Dashboard → Compare, select any two candidates from your applicant pool to see a side-by-side comparison of their skills, match scores, experience, and AI-generated analysis of their strengths.", category: "employers" },
  { id: "e5", q: "What analytics are available?", a: "Professional and Enterprise plans get access to: time-to-hire metrics, funnel conversion rates (applications → hired), candidate quality scores, top performing job posts, and skills demand trends. Enterprise customers get custom analytics and reports.", category: "employers" },
  { id: "e6", q: "Can my whole team use the platform?", a: "Free plans include 1 team seat. Professional plans include 5 team seats. Enterprise plans have unlimited seats with role-based permissions (admin, hiring manager, recruiter).", category: "employers" },
  // Technical
  { id: "t1", q: "What AI model do you use for matching?", a: "We use the all-MiniLM-L6-v2 model from Sentence Transformers (via @xenova/transformers), generating 384-dimensional embeddings. Similarity is calculated using cosine distance via pgvector in PostgreSQL. The matching runs entirely on our infrastructure — no data is sent to third-party AI providers.", category: "technical" },
  { id: "t2", q: "Is there an API?", a: "API access is available on Enterprise plans. The REST API covers job postings, candidate management, and match score retrieval. Documentation is available at /api/docs (Enterprise accounts only). Contact us to discuss integration requirements.", category: "technical" },
  { id: "t3", q: "How do you parse resumes?", a: "When you upload a PDF or DOCX resume, our parser extracts text and then uses skill canonicalization (synonym matching) to identify skills, job titles, companies, and dates. Extracted skills are automatically added to your profile for AI matching.", category: "technical" },
  { id: "t4", q: "How fast is the AI matching?", a: "Match score calculation for a single job-seeker pair takes under 200ms. Bulk ranking of all applicants for a job post typically completes in under 5 seconds for up to 200 applicants. Embedding generation is queued asynchronously via BullMQ so it never blocks page loads.", category: "technical" },
  // Privacy
  { id: "p1", q: "Who can see my profile?", a: "By default your profile is visible to registered employers on the platform. You can change this in Settings → Privacy: set visibility to 'Private' (hidden from all employers) or 'Anonymous' (employers see skills but not your identity). You can change this at any time.", category: "privacy" },
  { id: "p2", q: "Do you sell my data?", a: "Never. We do not sell, rent, or share your personal data with third parties. Your data is used exclusively to provide the matching and career intelligence services you signed up for. You can export or delete all your data at any time from Settings → Privacy.", category: "privacy" },
  { id: "p3", q: "How do you store my password?", a: "Passwords are never stored in plaintext. We use bcryptjs with a work factor of 12 for password hashing. JWT tokens are used for sessions with short expiry and refresh token rotation.", category: "privacy" },
  { id: "p4", q: "Can I delete my account?", a: "Yes. Go to Settings → Account → Delete Account. This permanently removes all your personal data, applications, and profile information from our systems. Job applications already reviewed by employers will be anonymized (not deleted) to preserve employer audit trails.", category: "privacy" },
  // Billing
  { id: "b1", q: "How does the 14-day trial work?", a: "Sign up for the Professional plan and get full access for 14 days without a credit card. At the end of the trial, you'll be asked to add payment details. If you don't, your account automatically downgrades to Free.", category: "billing" },
  { id: "b2", q: "What payment methods are accepted?", a: "We accept all major credit and debit cards (Visa, Mastercard, Amex), M-Pesa (Kenya), and bank transfer for annual plans. Enterprise clients can request invoice billing with net-30 terms.", category: "billing" },
  { id: "b3", q: "Can I get a refund?", a: "Yes. If you're not satisfied within the first 30 days of a paid plan, contact us for a full refund — no questions asked. After 30 days, refunds are prorated for unused months.", category: "billing" },
  { id: "b4", q: "Are there discounts for annual billing?", a: "Yes — annual billing saves 20% compared to monthly. Contact us for NGO, educational institution, or startup accelerator discounts.", category: "billing" },
];

const categories: { id: Category; label: string; icon: React.ReactNode; color: string }[] = [
  { id: "all", label: "All Questions", icon: null, color: "#78716C" },
  { id: "seekers", label: "For Job Seekers", icon: <PersonIcon fontSize="small" />, color: "#22c55e" },
  { id: "employers", label: "For Employers", icon: <BusinessIcon fontSize="small" />, color: "#1B4FDB" },
  { id: "technical", label: "Technical", icon: <BuildIcon fontSize="small" />, color: "#2563EB" },
  { id: "privacy", label: "Privacy & Security", icon: <SecurityIcon fontSize="small" />, color: "#ea580c" },
  { id: "billing", label: "Pricing & Billing", icon: <PaymentIcon fontSize="small" />, color: "#059669" },
];

export default function FAQPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<Category>("all");
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<string | false>(false);

  const filtered = useMemo(() => {
    let list = faqs;
    if (activeCategory !== "all") list = list.filter((f) => f.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((f) => f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q));
    }
    return list;
  }, [activeCategory, search]);

  const getCategoryColor = (cat: Category) => categories.find((c) => c.id === cat)?.color ?? "#78716C";

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      <PublicNavbar />
      {/* Hero */}
      <Box sx={{ background: "linear-gradient(135deg, #1C1917 0%, #292524 60%, #1C1917 100%)", color: "white", py: { xs: 8, md: 10 }, textAlign: "center" }}>
        <Container maxWidth="md">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Typography variant="h2" sx={{ fontWeight: 900, mb: 2, fontSize: { xs: "2rem", md: "2.8rem" } }}>
              Frequently Asked Questions
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.8, fontWeight: 400, mb: 4 }}>
              Everything you need to know about AI Job Match
            </Typography>
            <TextField
              placeholder="Search questions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{
                bgcolor: "white",
                borderRadius: 2,
                width: { xs: "100%", sm: 480 },
                "& .MuiOutlinedInput-root": { borderRadius: 2 },
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position="start">
                      <SearchIcon sx={{ color: "#78716C" }} />
                    </InputAdornment>
                  ),
                },
              }}
            />
          </motion.div>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 6 }}>
        {/* Category filter */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "center", mb: 5 }}>
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              label={cat.label}
              icon={cat.icon ? <Box sx={{ display: "flex", alignItems: "center" }}>{cat.icon}</Box> : undefined}
              onClick={() => setActiveCategory(cat.id)}
              sx={{
                fontWeight: 700,
                fontSize: "0.9rem",
                py: 2.5,
                px: 0.5,
                bgcolor: activeCategory === cat.id ? cat.color : "white",
                color: activeCategory === cat.id ? "white" : "#78716C",
                border: `1px solid ${activeCategory === cat.id ? cat.color : "#E7E5E4"}`,
                "&:hover": { bgcolor: activeCategory === cat.id ? cat.color : "#FAFAF9" },
                transition: "all 0.2s",
              }}
            />
          ))}
        </Box>

        {/* Results count */}
        <Typography sx={{ color: "#78716C", mb: 3, textAlign: "center" }}>
          Showing {filtered.length} question{filtered.length !== 1 ? "s" : ""}
          {search && ` matching "${search}"`}
        </Typography>

        {/* Accordions */}
        <Grid container spacing={3} sx={{ justifyContent: "center" }}>
          <Grid size={{ xs: 12, md: 9 }}>
            {filtered.length === 0 ? (
              <Box sx={{ textAlign: "center", py: 8 }}>
                <Typography variant="h6" sx={{ color: "#78716C", mb: 2 }}>No questions found</Typography>
                <Button variant="contained" onClick={() => { setSearch(""); setActiveCategory("all"); }}
                  sx={{ bgcolor: "#1B4FDB", "&:hover": { bgcolor: "#1E40AF" } }}>
                  Clear Filters
                </Button>
              </Box>
            ) : (
              filtered.map((faq, i) => (
                <motion.div
                  key={faq.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                >
                  <Accordion
                    expanded={expanded === faq.id}
                    onChange={(_, isOpen) => setExpanded(isOpen ? faq.id : false)}
                    sx={{
                      mb: 1.5,
                      borderRadius: "12px !important",
                      "&:before": { display: "none" },
                      border: "1px solid #E7E5E4",
                      boxShadow: expanded === faq.id ? "0 4px 20px rgba(0,0,0,0.08)" : "none",
                    }}
                  >
                    <AccordionSummary expandIcon={<ExpandMoreIcon />} sx={{ px: 3, py: 0.5 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                        <Box sx={{
                          width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                          bgcolor: getCategoryColor(faq.category),
                        }} />
                        <Typography sx={{ fontWeight: 600, color: "#292524" }}>{faq.q}</Typography>
                      </Box>
                    </AccordionSummary>
                    <AccordionDetails sx={{ px: 3, pb: 3 }}>
                      <Typography sx={{ color: "#78716C", lineHeight: 1.8, pl: 2.5 }}>{faq.a}</Typography>
                    </AccordionDetails>
                  </Accordion>
                </motion.div>
              ))
            )}
          </Grid>
        </Grid>

        {/* Still have questions */}
        <Box sx={{ textAlign: "center", mt: 8, p: 5, bgcolor: "#1C1917", borderRadius: 4 }}>
          <Typography variant="h5" sx={{ fontWeight: 700, color: "white", mb: 1 }}>Still have questions?</Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.7)", mb: 3 }}>
            Can't find the answer you're looking for? Our support team is happy to help.
          </Typography>
          <Button variant="contained" size="large" onClick={() => router.push("/contact")}
            sx={{ bgcolor: "#1B4FDB", px: { xs: 2, md: 5 }, fontWeight: 700, "&:hover": { bgcolor: "#1E40AF" } }}>
            Contact Support
          </Button>
        </Box>
      </Container>
    </Box>
  );
}
