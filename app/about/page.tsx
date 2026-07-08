"use client";

import {
  Container, Box, Typography, Grid, Card, Avatar, Chip, Stack, Button, Divider,
} from "@mui/material";
import { motion } from "framer-motion";
import WorkIcon from "@mui/icons-material/Work";
import PsychologyIcon from "@mui/icons-material/Psychology";
import GroupsIcon from "@mui/icons-material/Groups";
import EmojiEventsIcon from "@mui/icons-material/EmojiEvents";
import SecurityIcon from "@mui/icons-material/Security";
import PublicIcon from "@mui/icons-material/Public";
import LightbulbIcon from "@mui/icons-material/Lightbulb";
import HandshakeIcon from "@mui/icons-material/Handshake";
import { useRouter } from "next/navigation";

const SectionWrapper = ({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 40 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, amount: 0.15 }}
    transition={{ duration: 0.6, delay }}
  >
    {children}
  </motion.div>
);

const team = [
  { name: "Abebe Girma", role: "CEO & Co-Founder", avatar: "AG", color: "#1B4FDB", bio: "10+ years in AI and recruitment technology." },
  { name: "Sara Tesfaye", role: "CTO & Co-Founder", avatar: "ST", color: "#2563EB", bio: "ML engineer with expertise in NLP and semantic search." },
  { name: "Daniel Bekele", role: "Head of Product", avatar: "DB", color: "#059669", bio: "Built products used by 2M+ users across Africa." },
  { name: "Meron Haile", role: "Head of Design", avatar: "MH", color: "#ea580c", bio: "Passionate about accessible, beautiful interfaces." },
  { name: "Yonas Alemu", role: "Lead Engineer", avatar: "YA", color: "#dc2626", bio: "Full-stack engineer specializing in distributed systems." },
  { name: "Tigist Wolde", role: "Head of Growth", avatar: "TW", color: "#0891b2", bio: "Scaled B2B SaaS platforms across East Africa." },
];

const values = [
  { icon: <LightbulbIcon sx={{ fontSize: 36 }} />, title: "Innovation First", description: "We apply cutting-edge AI to solve real employment challenges in emerging markets.", color: "#1B4FDB" },
  { icon: <HandshakeIcon sx={{ fontSize: 36 }} />, title: "Transparency", description: "Every AI recommendation explains its reasoning — no black boxes.", color: "#2563EB" },
  { icon: <PublicIcon sx={{ fontSize: 36 }} />, title: "Inclusive Access", description: "Job seeking should be free and fair. AI levels the playing field.", color: "#059669" },
  { icon: <SecurityIcon sx={{ fontSize: 36 }} />, title: "Privacy by Design", description: "Your data is yours. We never sell it. You control what employers see.", color: "#ea580c" },
];

const stats = [
  { number: "500K+", label: "Active Users" },
  { number: "10K+", label: "Partner Companies" },
  { number: "95%", label: "Match Accuracy" },
  { number: "3x", label: "Faster Hiring" },
];

const techStack = [
  "Next.js 16", "TypeScript", "PostgreSQL + pgvector", "Drizzle ORM",
  "Redis + BullMQ", "MUI v6", "Redux Toolkit", "@xenova/transformers",
  "Sentry", "Resend", "UploadThing", "Vercel",
];

export default function AboutPage() {
  const router = useRouter();

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      {/* Hero */}
      <Box
        sx={{
          background: "linear-gradient(135deg, #1C1917 0%, #292524 60%, #1C1917 100%)",
          color: "white",
          py: { xs: 8, md: 12 },
          textAlign: "center",
        }}
      >
        <Container maxWidth="md">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Box sx={{ display: "flex", justifyContent: "center", mb: 3 }}>
              <WorkIcon sx={{ fontSize: 56, color: "#1B4FDB" }} />
            </Box>
            <Typography variant="h2" sx={{ fontWeight: 900, mb: 2, fontSize: { xs: "2rem", md: "3rem" } }}>
              Our Mission: Employment Intelligence for Africa
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.85, mb: 4, lineHeight: 1.7, fontWeight: 400 }}>
              We're building the infrastructure that connects talented professionals with the right opportunities — using AI that understands skills semantically, not just as keywords.
            </Typography>
            <Button
              variant="contained"
              size="large"
              onClick={() => router.push("/register")}
              sx={{ bgcolor: "#1B4FDB", px: { xs: 2, md: 5 }, py: 1.5, fontWeight: 700, "&:hover": { bgcolor: "#1E40AF" } }}
            >
              Join the Platform
            </Button>
          </motion.div>
        </Container>
      </Box>

      {/* Stats */}
      <Box sx={{ bgcolor: "#1B4FDB", py: 5 }}>
        <Container>
          <Grid container spacing={3} sx={{ justifyContent: "center" }}>
            {stats.map((s) => (
              <Grid key={s.label} size={{ xs: 6, md: 3 }} sx={{ textAlign: "center" }}>
                <Typography variant="h3" sx={{ fontWeight: 900, color: "white", mb: 0.5 }}>{s.number}</Typography>
                <Typography sx={{ color: "rgba(255,255,255,0.8)", fontWeight: 500 }}>{s.label}</Typography>
              </Grid>
            ))}
          </Grid>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 8 }}>
        {/* Story */}
        <SectionWrapper>
          <Grid container spacing={6} sx={{ alignItems: "center", mb: 8 }}>
            <Grid size={{ xs: 12, md: 6 }}>
              <Chip label="Our Story" sx={{ bgcolor: "#eff6ff", color: "#1B4FDB", fontWeight: 700, mb: 2 }} />
              <Typography variant="h3" sx={{ fontWeight: 800, mb: 3, lineHeight: 1.3 }}>
                Built by Africans, for African Talent
              </Typography>
              <Typography variant="body1" sx={{ color: "#78716C", mb: 2, lineHeight: 1.8 }}>
                We founded AI Job Match after watching brilliant engineers, designers, and managers in Ethiopia struggle to find roles that matched their actual capabilities — while employers couldn't find the candidates they needed.
              </Typography>
              <Typography variant="body1" sx={{ color: "#78716C", mb: 2, lineHeight: 1.8 }}>
                Traditional job boards rely on keyword matching. A recruiter searches "React" and misses every developer who wrote "ReactJS" or "React.js." Our platform uses semantic embeddings to understand that these mean the same thing — and much more.
              </Typography>
              <Typography variant="body1" sx={{ color: "#78716C", lineHeight: 1.8 }}>
                Today we serve 500,000+ users across Ethiopia, Kenya, Nigeria, and beyond — and we're just getting started.
              </Typography>
            </Grid>
            <Grid size={{ xs: 12, md: 6 }}>
              <Box sx={{ bgcolor: "#1C1917", borderRadius: 4, p: 4, color: "white" }}>
                <Typography variant="h6" sx={{ fontWeight: 700, mb: 3, color: "#60a5fa" }}>
                  Our Technology Philosophy
                </Typography>
                {[
                  { icon: <PsychologyIcon />, label: "AI understands meaning, not just words" },
                  { icon: <SecurityIcon />, label: "Every AI decision is explainable" },
                  { icon: <PublicIcon />, label: "Built for emerging market talent" },
                  { icon: <GroupsIcon />, label: "Scales from startup to enterprise" },
                ].map((item) => (
                  <Box key={item.label} sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                    <Box sx={{ color: "#60a5fa" }}>{item.icon}</Box>
                    <Typography sx={{ color: "rgba(255,255,255,0.85)" }}>{item.label}</Typography>
                  </Box>
                ))}
              </Box>
            </Grid>
          </Grid>
        </SectionWrapper>

        {/* Values */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center", mb: 1 }}>Our Values</Typography>
            <Typography sx={{ color: "#78716C", textAlign: "center", mb: 5 }}>The principles that guide every decision we make</Typography>
            <Grid container spacing={3}>
              {values.map((v) => (
                <Grid key={v.title} size={{ xs: 12, sm: 6, md: 3 }}>
                  <motion.div whileHover={{ y: -6 }} transition={{ duration: 0.25 }}>
                    <Card sx={{ p: 3, height: "100%", borderTop: `4px solid ${v.color}`, borderRadius: 3 }}>
                      <Box sx={{ color: v.color, mb: 2 }}>{v.icon}</Box>
                      <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{v.title}</Typography>
                      <Typography variant="body2" sx={{ color: "#78716C", lineHeight: 1.6 }}>{v.description}</Typography>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        </SectionWrapper>

        {/* Team */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center", mb: 1 }}>Meet the Team</Typography>
            <Typography sx={{ color: "#78716C", textAlign: "center", mb: 5 }}>The people building the future of African recruitment</Typography>
            <Grid container spacing={3}>
              {team.map((member) => (
                <Grid key={member.name} size={{ xs: 12, sm: 6, md: 4 }}>
                  <motion.div whileHover={{ y: -4 }} transition={{ duration: 0.2 }}>
                    <Card sx={{ p: 3, textAlign: "center", borderRadius: 3, height: "100%" }}>
                      <Avatar sx={{ width: 72, height: 72, bgcolor: member.color, fontSize: "1.3rem", fontWeight: 800, mx: "auto", mb: 2 }}>
                        {member.avatar}
                      </Avatar>
                      <Typography variant="h6" sx={{ fontWeight: 700 }}>{member.name}</Typography>
                      <Typography variant="body2" sx={{ color: member.color, fontWeight: 600, mb: 1 }}>{member.role}</Typography>
                      <Typography variant="body2" sx={{ color: "#78716C" }}>{member.bio}</Typography>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        </SectionWrapper>

        {/* Tech Stack */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center", mb: 1 }}>Our Technology Stack</Typography>
            <Typography sx={{ color: "#78716C", textAlign: "center", mb: 4 }}>
              Built on modern, production-grade open source tools
            </Typography>
            <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5, justifyContent: "center" }}>
              {techStack.map((tech) => (
                <Chip
                  key={tech}
                  label={tech}
                  sx={{ bgcolor: "#eff6ff", color: "#1B4FDB", fontWeight: 600, fontSize: "0.9rem", py: 2.5, px: 1 }}
                />
              ))}
            </Box>
          </Box>
        </SectionWrapper>

        {/* Press */}
        <SectionWrapper delay={0.1}>
          <Card sx={{ p: 4, bgcolor: "#FAFAF9", borderRadius: 4, textAlign: "center", mb: 8 }}>
            <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Press & Recognition</Typography>
            <Typography sx={{ color: "#78716C", mb: 3 }}>AI Job Match has been recognized by leading tech and business publications</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "center", flexWrap: "wrap" }}>
              {["TechCabal", "Disrupt Africa", "Iceaddis", "Ethiopian Business Review", "Andela Network"].map((pub) => (
                <Chip key={pub} label={pub} variant="outlined" sx={{ fontWeight: 600, borderColor: "#1B4FDB", color: "#1B4FDB" }} />
              ))}
            </Stack>
          </Card>
        </SectionWrapper>

        {/* CTA */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ textAlign: "center", py: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, mb: 2 }}>Ready to Join Our Mission?</Typography>
            <Typography sx={{ color: "#78716C", mb: 4 }}>Whether you're seeking a job or hiring talent, we're here to help.</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "center" }}>
              <Button variant="contained" size="large" onClick={() => router.push("/register")}
                sx={{ bgcolor: "#1B4FDB", px: 4, fontWeight: 700, "&:hover": { bgcolor: "#1E40AF" } }}>
                Get Started Free
              </Button>
              <Button variant="outlined" size="large" onClick={() => router.push("/contact")}
                sx={{ borderColor: "#1B4FDB", color: "#1B4FDB", px: 4, fontWeight: 700 }}>
                Contact Us
              </Button>
            </Stack>
          </Box>
        </SectionWrapper>
      </Container>
    </Box>
  );
}
