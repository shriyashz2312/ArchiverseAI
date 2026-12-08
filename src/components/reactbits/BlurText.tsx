import React, { useEffect, useState } from 'react';

interface BlurTextProps {
  text: string;
  delay?: number;
  className?: string;
  animateBy?: 'words' | 'letters';
  direction?: 'top' | 'bottom';
  onAnimationComplete?: () => void;
}

export const BlurText: React.FC<BlurTextProps> = ({
  text,
  delay = 50,
  className = '',
  animateBy = 'words',
  direction = 'top',
  onAnimationComplete,
}) => {
  const elements = animateBy === 'words' ? text.split(' ') : text.split('');
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setInView(true), 50);
    const totalDuration = delay * elements.length + 600;
    const completeTimer = setTimeout(() => {
      onAnimationComplete?.();
    }, totalDuration);

    return () => {
      clearTimeout(timer);
      clearTimeout(completeTimer);
    };
  }, [delay, elements.length, onAnimationComplete]);

  return (
    <p className={`flex flex-wrap ${className}`}>
      {elements.map((element, index) => {
        const itemDelay = `${index * delay}ms`;
        const initialTranslate = direction === 'top' ? '-12px' : '12px';

        return (
          <span
            key={index}
            className="inline-block transition-all duration-700 ease-out"
            style={{
              transitionDelay: itemDelay,
              filter: inView ? 'blur(0px)' : 'blur(10px)',
              opacity: inView ? 1 : 0,
              transform: inView ? 'translate3d(0,0,0)' : `translate3d(0,${initialTranslate},0)`,
              marginRight: animateBy === 'words' ? '0.3em' : '0em',
            }}
          >
            {element === ' ' ? '\u00A0' : element}
          </span>
        );
      })}
    </p>
  );
};

export default BlurText;
