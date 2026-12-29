import React from 'react';
import {
  ExternalLink,
  Globe,
  Image,
  Mail,
  Megaphone,
  MessageCircle,
  MessagesSquare,
  Users,
} from 'lucide-react';
import { IconKey } from './types';

export const ALL_ICON_KEYS: IconKey[] = [
  'chat',
  'globe',
  'group',
  'mail',
  'forum',
  'camera',
  'megaphone',
  'shortcut',
];

export function BubbleIcon({
  iconKey,
  className = 'w-5 h-5',
}: {
  iconKey: IconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'chat':
      return <MessageCircle className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'group':
      return <Users className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'forum':
      return <MessagesSquare className={className} />;
    case 'camera':
      return <Image className={className} />;
    case 'megaphone':
      return <Megaphone className={className} />;
    case 'shortcut':
      return <ExternalLink className={className} />;
    default:
      return <MessageCircle className={className} />;
  }
}
