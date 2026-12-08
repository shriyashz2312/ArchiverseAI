import React from 'react';

interface ShinyTextProps {
  text: string;
  disabled?: boolean;
  speed?: number;
  className?: string;
  color?: string;
  shineColor?: string;
}

export const ShinyText: React.FC<ShinyTextProps> = ({
  text,
  disabled = false,
  speed = 5,
  className = '',
  color = '#cbd5e1',
  shineColor = '#38bdf8',
}) => {
  const animationDuration = `${speed}s`;

  return (
    <span
      className={`inline-block font-bold tracking-wider ${disabled ? '' : 'animate-shine'} ${className}`}
      style={{
        backgroundImage: disabled
          ? 'none'
          : `linear-gradient(120deg, ${color} 0%, ${color} 40%, ${shineColor} 50%, ${color} 60%, ${color} 100%)`,
        backgroundSize: '200% 100%',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: disabled ? color : 'transparent',
        animationDuration,
        textShadow: disabled ? 'none' : `0 0 20px ${shineColor}33`,
      }}
    >
      {text}
    </span>
  );
};

export default ShinyText;
