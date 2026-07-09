"use client";

import {
  Container, Box, Typography, Grid, Card, Chip, Avatar, TextField,
  InputAdornment, Button, Stack,
} from "@mui/material";
import { useState, useMemo } from "react";
import { motion } from "framer-motion";
import SearchIcon from "@mui/icons-material/Search";
import CalendarTodayIcon from "@mui/icons-material/CalendarToday";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import TrendingUpIcon from "@mui/icons-material/TrendingUp";
import WorkIcon from "@mui/icons-material/Work";
import PsychologyIcon from "@mui/icons-material/Psychology";
import CorporateFareIcon from "@mui/icons-material/CorporateFare";
import UpdateIcon from "@mui/icons-material/Update";
import { useRouter } from "next/navigation";
import { PublicNavbar } from "@/components/layout/PublicNavbar";

type BlogCategory = "all" | "career" | "industry" | "culture" | "product" | "ai";

const categories: { id: BlogCategory; label: string; icon: React.ReactNode; color: string }[] = [
  { id: "all", label: "All Posts", icon: null, color: "#78716C" },
  { id: "career", label: "Career Advice", icon: <WorkIcon fontSize="small" />, color: "#22c55e" },
  { id: "industry", label: "Industry Trends", icon: <TrendingUpIcon fontSize="small" />, color: "#1B4FDB" },
  { id: "culture", label: "Company Culture", icon: <CorporateFareIcon fontSize="small" />, color: "#ea580c" },
  { id: "product", label: "Product Updates", icon: <UpdateIcon fontSize="small" />, color: "#2563EB" },
  { id: "ai", label: "AI & Technology", icon: <PsychologyIcon fontSize="small" />, color: "#0891b2" },
];

const posts = [
  {
    id: "1", slug: "how-ai-matching-works",
    title: "How AI Semantic Matching Finds Your Perfect Job (Not Just Keywords)",
    excerpt: "Traditional job boards search for exact keyword matches. Our AI understands meaning — so 'React.js' and 'ReactJS' are the same, and 'Backend Engineer' matches 'Node.js Developer'. Here's the technical story.",
    category: "ai" as BlogCategory,
    author: { name: "Sara Tesfaye", avatar: "ST", color: "#2563EB" },
    date: "2024-11-15", readTime: "8 min read",
    tags: ["AI", "Matching", "NLP", "pgvector"],
    featured: true,
    color: "#2563EB",
  },
  {
    id: "2", slug: "top-skills-2025-ethiopia",
    title: "Top 15 In-Demand Tech Skills in Ethiopia and East Africa for 2025",
    excerpt: "We analyzed 50,000+ job postings across Ethiopia, Kenya, and Nigeria to identify the skills employers are actively paying premium salaries for. Python, cloud, and AI skills dominate the list.",
    category: "industry" as BlogCategory,
    author: { name: "Daniel Bekele", avatar: "DB", color: "#1B4FDB" },
    date: "2024-11-08", readTime: "6 min read",
    tags: ["Skills", "2025", "East Africa", "Salary"],
    featured: true,
    color: "#1B4FDB",
  },
  {
    id: "3", slug: "skill-gap-analysis-guide",
    title: "How to Use Skill Gap Analysis to Accelerate Your Career",
    excerpt: "Your skill gap report tells you exactly which skills stand between you and your dream job. This guide shows you how to read it, prioritize what to learn, and create a 90-day upskilling plan.",
    category: "career" as BlogCategory,
    author: { name: "Meron Haile", avatar: "MH", color: "#ea580c" },
    date: "2024-10-28", readTime: "10 min read",
    tags: ["Career Growth", "Skill Gap", "Learning"],
    featured: false,
    color: "#ea580c",
  },
  {
    id: "4", slug: "resume-ai-parsing",
    title: "5 Things That Make Your Resume Invisible to AI Screening Systems",
    excerpt: "Most modern hiring platforms use AI to screen resumes before a human ever reads them. These 5 common mistakes could be causing yours to be filtered out automatically — and how to fix each one.",
    category: "career" as BlogCategory,
    author: { name: "Tigist Wolde", avatar: "TW", color: "#0891b2" },
    date: "2024-10-18", readTime: "7 min read",
    tags: ["Resume", "ATS", "Job Search Tips"],
    featured: false,
    color: "#0891b2",
  },
  {
    id: "5", slug: "employer-ai-ranking-guide",
    title: "A Recruiter's Guide to AI Candidate Ranking: What the Score Actually Means",
    excerpt: "The AI match score isn't magic — it's measurable. This guide explains exactly how candidates are ranked, what factors influence the score, and how to set up your job posting to attract better matches.",
    category: "product" as BlogCategory,
    author: { name: "Yonas Alemu", avatar: "YA", color: "#dc2626" },
    date: "2024-10-05", readTime: "9 min read",
    tags: ["Employers", "AI Ranking", "Hiring"],
    featured: false,
    color: "#dc2626",
  },
  {
    id: "6", slug: "remote-work-africa-2025",
    title: "Remote Work in Africa: Which Countries Are Winning and Why",
    excerpt: "Remote work adoption in Sub-Saharan Africa grew 340% between 2022 and 2024. We break down the infrastructure, policy, and talent factors driving this shift and what it means for your job search.",
    category: "industry" as BlogCategory,
    author: { name: "Abebe Girma", avatar: "AG", color: "#1B4FDB" },
    date: "2024-09-22", readTime: "12 min read",
    tags: ["Remote Work", "Africa", "Trends"],
    featured: false,
    color: "#1B4FDB",
  },
  {
    id: "7", slug: "company-culture-hiring",
    title: "Why Culture Fit is Both Important and Overrated in Hiring",
    excerpt: "The concept of 'culture fit' is often used as a proxy for bias. We explore the research on culture fit vs. culture add, and how to evaluate company culture without filtering out diversity.",
    category: "culture" as BlogCategory,
    author: { name: "Meron Haile", avatar: "MH", color: "#ea580c" },
    date: "2024-09-10", readTime: "8 min read",
    tags: ["Culture", "Diversity", "Hiring"],
    featured: false,
    color: "#ea580c",
  },
  {
    id: "8", slug: "new-career-roadmap-feature",
    title: "New Feature: AI Career Roadmap — See Your Path to Senior in 3 Years",
    excerpt: "Today we're launching Career Roadmap — a visual tool that maps your current skills to your target role and shows exactly what you need to learn, in what order, to get there.",
    category: "product" as BlogCategory,
    author: { name: "Sara Tesfaye", avatar: "ST", color: "#2563EB" },
    date: "2024-08-28", readTime: "4 min read",
    tags: ["Product", "New Feature", "Career Path"],
    featured: false,
    color: "#2563EB",
  },
  {
    id: "9", slug: "salary-negotiation-east-africa",
    title: "How to Negotiate Your Salary in East Africa: Data-Backed Strategies",
    excerpt: "We surveyed 2,400 professionals across Ethiopia, Kenya, and Rwanda about salary negotiations. Here's what worked, what didn't, and the scripts that actually got people raises.",
    category: "career" as BlogCategory,
    author: { name: "Tigist Wolde", avatar: "TW", color: "#0891b2" },
    date: "2024-08-12", readTime: "11 min read",
    tags: ["Salary", "Negotiation", "Career"],
    featured: false,
    color: "#0891b2",
  },
];

function PostCard({ post, index }: { post: typeof posts[0]; index: number }) {
  const router = useRouter();
  const catColor = categories.find((c) => c.id === post.category)?.color ?? "#78716C";
  const catLabel = categories.find((c) => c.id === post.category)?.label ?? post.category;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.07 }}
      whileHover={{ y: -4 }}
      style={{ height: "100%" }}
    >
      <Card
        sx={{ height: "100%", borderRadius: 3, cursor: "pointer", border: "1px solid #E7E5E4", display: "flex", flexDirection: "column" }}
        onClick={() => router.push(`/blog/${post.slug}`)}
      >
        {/* Color banner */}
        <Box sx={{ height: 6, bgcolor: catColor, flexShrink: 0 }} />
        <Box sx={{ p: 3, display: "flex", flexDirection: "column", flexGrow: 1 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
            <Chip label={catLabel} size="small" sx={{ bgcolor: catColor + "18", color: catColor, fontWeight: 700, fontSize: "0.72rem" }} />
            {post.featured && <Chip label="Featured" size="small" sx={{ bgcolor: "#fef3c7", color: "#d97706", fontWeight: 700, fontSize: "0.72rem" }} />}
          </Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1.5, lineHeight: 1.4, color: "#292524", flexGrow: 1 }}>
            {post.title}
          </Typography>
          <Typography variant="body2" sx={{ color: "#78716C", mb: 2, lineHeight: 1.6 }}>
            {post.excerpt.slice(0, 120)}…
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.5, mb: 2 }}>
            {post.tags.slice(0, 3).map((t) => (
              <Chip key={t} label={t} size="small" sx={{ bgcolor: "#f1f5f9", color: "#44403C", fontSize: "0.7rem" }} />
            ))}
          </Box>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderTop: "1px solid #f1f5f9", pt: 2 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Avatar sx={{ width: 28, height: 28, bgcolor: post.author.color, fontSize: "0.65rem", fontWeight: 700 }}>
                {post.author.avatar}
              </Avatar>
              <Typography variant="caption" sx={{ fontWeight: 600, color: "#44403C" }}>{post.author.name}</Typography>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <CalendarTodayIcon sx={{ fontSize: 11, color: "#A8A29E" }} />
                <Typography variant="caption" sx={{ color: "#A8A29E" }}>
                  {new Date(post.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                </Typography>
              </Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.3 }}>
                <AccessTimeIcon sx={{ fontSize: 11, color: "#A8A29E" }} />
                <Typography variant="caption" sx={{ color: "#A8A29E" }}>{post.readTime}</Typography>
              </Box>
            </Box>
          </Box>
        </Box>
      </Card>
    </motion.div>
  );
}

export default function BlogPage() {
  const router = useRouter();
  const [activeCategory, setActiveCategory] = useState<BlogCategory>("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    let list = posts;
    if (activeCategory !== "all") list = list.filter((p) => p.category === activeCategory);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter((p) => p.title.toLowerCase().includes(q) || p.excerpt.toLowerCase().includes(q) || p.tags.some((t) => t.toLowerCase().includes(q)));
    }
    return list;
  }, [activeCategory, search]);

  const featured = posts.filter((p) => p.featured).slice(0, 2);

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      <PublicNavbar />
      {/* Hero */}
      <Box sx={{ background: "linear-gradient(135deg, #1C1917 0%, #292524 60%, #1C1917 100%)", color: "white", py: { xs: 8, md: 10 }, textAlign: "center" }}>
        <Container maxWidth="md">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Typography variant="h2" sx={{ fontWeight: 900, mb: 2, fontSize: { xs: "2rem", md: "2.8rem" } }}>
              Resources & Blog
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.8, fontWeight: 400, mb: 4 }}>
              Career advice, industry trends, product updates, and AI insights for the African job market.
            </Typography>
            <TextField
              placeholder="Search articles..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ bgcolor: "white", borderRadius: 2, width: { xs: "100%", sm: 440 }, "& .MuiOutlinedInput-root": { borderRadius: 2 } }}
              slotProps={{
                input: {
                  startAdornment: <InputAdornment position="start"><SearchIcon sx={{ color: "#78716C" }} /></InputAdornment>,
                },
              }}
            />
          </motion.div>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 6 }}>
        {/* Featured posts */}
        {!search && activeCategory === "all" && (
          <Box sx={{ mb: 6 }}>
            <Typography variant="h5" sx={{ fontWeight: 800, mb: 3 }}>Featured Posts</Typography>
            <Grid container spacing={3}>
              {featured.map((post, i) => (
                <Grid key={post.id} size={{ xs: 12, md: 6 }}>
                  <motion.div whileHover={{ y: -4 }} style={{ height: "100%" }}>
                    <Card
                      sx={{ height: "100%", borderRadius: 3, cursor: "pointer", border: `2px solid ${post.color}22`, display: "flex", flexDirection: "column" }}
                      onClick={() => router.push(`/blog/${post.slug}`)}
                    >
                      <Box sx={{ height: 8, bgcolor: post.color }} />
                      <Box sx={{ p: 4, flexGrow: 1, display: "flex", flexDirection: "column" }}>
                        <Chip label="⭐ Featured" sx={{ alignSelf: "flex-start", bgcolor: "#fef3c7", color: "#d97706", fontWeight: 700, mb: 2 }} />
                        <Typography variant="h5" sx={{ fontWeight: 800, mb: 2, lineHeight: 1.35, color: "#292524" }}>{post.title}</Typography>
                        <Typography variant="body1" sx={{ color: "#78716C", mb: 3, lineHeight: 1.7, flexGrow: 1 }}>{post.excerpt.slice(0, 180)}…</Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                          <Avatar sx={{ width: 32, height: 32, bgcolor: post.author.color, fontSize: "0.7rem", fontWeight: 700 }}>{post.author.avatar}</Avatar>
                          <Box>
                            <Typography variant="body2" sx={{ fontWeight: 600 }}>{post.author.name}</Typography>
                            <Typography variant="caption" sx={{ color: "#A8A29E" }}>{post.readTime}</Typography>
                          </Box>
                        </Box>
                      </Box>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        )}

        {/* Category filter */}
        <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, mb: 4 }}>
          {categories.map((cat) => (
            <Chip
              key={cat.id}
              label={cat.label}
              onClick={() => setActiveCategory(cat.id)}
              sx={{
                fontWeight: 700,
                py: 2.5,
                bgcolor: activeCategory === cat.id ? cat.color : "white",
                color: activeCategory === cat.id ? "white" : "#78716C",
                border: `1px solid ${activeCategory === cat.id ? cat.color : "#E7E5E4"}`,
                "&:hover": { bgcolor: activeCategory === cat.id ? cat.color : "#FAFAF9" },
                transition: "all 0.2s",
              }}
            />
          ))}
        </Box>

        <Typography sx={{ color: "#78716C", mb: 3 }}>
          {filtered.length} article{filtered.length !== 1 ? "s" : ""}
          {search && ` matching "${search}"`}
        </Typography>

        {/* Posts grid */}
        {filtered.length === 0 ? (
          <Box sx={{ textAlign: "center", py: 8 }}>
            <Typography variant="h6" sx={{ color: "#78716C", mb: 2 }}>No articles found</Typography>
            <Button variant="contained" onClick={() => { setSearch(""); setActiveCategory("all"); }}
              sx={{ bgcolor: "#1B4FDB", "&:hover": { bgcolor: "#1E40AF" } }}>Clear Filters</Button>
          </Box>
        ) : (
          <Grid container spacing={3}>
            {filtered.map((post, i) => (
              <Grid key={post.id} size={{ xs: 12, sm: 6, md: 4 }}>
                <PostCard post={post} index={i} />
              </Grid>
            ))}
          </Grid>
        )}

        {/* Newsletter */}
        <Box sx={{ mt: 8, p: { xs: 3, md: 5 }, bgcolor: "#1C1917", borderRadius: 4, textAlign: "center" }}>
          <Typography variant="h5" sx={{ fontWeight: 800, color: "white", mb: 1 }}>
            Get New Articles in Your Inbox
          </Typography>
          <Typography sx={{ color: "rgba(255,255,255,0.7)", mb: 3 }}>
            Career tips, industry trends, and platform updates — weekly, no spam.
          </Typography>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ justifyContent: "center", maxWidth: 500, mx: "auto" }}>
            <TextField placeholder="your@email.com" size="small" sx={{ bgcolor: "white", borderRadius: 2, flex: 1, "& .MuiOutlinedInput-root": { borderRadius: 2 } }} />
            <Button variant="contained" sx={{ bgcolor: "#1B4FDB", fontWeight: 700, px: 3, "&:hover": { bgcolor: "#1E40AF" }, whiteSpace: "nowrap" }}>
              Subscribe Free
            </Button>
          </Stack>
        </Box>
      </Container>
    </Box>
  );
}
