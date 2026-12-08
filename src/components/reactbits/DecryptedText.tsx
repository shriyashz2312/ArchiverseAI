import React, { useEffect, useState, useRef } from 'react';

interface DecryptedTextProps {
  text: string;
  speed?: number;
  maxIterations?: number;
  sequential?: boolean;
  revealDirection?: 'start' | 'end' | 'center';
  useOriginalCharsOnly?: boolean;
  characters?: string;
  className?: string;
  encryptedClassName?: string;
  parentClassName?: string;
  animateOn?: 'view' | 'hover' | 'both';
}

export const DecryptedText: React.FC<DecryptedTextProps> = ({
  text,
  speed = 40,
  maxIterations = 10,
  sequential = true,
  revealDirection = 'start',
  useOriginalCharsOnly = false,
  characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?',
  className = '',
  encryptedClassName = 'text-cyan-400 font-mono opacity-80',
  parentClassName = 'inline-block',
  animateOn = 'view',
}) => {
  const [displayText, setDisplayText] = useState<string>(text);
  const [isHovering, setIsHovering] = useState<boolean>(false);
  const [isScrambling, setIsScrambling] = useState<boolean>(false);
  const [revealedIndices, setRevealedIndices] = useState<Set<number>>(new Set());
  const [hasAnimated, setHasAnimated] = useState<boolean>(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let interval: any;
    let currentIteration = 0;

    const getNextChar = (char: string) => {
      if (char === ' ') return ' ';
      if (useOriginalCharsOnly) {
        const textChars = text.split('').filter((c) => c !== ' ');
        return textChars[Math.floor(Math.random() * textChars.length)];
      }
      return characters[Math.floor(Math.random() * characters.length)];
    };

    const triggerScramble = () => {
      setIsScrambling(true);
      currentIteration = 0;
      const totalLength = text.length;

      interval = setInterval(() => {
        setDisplayText((_) => {
          return text
            .split('')
            .map((char, index) => {
              if (char === ' ') return ' ';

              if (sequential) {
                let isRevealed = false;
                if (revealDirection === 'start') {
                  isRevealed = index <= (currentIteration / maxIterations) * totalLength;
                } else if (revealDirection === 'end') {
                  isRevealed = index >= totalLength - (currentIteration / maxIterations) * totalLength;
                } else {
                  const center = totalLength / 2;
                  const dist = Math.abs(index - center);
                  isRevealed = dist <= ((currentIteration / maxIterations) * totalLength) / 2;
                }
                if (isRevealed) {
                  setRevealedIndices((prev) => new Set(prev).add(index));
                  return char;
                }
              } else {
                if (Math.random() < currentIteration / maxIterations) {
                  setRevealedIndices((prev) => new Set(prev).add(index));
                  return char;
                }
              }

              return getNextChar(char);
            })
            .join('');
        });

        currentIteration++;
        if (currentIteration > maxIterations) {
          clearInterval(interval);
          setIsScrambling(false);
          setDisplayText(text);
        }
      }, speed);
    };

    if (animateOn === 'view' && !hasAnimated) {
      triggerScramble();
      setHasAnimated(true);
    } else if (animateOn === 'both' && !hasAnimated) {
      triggerScramble();
      setHasAnimated(true);
    } else if (isHovering && (animateOn === 'hover' || animateOn === 'both')) {
      triggerScramble();
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isHovering, text]);

  return (
    <span
      ref={containerRef}
      className={parentClassName}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" className={className}>
        {displayText.split('').map((char, index) => {
          const isRevealed = !isScrambling || revealedIndices.has(index) || char === ' ';
          return (
            <span
              key={index}
              className={isRevealed ? className : encryptedClassName}
            >
              {char}
            </span>
          );
        })}
      </span>
    </span>
  );
};

export default DecryptedText;
