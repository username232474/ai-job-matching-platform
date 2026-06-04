'use client';

import { useRef, useEffect } from 'react';
import { Card } from '@mui/material';

export default function VideoDemo() {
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
}
