import React, { useRef } from 'react';
import { useViewEntrance } from '../hooks/useViewEntrance';

interface ViewTransitionProps {
  children: React.ReactNode;
  className?: string;
}

export const ViewTransition: React.FC<ViewTransitionProps> = ({
  children,
  className = 'w-full h-full',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  useViewEntrance(ref);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
};
