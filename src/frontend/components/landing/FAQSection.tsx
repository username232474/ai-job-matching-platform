'use client';
import { useState } from 'react';
import { Accordion, AccordionDetails, AccordionSummary, Box, Container, Grid, Typography } from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { NEUTRAL_50, NEUTRAL_500 } from '@frontend/lib/theme/brand';

const FAQS = [
  { q: 'How does AI matching work?', a: 'Our AI analyzes your skills, experience, and career preferences using advanced semantic embeddings to find jobs where you truly fit — not just keyword matches.' },
  { q: 'Is my data private and secure?', a: 'Absolutely! We use enterprise-grade encryption and never share your personal information with third parties without your consent.' },
  { q: 'What types of jobs are available?', a: 'We have opportunities across tech, finance, healthcare, marketing, education, and more across Ethiopia and East Africa.' },
  { q: 'Is it free for job seekers?', a: 'Yes! TalentIQ is completely free for job seekers. Employers pay a subscription to post jobs and access candidate matching.' },
];

export function FAQSection() {
  const [expanded, setExpanded] = useState<string | false>(false);
  return (
    <Box sx={{ bgcolor: NEUTRAL_50, py: 8 }} id="faq">
      <Container maxWidth="lg">
        <Typography variant="h3" align="center" sx={{ fontWeight: 800, mb: 2 }}>Frequently Asked Questions</Typography>
        <Typography variant="h6" align="center" sx={{ color: NEUTRAL_500, mb: 6 }}>Everything you need to know</Typography>
        <Grid container spacing={3} sx={{ justifyContent: 'center' }}>
          <Grid size={{ xs: 12, md: 8 }}>
            {FAQS.map((faq, i) => (
              <Accordion key={i} expanded={expanded === `panel${i}`}
                onChange={(_, isExpanded) => setExpanded(isExpanded ? `panel${i}` : false)}
                sx={{ mb: 2, '&:before': { display: 'none' } }}>
                <AccordionSummary expandIcon={<ExpandMoreIcon />}>
                  <Typography variant="h6" sx={{ fontWeight: 600 }}>{faq.q}</Typography>
                </AccordionSummary>
                <AccordionDetails>
                  <Typography variant="body2" sx={{ color: NEUTRAL_500 }}>{faq.a}</Typography>
                </AccordionDetails>
              </Accordion>
            ))}
          </Grid>
        </Grid>
      </Container>
    </Box>
  );
}
