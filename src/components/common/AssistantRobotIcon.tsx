import React from 'react';
import { BotMessageSquare } from 'lucide-react';

interface AssistantRobotIconProps {
  className?: string;
  strokeWidth?: number;
}

/** eStudy AI icon, from the same Lucide family as the rest of the interface. */
export const AssistantRobotIcon: React.FC<AssistantRobotIconProps> = ({ className = '', strokeWidth = 2 }) => (
  <BotMessageSquare aria-hidden="true" className={className} strokeWidth={strokeWidth} />
);
