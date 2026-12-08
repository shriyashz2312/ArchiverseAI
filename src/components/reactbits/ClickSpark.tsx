import React, { useRef, MouseEvent } from 'react';

interface ClickSparkProps {
  children: React.ReactNode;
  sparkColor?: string;
  sparkSize?: number;
  sparkCount?: number;
  duration?: number;
  className?: string;
}

export const ClickSpark: React.FC<ClickSparkProps> = ({
  children,
  sparkColor = '#06b6d4',
  sparkSize = 10,
  sparkCount = 8,
  duration = 450,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = 0; i < sparkCount; i++) {
      const spark = document.createElement('div');
      const angle = (i / sparkCount) * 2 * Math.PI + (Math.random() - 0.5);
      const distance = 25 + Math.random() * 25;
      const tx = Math.cos(angle) * distance;
      const ty = Math.sin(angle) * distance;

      spark.style.position = 'absolute';
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.width = `${sparkSize}px`;
      spark.style.height = `${sparkSize}px`;
      spark.style.borderRadius = '50%';
      spark.style.backgroundColor = sparkColor;
      spark.style.boxShadow = `0 0 10px ${sparkColor}`;
      spark.style.pointerEvents = 'none';
      spark.style.transform = 'translate(-50%, -50%) scale(1)';
      spark.style.transition = `all ${duration}ms cubic-bezier(0.25, 1, 0.5, 1)`;
      spark.style.zIndex = '999';

      container.appendChild(spark);

      requestAnimationFrame(() => {
        spark.style.transform = `translate(calc(-50% + ${tx}px), calc(-50% + ${ty}px)) scale(0)`;
        spark.style.opacity = '0';
      });

      setTimeout(() => {
        spark.remove();
      }, duration);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className={`relative inline-block overflow-visible ${className}`}
    >
      {children}
    </div>
  );
};

export default ClickSpark;
