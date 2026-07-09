"use client";

import {
  Container, Box, Typography, Grid, Card, TextField, Button, Chip,
  Stack, Alert, CircularProgress, MenuItem, Select, FormControl, InputLabel,
} from "@mui/material";
import { useState } from "react";
import { motion } from "framer-motion";
import EmailIcon from "@mui/icons-material/Email";
import LocationOnIcon from "@mui/icons-material/LocationOn";
import PhoneIcon from "@mui/icons-material/Phone";
import ChatIcon from "@mui/icons-material/Chat";
import BusinessIcon from "@mui/icons-material/Business";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";

const subjects = [
  "General Inquiry",
  "Job Seeker Support",
  "Employer & Pricing",
  "Technical Issue",
  "Partnership Opportunity",
  "Press & Media",
  "Privacy & Data",
  "Other",
];

const contactInfo = [
  { icon: <EmailIcon sx={{ fontSize: 28 }} />, label: "Email", value: "ayenadistemesgen630@gmail.com", sub: "We reply within 24 hours", color: "#1B4FDB" },
  { icon: <PhoneIcon sx={{ fontSize: 28 }} />, label: "Phone", value: "+251 11 123 4567", sub: "Mon–Fri, 9AM–6PM EAT", color: "#22c55e" },
  { icon: <LocationOnIcon sx={{ fontSize: 28 }} />, label: "Office", value: "Addis Ababa, Ethiopia", sub: "iCog Labs Campus, Bole", color: "#2563EB" },
  { icon: <ChatIcon sx={{ fontSize: 28 }} />, label: "Live Chat", value: "Available in the app", sub: "Typical response: 5 min", color: "#ea580c" },
];

const supportTypes = [
  { icon: <SupportAgentIcon sx={{ color: "#1B4FDB", fontSize: 30 }} />, title: "Job Seeker Support", desc: "Help with your profile, applications, or AI matching.", tag: "Free support" },
  { icon: <BusinessIcon sx={{ color: "#2563EB", fontSize: 30 }} />, title: "Employer Sales", desc: "Questions about plans, pricing, and custom solutions.", tag: "Talk to sales" },
];

export default function ContactPage() {
  const [form, setForm] = useState({ name: "", email: "", subject: "", message: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (field: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((p) => ({ ...p, [field]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.subject || !form.message) {
      setError("Please fill in all fields.");
      return;
    }
    setLoading(true);
    setError("");
    // Simulate API call — replace with real endpoint when available
    await new Promise((r) => setTimeout(r, 1500));
    setLoading(false);
    setSuccess(true);
  };

  return (
    <Box sx={{ minHeight: "100vh", bgcolor: "#fafafa" }}>
      {/* Hero */}
      <Box sx={{ background: "linear-gradient(135deg, #1C1917 0%, #292524 60%, #1C1917 100%)", color: "white", py: { xs: 8, md: 10 }, textAlign: "center" }}>
        <Container maxWidth="md">
          <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <Typography variant="h2" sx={{ fontWeight: 900, mb: 2, fontSize: { xs: "2rem", md: "2.8rem" } }}>
              Get in Touch
            </Typography>
            <Typography variant="h6" sx={{ opacity: 0.8, fontWeight: 400 }}>
              Our team is here to help — whether you're a job seeker, employer, or partner.
            </Typography>
          </motion.div>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: 7 }}>
        <Grid container spacing={5}>
          {/* Contact Form */}
          <Grid size={{ xs: 12, md: 7 }}>
            <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
              <Card sx={{ p: { xs: 3, md: 5 }, borderRadius: 4, boxShadow: "0 4px 24px rgba(0,0,0,0.07)" }}>
                <Typography variant="h5" sx={{ fontWeight: 800, mb: 0.5 }}>Send us a Message</Typography>
                <Typography sx={{ color: "#78716C", mb: 4 }}>We'll get back to you within 24 hours.</Typography>

                {success ? (
                  <Box sx={{ textAlign: "center", py: 5 }}>
                    <CheckCircleIcon sx={{ fontSize: 64, color: "#22c55e", mb: 2 }} />
                    <Typography variant="h5" sx={{ fontWeight: 700, mb: 1 }}>Message Sent!</Typography>
                    <Typography sx={{ color: "#78716C", mb: 3 }}>
                      Thanks for reaching out, {form.name}. We'll reply to {form.email} within 24 hours.
                    </Typography>
                    <Button variant="outlined" onClick={() => { setSuccess(false); setForm({ name: "", email: "", subject: "", message: "" }); }}>
                      Send Another Message
                    </Button>
                  </Box>
                ) : (
                  <Box component="form" onSubmit={handleSubmit}>
                    {error && <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>}
                    <Grid container spacing={2.5}>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth label="Full Name" required
                          value={form.name} onChange={handleChange("name")}
                          placeholder="Abebe Girma"
                        />
                      </Grid>
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <TextField
                          fullWidth label="Email Address" required type="email"
                          value={form.email} onChange={handleChange("email")}
                          placeholder="abebe@email.com"
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <FormControl fullWidth required>
                          <InputLabel>Subject</InputLabel>
                          <Select
                            value={form.subject}
                            label="Subject"
                            onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value }))}
                          >
                            {subjects.map((s) => (
                              <MenuItem key={s} value={s}>{s}</MenuItem>
                            ))}
                          </Select>
                        </FormControl>
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <TextField
                          fullWidth label="Message" required multiline rows={6}
                          value={form.message} onChange={handleChange("message")}
                          placeholder="Tell us how we can help you..."
                        />
                      </Grid>
                      <Grid size={{ xs: 12 }}>
                        <Button
                          type="submit" variant="contained" size="large" fullWidth
                          disabled={loading}
                          sx={{ bgcolor: "#1B4FDB", py: 1.6, fontWeight: 700, fontSize: "1rem", "&:hover": { bgcolor: "#1E40AF" } }}
                        >
                          {loading ? <CircularProgress size={24} sx={{ color: "white" }} /> : "Send Message"}
                        </Button>
                      </Grid>
                    </Grid>
                  </Box>
                )}
              </Card>
            </motion.div>
          </Grid>

          {/* Contact Info */}
          <Grid size={{ xs: 12, md: 5 }}>
            <motion.div initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, delay: 0.1 }}>
              <Stack spacing={3} sx={{ mb: 4 }}>
                {contactInfo.map((item) => (
                  <Card key={item.label} sx={{ p: 2.5, borderRadius: 3, display: "flex", alignItems: "flex-start", gap: 2, border: "1px solid #E7E5E4" }}>
                    <Box sx={{ color: item.color, flexShrink: 0, mt: 0.3 }}>{item.icon}</Box>
                    <Box>
                      <Typography variant="caption" sx={{ color: "#A8A29E", fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.5 }}>{item.label}</Typography>
                      <Typography sx={{ fontWeight: 700, color: "#292524" }}>{item.value}</Typography>
                      <Typography variant="body2" sx={{ color: "#78716C" }}>{item.sub}</Typography>
                    </Box>
                  </Card>
                ))}
              </Stack>

              <Typography variant="h6" sx={{ fontWeight: 700, mb: 2 }}>What can we help with?</Typography>
              <Stack spacing={2}>
                {supportTypes.map((s) => (
                  <Card key={s.title} sx={{ p: 2.5, borderRadius: 3, border: "1px solid #E7E5E4" }}>
                    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2 }}>
                      {s.icon}
                      <Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.3 }}>
                          <Typography sx={{ fontWeight: 700 }}>{s.title}</Typography>
                          <Chip label={s.tag} size="small" sx={{ fontSize: "0.7rem", height: 20, bgcolor: "#eff6ff", color: "#1B4FDB", fontWeight: 600 }} />
                        </Box>
                        <Typography variant="body2" sx={{ color: "#78716C" }}>{s.desc}</Typography>
                      </Box>
                    </Box>
                  </Card>
                ))}
              </Stack>

              <Card sx={{ mt: 3, p: 3, bgcolor: "#1C1917", borderRadius: 3 }}>
                <Typography sx={{ color: "#93c5fd", fontWeight: 700, mb: 1 }}>🕐 Response Times</Typography>
                {[
                  ["General inquiries", "< 24 hours"],
                  ["Technical support", "< 8 hours"],
                  ["Enterprise sales", "< 4 hours"],
                  ["Live chat", "< 5 minutes"],
                ].map(([type, time]) => (
                  <Box key={type} sx={{ display: "flex", justifyContent: "space-between", mb: 0.8 }}>
                    <Typography variant="body2" sx={{ color: "rgba(255,255,255,0.6)" }}>{type}</Typography>
                    <Typography variant="body2" sx={{ color: "#4ade80", fontWeight: 700 }}>{time}</Typography>
                  </Box>
                ))}
              </Card>
            </motion.div>
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
