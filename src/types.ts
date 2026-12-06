export type PostType = 'text' | 'image' | 'video';

export interface Post {
  id: string;
  author: {
    name: string;
    avatar: string;
    username: string;
  };
  content: string;
  type: PostType;
  mediaUrl?: string;
  likes: number;
  comments: Comment[];
  hashtags: string[];
  createdAt: string;
  isLiked?: boolean;
  emoji?: string;
  emojiPosition?: { x: number; y: number };
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export interface AppSettings {
  backgroundStyle: 'default' | 'dark' | 'glass' | 'vibrant' | 'minimal';
  language: 'ar' | 'en';
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface User {
  uid: string;
  displayName: string;
  username: string;
  email: string;
  photoURL: string;
  status?: 'online' | 'offline';
  lastSeen?: string;
  bio?: string;
  location?: string;
  website?: string;
  themeColor?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    instagram?: string;
  };
  badges?: Badge[];
}

export interface GroupChat {
  id: string;
  name: string;
  avatar: string;
  members: string[]; // Using string for Firebase UIDs
  lastMessage?: string;
  lastMessageTime?: string;
  createdBy: string;
}

export interface GroupMessage {
  id: number;
  groupId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: Date;
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string;
    email?: string | null;
    emailVerified?: boolean;
    isAnonymous?: boolean;
    tenantId?: string | null;
    providerInfo?: {
      providerId: string;
      displayName: string | null;
      email: string | null;
      photoUrl: string | null;
    }[];
  }
}
