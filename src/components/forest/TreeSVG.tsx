import { motion } from 'framer-motion';

interface TreeSVGProps {
  type: 'pine' | 'sakura';
  stage: 'seed' | 'sprout' | 'growing' | 'full';
  size?: number;
}

function PineTree({ stage, size }: { stage: string; size: number }) {
  const scale = stage === 'seed' ? 0.3 : stage === 'sprout' ? 0.5 : stage === 'growing' ? 0.75 : 1;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Pot / soil */}
      <ellipse cx="100" cy="155" rx="60" ry="20" fill="hsl(25, 40%, 30%)" />
      <ellipse cx="100" cy="150" rx="55" ry="18" fill="hsl(25, 50%, 35%)" />

      {stage === 'seed' && (
        <g>
          <circle cx="100" cy="140" r="6" fill="hsl(25, 60%, 40%)" />
        </g>
      )}

      {stage === 'sprout' && (
        <g>
          <line x1="100" y1="145" x2="100" y2="120" stroke="hsl(120, 30%, 40%)" strokeWidth="3" />
          <ellipse cx="93" cy="118" rx="8" ry="5" fill="hsl(120, 50%, 50%)" transform="rotate(-30, 93, 118)" />
          <ellipse cx="107" cy="118" rx="8" ry="5" fill="hsl(120, 50%, 50%)" transform="rotate(30, 107, 118)" />
        </g>
      )}

      {(stage === 'growing' || stage === 'full') && (
        <motion.g
          initial={{ scale: 0 }}
          animate={{ scale }}
          style={{ transformOrigin: '100px 150px' }}
          transition={{ duration: 0.8 }}
        >
          {/* Trunk */}
          <rect x="95" y="110" width="10" height="40" fill="hsl(25, 50%, 35%)" rx="2" />
          {/* Tree layers */}
          <polygon points="100,30 140,90 60,90" fill="hsl(140, 55%, 38%)" />
          <polygon points="100,50 145,105 55,105" fill="hsl(140, 50%, 42%)" />
          <polygon points="100,70 150,120 50,120" fill="hsl(140, 45%, 46%)" />
        </motion.g>
      )}
    </motion.svg>
  );
}

function SakuraTree({ stage, size }: { stage: string; size: number }) {
  const scale = stage === 'seed' ? 0.3 : stage === 'sprout' ? 0.5 : stage === 'growing' ? 0.75 : 1;

  return (
    <motion.svg
      width={size}
      height={size}
      viewBox="0 0 200 200"
      initial={{ scale: 0.8, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.6 }}
    >
      {/* Pot / soil */}
      <ellipse cx="100" cy="155" rx="60" ry="20" fill="hsl(25, 40%, 30%)" />
      <ellipse cx="100" cy="150" rx="55" ry="18" fill="hsl(25, 50%, 35%)" />

      {stage === 'seed' && (
        <g>
          <circle cx="100" cy="140" r="6" fill="hsl(330, 50%, 60%)" />
        </g>
      )}

      {stage === 'sprout' && (
        <g>
          <line x1="100" y1="145" x2="100" y2="120" stroke="hsl(25, 40%, 45%)" strokeWidth="3" />
          <circle cx="95" cy="115" r="6" fill="hsl(330, 60%, 75%)" />
          <circle cx="105" cy="115" r="6" fill="hsl(330, 60%, 75%)" />
        </g>
      )}

      {(stage === 'growing' || stage === 'full') && (
        <motion.g
          initial={{ scale: 0 }}
          animate={{ scale }}
          style={{ transformOrigin: '100px 150px' }}
          transition={{ duration: 0.8 }}
        >
          {/* Trunk */}
          <path d="M95 150 Q90 130 80 110 Q75 100 85 95" stroke="hsl(25, 45%, 38%)" strokeWidth="6" fill="none" />
          <path d="M105 150 Q110 130 120 110 Q125 100 115 95" stroke="hsl(25, 45%, 38%)" strokeWidth="6" fill="none" />
          <rect x="95" y="110" width="10" height="40" fill="hsl(25, 45%, 38%)" rx="2" />
          {/* Blossoms */}
          {[
            { cx: 100, cy: 55 }, { cx: 75, cy: 65 }, { cx: 125, cy: 65 },
            { cx: 60, cy: 80 }, { cx: 90, cy: 70 }, { cx: 110, cy: 70 }, { cx: 140, cy: 80 },
            { cx: 70, cy: 95 }, { cx: 100, cy: 85 }, { cx: 130, cy: 95 },
            { cx: 80, cy: 105 }, { cx: 120, cy: 105 },
          ].map((p, i) => (
            <circle key={i} cx={p.cx} cy={p.cy} r={12} fill={`hsl(${330 + (i % 3) * 5}, ${55 + (i % 2) * 15}%, ${70 + (i % 3) * 5}%)`} opacity={0.9} />
          ))}
          {/* Center accents */}
          {[
            { cx: 100, cy: 55 }, { cx: 90, cy: 70 }, { cx: 110, cy: 70 }, { cx: 100, cy: 85 },
          ].map((p, i) => (
            <circle key={`c${i}`} cx={p.cx} cy={p.cy} r={3} fill="hsl(45, 90%, 65%)" />
          ))}
        </motion.g>
      )}
    </motion.svg>
  );
}

export default function TreeSVG({ type, stage, size = 200 }: TreeSVGProps) {
  if (type === 'sakura') return <SakuraTree stage={stage} size={size} />;
  return <PineTree stage={stage} size={size} />;
}
