"use client";

import {
  Container, Box, Typography, Grid, Card, Button, Chip, Stack, Divider,
  Table, TableBody, TableCell, TableHead, TableRow, Paper,
} from "@mui/material";
import { motion } from "framer-motion";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import CancelIcon from "@mui/icons-material/Cancel";
import WorkIcon from "@mui/icons-material/Work";
import StarIcon from "@mui/icons-material/Star";
import BusinessIcon from "@mui/icons-material/Business";
import PersonIcon from "@mui/icons-material/Person";
import { useRouter } from "next/navigation";
import { PublicNavbar } from "@/components/layout/PublicNavbar";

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

const seekerFeatures = [
  "Unlimited job applications",
  "AI match score on every job",
  "Skill gap analysis",
  "Career path visualization",
  "Resume intelligence report",
  "Saved jobs & searches",
  "Real-time job alerts",
  "Application tracking",
  "Market salary insights",
];

const employerPlans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    color: "#78716C",
    bgColor: "#FAFAF9",
    features: {
      jobPosts: "3 / month",
      aiRanking: true,
      talentPool: false,
      analytics: "Basic",
      apiAccess: false,
      support: "Email",
      candidateExport: false,
      bulkActions: false,
      teamSeats: "1",
    },
    cta: "Get Started",
    popular: false,
  },
  {
    name: "Professional",
    price: "$99",
    period: "/month",
    color: "#1B4FDB",
    bgColor: "#eff6ff",
    features: {
      jobPosts: "20 / month",
      aiRanking: true,
      talentPool: true,
      analytics: "Advanced",
      apiAccess: false,
      support: "Priority",
      candidateExport: true,
      bulkActions: true,
      teamSeats: "5",
    },
    cta: "Start Free Trial",
    popular: true,
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    color: "#2563EB",
    bgColor: "#faf5ff",
    features: {
      jobPosts: "Unlimited",
      aiRanking: true,
      talentPool: true,
      analytics: "Custom",
      apiAccess: true,
      support: "Dedicated",
      candidateExport: true,
      bulkActions: true,
      teamSeats: "Unlimited",
    },
    cta: "Contact Sales",
    popular: false,
  },
];

const comparisonRows = [
  { feature: "Job Posts / Month", free: "3", pro: "20", enterprise: "Unlimited" },
  { feature: "AI Candidate Ranking", free: true, pro: true, enterprise: true },
  { feature: "Talent Pool Access", free: false, pro: true, enterprise: true },
  { feature: "Analytics Dashboard", free: "Basic", pro: "Advanced", enterprise: "Custom" },
  { feature: "Bulk Resume Export", free: false, pro: true, enterprise: true },
  { feature: "Bulk Status Updates", free: false, pro: true, enterprise: true },
  { feature: "Team Seats", free: "1", pro: "5", enterprise: "Unlimited" },
  { feature: "API Access", free: false, pro: false, enterprise: true },
  { feature: "Support", free: "Email", pro: "Priority", enterprise: "Dedicated" },
  { feature: "Custom Integrations", free: false, pro: false, enterprise: true },
  { feature: "SLA Guarantee", free: false, pro: false, enterprise: true },
];

const faqs = [
  { q: "Is AI Job Match really free for job seekers?", a: "Yes — 100% free, forever. Job seekers get unlimited access to AI matching, skill gap analysis, career intelligence, and application tracking at no cost." },
  { q: "Can I switch plans at any time?", a: "Absolutely. Upgrade or downgrade your employer plan any time. Changes take effect at the start of the next billing cycle." },
  { q: "What payment methods do you accept?", a: "We accept all major credit cards, M-Pesa, and bank transfer for annual plans. Enterprise clients can request invoice billing." },
  { q: "Is there a free trial for paid plans?", a: "The Professional plan includes a 14-day free trial — no credit card required. Try all features before committing." },
  { q: "What does 'AI Candidate Ranking' mean?", a: "Every applicant to your job posting receives a match score calculated by our semantic AI engine. Candidates are automatically ranked by how well their skills align with your requirements." },
];

function CheckOrX({ value }: { value: boolean | string }) {
  if (typeof value === "string") return <Typography sx={{ fontWeight: 600 }}>{value}</Typography>;
  return value
    ? <CheckCircleIcon sx={{ color: "#22c55e", fontSize: 22 }} />
    : <CancelIcon sx={{ color: "#E7E5E4", fontSize: 22 }} />;
}

export default function PricingPage() {
  const router = useRouter();

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      <PublicNavbar />
      {/* Hero */}
      <Box sx={{ background: "linear-gradient(135deg, #1C1917 0%, #292524 60%, #1C1917 100%)", color: "white", py: { xs: 8, md: 10 }, textAlign: "center" }}>
        <Container maxWidth="md">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Chip label="Simple, Transparent Pricing" sx={{ bgcolor: "rgba(37,99,235,0.3)", color: "#93c5fd", fontWeight: 700, mb: 3, border: "1px solid rgba(147,197,253,0.3)" }} />
            <Typography variant="h2" sx={{ fontWeight: 900, mb: 2, fontSize: { xs: "2rem", md: "3rem" } }}>
              Choose the Plan That Works for You
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.8, fontWeight: 400, mb: 2 }}>
              Job seekers are always free. Employers choose the plan that fits their hiring needs.
            </Typography>
          </motion.div>
        </Container>
      </Box>

      <Container maxWidth="lg" sx={{ py: 8 }}>
        {/* Job Seeker — Always Free */}
        <SectionWrapper>
          <Card sx={{ p: { xs: 3, md: 5 }, mb: 8, borderRadius: 4, border: "2px solid #22c55e", position: "relative", overflow: "visible" }}>
            <Chip label="✓ Always Free" sx={{ position: "absolute", top: -14, left: 32, bgcolor: "#22c55e", color: "white", fontWeight: 800, fontSize: "0.85rem" }} />
            <Grid container spacing={4} sx={{ alignItems: "center" }}>
              <Grid size={{ xs: 12, md: 5 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 2 }}>
                  <PersonIcon sx={{ fontSize: 40, color: "#22c55e" }} />
                  <Box>
                    <Typography variant="h4" sx={{ fontWeight: 900 }}>For Job Seekers</Typography>
                    <Typography variant="h5" sx={{ fontWeight: 800, color: "#22c55e" }}>$0 forever</Typography>
                  </Box>
                </Box>
                <Typography sx={{ color: "#78716C", mb: 3, lineHeight: 1.7 }}>
                  Every job seeker gets full access to all AI-powered tools. Finding your dream job should never cost money.
                </Typography>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  onClick={() => router.push("/register")}
                  sx={{ bgcolor: "#22c55e", color: "white", fontWeight: 700, py: 1.5, "&:hover": { bgcolor: "#16a34a" } }}
                >
                  Create Free Account
                </Button>
              </Grid>
              <Grid size={{ xs: 12, md: 7 }}>
                <Grid container spacing={1}>
                  {seekerFeatures.map((f) => (
                    <Grid key={f} size={{ xs: 12, sm: 6 }}>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, py: 0.5 }}>
                        <CheckCircleIcon sx={{ color: "#22c55e", fontSize: 18, flexShrink: 0 }} />
                        <Typography variant="body2" sx={{ fontWeight: 500 }}>{f}</Typography>
                      </Box>
                    </Grid>
                  ))}
                </Grid>
              </Grid>
            </Grid>
          </Card>
        </SectionWrapper>

        {/* Employer Plans */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 2, mb: 1, justifyContent: "center" }}>
              <BusinessIcon sx={{ fontSize: 32, color: "#1B4FDB" }} />
              <Typography variant="h4" sx={{ fontWeight: 800 }}>For Employers</Typography>
            </Box>
            <Typography sx={{ color: "#78716C", textAlign: "center", mb: 5 }}>Scale your hiring with AI-powered recruitment tools</Typography>
            <Grid container spacing={3} sx={{ justifyContent: "center" }}>
              {employerPlans.map((plan, i) => (
                <Grid key={plan.name} size={{ xs: 12, md: 4 }}>
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ delay: i * 0.1 }}
                    whileHover={{ y: -6 }}
                  >
                    <Card
                      sx={{
                        p: 4,
                        height: "100%",
                        borderRadius: 4,
                        border: plan.popular ? `2px solid ${plan.color}` : "1px solid #E7E5E4",
                        position: "relative",
                        overflow: "visible",
                        bgcolor: plan.popular ? plan.bgColor : "white",
                      }}
                    >
                      {plan.popular && (
                        <Chip
                          label="⭐ Most Popular"
                          sx={{ position: "absolute", top: -14, left: "50%", transform: "translateX(-50%)", bgcolor: plan.color, color: "white", fontWeight: 800, fontSize: "0.8rem" }}
                        />
                      )}
                      <Box sx={{ mb: 3 }}>
                        <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5, color: plan.color }}>{plan.name}</Typography>
                        <Box sx={{ display: "flex", alignItems: "baseline", gap: 0.5 }}>
                          <Typography variant="h3" sx={{ fontWeight: 900 }}>{plan.price}</Typography>
                          {plan.period && <Typography sx={{ color: "#78716C" }}>{plan.period}</Typography>}
                        </Box>
                      </Box>
                      <Divider sx={{ mb: 3 }} />
                      <Stack spacing={1.5} sx={{ mb: 4 }}>
                        {[
                          ["Job Posts / Month", plan.features.jobPosts],
                          ["AI Candidate Ranking", plan.features.aiRanking],
                          ["Talent Pool", plan.features.talentPool],
                          ["Analytics", plan.features.analytics],
                          ["Bulk Export & Actions", plan.features.bulkActions],
                          ["API Access", plan.features.apiAccess],
                          ["Team Seats", plan.features.teamSeats],
                          ["Support", plan.features.support],
                        ].map(([label, val]) => (
                          <Box key={String(label)} sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                            <Typography variant="body2" sx={{ color: "#78716C" }}>{String(label)}</Typography>
                            {typeof val === "boolean" ? (
                              val ? <CheckCircleIcon sx={{ color: "#22c55e", fontSize: 18 }} /> : <CancelIcon sx={{ color: "#E7E5E4", fontSize: 18 }} />
                            ) : (
                              <Typography variant="body2" sx={{ fontWeight: 700, color: "#292524" }}>{String(val)}</Typography>
                            )}
                          </Box>
                        ))}
                      </Stack>
                      <Button
                        variant={plan.popular ? "contained" : "outlined"}
                        fullWidth
                        size="large"
                        onClick={() => plan.name === "Enterprise" ? router.push("/contact") : router.push("/register")}
                        sx={{
                          bgcolor: plan.popular ? plan.color : undefined,
                          borderColor: plan.color,
                          color: plan.popular ? "white" : plan.color,
                          fontWeight: 700,
                          py: 1.5,
                          "&:hover": { bgcolor: plan.popular ? "#1E40AF" : `${plan.color}11` },
                        }}
                      >
                        {plan.cta}
                      </Button>
                    </Card>
                  </motion.div>
                </Grid>
              ))}
            </Grid>
          </Box>
        </SectionWrapper>

        {/* Comparison Table */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center", mb: 1 }}>Full Feature Comparison</Typography>
            <Typography sx={{ color: "#78716C", textAlign: "center", mb: 4 }}>See exactly what each plan includes</Typography>
            <Paper sx={{ borderRadius: 3, overflow: "hidden", border: "1px solid #E7E5E4" }}>
              <Table>
                <TableHead>
                  <TableRow sx={{ bgcolor: "#1C1917" }}>
                    <TableCell sx={{ color: "white", fontWeight: 700, fontSize: "0.95rem" }}>Feature</TableCell>
                    {employerPlans.map((p) => (
                      <TableCell key={p.name} align="center" sx={{ color: p.popular ? "#fbbf24" : "white", fontWeight: 800, fontSize: "0.95rem" }}>
                        {p.name} {p.popular && "⭐"}
                      </TableCell>
                    ))}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {comparisonRows.map((row, i) => (
                    <TableRow key={row.feature} sx={{ bgcolor: i % 2 === 0 ? "white" : "#FAFAF9", "&:hover": { bgcolor: "#eff6ff" } }}>
                      <TableCell sx={{ fontWeight: 600, color: "#292524" }}>{row.feature}</TableCell>
                      {[row.free, row.pro, row.enterprise].map((val, j) => (
                        <TableCell key={j} align="center">
                          <Box sx={{ display: "flex", justifyContent: "center" }}>
                            <CheckOrX value={val as boolean | string} />
                          </Box>
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Paper>
          </Box>
        </SectionWrapper>

        {/* FAQ */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ mb: 8 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, textAlign: "center", mb: 5 }}>Pricing FAQ</Typography>
            <Grid container spacing={3}>
              {faqs.map((faq) => (
                <Grid key={faq.q} size={{ xs: 12, md: 6 }}>
                  <Card sx={{ p: 3, height: "100%", borderRadius: 3 }}>
                    <Typography variant="subtitle1" sx={{ fontWeight: 700, mb: 1, color: "#292524" }}>{faq.q}</Typography>
                    <Typography variant="body2" sx={{ color: "#78716C", lineHeight: 1.7 }}>{faq.a}</Typography>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </Box>
        </SectionWrapper>

        {/* CTA */}
        <SectionWrapper delay={0.1}>
          <Box sx={{ textAlign: "center", bgcolor: "#1C1917", borderRadius: 4, py: 6, px: 4 }}>
            <Typography variant="h4" sx={{ fontWeight: 800, color: "white", mb: 2 }}>Still have questions?</Typography>
            <Typography sx={{ color: "rgba(255,255,255,0.7)", mb: 4 }}>Our team is happy to walk you through the right plan for your needs.</Typography>
            <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ justifyContent: "center" }}>
              <Button variant="contained" size="large" onClick={() => router.push("/contact")}
                sx={{ bgcolor: "#1B4FDB", px: { xs: 2, md: 5 }, fontWeight: 700, "&:hover": { bgcolor: "#1E40AF" } }}>
                Talk to Sales
              </Button>
              <Button variant="outlined" size="large" onClick={() => router.push("/register")}
                sx={{ borderColor: "rgba(255,255,255,0.4)", color: "white", px: { xs: 2, md: 5 }, fontWeight: 700, "&:hover": { borderColor: "white", bgcolor: "rgba(255,255,255,0.08)" } }}>
                Start for Free
              </Button>
            </Stack>
          </Box>
        </SectionWrapper>
      </Container>
    </Box>
  );
}
