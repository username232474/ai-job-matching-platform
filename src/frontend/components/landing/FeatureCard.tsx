'use client';
import { Box, Card, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import { NEUTRAL_500 } from '@frontend/lib/theme/brand';

function FeatureIllustration({ type, color }: { type: string; color: string }) {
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
        <text x="80" y="85" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">SKILL ANALYSIS</text>
      </svg>
    ),
    apply: (
      <svg viewBox="0 0 160 100" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ width: '100%', height: '100%' }}>
        <rect width="160" height="100" rx="8" fill={color + '15'} />
        <rect x="35" y="15" width="90" height="55" rx="6" fill={color + '20'} stroke={color} strokeWidth="1.5" />
        <rect x="45" y="28" width="50" height="5" rx="2.5" fill={color} opacity="0.6" />
        <rect x="45" y="38" width="36" height="5" rx="2.5" fill={color} opacity="0.4" />
        <rect x="95" y="55" width="24" height="12" rx="6" fill={color} />
        <text x="107" y="65" textAnchor="middle" fontSize="9" fill="white" fontWeight="700">APPLY</text>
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
        <text x="80" y="89" textAnchor="middle" fontSize="10" fill={color} opacity="0.8" fontWeight="600">CAREER PATH</text>
      </svg>
    ),
  };
  return (
    <Box sx={{ width: '100%', height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', p: 2 }}>
      {illustrations[type] ?? illustrations['ai']}
    </Box>
  );
}

export function FeatureCard({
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
}) {
  return (
    <motion.div whileHover={{ y: -8 }} transition={{ duration: 0.3 }}>
      <Card sx={{ height: '100%', overflow: 'hidden', borderRadius: 3, border: `1px solid ${color}22` }}>
        <FeatureIllustration type={illustrationType} color={color} />
        <Box sx={{ p: 3, pt: 1 }}>
          <Box sx={{ mb: 1.5, color }}>{icon}</Box>
          <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>{title}</Typography>
          <Typography variant="body2" sx={{ color: NEUTRAL_500, lineHeight: 1.6 }}>{description}</Typography>
        </Box>
      </Card>
    </motion.div>
  );
}
