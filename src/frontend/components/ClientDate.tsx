'use client';

import { useEffect, useState } from 'react';

interface Props {
  iso?: string | null;
  format?: 'date' | 'time' | 'datetime';
}

export default function ClientDate({ iso, format = 'date' }: Props) {
  const [text, setText] = useState('');

  useEffect(() => {
    if (!iso) { 
      setText('');
      return;
    }
    try {
      const d = new Date(iso);
      if (isNaN(d.getTime())) {
        setText('');
        return;
      }
      if (format === 'time') setText(d.toLocaleTimeString());
      else if (format === 'datetime') setText(d.toLocaleString());
      else setText(d.toLocaleDateString());
    } catch (e) {
      setText('');
    }
  }, [iso, format]);

  return <>{text}</>;
}
