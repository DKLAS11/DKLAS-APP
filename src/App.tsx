/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect, useMemo, Component, ErrorInfo, ReactNode } from "react";
import { motion, AnimatePresence } from "motion/react";
import { askAI } from "./gemini";
import { TicTacToe, MathQuiz, MemoryGame, SnakeGame, TypingGame, RPSGame, GuessNumberGame, ReflexGame, ColorGame, MinesGame, Game2048, AimGame, SequenceGame, AIStoryGame } from "./components/Games";
import AppsHub from "./components/AppsHub";
import { uploadDataUrl, uploadEmbeddedMedia } from "./storage";
import { loadUserData, saveUserData } from "./persist";
import { 
  LayoutGrid,
  Mail, 
  Github, 
  Chrome, 
  ArrowRight, 
  LogIn,
  UserPlus,
  Camera,
  MessageSquare, 
  Video, 
  Instagram, 
  Hash,
  ChevronLeft,
  Coffee,
  Gamepad2,
  Search,
  Home,
  User,
  Sparkles,
  Zap,
  Users,
  Plus,
  X,
  Trash2,
  Edit2,
  ListPlus,
  Image as ImageIcon,
  Type,
  Settings,
  Lock,
  Globe,
  Shield,
  LogOut,
  Key,
  Link as LinkIcon,
  AlertTriangle,
  ChevronRight,
  Send,
  Bot,
  Bell,
  Heart,
  Moon,
  Sun,
  Check,
  CheckCheck,
  Clock,
  Ban,
  UserX,
  Share2,
  Undo2,
  Pin,
  MapPin,
  Twitter,
  Eye,
  EyeOff,
  MoreVertical,
  Archive,
  MessageSquareOff,
  CalendarDays,
  Grid,
  UserCheck,
  Paperclip,
  Smile,
  BarChart2,
  CheckSquare
} from "lucide-react";
import { io, Socket } from "socket.io-client";
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  sendPasswordResetEmail,
  signInWithPopup,
  signOut,
  linkWithPopup,
  unlink,
  GithubAuthProvider,
  User as FirebaseUser
} from "firebase/auth";
import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  addDoc, 
  setDoc, 
  doc, 
  getDoc, 
  getDocs,
  orderBy,
  serverTimestamp,
  updateDoc,
  Timestamp,
  getDocFromServer
} from "firebase/firestore";
import { auth, db, googleProvider, githubProvider } from "./firebase";
import { BADGES } from "./constants";
import { OperationType, FirestoreErrorInfo, Badge, User as AppUser } from "./types";

function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData.map(provider => ({
        providerId: provider.providerId,
        displayName: provider.displayName,
        email: provider.email,
        photoUrl: provider.photoURL
      })) || []
    },
    operationType,
    path
  }
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

type AuthStep = "choice" | "login" | "signup" | "forgot-password" | "reset-password" | "profile-setup";
type Tab = "home" | "explore" | "chat" | "apps" | "profile" | "communities" | "videos";
type SettingsTab = "main" | "privacy" | "language" | "account" | "password" | "linked";
type BgStyle = 'default' | 'aurora' | 'mesh' | 'minimal';

type NotificationType = 'like' | 'comment' | 'follow' | 'community' | 'message';
interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  message: string;
  timestamp: Date;
  isRead: boolean;
  avatar?: string;
}

interface Comment {
  id: number;
  authorId: string;
  authorName: string;
  authorUsername: string;
  authorAvatar?: string;
  content: string;
  timestamp: Date;
}

interface Post {
  id: number;
  type: 'text' | 'image' | 'video';
  content: string;
  description?: string;
  hashtags?: string[];
  background?: string;
  stickers?: { id: number, x: number, y: number, emoji: string }[];
  timestamp: Date;
  likes: number;
  isPinned?: boolean;
  isArchived?: boolean;
  commentsDisabled?: boolean;
  likeCountHidden?: boolean;
  comments?: Comment[];
  createdAt?: Date;
  author?: {
    id: string;
    name: string;
    username: string;
    avatar: string;
  };
}

interface Playlist {
  id: number;
  name: string;
  description: string;
  thumbnail: string;
  videoIds: number[];
  authorId: string | number;
}

interface Game {
  id: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
  category: 'quick' | 'challenge' | 'ai';
  color: string;
  image?: string;
}

interface GroupChat {
  id: string;
  name: string;
  avatar: string;
  members: string[];
  lastMessage?: string;
  lastMessageTime?: string;
  createdBy: string;
}

interface GroupMessage {
  id: number;
  groupId: string;
  senderId: string;
  senderName: string;
  senderAvatar: string;
  text: string;
  timestamp: Date;
}

interface Story {
  id: string;
  uid: string;
  authorName: string;
  authorPhoto: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  createdAt: Date;
  expiresAt: Date;
}

const HashtagText = ({ text, onHashtagClick, className, isDarkMode }: { text: string, onHashtagClick: (tag: string) => void, className?: string, isDarkMode: boolean }) => {
  const parts = text.split(/(\s+)/);
  return (
    <p className={className}>
      {parts.map((part, i) => {
        if (part.startsWith('#') && part.length > 1) {
          return (
            <span 
              key={`${part}-${i}`} 
              onClick={(e) => {
                e.stopPropagation();
                onHashtagClick(part);
              }}
              className={`cursor-pointer font-bold hover:underline ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}
            >
              {part}
            </span>
          );
        }
        return part;
      })}
    </p>
  );
};

const TEXT_BACKGROUNDS = [
  'linear-gradient(135deg, #fdfcfb 0%, #e2d1c3 100%)',
  'linear-gradient(120deg, #a1c4fd 0%, #c2e9fb 100%)',
  'linear-gradient(to top, #fdcbf1 0%, #fdcbf1 1%, #e6dee9 100%)',
  'linear-gradient(120deg, #84fab0 0%, #8fd3f4 100%)',
  'linear-gradient(to right, #fa709a 0%, #fee140 100%)',
  'linear-gradient(to top, #30cfd0 0%, #330867 100%)',
  'linear-gradient(to right, #4facfe 0%, #00f2fe 100%)',
  'linear-gradient(to top, #cfd9df 0%, #e2ebf0 100%)',
];

const STICKERS = ['✨', '🌸', '☕', '🌙', '🎨', '🕊️', '🌿', '💎', '🧸', '☁️'];

class ErrorBoundary extends React.Component<any, any> {
  state = { hasError: false, error: null };
  constructor(props: any) {
    super(props);
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error("Uncaught error:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#fdfbf7] p-4 text-center" dir="rtl">
          <div className="bg-white p-8 rounded-3xl shadow-xl max-w-md w-full">
            <h2 className="text-2xl font-bold text-red-600 mb-4">عذراً، حدث خطأ غير متوقع</h2>
            <p className="text-gray-600 mb-6">
              نعتذر عن هذا الخلل. يرجى تحديث الصفحة أو المحاولة مرة أخرى لاحقاً.
            </p>
            <button 
              onClick={() => window.location.reload()}
              className="w-full py-3 bg-[#8d6e63] text-white rounded-xl font-bold hover:bg-[#7b5e55] transition-colors"
            >
              تحديث الصفحة
            </button>
            {this.state.error && (
              <pre className="mt-4 p-4 bg-gray-100 rounded-lg text-left text-xs text-gray-500 overflow-auto max-h-40">
                {this.state.error.message}
              </pre>
            )}
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

function MainApp() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("home");
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishingType, setPublishingType] = useState<'text' | 'image' | 'video' | null>(null);
  const [publishingContent, setPublishingContent] = useState("");
  const [publishingDescription, setPublishingDescription] = useState("");
  const [publishingHashtags, setPublishingHashtags] = useState("");
  const [publishingBg, setPublishingBg] = useState<string | null>(null);
  const [publishingStickers, setPublishingStickers] = useState<{ id: number, x: number, y: number, emoji: string }[]>([]);
  const [isEditingPost, setIsEditingPost] = useState<number | null>(null);
  const [playlists, setPlaylists] = useState<Playlist[]>([]);
  const [isCreatingPlaylist, setIsCreatingPlaylist] = useState(false);
  const [playlistName, setPlaylistName] = useState('');
  const [playlistDescription, setPlaylistDescription] = useState('');
  const [playlistThumbnail, setPlaylistThumbnail] = useState('');
  const [isAddingToPlaylist, setIsAddingToPlaylist] = useState<number | null>(null);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [selectedPost, setSelectedPost] = useState<Post | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [postToShare, setPostToShare] = useState<any>(null);
  const [undoSnackbar, setUndoSnackbar] = useState<{ visible: boolean, postId: number | null, timeoutId: any }>({ visible: false, postId: null, timeoutId: null });
  const [step, setStep] = useState<AuthStep>("choice");
  const [email, setEmail] = useState("");
  const [resetEmail, setResetEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<'all' | 'text' | 'image' | 'video'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'likes'>('newest');
  const [exploreFilterType, setExploreFilterType] = useState<'all' | 'text' | 'image' | 'video'>('all');
  const [exploreSortBy, setExploreSortBy] = useState<'newest' | 'likes'>('newest');
  const [searchCategory, setSearchCategory] = useState<'all' | 'posts' | 'users' | 'communities'>('all');
  const [postToDelete, setPostToDelete] = useState<number | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<SettingsTab>("main");
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [followedUsers, setFollowedUsers] = useState<string[]>([]);
  const [joinedCommunities, setJoinedCommunities] = useState<number[]>([]);
  const [likedPosts, setLikedPosts] = useState<number[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<string[]>([]);
  const [profileTab, setProfileTab] = useState<'posts' | 'media' | 'likes' | 'playlists' | 'friends'>('posts');
  const [privacySettings, setPrivacySettings] = useState({ private: false, hideActivity: false });
  const [appLanguage, setAppLanguage] = useState<'ar' | 'en'>('ar');
  const [dBotMessages, setDBotMessages] = useState<{ 
    id: number,
    role: 'user' | 'bot', 
    text: string, 
    timestamp: Date,
    status?: 'sent' | 'delivered' | 'read'
  }[]>([
    { 
      id: 1,
      role: 'bot', 
      text: "مرحباً! أنا D-BOT، مساعدك الذكي في DKLAS. كيف يمكنني مساعدتك اليوم؟",
      timestamp: new Date(Date.now() - 1000 * 60 * 5),
      status: 'read'
    }
  ]);
  const [dBotInput, setDBotInput] = useState("");
  const [isDBotLoading, setIsDBotLoading] = useState(false);
  const [isBriefingLoading, setIsBriefingLoading] = useState(false);
  const [dailyBriefing, setDailyBriefing] = useState<string | null>(null);
  const [isBriefingOpen, setIsBriefingOpen] = useState(false);

  const generateDailyBriefing = async () => {
    setIsBriefingLoading(true);
    setIsBriefingOpen(true);
    try {
      const response = await askAI({ kind: 'text', contents: "Generate a short, friendly, and engaging 'Daily Briefing' for a social platform called DKLAS. Summarize what's trending (make up some fun tech/social trends) and give a positive thought for the day. Keep it in Arabic.", systemInstruction: "You are D-BOT, the AI assistant for DKLAS. Your tone is elegant, calm, and inspiring. Use beautiful Arabic." });
      setDailyBriefing(response.text || "لم أتمكن من تلخيص اليوم، حاول لاحقاً.");
    } catch (error) {
      console.error("Briefing Error:", error);
      setDailyBriefing("حدث خطأ أثناء إعداد ملخصك اليومي.");
    } finally {
      setIsBriefingLoading(false);
    }
  };
  const [bgStyle, setBgStyle] = useState<BgStyle>('default');
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [activeChatRoomId, setActiveChatRoomId] = useState<string | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [stories, setStories] = useState<Story[]>([]);
  const [isStoryViewerOpen, setIsStoryViewerOpen] = useState(false);
  const [selectedStoryIndex, setSelectedStoryIndex] = useState(0);
  const [isStoryCreatorOpen, setIsStoryCreatorOpen] = useState(false);
  const [storyMedia, setStoryMedia] = useState<string | null>(null);
  const [storyMediaType, setStoryMediaType] = useState<'image' | 'video'>('image');
  const [isUploadingStory, setIsUploadingStory] = useState(false);

  // Stories Listener
  useEffect(() => {
    if (!firebaseUser) return;
    const q = query(collection(db, 'stories'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const now = new Date();
      const storiesData = snapshot.docs
        .map(doc => {
          const data = doc.data();
          return { 
            id: doc.id, 
            ...data,
            createdAt: new Date(data.createdAt),
            expiresAt: new Date(data.expiresAt)
          } as Story;
        })
        .filter(story => story.expiresAt > now);
      setStories(storiesData);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, 'stories');
    });
    return () => unsubscribe();
  }, [firebaseUser]);

  const groupedStories = useMemo(() => {
    const groups: { [uid: string]: Story[] } = {};
    stories.forEach(story => {
      if (!groups[story.uid]) groups[story.uid] = [];
      groups[story.uid].push(story);
    });
    return Object.values(groups);
  }, [stories]);

  const handleUploadStory = async () => {
    if (!firebaseUser || !storyMedia) return;
    setIsUploadingStory(true);
    try {
      const storyData = {
        uid: firebaseUser.uid,
        authorName: profile.name || firebaseUser.displayName || 'مستخدم DKLAS',
        authorPhoto: (profile.avatar && !profile.avatar.startsWith('data:') ? profile.avatar : '') || firebaseUser.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${firebaseUser.uid}`,
        mediaUrl: await uploadDataUrl(storyMedia, 'stories', firebaseUser.uid),
        mediaType: storyMediaType,
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      };
      await addDoc(collection(db, 'stories'), storyData);
      setIsStoryCreatorOpen(false);
      setStoryMedia(null);
    } catch (error) {
      console.error("Error uploading story:", error);
      handleFirestoreError(error, OperationType.WRITE, 'stories');
    } finally {
      setIsUploadingStory(false);
    }
  };

  // Firebase Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);
      if (user) {
        const userRef = doc(db, 'users', user.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            const userData = userSnap.data();
            setProfile(prev => ({
              ...prev,
              ...userData,
              name: userData.displayName || prev.name,
              avatar: userData.photoURL || prev.avatar,
              themeColor: userData.themeColor || prev.themeColor,
              socialLinks: userData.socialLinks || prev.socialLinks
            }));
            setIsLoggedIn(true);
            
            // Update online status
            await updateDoc(userRef, {
              status: 'online',
              lastSeen: new Date().toISOString()
            });
          } else {
            // User exists in Auth but not in Firestore (e.g. just signed up, waiting for profile setup)
            // Pre-populate profile with data from Auth provider if available
            setProfile(prev => ({
              ...prev,
              name: user.displayName || prev.name,
              avatar: user.photoURL || prev.avatar,
            }));
            
            // Only set step to profile-setup if we're not already in a relevant step
            setStep(prev => (prev === "login" || prev === "signup" || prev === "choice") ? "profile-setup" : prev);
          }
        } catch (error) {
          console.error("Error fetching user profile", error);
          // If it's a permission error, it might be because the user document doesn't exist yet
          // or the rules are still propagating.
        }
        fetchUsers();
      } else {
        setIsLoggedIn(false);
      }
    });
    return () => unsubscribe();
  }, []);

  const fetchUsers = async () => {
    try {
      const usersSnap = await getDocs(collection(db, 'users'));
      const usersList = usersSnap.docs.map(doc => ({ uid: doc.id, ...doc.data() }));
      setAllUsers(usersList);
    } catch (error) {
      console.error("Error fetching users", error);
      handleFirestoreError(error, OperationType.GET, 'users');
    }
  };

  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const validateAuth = (isSignUp: boolean = false) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email.trim()) {
      setAuthError("يرجى إدخال البريد الإلكتروني");
      return false;
    }
    if (!emailRegex.test(email)) {
      setAuthError("يرجى إدخال بريد إلكتروني صحيح");
      return false;
    }
    if (!password) {
      setAuthError("يرجى إدخال رمز الدخول");
      return false;
    }
    if (password.length < 6) {
      setAuthError("يجب أن يكون رمز الدخول 6 أحرف على الأقل");
      return false;
    }
    if (isSignUp && password !== confirmPassword) {
      setAuthError("كلمات المرور غير متطابقة");
      return false;
    }
    return true;
  };

  const handleFirebaseSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!validateAuth(true)) return;
    
    setAuthLoading(true);
    setAuthError(null);
    try {
      await createUserWithEmailAndPassword(auth, email, password);
      // onAuthStateChanged will detect the new user and we'll handle redirection there or here
      setStep("profile-setup");
    } catch (error: any) {
      console.error("Sign up error", error.code, error.message);
      if (auth.currentUser) {
        console.log("User is actually logged in despite error, proceeding...");
        setStep("profile-setup");
        setAuthError(null);
      } else if (error.code === 'auth/email-already-in-use') {
        setAuthError("هذا البريد الإلكتروني مستخدم بالفعل");
      } else if (error.code === 'auth/invalid-email') {
        setAuthError("البريد الإلكتروني غير صحيح");
      } else if (error.code === 'auth/weak-password') {
        setAuthError("رمز الدخول ضعيف جداً");
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError("طريقة تسجيل الدخول هذه غير مفعلة حالياً. يرجى التواصل مع الإدارة");
      } else if (error.code === 'auth/network-request-failed') {
        setAuthError("فشل الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت");
      } else {
        setAuthError(`حدث خطأ: ${error.message || "يرجى المحاولة مرة أخرى"}`);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleProfileSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!auth.currentUser) return;
    
    if (profile.name.trim().length < 3) {
      setAuthError("الاسم يجب أن يكون 3 أحرف على الأقل");
      return;
    }
    if (profile.username.trim().length < 3) {
      setAuthError("اسم المستخدم يجب أن يكون 3 أحرف على الأقل");
      return;
    }
    if (/\s/.test(profile.username)) {
      setAuthError("اسم المستخدم لا يمكن أن يحتوي على مسافات");
      return;
    }

    setAuthLoading(true);
    setAuthError(null);
    try {
      const user = auth.currentUser;
      
      // Check if username is taken
      const q = query(collection(db, 'users'), where('username', '==', profile.username.trim()));
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        setAuthError("اسم المستخدم هذا مأخوذ بالفعل");
        setAuthLoading(false);
        return;
      }

      const userData: any = {
        uid: user.uid,
        displayName: profile.name,
        username: profile.username,
        photoURL: (await uploadDataUrl(profile.avatar, 'avatars', user.uid)) || `https://picsum.photos/seed/${user.uid}/200`,
        status: 'online',
        lastSeen: new Date().toISOString(),
        bio: profile.bio || '',
        location: profile.location || '',
        website: profile.website || '',
        themeColor: profile.themeColor || '#8d6e63',
        socialLinks: profile.socialLinks || { twitter: '', github: '', instagram: '' }
      };
      if (user.email) {
        userData.email = user.email;
      }
      
      const userRef = doc(db, 'users', user.uid);
      await setDoc(userRef, userData);
      setIsLoggedIn(true);
    } catch (error: any) {
      console.error("Profile setup error", error.message);
      setAuthError(error.message);
      handleFirestoreError(error, OperationType.WRITE, 'users/' + auth.currentUser.uid);
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFirebaseLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authLoading) return;
    if (!validateAuth(false)) return;

    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithEmailAndPassword(auth, email, password);
      // Force the auth state check
      if (result.user) {
        const userRef = doc(db, 'users', result.user.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setIsLoggedIn(true);
          } else {
            setStep("profile-setup");
          }
        } catch (e) {
          console.error("Error checking user profile after login", e);
        }
      }
    } catch (error: any) {
      console.error("Login error", error.code, error.message);
      if (auth.currentUser) {
        console.log("User is actually logged in despite error, proceeding...");
        setAuthError(null);
        // Force the auth state check
        const userRef = doc(db, 'users', auth.currentUser.uid);
        try {
          const userSnap = await getDoc(userRef);
          if (userSnap.exists()) {
            setIsLoggedIn(true);
          } else {
            setStep("profile-setup");
          }
        } catch (e) {
          console.error("Error checking user profile after login error", e);
        }
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        setAuthError("البريد الإلكتروني أو رمز الدخول غير صحيح");
      } else if (error.code === 'auth/too-many-requests') {
        setAuthError("تم حظر الدخول مؤقتاً بسبب محاولات فاشلة متكررة. يرجى المحاولة لاحقاً");
      } else if (error.code === 'auth/network-request-failed') {
        setAuthError("فشل الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت");
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError("طريقة تسجيل الدخول هذه غير مفعلة حالياً. يرجى التواصل مع الإدارة");
      } else {
        setAuthError(`حدث خطأ: ${error.message || "يرجى المحاولة مرة أخرى"}`);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSocialLoginSuccess = async (user: FirebaseUser) => {
    const userRef = doc(db, 'users', user.uid);
    try {
      const userSnap = await getDoc(userRef);
      if (userSnap.exists()) {
        setIsLoggedIn(true);
      } else {
        const randomDigits = Math.floor(100000 + Math.random() * 900000);
        const userData: any = {
          uid: user.uid,
          displayName: user.displayName || "مستخدم جديد",
          username: `user${randomDigits}`,
          photoURL: user.photoURL || `https://picsum.photos/seed/${user.uid}/200`,
          status: 'online',
          lastSeen: new Date().toISOString(),
          bio: '',
          location: '',
          website: '',
          themeColor: '#8d6e63',
          socialLinks: { twitter: '', github: '', instagram: '' },
          badges: []
        };
        if (user.email) {
          userData.email = user.email;
        }
        await setDoc(userRef, userData);
        setIsLoggedIn(true);
      }
    } catch (e) {
      console.error("Error checking/creating user profile after social login", e);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      // Force the auth state check in case onAuthStateChanged doesn't fire
      if (result.user) {
        await handleSocialLoginSuccess(result.user);
      }
    } catch (error: any) {
      console.error("Google login error", error.code, error.message);
      if (auth.currentUser) {
        console.log("User is actually logged in despite error, proceeding...");
        setAuthError(null);
        await handleSocialLoginSuccess(auth.currentUser);
      } else if (error.code === 'auth/popup-closed-by-user') {
        setAuthError("تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية");
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError("تسجيل الدخول عبر جوجل غير مفعل حالياً. يرجى التواصل مع الإدارة");
      } else if (error.code === 'auth/network-request-failed') {
        setAuthError("فشل الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت");
      } else {
        setAuthError(`فشل تسجيل الدخول باستخدام جوجل: ${error.message || "يرجى المحاولة مرة أخرى"}`);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleGithubSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      const result = await signInWithPopup(auth, githubProvider);
      // Force the auth state check in case onAuthStateChanged doesn't fire
      if (result.user) {
        await handleSocialLoginSuccess(result.user);
      }
    } catch (error: any) {
      console.error("Github login error", error.code, error.message);
      if (auth.currentUser) {
        console.log("User is actually logged in despite error, proceeding...");
        setAuthError(null);
        await handleSocialLoginSuccess(auth.currentUser);
      } else if (error.code === 'auth/popup-closed-by-user') {
        setAuthError("تم إغلاق نافذة تسجيل الدخول قبل إتمام العملية");
      } else if (error.code === 'auth/operation-not-allowed') {
        setAuthError("تسجيل الدخول عبر جيت هاب غير مفعل حالياً. يرجى التواصل مع الإدارة");
      } else if (error.code === 'auth/network-request-failed') {
        setAuthError("فشل الاتصال بالشبكة. يرجى التحقق من اتصالك بالإنترنت");
      } else {
        setAuthError(`فشل تسجيل الدخول باستخدام جيت هاب: ${error.message || "يرجى المحاولة مرة أخرى"}`);
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleFirebaseLogout = async () => {
    if (firebaseUser) {
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        await updateDoc(userRef, {
          status: 'offline',
          lastSeen: new Date().toISOString()
        });
      } catch (error) {
        console.error("Error updating logout status", error);
        handleFirestoreError(error, OperationType.WRITE, 'users/' + firebaseUser.uid);
      }
    }
    await signOut(auth);
    setIsLoggedIn(false);
    setStep("choice");
  };

  const openChatWithUser = async (otherUser: any) => {
    if (!firebaseUser) return;
    
    // Create a unique room ID by sorting UIDs
    const participants = [firebaseUser.uid, otherUser.uid].sort();
    const roomId = participants.join('_');
    
    const roomRef = doc(db, 'chatRooms', roomId);
    try {
      const roomSnap = await getDoc(roomRef);
      
      if (!roomSnap.exists()) {
        await setDoc(roomRef, {
          id: roomId,
          participants: participants,
          lastMessage: '',
          lastMessageTimestamp: new Date().toISOString()
        });
      }
      
      setActiveChatRoomId(roomId);
      setSelectedChatId(otherUser.uid);
    } catch (error) {
      console.error("Error opening chat", error);
      handleFirestoreError(error, OperationType.GET, 'chatRooms/' + roomId);
    }
  };

  // Real-time Messages Listener
  useEffect(() => {
    if (!activeChatRoomId) return;
    
    const messagesRef = collection(db, 'chatRooms', activeChatRoomId, 'messages');
    const q = query(messagesRef, orderBy('timestamp', 'asc'));
    
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setChatMessages(msgs);
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `chatRooms/${activeChatRoomId}/messages`);
    });
    
    return () => unsubscribe();
  }, [activeChatRoomId]);

  const sendFirebaseMessage = async (text: string) => {
    if (!activeChatRoomId || !firebaseUser || !text.trim()) return;
    
    const messagesRef = collection(db, 'chatRooms', activeChatRoomId, 'messages');
    const roomRef = doc(db, 'chatRooms', activeChatRoomId);
    
    const timestamp = new Date().toISOString();
    
    try {
      await addDoc(messagesRef, {
        senderId: firebaseUser.uid,
        text: text.trim(),
        timestamp: timestamp,
        read: false
      });
      
      await updateDoc(roomRef, {
        lastMessage: text.trim(),
        lastMessageTimestamp: timestamp
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `chatRooms/${activeChatRoomId}/messages`);
    }
  };

  const [selectedChatId, setSelectedChatId] = useState<number | string | 'dbot' | null>(null);
  const [groupChats, setGroupChats] = useState<GroupChat[]>([]);
  const [groupMessages, setGroupMessages] = useState<GroupMessage[]>([]);
  const [selectedGame, setSelectedGame] = useState<Game | null>(null);
  const [gameCategory, setGameCategory] = useState<'quick' | 'challenge' | 'ai' | 'all'>('all');

  const games: Game[] = [
    // Quick Games
    { id: 'ttt', title: 'إكس أو', desc: 'اللعبة الكلاسيكية لشخصين', icon: <X className="w-6 h-6" />, category: 'quick', color: 'bg-blue-500' },
    { id: 'memory', title: 'ذاكرة الصور', desc: 'اختبر قوة ذاكرتك', icon: <Zap className="w-6 h-6" />, category: 'quick', color: 'bg-purple-500' },
    { id: 'snake', title: 'الثعبان', desc: 'اللعبة الشهيرة بأسلوب عصري', icon: <Zap className="w-6 h-6" />, category: 'quick', color: 'bg-emerald-500' },
    { id: '2048', title: '2048', desc: 'اجمع الأرقام للوصول للهدف', icon: <Hash className="w-6 h-6" />, category: 'quick', color: 'bg-orange-500' },
    { id: 'flappy', title: 'الطائر القفاز', desc: 'تجنب العقبات وحلق عالياً', icon: <Video className="w-6 h-6" />, category: 'quick', color: 'bg-yellow-500' },
    { id: 'mines', title: 'كنس الألغام', desc: 'احذر من الانفجار!', icon: <AlertTriangle className="w-6 h-6" />, category: 'quick', color: 'bg-red-500' },
    { id: 'sudoku', title: 'سودوكو', desc: 'تحدي الأرقام والمنطق', icon: <Hash className="w-6 h-6" />, category: 'quick', color: 'bg-indigo-600' },
    { id: 'jump', title: 'القفز العالي', desc: 'اقفز فوق المنصات', icon: <Zap className="w-6 h-6" />, category: 'quick', color: 'bg-pink-600' },

    // Challenge Games
    { id: 'typing', title: 'سرعة الكتابة', desc: 'كم كلمة تكتب في الدقيقة؟', icon: <Type className="w-6 h-6" />, category: 'challenge', color: 'bg-indigo-500' },
    { id: 'math', title: 'تحدي الحساب', desc: 'حل المسائل الرياضية بسرعة', icon: <Hash className="w-6 h-6" />, category: 'challenge', color: 'bg-cyan-500' },
    { id: 'reflex', title: 'اختبار المنعكسات', desc: 'اضغط بأسرع ما يمكن', icon: <Zap className="w-6 h-6" />, category: 'challenge', color: 'bg-rose-500' },
    { id: 'pattern', title: 'تتابع الأنماط', desc: 'كرر النمط الذي يظهر أمامك', icon: <Sparkles className="w-6 h-6" />, category: 'challenge', color: 'bg-teal-500' },
    { id: 'color', title: 'تطابق الألوان', desc: 'لا تدع الألوان تخدعك', icon: <Sun className="w-6 h-6" />, category: 'challenge', color: 'bg-pink-500' },
    { id: 'words', title: 'تحدي الكلمات', desc: 'اكتشف الكلمة المخفية', icon: <MessageSquare className="w-6 h-6" />, category: 'challenge', color: 'bg-violet-500' },
    { id: 'aim', title: 'تحدي التصويب', desc: 'أصب الأهداف بسرعة', icon: <Zap className="w-6 h-6" />, category: 'challenge', color: 'bg-amber-500' },
    { id: 'sequence', title: 'تتابع الأرقام', desc: 'تذكر تسلسل الأرقام', icon: <Hash className="w-6 h-6" />, category: 'challenge', color: 'bg-lime-500' },

    // AI Games
    { id: 'ai-ttt', title: 'إكس أو ضد الذكاء', desc: 'هل يمكنك هزيمة الحاسوب؟', icon: <Bot className="w-6 h-6" />, category: 'ai', color: 'bg-slate-700' },
    { id: 'ai-chess', title: 'شطرنج ذكي', desc: 'تحدي استراتيجي ضد الآلة', icon: <Shield className="w-6 h-6" />, category: 'ai', color: 'bg-zinc-800' },
    { id: 'ai-rps', title: 'حجر ورقة مقص', desc: 'توقع حركة الذكاء الاصطناعي', icon: <Gamepad2 className="w-6 h-6" />, category: 'ai', color: 'bg-stone-600' },
    { id: 'ai-guess', title: 'خمن الرقم', desc: 'الذكاء يعطيك تلميحات ذكية', icon: <Hash className="w-6 h-6" />, category: 'ai', color: 'bg-neutral-700' },
    { id: 'ai-wordle', title: 'ووردل الذكي', desc: 'تحدي لغوي مع مساعدة ذكية', icon: <Type className="w-6 h-6" />, category: 'ai', color: 'bg-gray-800' },
    { id: 'ai-quiz', title: 'اختبار المعرفة', desc: 'أسئلة يولدها الذكاء الاصطناعي', icon: <Sparkles className="w-6 h-6" />, category: 'ai', color: 'bg-blue-900' },
    { id: 'ai-story', title: 'مؤلف القصص', desc: 'أكمل القصة مع الذكاء', icon: <MessageSquare className="w-6 h-6" />, category: 'ai', color: 'bg-emerald-900' },
    { id: 'ai-translate', title: 'تحدي الترجمة', desc: 'ترجم الجمل مع الذكاء', icon: <Globe className="w-6 h-6" />, category: 'ai', color: 'bg-purple-900' },
  ];

  const [isCreateGroupModalOpen, setIsCreateGroupModalOpen] = useState(false);
  const [isCreateMenuOpen, setIsCreateMenuOpen] = useState(false);
  const [isChatMenuOpen, setIsChatMenuOpen] = useState(false);
  const [isTopChatMenuOpen, setIsTopChatMenuOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [groupInput, setGroupInput] = useState("");
  const [userChatMessages, setUserChatMessages] = useState<{ [userId: string]: { id: number, text: string, senderId: string, timestamp: Date }[] }>({});
  const [userChatInput, setUserChatInput] = useState("");
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: 1,
      type: 'follow',
      title: 'متابعة جديدة',
      message: 'بدأ أحمد محمد في متابعتك',
      timestamp: new Date(Date.now() - 1000 * 60 * 30),
      isRead: false,
      avatar: "https://picsum.photos/seed/user1/200"
    },
    {
      id: 2,
      type: 'like',
      title: 'إعجاب جديد',
      message: 'أعجبت سارة علي بمنشورك',
      timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2),
      isRead: true,
      avatar: "https://picsum.photos/seed/user2/200"
    }
  ]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [chatBackground, setChatBackground] = useState<string>('default');
  const [customBackground, setCustomBackground] = useState<string | null>(null);
  const [isBackgroundModalOpen, setIsBackgroundModalOpen] = useState(false);

  const chatBackgrounds = [
    { id: 'default', name: 'الافتراضي', value: 'transparent' },
    { id: 'pattern1', name: 'نمط 1', value: 'url(https://www.transparenttextures.com/patterns/cubes.png)' },
    { id: 'pattern2', name: 'نمط 2', value: 'url(https://www.transparenttextures.com/patterns/diamond-upholstery.png)' },
    { id: 'image1', name: 'طبيعة', value: 'url(https://picsum.photos/seed/nature/1920/1080)' },
    { id: 'image2', name: 'فضاء', value: 'url(https://picsum.photos/seed/space/1920/1080)' },
    { id: 'image3', name: 'مدينة', value: 'url(https://picsum.photos/seed/city/1920/1080)' },
  ];

  const chatEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [dBotMessages]);

  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    socketRef.current = io();

    socketRef.current.on("notification_received", (data: any) => {
      if (data.targetUsername && data.targetUsername !== profileRef.current.username) {
        return;
      }
      addNotification(data.type, data.title, data.message, data.avatar);
    });

    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  const emitNotification = (type: NotificationType, title: string, message: string, avatar?: string, targetUsername?: string) => {
    socketRef.current?.emit("new_notification", { type, title, message, avatar, targetUsername });
  };

  // Communities catalog (sample data). Real users come from Firestore.
  const [mockUsers] = useState<{ id: string; uid: string; name: string; username: string; avatar: string }[]>([]);

  const [mockCommunities] = useState([
    { id: 1, name: "عالم التقنية", description: "كل ما يخص التكنولوجيا والبرمجة", members: 1200, icon: <Zap className="w-6 h-6" /> },
    { id: 2, name: "هواة القراءة", description: "نادي محبي الكتب والروايات", members: 850, icon: <Type className="w-6 h-6" /> },
    { id: 3, name: "مصممي العرب", description: "مساحة للإبداع والتصميم الجرافيكي", members: 2100, icon: <Sparkles className="w-6 h-6" /> },
  ]);

  // Unified Users List
  const combinedUsers = useMemo(() => {
    const userMap = new Map();
    
    // Add mock users first
    mockUsers.forEach(u => {
      const id = u.uid || u.id;
      userMap.set(id, {
        ...u,
        id: id,
        uid: id,
        name: u.name,
        displayName: u.name,
        avatar: u.avatar,
        photoURL: u.avatar
      });
    });
    
    // Add Firestore users (they overwrite mock users if same UID)
    allUsers.forEach(u => {
      if (u.uid) {
        userMap.set(u.uid, {
          ...u,
          id: u.uid,
          name: u.displayName || u.name || "مستخدم",
          displayName: u.displayName || u.name || "مستخدم",
          avatar: u.photoURL || u.avatar || `https://picsum.photos/seed/${u.uid}/200`,
          photoURL: u.photoURL || u.avatar || `https://picsum.photos/seed/${u.uid}/200`
        });
      }
    });
    
    return Array.from(userMap.values());
  }, [mockUsers, allUsers]);

  // Mock taken usernames
  const [takenUsernames] = useState(["admin", "dklas", "user123", "test", "root"]);

  const validateUsername = (username: string) => {
    if (username.length < 3) return "يجب أن يكون اسم المستخدم 3 أحرف على الأقل";
    if (/\s/.test(username)) return "لا يمكن أن يحتوي اسم المستخدم على مسافات";
    if (/[^a-zA-Z0-9_]/.test(username)) return "لا يمكن استخدام أحرف خاصة (فقط أحرف، أرقام، و _)";
    if (takenUsernames.includes(username.toLowerCase()) && username.toLowerCase() !== profile.username.toLowerCase()) {
      return "اسم المستخدم هذا محجوز بالفعل";
    }
    return null;
  };

  // Posts State
  const [posts, setPosts] = useState<Post[]>([]);

  // Persist per-user data in Firestore (userData/{uid}); media goes to Firebase Storage.
  const [dataLoaded, setDataLoaded] = useState(false);
  useEffect(() => {
    setDataLoaded(false);
    if (!firebaseUser) return;
    let cancelled = false;
    loadUserData(firebaseUser.uid).then(d => {
      if (cancelled) return;
      setPosts(d?.posts ?? []);
      setPlaylists(d?.playlists ?? []);
      setLikedPosts(d?.likedPosts ?? []);
      setGroupChats(d?.groupChats ?? []);
      setGroupMessages(d?.groupMessages ?? []);
      setDataLoaded(true);
    }).catch(err => console.error('Failed to load user data', err));
    return () => { cancelled = true; };
  }, [firebaseUser?.uid]);

  useEffect(() => {
    if (!firebaseUser || !dataLoaded) return;
    const uid = firebaseUser.uid;
    const timer = setTimeout(async () => {
      try {
        const { data, changed } = await uploadEmbeddedMedia({ posts, playlists, likedPosts, groupChats, groupMessages }, uid);
        if (changed) {
          setPosts(data.posts); setPlaylists(data.playlists); setGroupChats(data.groupChats); setGroupMessages(data.groupMessages);
        } else {
          await saveUserData(uid, data);
        }
      } catch (err) {
        console.error('Failed to save user data', err);
      }
    }, 1200);
    return () => clearTimeout(timer);
  }, [posts, playlists, likedPosts, groupChats, groupMessages, dataLoaded]);
  const [activePostMenu, setActivePostMenu] = useState<number | null>(null);
  const [activeCommentPostId, setActiveCommentPostId] = useState<number | null>(null);
  const [commentContent, setCommentContent] = useState("");

  // User Profile State
  const [profile, setProfile] = useState(() => {
    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    return {
      name: "مستخدم جديد",
      username: `dklas${randomDigits}`,
      bio: "",
      avatar: "",
      cover: "",
      location: "",
      website: "",
      themeColor: "#c8ad7f",
      socialLinks: {
        twitter: "",
        github: "",
        instagram: ""
      },
      badges: []
    };
  });

  const profileRef = useRef(profile);
  useEffect(() => {
    profileRef.current = profile;
  }, [profile]);

  // Badge checking logic
  useEffect(() => {
    if (!profile) return;

    const newBadges: Badge[] = [];
    const userPosts = posts.filter(p => p.author.username === profile.username);

    // Early Adopter: Joined in March 2026 (assuming March is early)
    if (firebaseUser?.metadata.creationTime && new Date(firebaseUser.metadata.creationTime).getMonth() === 2) {
      if (!newBadges.find(b => b.id === 'early-adopter')) {
        newBadges.push(BADGES.find(b => b.id === 'early-adopter')!);
      }
    }

    // Active User: > 5 posts
    if (userPosts.length > 5) {
      if (!newBadges.find(b => b.id === 'active-user')) {
        newBadges.push(BADGES.find(b => b.id === 'active-user')!);
      }
    }

    // Community Member: > 3 posts (simplified community participation)
    if (userPosts.length > 3) {
      if (!newBadges.find(b => b.id === 'community-member')) {
        newBadges.push(BADGES.find(b => b.id === 'community-member')!);
      }
    }

    if (JSON.stringify(newBadges) !== JSON.stringify(profile.badges || [])) {
      setProfile(prev => ({ ...prev, badges: newBadges }));
    }
  }, [posts, profile.username, firebaseUser?.metadata.creationTime]);


  const [editForm, setEditForm] = useState({ ...profile });

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateUsername(editForm.username);
    if (error) {
      setUsernameError(error);
      return;
    }

    if (firebaseUser) {
      const userRef = doc(db, 'users', firebaseUser.uid);
      try {
        const avatarUrl = await uploadDataUrl(editForm.avatar, 'avatars', firebaseUser.uid);
        const coverUrl = await uploadDataUrl((editForm as any).cover || '', 'covers', firebaseUser.uid);
        await updateDoc(userRef, {
          displayName: editForm.name,
          username: editForm.username,
          photoURL: avatarUrl,
          cover: coverUrl || '',
          bio: editForm.bio,
          location: editForm.location,
          website: editForm.website,
          themeColor: editForm.themeColor,
          socialLinks: editForm.socialLinks
        });
        setProfile({ ...editForm, avatar: avatarUrl, cover: coverUrl } as any);
        setIsEditingProfile(false);
        setUsernameError(null);
      } catch (error) {
        console.error("Error saving profile", error);
        handleFirestoreError(error, OperationType.WRITE, 'users/' + firebaseUser.uid);
      }
    } else {
      setProfile({ ...editForm });
      setIsEditingProfile(false);
      setUsernameError(null);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'cover' = 'avatar') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditForm({ ...editForm, [type]: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerateAIImage = async (type: 'avatar' | 'cover') => {
    if (isGeneratingImage) return;
    setIsGeneratingImage(true);
    try {
      const prompt = type === 'avatar' 
        ? "A minimalist, artistic, high-quality profile picture avatar, soft aesthetic, pastel colors, elegant design" 
        : "A beautiful, wide aesthetic landscape cover photo, minimalist, soft colors, artistic, peaceful atmosphere, high resolution";
      
      const response = await askAI({ kind: 'image', contents: prompt });
      if (response.image) {
        const imageUrl = response.image;
        setEditForm(prev => ({ ...prev, [type]: imageUrl }));
      }
    } catch (error) {
      console.error("Image Generation Error:", error);
    } finally {
      setIsGeneratingImage(false);
    }
  };


  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) return;
    setAuthLoading(true);
    setAuthError(null);
    try {
      await sendPasswordResetEmail(auth, resetEmail);
      setAuthError("تم إرسال رابط استعادة رمز الدخول إلى بريدك الإلكتروني بنجاح");
      setTimeout(() => setStep("login"), 3000);
    } catch (error: any) {
      console.error("Forgot password error", error.message);
      setAuthError("حدث خطأ أثناء إرسال رابط الاستعادة. تأكد من صحة البريد الإلكتروني");
    } finally {
      setAuthLoading(false);
    }
  };


  const createPlaylist = () => {
    if (!playlistName.trim()) return;
    const newPlaylist: Playlist = {
      id: Date.now() + Math.random(),
      name: playlistName,
      description: playlistDescription,
      thumbnail: playlistThumbnail || 'https://picsum.photos/seed/playlist/400/400',
      videoIds: [],
      authorId: firebaseUser?.uid || '1'
    };
    setPlaylists([...playlists, newPlaylist]);
    setIsCreatingPlaylist(false);
    setPlaylistName('');
    setPlaylistDescription('');
    setPlaylistThumbnail('');
    addNotification('follow', 'قوائم التشغيل', `تم إنشاء قائمة "${playlistName}" بنجاح`, profile.avatar);
  };

  const addVideoToPlaylist = (playlistId: number, postId: number) => {
    setPlaylists(playlists.map(pl => {
      if (pl.id === playlistId) {
        if (pl.videoIds.includes(postId)) return pl;
        return { ...pl, videoIds: [...pl.videoIds, postId] };
      }
      return pl;
    }));
    setIsAddingToPlaylist(null);
    addNotification('follow', 'قوائم التشغيل', 'تمت إضافة الفيديو للقائمة', profile.avatar);
  };

  const createPost = (type: 'text' | 'image' | 'video', content: string, description?: string, hashtags?: string[], background?: string, stickers?: { id: number, x: number, y: number, emoji: string }[]) => {
    const newPost: Post = {
      id: Date.now() + Math.random(),
      type,
      content,
      description,
      hashtags,
      background,
      stickers,
      timestamp: new Date(),
      likes: 0,
      isPinned: false,
      comments: []
    };
    setPosts([newPost, ...posts]);
    
    // Check for mentions
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    const mentions = new Set<string>();
    let match;
    while ((match = mentionRegex.exec(content)) !== null) {
      mentions.add(match[1]);
    }
    if (description) {
      while ((match = mentionRegex.exec(description)) !== null) {
        mentions.add(match[1]);
      }
    }
    
    mentions.forEach(username => {
      if (username !== profile.username) {
        emitNotification('comment', 'إشارة جديدة', `قام ${profile.name} بالإشارة إليك في منشور`, profile.avatar, username);
      }
    });

    setIsPublishing(false);
    setPublishingType(null);
    setPublishingContent("");
    setPublishingDescription("");
    setPublishingHashtags("");
    setPublishingBg(null);
    setPublishingStickers([]);
  };

  const handleEditPost = (id: number, content: string, description: string, hashtags: string[]) => {
    setPosts(prev => prev.map(p => {
      if (p.id === id) {
        if (p.type === 'text') {
          return { ...p, content };
        } else {
          return { ...p, description, hashtags };
        }
      }
      return p;
    }));
    setIsEditingPost(null);
  };

  const handlePublishFile = (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
    const file = e.target.files?.[0];
    if (file) {
      if (type === 'video') {
        setUploadProgress(0);
        const interval = setInterval(() => {
          setUploadProgress(prev => {
            if (prev === null || prev >= 100) {
              clearInterval(interval);
              return 100;
            }
            return prev + 10;
          });
        }, 200);
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setPublishingType(type);
        setPublishingContent(reader.result as string);
        if (type === 'video') {
          setTimeout(() => setUploadProgress(null), 1000);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const deletePost = (id: number) => {
    const postToDelete = posts.find(p => p.id === id);
    if (!postToDelete) return;

    // Set timeout for actual deletion
    const timeoutId = setTimeout(() => {
      setPosts(prev => prev.filter(p => p.id !== id));
      setLikedPosts(prev => prev.filter(pid => pid !== id));
      setUndoSnackbar({ visible: false, postId: null, timeoutId: null });
    }, 5000);

    setUndoSnackbar({ visible: true, postId: id, timeoutId });
    setSelectedPost(null);
    setIsZoomed(false);
    setPostToDelete(null);
  };

  const undoDelete = () => {
    if (undoSnackbar.timeoutId) {
      clearTimeout(undoSnackbar.timeoutId);
    }
    setUndoSnackbar({ visible: false, postId: null, timeoutId: null });
    addNotification('follow', 'تراجع', 'تم استعادة المنشور بنجاح', profile.avatar);
  };

  const addComment = () => {
    if (!activeCommentPostId || !commentContent.trim()) return;

    const newComment: Comment = {
      id: Date.now() + Math.random(),
      authorId: firebaseUser?.uid || '1',
      authorName: profile.name,
      authorUsername: profile.username,
      authorAvatar: profile.avatar,
      content: commentContent,
      timestamp: new Date()
    };

    setPosts(prev => prev.map(p => {
      if (p.id === activeCommentPostId) {
        return { ...p, comments: [...(p.comments || []), newComment] };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === activeCommentPostId) {
      setSelectedPost(prev => prev ? { ...prev, comments: [...(prev.comments || []), newComment] } : null);
    }

    // Check for mentions in comment
    const mentionRegex = /@([a-zA-Z0-9_]+)/g;
    const mentions = new Set<string>();
    let match;
    while ((match = mentionRegex.exec(commentContent)) !== null) {
      mentions.add(match[1]);
    }

    mentions.forEach(username => {
      if (username !== profile.username) {
        emitNotification('comment', 'إشارة جديدة', `قام ${profile.name} بالإشارة إليك في تعليق`, profile.avatar, username);
      }
    });

    setCommentContent("");
    setActiveCommentPostId(null);
  };

  const toggleLike = (postId: number) => {
    const isLiking = !likedPosts.includes(postId);
    setLikedPosts(prev => 
      prev.includes(postId) ? prev.filter(id => id !== postId) : [...prev, postId]
    );

    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, likes: isLiking ? (p.likes || 0) + 1 : Math.max(0, (p.likes || 0) - 1) };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, likes: isLiking ? (prev.likes || 0) + 1 : Math.max(0, (prev.likes || 0) - 1) } : null);
    }

    if (isLiking) {
      const msg = 'لقد أعجبك منشورك الخاص (تجربة)';
      addNotification('like', 'إعجاب جديد', msg, profile.avatar);
      emitNotification('like', 'إعجاب جديد', msg, profile.avatar);
    }
  };

  const togglePin = (postId: number) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, isPinned: !p.isPinned };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, isPinned: !prev.isPinned } : null);
    }
  };

  const toggleArchive = (postId: number) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, isArchived: !p.isArchived };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, isArchived: !prev.isArchived } : null);
    }
  };

  const toggleComments = (postId: number) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, commentsDisabled: !p.commentsDisabled };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, commentsDisabled: !prev.commentsDisabled } : null);
    }
  };

  const toggleLikeCount = (postId: number) => {
    setPosts(prev => prev.map(p => {
      if (p.id === postId) {
        return { ...p, likeCountHidden: !p.likeCountHidden };
      }
      return p;
    }));

    if (selectedPost && selectedPost.id === postId) {
      setSelectedPost(prev => prev ? { ...prev, likeCountHidden: !prev.likeCountHidden } : null);
    }
  };

  const toggleBlock = (userId: string) => {
    setBlockedUsers(prev => {
      const isBlocked = prev.includes(userId);
      if (isBlocked) {
        return prev.filter(id => id !== userId);
      } else {
        // Also unfollow if blocking
        setFollowedUsers(f => f.filter(id => id !== userId));
        return [...prev, userId];
      }
    });
    // Close chat if open with this user
    if (selectedChatId === userId) {
      setSelectedChatId(null);
    }
  };

  const toggleFollow = (userId: string) => {
    const isFollowing = !followedUsers.includes(userId);
    setFollowedUsers(prev => 
      prev.includes(userId) ? prev.filter(id => id !== userId) : [...prev, userId]
    );

    if (isFollowing) {
      const user = combinedUsers.find(u => u.id === userId);
      const msg = `لقد بدأت في متابعة ${user?.name || "مستخدم"}`;
      addNotification('follow', 'متابعة جديدة', msg, user?.avatar);
      emitNotification('follow', 'متابعة جديدة', msg, user?.avatar);
    }
  };

  const toggleJoin = (communityId: number) => {
    const isJoining = !joinedCommunities.includes(communityId);
    setJoinedCommunities(prev => 
      prev.includes(communityId) ? prev.filter(id => id !== communityId) : [...prev, communityId]
    );

    if (isJoining) {
      const community = mockCommunities.find(c => c.id === communityId);
      addNotification('community', 'تحديث مجتمع', `لقد انضممت إلى مجتمع ${community?.name}`, "");
    }
  };

  const addNotification = (type: NotificationType, title: string, message: string, avatar?: string) => {
    const newNotif: Notification = {
      id: Date.now() + Math.random(),
      type,
      title,
      message,
      timestamp: new Date(),
      isRead: false,
      avatar
    };
    setNotifications(prev => [newNotif, ...prev]);
  };

  const [gameState, setGameState] = useState<any>(null);

  const handleCreateGroup = () => {
    if (!newGroupName.trim() || selectedMembers.length === 0) return;
    
    const newGroup: GroupChat = {
      id: `group-${Date.now()}`,
      name: newGroupName,
      avatar: `https://picsum.photos/seed/${newGroupName}/200/200`,
      members: [firebaseUser?.uid || '1', ...selectedMembers], // Include self
      lastMessage: 'تم إنشاء المجموعة',
      lastMessageTime: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }),
      createdBy: firebaseUser?.uid || '1'
    };
    
    setGroupChats(prev => [newGroup, ...prev]);
    setIsCreateGroupModalOpen(false);
    setNewGroupName("");
    setSelectedMembers([]);
    setSelectedChatId(newGroup.id);
  };

  const handleSendGroupMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupInput.trim() || typeof selectedChatId !== 'string') return;
    
    const newMessage: GroupMessage = {
      id: Date.now() + Math.random(),
      groupId: selectedChatId,
      senderId: firebaseUser?.uid || '1',
      senderName: profile.name,
      senderAvatar: profile.avatar,
      text: groupInput,
      timestamp: new Date()
    };
    
    setGroupMessages(prev => [...prev, newMessage]);
    setGroupChats(prev => prev.map(g => 
      g.id === selectedChatId 
      ? { ...g, lastMessage: groupInput, lastMessageTime: new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) }
      : g
    ));
    setGroupInput("");
    
    // Scroll to bottom
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendUserMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userChatInput.trim() || typeof selectedChatId !== 'string') return;
    
    const newMessage = {
      id: Date.now() + Math.random(),
      text: userChatInput,
      senderId: firebaseUser?.uid || '1',
      timestamp: new Date()
    };
    
    setUserChatMessages(prev => ({
      ...prev,
      [selectedChatId]: [...(prev[selectedChatId] || []), newMessage]
    }));
    setUserChatInput("");
    
    // Scroll to bottom
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const markAllAsRead = () => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const filteredUsers = combinedUsers.filter(u => 
    u.name.includes(searchQuery) || u.username.includes(searchQuery)
  );

  const filteredCommunities = mockCommunities.filter(c => 
    c.name.includes(searchQuery) || c.description.includes(searchQuery)
  );

  const filteredPosts = posts.filter(p => 
    p.type === 'text' && p.content.includes(searchQuery)
  );

  const handleSendMessageToDBot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dBotInput.trim() || isDBotLoading) return;

    const userMessage = dBotInput.trim();
    const messageId = Date.now();
    setDBotInput("");
    
    // Add user message as 'sent'
    setDBotMessages(prev => [...prev, { 
      id: Date.now() + Math.random(),
      role: 'user', 
      text: userMessage, 
      timestamp: new Date(),
      status: 'sent'
    }]);
    
    setIsDBotLoading(true);

    // Simulate 'delivered' and then 'read' for user message
    setTimeout(() => {
      setDBotMessages(prev => prev.map((msg, i) => 
        i === prev.length - 1 && msg.role === 'user' ? { ...msg, status: 'delivered' } : msg
      ));
    }, 500);

    setTimeout(() => {
      setDBotMessages(prev => prev.map((msg, i) => 
        i === prev.length - 1 && msg.role === 'user' ? { ...msg, status: 'read' } : msg
      ));
    }, 1500);

    try {
      const response = await askAI({ kind: 'text', contents: userMessage, systemInstruction: "You are D-BOT, a helpful and friendly AI assistant for the DKLAS social platform. Your responses should be helpful, professional, and in the same language as the user (defaulting to Arabic if unsure). Keep the tone calm and respectful, matching the DKLAS aesthetic. You can help with platform questions, general knowledge, or just friendly conversation." });

      const botResponse = response.text || "عذراً، واجهت مشكلة في معالجة طلبك.";
      
      // Emit notification for new message from D-BOT
      emitNotification(
        'message',
        'رسالة جديدة من D-BOT',
        botResponse.substring(0, 50) + (botResponse.length > 50 ? '...' : ''),
        "https://picsum.photos/seed/dbot/200/200"
      );
      setDBotMessages(prev => [...prev, { 
        id: Date.now() + Math.random(),
        role: 'bot', 
        text: botResponse, 
        timestamp: new Date(),
        status: 'sent'
      }]);

      // Bot message becomes 'read' quickly
      setTimeout(() => {
        setDBotMessages(prev => prev.map((msg, i) => 
          i === prev.length - 1 && msg.role === 'bot' ? { ...msg, status: 'read' } : msg
        ));
      }, 800);

    } catch (error) {
      console.error("Gemini Error:", error);
      setDBotMessages(prev => [...prev, { 
        id: Date.now() + Math.random(),
        role: 'bot', 
        text: "عذراً، حدث خطأ أثناء الاتصال بالخادم.",
        timestamp: new Date(),
        status: 'read'
      }]);
    } finally {
      setIsDBotLoading(false);
    }
  };

  if (isLoggedIn) {
    return (
      <div className={`min-h-screen transition-colors duration-500 ${isDarkMode ? 'bg-[#1a1412] text-[#f9f7f2]' : 'bg-[#f9f7f2] text-[#4e342e]'} font-sans pb-32 selection:bg-[#c8ad7f]/30`}>
        {/* Soft Background Elements */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          {bgStyle === 'default' && (
            <>
              <div className={`absolute top-[-10%] left-[-10%] w-[60%] h-[60%] blur-[120px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-[#c8ad7f]/5' : 'bg-[#c8ad7f]/10'}`} />
              <div className={`absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] blur-[120px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-[#8d6e63]/5' : 'bg-[#e6beae]/10'}`} />
            </>
          )}
          {bgStyle === 'aurora' && (
            <>
              <div className={`absolute top-[-20%] right-[-10%] w-[70%] h-[70%] blur-[150px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-emerald-500/10' : 'bg-emerald-500/20'}`} />
              <div className={`absolute bottom-[-10%] left-[-10%] w-[70%] h-[70%] blur-[150px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-blue-500/10' : 'bg-blue-500/20'}`} />
            </>
          )}
          {bgStyle === 'mesh' && (
            <>
              <div className={`absolute top-[10%] left-[10%] w-[50%] h-[50%] blur-[130px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-purple-500/10' : 'bg-purple-500/15'}`} />
              <div className={`absolute bottom-[10%] right-[10%] w-[50%] h-[50%] blur-[130px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-pink-500/10' : 'bg-pink-500/15'}`} />
            </>
          )}
          {bgStyle === 'minimal' && (
            <div className={`absolute inset-0 transition-colors duration-700 ${isDarkMode ? 'bg-black/20' : 'bg-white/20'}`} />
          )}
          <div className={`absolute inset-0 opacity-20 mix-blend-multiply transition-opacity ${isDarkMode ? 'opacity-5' : 'opacity-20'} bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]`} />
        </div>

        {/* Header */}
        <header className={`sticky top-0 z-50 backdrop-blur-xl border-b transition-colors duration-500 px-6 py-4 flex justify-between items-center ${isDarkMode ? 'bg-[#1a1412]/60 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'}`}>
          <h1 className="text-2xl font-serif font-bold tracking-tight">DKLAS</h1>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setActiveTab("explore")}
              className={`p-2 rounded-full transition-colors ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f] hover:bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10 text-[#8d6e63] hover:bg-[#8d6e63]/20'}`}
              title="البحث واستكشاف المستخدمين"
            >
              <Search className="w-5 h-5" />
            </button>
            <button 
              onClick={() => {
                setIsNotificationsOpen(true);
                markAllAsRead();
              }}
              className={`relative p-2 rounded-full transition-colors ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f] hover:bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10 text-[#8d6e63] hover:bg-[#8d6e63]/20'}`}
            >
              <Bell className="w-5 h-5" />
              {notifications.some(n => !n.isRead) && (
                <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 border-2 border-white rounded-full" />
              )}
            </button>
            <button 
              onClick={() => {
                setSettingsTab("main");
                setIsSettingsOpen(true);
              }}
              className={`p-2 rounded-full transition-all hover:scale-110 active:scale-95 ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f] hover:bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10 text-[#8d6e63] hover:bg-[#8d6e63]/20'}`}
              title="الإعدادات"
            >
              <Settings className="w-5 h-5" />
            </button>
          </div>
        </header>

        <main className="p-6 max-w-2xl mx-auto space-y-10 relative z-10">
          <AnimatePresence mode="wait">
            {activeTab === "home" && (
              <motion.div
                key="home"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-serif font-bold">الرئيسية</h2>
                    <p className={`${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}>اكتشف ما يشاركه أصدقاؤك بهدوء</p>
                  </div>

                  {/* Stories Bar */}
                  <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar -mx-2 px-2">
                    {/* Add Story Button */}
                    <div className="flex flex-col items-center gap-2 flex-shrink-0">
                      <button 
                        onClick={() => setIsStoryCreatorOpen(true)}
                        className={`w-16 h-16 rounded-full border-2 border-dashed flex items-center justify-center transition-all hover:scale-105 active:scale-95`}
                        style={{ borderColor: `${profile.themeColor}66`, color: profile.themeColor, backgroundColor: `${profile.themeColor}11` }}
                      >
                        <Plus className="w-8 h-8" />
                      </button>
                      <span className="text-[10px] font-bold opacity-60">قصتك</span>
                    </div>

                    {/* Story Groups */}
                    {groupedStories.map((group, idx) => (
                      <div key={group[0].uid} className="flex flex-col items-center gap-2 flex-shrink-0">
                        <button 
                          onClick={() => {
                            setSelectedStoryIndex(idx);
                            setIsStoryViewerOpen(true);
                          }}
                          className={`w-16 h-16 rounded-full p-0.5 border-2 transition-all hover:scale-105 active:scale-95`}
                          style={{ borderColor: profile.themeColor }}
                        >
                          <div className="w-full h-full rounded-full overflow-hidden border-2 border-transparent">
                            <img 
                              src={group[0].authorPhoto} 
                              alt={group[0].authorName} 
                              className="w-full h-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                          </div>
                        </button>
                        <span className="text-[10px] font-bold truncate w-16 text-center">{group[0].authorName.split(' ')[0]}</span>
                      </div>
                    ))}
                  </div>

                  {/* Search Bar */}
                  <div className="flex gap-3">
                    <div className="relative group flex-1">
                      <Search className={`absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${isDarkMode ? 'text-[#c8ad7f]/50 group-focus-within:text-[#c8ad7f]' : 'text-[#a1887f] group-focus-within:text-[#8d6e63]'}`} />
                      <input 
                        type="text"
                        placeholder="بحث في المنشورات..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full pr-14 pl-6 py-4 backdrop-blur-md border rounded-2xl focus:outline-none focus:ring-2 transition-all text-sm ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                          : 'bg-white/60 border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                        }`}
                      />
                    </div>
                    <button 
                      onClick={generateDailyBriefing}
                      className={`p-4 rounded-2xl border transition-all hover:scale-105 active:scale-95 flex items-center justify-center ${
                        isDarkMode 
                        ? 'border-white/10 text-white hover:bg-white/10' 
                        : 'border-black/5 text-[#4e342e] hover:bg-black/5'
                      }`}
                      style={{ backgroundColor: `${profile.themeColor}22`, color: profile.themeColor, borderColor: `${profile.themeColor}44` }}
                      title="ملخص اليوم بالذكاء الاصطناعي"
                    >
                      <Sparkles className="w-6 h-6" />
                    </button>
                  </div>
                  
                  {/* Filter Bar */}
                  <div className="flex gap-2">
                    <select value={filterType} onChange={(e) => setFilterType(e.target.value as any)} className={`p-2 rounded-xl border ${isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10 text-white' : 'bg-white/60 border-[#8d6e63]/10 text-[#4e342e]'}`}>
                      <option value="all">الكل</option>
                      <option value="text">نص</option>
                      <option value="image">صورة</option>
                      <option value="video">فيديو</option>
                    </select>
                    <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className={`p-2 rounded-xl border ${isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10 text-white' : 'bg-white/60 border-[#8d6e63]/10 text-[#4e342e]'}`}>
                      <option value="newest">الأحدث</option>
                      <option value="likes">الأكثر إعجاباً</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-6">
                  {posts
                    .filter(post => {
                      const searchLower = searchQuery.toLowerCase();
                      const contentMatch = post.content.toLowerCase().includes(searchLower);
                      const descMatch = post.description?.toLowerCase().includes(searchLower);
                      const hashtagMatch = post.hashtags?.some(tag => tag.toLowerCase().includes(searchLower));
                      const typeMatch = filterType === 'all' || post.type === filterType;
                      return (contentMatch || descMatch || hashtagMatch) && typeMatch;
                    })
                    .sort((a, b) => {
                      if (sortBy === 'likes') {
                        return b.likes - a.likes;
                      }
                      return (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                    }).length > 0 ? (
                    posts
                      .filter(post => {
                        const searchLower = searchQuery.toLowerCase();
                        const contentMatch = post.content.toLowerCase().includes(searchLower);
                        const descMatch = post.description?.toLowerCase().includes(searchLower);
                        const hashtagMatch = post.hashtags?.some(tag => tag.toLowerCase().includes(searchLower));
                        const typeMatch = filterType === 'all' || post.type === filterType;
                        return (contentMatch || descMatch || hashtagMatch) && typeMatch;
                      })
                      .sort((a, b) => {
                        if (sortBy === 'likes') {
                          return b.likes - a.likes;
                        }
                        return (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                      })
                      .map((post) => (
                        <motion.div 
                          key={post.id}
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          onClick={() => setSelectedPost(post)}
                          className={`backdrop-blur-md border rounded-[2.5rem] overflow-hidden cursor-pointer transition-all group relative ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 hover:shadow-xl hover:shadow-black/20' 
                            : 'bg-white/40 border-[#8d6e63]/10 hover:shadow-xl hover:shadow-[#8d6e63]/5'
                          }`}
                          style={post.type === 'text' && post.background ? { background: post.background } : {}}
                        >
                          {post.isPinned && (
                            <div className={`absolute top-4 left-4 z-10 p-1.5 rounded-full backdrop-blur-md ${isDarkMode ? 'bg-[#c8ad7f]/20 text-[#c8ad7f]' : 'bg-[#8d6e63]/20 text-[#8d6e63]'}`}>
                              <Pin className="w-3 h-3 fill-current" />
                            </div>
                          )}
                          <div className={`p-5 flex items-center gap-3 border-b ${isDarkMode ? 'border-[#c8ad7f]/5' : 'border-[#8d6e63]/5'}`}>
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                              {profile.avatar ? (
                                <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                              ) : (
                                <User className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                              )}
                            </div>
                            <div>
                              <div className={`text-sm font-bold ${post.type === 'text' && post.background ? 'text-white' : ''}`}>{profile.name}</div>
                              <div className={`text-[10px] ${post.type === 'text' && post.background ? 'text-white/70' : (isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]')}`}>{post.timestamp.toLocaleTimeString('ar-EG')}</div>
                            </div>
                            <div className="mr-auto flex items-center gap-2 relative">
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActivePostMenu(activePostMenu === post.id ? null : post.id);
                                }}
                                className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                              >
                                <MoreVertical className="w-5 h-5" />
                              </button>

                              <AnimatePresence>
                                {activePostMenu === post.id && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.95, y: 10 }}
                                    animate={{ opacity: 1, scale: 1, y: 0 }}
                                    exit={{ opacity: 0, scale: 0.95, y: 10 }}
                                    className={`absolute top-full left-0 mt-2 w-48 rounded-2xl shadow-xl border z-50 overflow-hidden ${
                                      isDarkMode ? 'bg-[#1a1412] border-[#c8ad7f]/20' : 'bg-white border-[#8d6e63]/20'
                                    }`}
                                  >
                                    <div className="flex flex-col py-2">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          togglePin(post.id);
                                          setActivePostMenu(null);
                                        }}
                                        className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                                        }`}
                                      >
                                        <Pin className={`w-4 h-4 ${post.isPinned ? 'fill-current' : ''}`} />
                                        <span>{post.isPinned ? 'إلغاء التثبيت' : 'تثبيت المنشور'}</span>
                                      </button>
                                      
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setIsEditingPost(post.id);
                                          if (post.type === 'text') {
                                            setPublishingContent(post.content);
                                          } else {
                                            setPublishingDescription(post.description || "");
                                            setPublishingHashtags(post.hashtags?.join(" ") || "");
                                          }
                                          setActivePostMenu(null);
                                        }}
                                        className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                                        }`}
                                      >
                                        <Edit2 className="w-4 h-4" />
                                        <span>تعديل المنشور</span>
                                      </button>

                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleArchive(post.id);
                                          setActivePostMenu(null);
                                        }}
                                        className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                                        }`}
                                      >
                                        <Archive className="w-4 h-4" />
                                        <span>{post.isArchived ? 'إلغاء الأرشفة' : 'أرشفة المنشور'}</span>
                                      </button>

                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleComments(post.id);
                                          setActivePostMenu(null);
                                        }}
                                        className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                                        }`}
                                      >
                                        <MessageSquareOff className="w-4 h-4" />
                                        <span>{post.commentsDisabled ? 'تفعيل التعليقات' : 'إيقاف التعليقات'}</span>
                                      </button>

                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleLikeCount(post.id);
                                          setActivePostMenu(null);
                                        }}
                                        className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                                        }`}
                                      >
                                        <EyeOff className="w-4 h-4" />
                                        <span>{post.likeCountHidden ? 'إظهار عدد الإعجابات' : 'إخفاء عدد الإعجابات'}</span>
                                      </button>

                                      <div className={`h-px w-full my-1 ${isDarkMode ? 'bg-white/10' : 'bg-black/10'}`} />

                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setPostToDelete(post.id);
                                          setActivePostMenu(null);
                                        }}
                                        className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                        <span>حذف المنشور</span>
                                      </button>
                                    </div>
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          </div>
                          <div className={`p-8 ${post.type === 'text' && post.background ? 'min-h-[300px] flex flex-col items-center justify-center relative' : ''}`} style={post.type === 'text' && post.background ? { background: post.background } : {}}>
                            {post.type === 'text' ? (
                              <div className="text-center">
                                <p className={`text-2xl leading-relaxed font-serif ${post.background ? 'text-white drop-shadow-md' : (isDarkMode ? 'text-white/90' : 'text-[#4e342e]')}`}>{post.content}</p>
                                {post.stickers?.map(sticker => (
                                  <div 
                                    key={sticker.id}
                                    className="absolute text-4xl select-none pointer-events-none"
                                    style={{ left: sticker.x, top: sticker.y }}
                                  >
                                    {sticker.emoji}
                                  </div>
                                ))}
                              </div>
                            ) : post.type === 'image' ? (
                              <div className="space-y-4">
                                <img src={post.content} alt="Post" className="w-full h-auto rounded-[1.5rem] shadow-sm group-hover:scale-[1.02] transition-transform duration-500" referrerPolicy="no-referrer" />
                                {post.description && (
                                  <HashtagText 
                                    text={`${post.description}${post.hashtags && post.hashtags.length > 0 ? ' ' + post.hashtags.join(' ') : ''}`} 
                                    isDarkMode={isDarkMode} 
                                    onHashtagClick={(tag) => setSearchQuery(tag)}
                                    className={`text-lg leading-relaxed ${isDarkMode ? 'text-white/80' : 'text-[#4e342e]'}`} 
                                  />
                                )}
                              </div>
                            ) : (
                              <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                                <video 
                                  src={post.content} 
                                  className="w-full h-auto rounded-[1.5rem] shadow-sm" 
                                  controls 
                                  playsInline
                                />
                                {post.description && (
                                  <HashtagText 
                                    text={`${post.description}${post.hashtags && post.hashtags.length > 0 ? ' ' + post.hashtags.join(' ') : ''}`} 
                                    isDarkMode={isDarkMode} 
                                    onHashtagClick={(tag) => setSearchQuery(tag)}
                                    className={`text-lg leading-relaxed ${isDarkMode ? 'text-white/80' : 'text-[#4e342e]'}`} 
                                  />
                                )}
                              </div>
                            )}
                          </div>
                          <div className={`px-6 py-4 flex gap-6 ${isDarkMode ? 'bg-white/5' : 'bg-white/20'}`}>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLike(post.id);
                              }}
                              className={`flex items-center gap-2 hover:scale-110 transition-transform ${
                                likedPosts.includes(post.id) 
                                ? (isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]') 
                                : (isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]')
                              }`}
                            >
                              <Heart className={`w-5 h-5 ${likedPosts.includes(post.id) ? 'fill-current' : ''}`} />
                              <span className="text-xs font-bold">{post.likes || 0}</span>
                            </button>
                            <button onClick={() => setActiveCommentPostId(post.id)} className={`flex items-center gap-2 hover:scale-110 transition-transform ${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}>
                              <MessageSquare className="w-5 h-5" />
                              <span className="text-xs font-bold">{post.comments?.length || 0}</span>
                            </button>
                            {post.type === 'video' && (
                              <button 
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setIsAddingToPlaylist(post.id);
                                }}
                                className={`flex items-center gap-2 hover:scale-110 transition-transform ${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}
                              >
                                <ListPlus className="w-5 h-5" />
                                <span className="text-xs font-bold">قائمة</span>
                              </button>
                            )}
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setPostToShare(post);
                                setIsShareModalOpen(true);
                              }}
                              className={`flex items-center gap-2 hover:scale-110 transition-transform ${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}
                            >
                              <Share2 className="w-5 h-5" />
                              <span className="text-xs font-bold">مشاركة</span>
                            </button>
                          </div>
                        </motion.div>
                      ))
                    ) : (
                      <div className="text-center py-20 opacity-40 space-y-4">
                        <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${isDarkMode ? 'bg-[#c8ad7f]/5' : 'bg-[#8d6e63]/5'}`}>
                          <Sparkles className={`w-8 h-8 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        </div>
                        <p className="text-sm">لا توجد منشورات تطابق بحثك</p>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "videos" && (
                <motion.div
                  key="videos"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                  className="space-y-8"
                >
                  <h2 className="text-3xl font-serif font-bold">فيديوهات قصيرة</h2>
                  <p className={`${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}>استمتع بمشاهدة فيديوهات قصيرة وممتعة</p>
                </motion.div>
              )}
              {activeTab === "apps" && (
              <motion.div
                key="apps"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <AppsHub isDarkMode={isDarkMode} themeColor={profile.themeColor} uid={firebaseUser?.uid ?? "guest"} />
              </motion.div>
            )}

            {activeTab === "explore" && (
              <motion.div 
                key="explore" 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                exit={{ opacity: 0, y: -20 }}
                className="space-y-8"
              >
                <div className="space-y-4">
                  <div className="space-y-2">
                    <h2 className="text-3xl font-serif font-bold">استكشف</h2>
                    <p className={`${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'}`}>ابحث عن أشخاص، مجتمعات، أو منشورات ملهمة</p>
                  </div>

                  {/* Search Bar */}
                  <div className="relative group">
                    <Search className={`absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${isDarkMode ? 'text-[#c8ad7f]/50 group-focus-within:text-[#c8ad7f]' : 'text-[#a1887f] group-focus-within:text-[#8d6e63]'}`} />
                    <input 
                      type="text"
                      placeholder="ابحث عن أي شيء..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className={`w-full pr-14 pl-6 py-4 backdrop-blur-md border rounded-2xl focus:outline-none focus:ring-2 transition-all text-sm ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                        : 'bg-white/60 border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  {/* Filter and Sort Controls */}
                  <div className="flex gap-4">
                    <select 
                      value={exploreFilterType} 
                      onChange={(e) => setExploreFilterType(e.target.value as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold ${isDarkMode ? 'bg-white/5 text-white' : 'bg-white/60 text-[#4e342e]'}`}
                    >
                      <option value="all">الكل</option>
                      <option value="text">نص</option>
                      <option value="image">صورة</option>
                      <option value="video">فيديو</option>
                    </select>
                    <select 
                      value={exploreSortBy} 
                      onChange={(e) => setExploreSortBy(e.target.value as any)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold ${isDarkMode ? 'bg-white/5 text-white' : 'bg-white/60 text-[#4e342e]'}`}
                    >
                      <option value="newest">الأحدث</option>
                      <option value="likes">الأكثر إعجاباً</option>
                    </select>
                  </div>

                  {/* Category Tabs */}
                  <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {(['all', 'posts', 'users', 'communities'] as const).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setSearchCategory(cat)}
                        className={`px-6 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all ${
                          searchCategory === cat 
                            ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] shadow-lg shadow-[#c8ad7f]/20' : 'bg-[#8d6e63] text-white shadow-lg shadow-[#8d6e63]/20') 
                            : (isDarkMode ? 'bg-white/5 text-[#c8ad7f]/60 hover:bg-white/10' : 'bg-white/60 text-[#a1887f] hover:bg-white/80')
                        }`}
                      >
                        {cat === 'all' ? 'الكل' : cat === 'posts' ? 'منشورات' : cat === 'users' ? 'أشخاص' : 'مجتمعات'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-10">
                  {/* Users Results */}
                  {(searchCategory === 'all' || searchCategory === 'users') && (
                    <section className="space-y-4">
                      <h3 className={`text-lg font-serif font-bold px-2 flex items-center gap-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>
                        <User className="w-5 h-5" />
                        {searchQuery ? 'نتائج البحث' : 'أشخاص قد تعرفهم'}
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {combinedUsers
                          .filter(u => u.id !== firebaseUser?.uid)
                          .filter(u => 
                            !searchQuery || 
                            (u.name?.toLowerCase().includes(searchQuery.toLowerCase())) || 
                            (u.username?.toLowerCase().includes(searchQuery.toLowerCase()))
                          )
                          .slice(0, searchQuery ? undefined : 5) // Show top 5 when not searching
                          .map(user => (
                            <div 
                              key={user.id} 
                              onClick={() => openChatWithUser(user)}
                              className={`backdrop-blur-md border p-4 rounded-3xl flex items-center gap-4 transition-all cursor-pointer group ${
                                isDarkMode 
                                ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                                : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                              }`}
                            >
                              <div className={`w-12 h-12 rounded-2xl overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1">
                                <div className={`font-bold text-sm transition-colors ${isDarkMode ? 'group-hover:text-[#c8ad7f]' : 'group-hover:text-[#8d6e63]'}`}>{user.name}</div>
                                <div className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>@{user.username || user.name?.replace(/\s+/g, '_').toLowerCase()}</div>
                              </div>
                              <div className="flex gap-2">
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleBlock(user.id);
                                  }}
                                  className={`p-2 rounded-xl transition-all ${
                                    isDarkMode ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50/50 text-red-500 hover:bg-red-100'
                                  }`}
                                  title="حظر"
                                >
                                  <Ban className="w-4 h-4" />
                                </button>
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFollow(user.id);
                                  }}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all text-white hover:opacity-90`}
                                  style={
                                    followedUsers.includes(user.id) 
                                      ? { backgroundColor: profile.themeColor, boxShadow: `0 10px 15px -3px ${profile.themeColor}33` }
                                      : { backgroundColor: `${profile.themeColor}22`, color: profile.themeColor, border: `1px solid ${profile.themeColor}44` }
                                  }
                                >
                                  {followedUsers.includes(user.id) ? 'متابع' : 'متابعة'}
                                </button>
                              </div>
                            </div>
                          ))}
                        {searchQuery && combinedUsers.filter(u => u.id !== firebaseUser?.uid).filter(u => (u.name?.toLowerCase().includes(searchQuery.toLowerCase())) || (u.username?.toLowerCase().includes(searchQuery.toLowerCase()))).length === 0 && (
                          <p className={`text-center text-xs py-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>لا يوجد مستخدمين بهذا الاسم</p>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Communities Results */}
                  {(searchCategory === 'all' || searchCategory === 'communities') && searchQuery && (
                    <section className="space-y-4">
                      <h3 className={`text-lg font-serif font-bold px-2 flex items-center gap-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>
                        <Users className="w-5 h-5" />
                        المجتمعات
                      </h3>
                      <div className="grid grid-cols-1 gap-3">
                        {mockCommunities
                          .filter(c => c.name.includes(searchQuery) || c.description.includes(searchQuery))
                          .map(community => (
                            <div key={community.id} className={`backdrop-blur-md border p-5 rounded-3xl transition-all cursor-pointer group ${
                              isDarkMode 
                              ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                              : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                            }`}>
                              <div className="flex items-center gap-4 mb-3">
                                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'}`}>
                                  {community.icon}
                                </div>
                                <div className="flex-1">
                                  <div className={`font-bold text-sm transition-colors ${isDarkMode ? 'group-hover:text-[#c8ad7f]' : 'group-hover:text-[#8d6e63]'}`}>{community.name}</div>
                                  <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{community.members.toLocaleString()} عضو</div>
                                </div>
                                <button 
                                  onClick={() => toggleJoin(community.id)}
                                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                    joinedCommunities.includes(community.id) 
                                      ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412]' : 'bg-[#8d6e63] text-white') 
                                      : (isDarkMode ? 'border border-[#c8ad7f]/20 text-[#c8ad7f] hover:bg-[#c8ad7f] hover:text-[#1a1412]' : 'border border-[#8d6e63]/20 text-[#8d6e63] hover:bg-[#8d6e63] hover:text-white')
                                  }`}
                                >
                                  {joinedCommunities.includes(community.id) ? 'منضم' : 'انضمام'}
                                </button>
                              </div>
                              <p className={`text-xs line-clamp-2 ${isDarkMode ? 'text-[#f9f7f2]/80' : 'text-[#4e342e]'}`}>{community.description}</p>
                            </div>
                          ))}
                        {mockCommunities.filter(c => c.name.includes(searchQuery) || c.description.includes(searchQuery)).length === 0 && (
                          <p className={`text-center text-xs py-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>لا يوجد مجتمعات بهذا الاسم</p>
                        )}
                      </div>
                    </section>
                  )}

                  {/* Posts Results */}
                  {(searchCategory === 'all' || searchCategory === 'posts') && searchQuery && (
                    <section className="space-y-4">
                      <h3 className={`text-lg font-serif font-bold px-2 flex items-center gap-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>
                        <Sparkles className="w-5 h-5" />
                        المنشورات
                      </h3>
                      <div className="space-y-6">
                        {posts
                          .filter(post => {
                            const searchLower = searchQuery.toLowerCase();
                            const contentMatch = post.content.toLowerCase().includes(searchLower);
                            const descMatch = post.description?.toLowerCase().includes(searchLower);
                            const hashtagMatch = post.hashtags?.some(tag => tag.toLowerCase().includes(searchLower));
                            const typeMatch = exploreFilterType === 'all' || post.type === exploreFilterType;
                            return (contentMatch || descMatch || hashtagMatch) && typeMatch;
                          })
                          .sort((a, b) => {
                            if (exploreSortBy === 'likes') {
                              return b.likes - a.likes;
                            }
                            return (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                          })
                          .map((post) => (
                            <motion.div 
                              key={post.id}
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              onClick={() => setSelectedPost(post)}
                              className={`backdrop-blur-md border rounded-[2.5rem] overflow-hidden cursor-pointer transition-all group ${
                                isDarkMode 
                                ? 'bg-white/5 border-[#c8ad7f]/10 hover:shadow-xl hover:shadow-black/20' 
                                : 'bg-white/40 border-[#8d6e63]/10 hover:shadow-xl hover:shadow-[#8d6e63]/5'
                              }`}
                              style={post.type === 'text' && post.background ? { background: post.background } : {}}
                            >
                              <div className={`p-5 flex items-center gap-3 border-b ${isDarkMode ? 'border-[#c8ad7f]/5' : 'border-[#8d6e63]/5'}`}>
                                <div className={`w-10 h-10 rounded-2xl flex items-center justify-center overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                                  {profile.avatar ? (
                                    <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                                  ) : (
                                    <User className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                                  )}
                                </div>
                                <div>
                                  <div className={`text-sm font-bold ${post.type === 'text' && post.background ? 'text-white' : ''}`}>{profile.name}</div>
                                  <div className={`text-[10px] ${post.type === 'text' && post.background ? 'text-white/70' : (isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]')}`}>{post.timestamp.toLocaleTimeString('ar-EG')}</div>
                                </div>
                              </div>
                              <div className={`p-8 ${post.type === 'text' && post.background ? 'min-h-[300px] flex flex-col items-center justify-center relative' : ''}`} style={post.type === 'text' && post.background ? { background: post.background } : {}}>
                                {post.type === 'text' ? (
                                  <div className="text-center">
                                    <p className={`text-xl leading-relaxed font-serif ${post.background ? 'text-white drop-shadow-md' : (isDarkMode ? 'text-white/90' : 'text-[#4e342e]')}`}>{post.content}</p>
                                    {post.stickers?.map(sticker => (
                                      <div 
                                        key={sticker.id}
                                        className="absolute text-4xl select-none pointer-events-none"
                                        style={{ left: sticker.x, top: sticker.y }}
                                      >
                                        {sticker.emoji}
                                      </div>
                                    ))}
                                  </div>
                                ) : post.type === 'image' ? (
                                  <div className="space-y-4">
                                    <img src={post.content} alt="Post" className="w-full h-auto rounded-[1.5rem] shadow-sm group-hover:scale-[1.02] transition-transform duration-500" referrerPolicy="no-referrer" />
                                    {post.description && (
                                      <HashtagText 
                                        text={`${post.description}${post.hashtags && post.hashtags.length > 0 ? ' ' + post.hashtags.join(' ') : ''}`} 
                                        isDarkMode={isDarkMode} 
                                        onHashtagClick={(tag) => setSearchQuery(tag)}
                                        className={`text-lg leading-relaxed ${isDarkMode ? 'text-white/80' : 'text-[#4e342e]'}`} 
                                      />
                                    )}
                                  </div>
                                ) : (
                                  <div className="space-y-4" onClick={(e) => e.stopPropagation()}>
                                    <video 
                                      src={post.content} 
                                      className="w-full h-auto rounded-[1.5rem] shadow-sm" 
                                      controls 
                                      playsInline
                                    />
                                    {post.description && (
                                      <HashtagText 
                                        text={`${post.description}${post.hashtags && post.hashtags.length > 0 ? ' ' + post.hashtags.join(' ') : ''}`} 
                                        isDarkMode={isDarkMode} 
                                        onHashtagClick={(tag) => setSearchQuery(tag)}
                                        className={`text-lg leading-relaxed ${isDarkMode ? 'text-white/80' : 'text-[#4e342e]'}`} 
                                      />
                                    )}
                                  </div>
                                )}
                              </div>
                            </motion.div>
                          ))}
                        {posts.filter(post => {
                          const searchLower = searchQuery.toLowerCase();
                          const contentMatch = post.content.toLowerCase().includes(searchLower);
                          const descMatch = post.description?.toLowerCase().includes(searchLower);
                          const hashtagMatch = post.hashtags?.some(tag => tag.toLowerCase().includes(searchLower));
                          return contentMatch || descMatch || hashtagMatch;
                        }).length === 0 && (
                          <p className={`text-center text-xs py-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>لا يوجد منشورات تطابق بحثك</p>
                        )}
                      </div>
                    </section>
                  )}

                  {!searchQuery && (
                    <div className="text-center py-20 space-y-6">
                      <div className={`w-24 h-24 rounded-full flex items-center justify-center mx-auto ${isDarkMode ? 'bg-[#c8ad7f]/5' : 'bg-[#8d6e63]/5'}`}>
                        <Search className={`w-10 h-10 opacity-20 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#a1887f]'}`} />
                      </div>
                      <div className="space-y-2">
                        <h3 className="text-xl font-serif font-bold">ابدأ الاستكشاف</h3>
                        <p className={`max-w-xs mx-auto ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>ابحث عن أصدقاء جدد أو انضم إلى مجتمعات تناسب اهتماماتك</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === "chat" && (
              <motion.div key="chat" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col h-[calc(100vh-200px)]">
                {selectedChatId === null ? (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between mb-4">
                      <h2 className="text-3xl font-serif font-bold">المحادثات</h2>
                      <div className="relative">
                        <button 
                          onClick={() => setIsTopChatMenuOpen(!isTopChatMenuOpen)}
                          className={`p-3 rounded-2xl transition-all ${
                            isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f] hover:bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10 text-[#8d6e63] hover:bg-[#8d6e63]/20'
                          }`}
                        >
                          <Plus className="w-6 h-6" />
                        </button>
                        <AnimatePresence>
                          {isTopChatMenuOpen && (
                            <>
                              <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsTopChatMenuOpen(false)}
                                className="fixed inset-0 z-40"
                              />
                              <motion.div 
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className={`absolute top-full right-0 mt-2 w-56 rounded-3xl p-2 shadow-2xl z-50 ${
                                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'
                                }`}
                              >
                                {[
                                  { icon: Users, label: 'قناة جديدة', action: () => { setIsTopChatMenuOpen(false); setIsCreateGroupModalOpen(true); } },
                                  { icon: Users, label: 'مجموعة جديدة', action: () => { setIsTopChatMenuOpen(false); setIsCreateGroupModalOpen(true); } },
                                ].map((item, idx) => (
                                  <button 
                                    key={idx}
                                    onClick={item.action}
                                    className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-colors ${
                                      isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-[#8d6e63]/5 text-[#4e342e]'
                                    }`}
                                  >
                                    <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/20 text-[#c8ad7f]' : 'bg-[#8d6e63]/20 text-[#8d6e63]'}`}>
                                      <item.icon className="w-5 h-5" />
                                    </div>
                                    <span className="font-bold text-sm">{item.label}</span>
                                  </button>
                                ))}
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                    <p className={`${isDarkMode ? 'text-[#c8ad7f]/70' : 'text-[#a1887f]'} mb-6`}>تواصل مع أصدقائك وD-BOT والقنوات</p>

                    {/* Search Bar in Chat */}
                    <div className="relative group mb-6">
                      <Search className={`absolute right-6 top-1/2 -translate-y-1/2 w-5 h-5 transition-colors ${isDarkMode ? 'text-[#c8ad7f]/50 group-focus-within:text-[#c8ad7f]' : 'text-[#a1887f] group-focus-within:text-[#8d6e63]'}`} />
                      <input 
                        type="text"
                        placeholder="ابحث عن أشخاص للدردشة..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className={`w-full pr-14 pl-6 py-4 backdrop-blur-md border rounded-2xl focus:outline-none focus:ring-2 transition-all text-sm ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                          : 'bg-white/60 border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                        }`}
                      />
                    </div>

                    {searchQuery ? (
                      <div className="space-y-4">
                        <h3 className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>نتائج البحث</h3>
                        <div className="grid grid-cols-1 gap-3">
                          {combinedUsers
                            .filter(u => u.id !== firebaseUser?.uid)
                            .filter(u => 
                              (u.name?.toLowerCase().includes(searchQuery.toLowerCase())) || 
                              (u.username?.toLowerCase().includes(searchQuery.toLowerCase()))
                            )
                            .map(user => (
                              <button 
                                key={user.id} 
                                onClick={() => {
                                  openChatWithUser(user);
                                  setSearchQuery("");
                                }}
                                className={`w-full p-5 backdrop-blur-md border rounded-[2.5rem] flex items-center gap-4 transition-all group ${
                                  isDarkMode 
                                  ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                                  : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                                }`}
                              >
                                <div className={`w-16 h-16 rounded-2xl overflow-hidden group-hover:scale-105 transition-transform ${
                                  isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'
                                }`}>
                                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1 text-right">
                                  <div className="font-bold text-lg mb-1">{user.name}</div>
                                  <div className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>@{user.username || user.name?.replace(/\s+/g, '_').toLowerCase()}</div>
                                </div>
                                <div className={`w-3 h-3 rounded-full ${user.status === 'online' ? 'bg-emerald-500' : 'bg-gray-400'}`} />
                              </button>
                            ))}
                          {combinedUsers.filter(u => u.id !== firebaseUser?.uid).filter(u => (u.name?.toLowerCase().includes(searchQuery.toLowerCase())) || (u.username?.toLowerCase().includes(searchQuery.toLowerCase()))).length === 0 && (
                            <p className={`text-center text-xs py-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>لا يوجد مستخدمين بهذا الاسم</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="space-y-3">
                      {/* Pinned D-BOT */}
                      <button 
                        onClick={() => setSelectedChatId('dbot')}
                        className={`w-full p-5 backdrop-blur-md border-2 rounded-[2.5rem] flex items-center gap-4 transition-all group relative overflow-hidden ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/20 hover:bg-white/10' 
                          : 'bg-white/60 border-[#8d6e63]/20 hover:bg-white/80'
                        }`}
                      >
                        <div className="absolute top-0 right-0 p-2">
                          <Sparkles className={`w-4 h-4 opacity-40 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        </div>
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition-transform ${
                          isDarkMode ? 'bg-[#c8ad7f] shadow-[#c8ad7f]/20' : 'bg-[#8d6e63] shadow-[#8d6e63]/20'
                        }`}>
                          <Bot className="w-10 h-10" />
                        </div>
                        <div className="flex-1 text-right">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-bold text-lg">D-BOT</span>
                            <div className={`px-2 py-0.5 text-[10px] rounded-full font-bold ${
                              isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'
                            }`}>مثبت</div>
                          </div>
                          <div className={`text-xs line-clamp-1 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>أهلاً بك! أنا هنا لمساعدتك في أي وقت...</div>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                        </div>
                      </button>
                    </div>

                    {/* Group Chats */}
                      {groupChats.length > 0 && (
                        <div className="space-y-3 mt-6">
                          <h3 className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>القنوات</h3>
                          {groupChats.map(group => (
                            <button 
                              key={group.id}
                              onClick={() => setSelectedChatId(group.id)}
                              className={`w-full p-5 backdrop-blur-md border rounded-[2.5rem] flex items-center gap-4 transition-all group ${
                                isDarkMode 
                                ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                                : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                              }`}
                            >
                              <div className={`w-16 h-16 rounded-2xl overflow-hidden group-hover:scale-105 transition-transform ${
                                isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'
                              }`}>
                                <img src={group.avatar} alt={group.name} className="w-full h-full object-cover" />
                              </div>
                              <div className="flex-1 text-right">
                                <div className="font-bold text-lg mb-1">{group.name}</div>
                                <div className={`text-xs line-clamp-1 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                                  {group.lastMessage || 'لا توجد رسائل بعد'}
                                </div>
                              </div>
                              <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>
                                {group.lastMessageTime || ''}
                              </div>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Other Chats */}
                      <div className="space-y-3 mt-6">
                        <h3 className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>الأصدقاء</h3>
                      {combinedUsers.filter(u => followedUsers.includes(u.id) && !blockedUsers.includes(u.id)).length > 0 ? (
                        combinedUsers.filter(u => followedUsers.includes(u.id) && !blockedUsers.includes(u.id)).map(user => (
                          <button 
                            key={user.id}
                            onClick={() => setSelectedChatId(user.id)}
                            className={`w-full p-5 backdrop-blur-md border rounded-[2.5rem] flex items-center gap-4 transition-all group ${
                              isDarkMode 
                              ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                              : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                            }`}
                          >
                            <div className={`w-16 h-16 rounded-2xl overflow-hidden group-hover:scale-105 transition-transform ${
                              isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'
                            }`}>
                              <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="flex-1 text-right">
                              <div className="font-bold text-lg mb-1">{user.name}</div>
                              <div className={`text-xs line-clamp-1 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>مرحباً! كيف حالك اليوم؟</div>
                            </div>
                            <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>١٠:٣٠ ص</div>
                          </button>
                        ))
                      ) : (
                        <div className="py-10 text-center space-y-4 opacity-40">
                          <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto ${
                            isDarkMode ? 'bg-[#c8ad7f]/5' : 'bg-[#8d6e63]/5'
                          }`}>
                            <Users className={`w-8 h-8 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                          </div>
                          <p className="text-sm">تابع أشخاصاً لتبدأ المحادثة معهم</p>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : (
                  <div className="flex flex-col h-full">
                    {/* Chat Header */}
                    <div className={`backdrop-blur-md border rounded-3xl p-4 mb-6 flex items-center gap-4 transition-colors ${
                      isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'
                    }`}>
                      <button 
                        onClick={() => setSelectedChatId(null)}
                        className={`p-2 rounded-xl transition-colors ${
                          isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'
                        }`}
                      >
                        <ChevronRight className="w-6 h-6" />
                      </button>
                      
                      {typeof selectedChatId === 'string' && selectedChatId.startsWith('group-') ? (
                        <>
                          {(() => {
                            const group = groupChats.find(g => g.id === selectedChatId);
                            if (!group) return null;
                            return (
                              <>
                                <div className={`w-12 h-12 rounded-xl overflow-hidden shadow-lg ${
                                  isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'
                                }`}>
                                  <img src={group.avatar} alt={group.name} className="w-full h-full object-cover" />
                                </div>
                                <div>
                                  <h2 className="text-lg font-serif font-bold">{group.name}</h2>
                                  <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                                    {group.members.length} أعضاء
                                  </div>
                                </div>
                              </>
                            );
                          })()}
                        </>
                      ) : selectedChatId === 'dbot' ? (
                        <>
                          <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-lg ${
                            isDarkMode ? 'bg-[#c8ad7f] shadow-[#c8ad7f]/20' : 'bg-[#8d6e63] shadow-[#8d6e63]/20'
                          }`}>
                            <Bot className="w-7 h-7" />
                          </div>
                          <div>
                            <h2 className="text-lg font-serif font-bold">D-BOT</h2>
                            <div className="flex items-center gap-2">
                              <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                              <span className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>نشط الآن</span>
                            </div>
                          </div>
                        </>
                      ) : (
                        <>
                          <div className={`w-12 h-12 rounded-xl overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                            <img 
                              src={combinedUsers.find(u => u.id === selectedChatId)?.avatar} 
                              alt="Avatar" 
                              className="w-full h-full object-cover" 
                            />
                          </div>
                          <div>
                            <h2 className="text-lg font-serif font-bold">
                              {combinedUsers.find(u => u.id === selectedChatId)?.name}
                            </h2>
                            <span className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>متصل</span>
                          </div>
                        </>
                      )}

                      <div className="mr-auto flex items-center gap-2">
                        <button 
                          onClick={() => setIsBackgroundModalOpen(true)}
                          className={`p-2 rounded-xl transition-colors ${
                            isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'
                          }`}
                          title="تخصيص الخلفية"
                        >
                          <ImageIcon className="w-5 h-5" />
                        </button>
                      </div>
                    </div>

                    {/* Chat Messages */}
                    <div 
                      className="flex-1 overflow-y-auto space-y-6 px-4 py-6 no-scrollbar relative rounded-[2.5rem] transition-all duration-500"
                      style={{
                        backgroundImage: chatBackground === 'custom' && customBackground ? `url(${customBackground})` : chatBackgrounds.find(bg => bg.id === chatBackground)?.value,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                        backgroundAttachment: 'local'
                      }}
                    >
                      {/* Overlay for readability */}
                      {chatBackground !== 'default' && (
                        <div className={`absolute inset-0 pointer-events-none ${isDarkMode ? 'bg-black/40' : 'bg-white/40'}`} />
                      )}
                      
                      <div className="relative z-10 space-y-6">
                        {typeof selectedChatId === 'string' && selectedChatId.startsWith('group-') ? (
                        groupMessages
                          .filter(msg => msg.groupId === selectedChatId)
                          .map((msg) => (
                            <motion.div 
                              key={msg.id}
                              layout
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`flex flex-col ${msg.senderId === (firebaseUser?.uid || '1') ? 'items-start' : 'items-end'}`}
                            >
                              <div className="flex items-center gap-2 mb-1 px-2">
                                {msg.senderId !== (firebaseUser?.uid || '1') && (
                                  <span className={`text-[10px] font-bold ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>
                                    {msg.senderName}
                                  </span>
                                )}
                              </div>
                              <div className={`max-w-[85%] p-4 rounded-[2rem] text-sm leading-relaxed relative group ${
                                msg.senderId === (firebaseUser?.uid || '1') 
                                ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] rounded-tr-none shadow-lg shadow-[#c8ad7f]/10' : 'bg-[#8d6e63] text-white rounded-tr-none shadow-lg shadow-[#8d6e63]/10') 
                                : (isDarkMode ? 'bg-white/10 border border-[#c8ad7f]/10 text-[#f9f7f2] rounded-tl-none' : 'bg-white/80 border border-[#8d6e63]/10 text-[#4e342e] rounded-tl-none')
                              }`}>
                                {msg.text}
                              </div>
                              <span className={`text-[10px] mt-1 px-2 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]/40'}`}>
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </motion.div>
                          ))
                      ) : selectedChatId === 'dbot' ? (
                        dBotMessages.map((msg) => (
                          <motion.div 
                            key={msg.id}
                            layout
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className={`flex flex-col ${msg.role === 'user' ? 'items-start' : 'items-end'}`}
                          >
                            <div className={`max-w-[85%] p-4 rounded-[2rem] text-sm leading-relaxed relative group ${
                              msg.role === 'user' 
                              ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] rounded-tr-none shadow-lg shadow-[#c8ad7f]/10' : 'bg-[#8d6e63] text-white rounded-tr-none shadow-lg shadow-[#8d6e63]/10') 
                              : (isDarkMode ? 'bg-white/10 border border-[#c8ad7f]/10 text-[#f9f7f2] rounded-tl-none' : 'bg-white/80 border border-[#8d6e63]/10 text-[#4e342e] rounded-tl-none')
                            }`}>
                              {msg.text}
                              
                              <div className={`flex items-center gap-1 mt-2 text-[10px] opacity-0 group-hover:opacity-100 transition-opacity ${
                                msg.role === 'user' ? 'text-[#1a1412]/60' : (isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]')
                              }`}>
                                <Clock className="w-3 h-3" />
                                <span>{msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                                {msg.role === 'user' && (
                                  <div className="flex items-center ml-1">
                                    {msg.status === 'sent' && <Check className="w-3 h-3 opacity-50" />}
                                    {msg.status === 'delivered' && <CheckCheck className="w-3 h-3 opacity-50" />}
                                    {msg.status === 'read' && <CheckCheck className="w-3 h-3 text-blue-400" />}
                                  </div>
                                )}
                              </div>
                            </div>
                            
                            {/* Permanent timestamp for better UX */}
                            <span className={`text-[10px] mt-1 px-2 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]/40'}`}>
                              {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </motion.div>
                        ))
                      ) : (
                        (userChatMessages[selectedChatId as string] || []).length > 0 ? (
                          userChatMessages[selectedChatId as string].map((msg) => (
                            <motion.div 
                              key={msg.id}
                              initial={{ opacity: 0, y: 10 }}
                              animate={{ opacity: 1, y: 0 }}
                              className={`flex flex-col ${msg.senderId === '1' ? 'items-start' : 'items-end'}`}
                            >
                              <div className={`max-w-[85%] p-4 rounded-[2rem] text-sm leading-relaxed relative group ${
                                msg.senderId === '1' 
                                ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] rounded-tr-none shadow-lg shadow-[#c8ad7f]/10' : 'bg-[#8d6e63] text-white rounded-tr-none shadow-lg shadow-[#8d6e63]/10') 
                                : (isDarkMode ? 'bg-white/10 border border-[#c8ad7f]/10 text-[#f9f7f2] rounded-tl-none' : 'bg-white/80 border border-[#8d6e63]/10 text-[#4e342e] rounded-tl-none')
                              }`}>
                                {msg.text}
                              </div>
                              <span className={`text-[10px] mt-1 px-2 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]/40'}`}>
                                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </motion.div>
                          ))
                        ) : (
                          <div className="text-center py-20 opacity-40 space-y-4">
                            <MessageSquare className={`w-12 h-12 mx-auto ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                            <p className="text-sm">ابدأ المحادثة مع {combinedUsers.find(u => u.id === selectedChatId)?.name}</p>
                          </div>
                        )
                      )}
                      
                      {selectedChatId === 'dbot' && isDBotLoading && (
                        <div className="flex flex-col items-end space-y-2">
                          <div className={`backdrop-blur-md border p-4 rounded-[2rem] rounded-tl-none flex gap-1 items-center ${
                            isDarkMode ? 'bg-white/10 border-[#c8ad7f]/10' : 'bg-white/80 border-[#8d6e63]/10'
                          }`}>
                            <div className={`w-1.5 h-1.5 rounded-full animate-bounce ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]'}`} />
                            <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.2s] ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]'}`} />
                            <div className={`w-1.5 h-1.5 rounded-full animate-bounce [animation-delay:0.4s] ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]'}`} />
                          </div>
                          <span className={`text-[10px] italic animate-pulse ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                            D-BOT يكتب الآن...
                          </span>
                        </div>
                      )}
                      <div ref={chatEndRef} />
                    </div>
                  </div>

                    {/* Chat Input */}
                    <div 
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          if (selectedChatId === 'dbot') handleSendMessageToDBot(e as any);
                          else if (typeof selectedChatId === 'string' && selectedChatId.startsWith('group-')) handleSendGroupMessage(e as any);
                          else handleSendUserMessage(e as any);
                        }
                      }}
                      className="mt-6 relative flex items-center gap-2"
                    >
                      <AnimatePresence>
                        {isChatMenuOpen && (
                          <>
                            <motion.div 
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              onClick={() => setIsChatMenuOpen(false)}
                              className="fixed inset-0 z-40"
                            />
                            <motion.div 
                              initial={{ opacity: 0, y: 10, scale: 0.95 }}
                              animate={{ opacity: 1, y: 0, scale: 1 }}
                              exit={{ opacity: 0, y: 10, scale: 0.95 }}
                              className={`absolute bottom-full left-0 mb-2 w-56 rounded-3xl p-2 shadow-2xl z-50 ${
                                isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'
                              }`}
                            >
                              {[
                                { icon: Users, label: 'قناة جديدة', action: () => { setIsChatMenuOpen(false); setIsCreateGroupModalOpen(true); } },
                                { icon: Users, label: 'مجموعة جديدة', action: () => { setIsChatMenuOpen(false); setIsCreateGroupModalOpen(true); } },
                                { icon: BarChart2, label: 'استطلاع رأي', action: () => setIsChatMenuOpen(false) },
                                { icon: CheckSquare, label: 'اختبار', action: () => setIsChatMenuOpen(false) },
                                { icon: Paperclip, label: 'إرفاق ملف', action: () => setIsChatMenuOpen(false) },
                              ].map((item, idx) => (
                                <button 
                                  key={idx}
                                  onClick={item.action}
                                  className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-colors ${
                                    isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-[#8d6e63]/5 text-[#4e342e]'
                                  }`}
                                >
                                  <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/20 text-[#c8ad7f]' : 'bg-[#8d6e63]/20 text-[#8d6e63]'}`}>
                                    <item.icon className="w-5 h-5" />
                                  </div>
                                  <span className="font-bold text-sm">{item.label}</span>
                                </button>
                              ))}
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                      <div className="relative flex-1">
                        <input 
                          type="text"
                          placeholder={selectedChatId === 'dbot' ? "اسأل D-BOT أي شيء..." : "اكتب رسالة..."}
                          value={
                            selectedChatId === 'dbot' 
                            ? dBotInput 
                            : typeof selectedChatId === 'string' && selectedChatId.startsWith('group-')
                            ? groupInput 
                            : userChatInput
                          }
                          onChange={(e) => {
                            if (selectedChatId === 'dbot') setDBotInput(e.target.value);
                            else if (typeof selectedChatId === 'string' && selectedChatId.startsWith('group-')) setGroupInput(e.target.value);
                            else setUserChatInput(e.target.value);
                          }}
                          className={`w-full pr-12 pl-14 py-4 backdrop-blur-md border rounded-[2rem] focus:outline-none focus:ring-2 transition-all text-sm ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                            : 'bg-white/60 border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                        />
                        <button type="button" className={`absolute right-4 top-1/2 -translate-y-1/2 transition-colors ${isDarkMode ? 'text-[#c8ad7f]/40 hover:text-[#c8ad7f]' : 'text-[#8d6e63]/40 hover:text-[#8d6e63]'}`}>
                          <Smile className="w-5 h-5" />
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => {
                            if (selectedChatId === 'dbot') handleSendMessageToDBot(e as any);
                            else if (typeof selectedChatId === 'string' && selectedChatId.startsWith('group-')) handleSendGroupMessage(e as any);
                            else handleSendUserMessage(e as any);
                          }}
                          disabled={
                            selectedChatId === 'dbot' 
                            ? (!dBotInput.trim() || isDBotLoading)
                            : typeof selectedChatId === 'string' && selectedChatId.startsWith('group-')
                            ? !groupInput.trim()
                            : !userChatInput.trim()
                          }
                          className={`absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-all shadow-lg text-white disabled:bg-gray-200 disabled:text-gray-400 disabled:shadow-none`}
                          style={
                            (selectedChatId === 'dbot' ? (dBotInput.trim() && !isDBotLoading) : typeof selectedChatId === 'string' && selectedChatId.startsWith('group-') ? groupInput.trim() : userChatInput.trim())
                            ? { backgroundColor: profile.themeColor, boxShadow: `0 10px 15px -3px ${profile.themeColor}33` }
                            : {}
                          }
                        >
                          <Send className="w-4 h-4" />
                        </button>
                      </div>
                      
                      <div className="relative">
                        <button 
                          type="button" 
                          onClick={() => setIsChatMenuOpen(!isChatMenuOpen)}
                          className={`p-3 rounded-full transition-colors ${isDarkMode ? 'text-[#c8ad7f]/60 hover:bg-[#c8ad7f]/10 hover:text-[#c8ad7f]' : 'text-[#8d6e63]/60 hover:bg-[#8d6e63]/10 hover:text-[#8d6e63]'}`}
                        >
                          <Paperclip className="w-5 h-5" />
                        </button>
                        <AnimatePresence>
                          {isChatMenuOpen && (
                            <>
                              <motion.div 
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setIsChatMenuOpen(false)}
                                className="fixed inset-0 z-40"
                              />
                              <motion.div 
                                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                                className={`absolute bottom-full right-0 mb-2 w-56 rounded-3xl p-2 shadow-2xl z-50 ${
                                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'
                                }`}
                              >
                                {[
                                  { icon: BarChart2, label: 'استطلاع رأي', action: () => setIsChatMenuOpen(false) },
                                  { icon: CheckSquare, label: 'اختبار', action: () => setIsChatMenuOpen(false) },
                                  { icon: Paperclip, label: 'إرفاق ملف', action: () => setIsChatMenuOpen(false) },
                                ].map((item, idx) => (
                                  <button 
                                    key={idx}
                                    onClick={item.action}
                                    className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-colors ${
                                      isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-[#8d6e63]/5 text-[#4e342e]'
                                    }`}
                                  >
                                    <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/20 text-[#c8ad7f]' : 'bg-[#8d6e63]/20 text-[#8d6e63]'}`}>
                                      <item.icon className="w-5 h-5" />
                                    </div>
                                    <span className="font-bold text-sm">{item.label}</span>
                                  </button>
                                ))}
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {activeTab === "profile" && (
              <motion.div 
                key="profile" 
                initial={{ opacity: 0, y: 20 }} 
                animate={{ opacity: 1, y: 0 }} 
                className="space-y-6"
              >
                {/* Profile Header */}
                <div className="relative group/cover">
                  <div className="h-40 w-full bg-[#8d6e63]/10 rounded-[2.5rem] overflow-hidden relative">
                    {profile.cover ? (
                      <img 
                        src={profile.cover} 
                        alt="Cover" 
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <img 
                        src="https://picsum.photos/seed/dklas_cover/1200/400" 
                        alt="Cover" 
                        className="w-full h-full object-cover opacity-40"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="absolute inset-0 bg-black/0 group-hover/cover:bg-black/10 transition-colors flex items-center justify-center">
                      <button 
                        onClick={() => {
                          setEditForm({ ...profile });
                          setIsEditingProfile(true);
                        }}
                        className="p-3 bg-white/20 backdrop-blur-md rounded-2xl text-white opacity-0 group-hover/cover:opacity-100 transition-all hover:scale-110 active:scale-95 border border-white/30"
                        title="تغيير الغلاف"
                      >
                        <ImageIcon className="w-6 h-6" />
                      </button>
                    </div>
                  </div>
                  <div className="absolute -bottom-12 left-8 flex items-end gap-4">
                    <div className="w-28 h-28 bg-white p-1.5 rounded-[2.5rem] shadow-2xl relative group/avatar">
                      <div className="w-full h-full bg-[#8d6e63]/20 rounded-[2rem] flex items-center justify-center overflow-hidden">
                        {profile.avatar ? (
                          <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                        ) : (
                          <User className="w-14 h-14 text-[#8d6e63]" />
                        )}
                      </div>
                      <button 
                        onClick={() => {
                          setEditForm({ ...profile });
                          setIsEditingProfile(true);
                        }}
                        className="absolute inset-1.5 bg-black/0 group-hover/avatar:bg-black/20 rounded-[2rem] transition-all flex items-center justify-center opacity-0 group-hover/avatar:opacity-100"
                      >
                        <Plus className="w-8 h-8 text-white" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* User Info & Actions */}
                <div className="pt-14 px-4 flex flex-col gap-4">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h2 className="text-3xl font-serif font-bold">{profile.name}</h2>
                      <p className={`${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'} text-sm font-medium`}>@{profile.username}</p>
                      {profile.badges && profile.badges.length > 0 && (
                        <div className="flex gap-2 mt-2">
                          {profile.badges.map(badge => (
                            <div key={badge.id} title={`${badge.name}: ${badge.description}`} className="text-xl">
                              {badge.icon}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <button 
                        onClick={() => {
                          setEditForm({ ...profile });
                          setIsEditingProfile(true);
                        }}
                        className="px-5 py-2.5 rounded-2xl text-sm font-bold transition-all shadow-lg text-white hover:opacity-90 active:scale-95 flex items-center gap-2"
                        style={{ backgroundColor: profile.themeColor, boxShadow: `0 10px 15px -3px ${profile.themeColor}33` }}
                      >
                        <Edit2 className="w-4 h-4" />
                        تعديل الحساب
                      </button>
                    </div>
                  </div>

                  {profile.bio && (
                    <div className={`p-4 rounded-2xl ${isDarkMode ? 'bg-white/5 border border-[#c8ad7f]/10' : 'bg-[#8d6e63]/5 border border-[#8d6e63]/10'}`}>
                      <p className={`leading-relaxed text-sm ${isDarkMode ? 'text-[#f9f7f2]/90' : 'text-[#4e342e]'}`}>
                        {profile.bio}
                      </p>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-3 px-1">
                    <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]/80' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}>
                      <CalendarDays className="w-3.5 h-3.5" />
                      <span>انضم في {firebaseUser?.metadata.creationTime ? new Date(firebaseUser.metadata.creationTime).toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' }) : 'مارس 2026'}</span>
                    </div>
                    
                    {profile.location && (
                      <div className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]/80' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}>
                        <MapPin className="w-3.5 h-3.5" />
                        <span>{profile.location}</span>
                      </div>
                    )}
                    
                    {profile.website && (
                      <a 
                        href={profile.website} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full hover:opacity-80 transition-opacity ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}
                      >
                        <LinkIcon className="w-3.5 h-3.5" />
                        <span>{profile.website.replace(/^https?:\/\//, '')}</span>
                      </a>
                    )}
                    
                    {profile.socialLinks.twitter && (
                      <a 
                        href={`https://twitter.com/${profile.socialLinks.twitter}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full hover:opacity-80 transition-opacity ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}
                      >
                        <Twitter className="w-3.5 h-3.5" />
                        <span>{profile.socialLinks.twitter}</span>
                      </a>
                    )}
                    
                    {profile.socialLinks.instagram && (
                      <a 
                        href={`https://instagram.com/${profile.socialLinks.instagram}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full hover:opacity-80 transition-opacity ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}
                      >
                        <Instagram className="w-3.5 h-3.5" />
                        <span>{profile.socialLinks.instagram}</span>
                      </a>
                    )}

                    {profile.socialLinks.github && (
                      <a 
                        href={`https://github.com/${profile.socialLinks.github}`} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-full hover:opacity-80 transition-opacity ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]' : 'bg-white/60 text-[#8d6e63] shadow-sm'}`}
                      >
                        <Github className="w-3.5 h-3.5" />
                        <span>{profile.socialLinks.github}</span>
                      </a>
                    )}
                  </div>

                  {/* Stats */}
                  <div className={`grid grid-cols-3 gap-4 p-5 backdrop-blur-md border rounded-[2rem] transition-colors mt-2 ${
                    isDarkMode 
                    ? 'bg-white/5 border-[#c8ad7f]/10 shadow-lg shadow-black/20' 
                    : 'bg-white/60 border-[#8d6e63]/10 shadow-xl shadow-[#8d6e63]/5'
                  }`}>
                    <StatItem label="منشور" value={posts.length.toString()} isDarkMode={isDarkMode} icon={<Grid className="w-5 h-5" />} />
                    <StatItem label="متابع" value={followedUsers.length.toString()} isDarkMode={isDarkMode} icon={<Users className="w-5 h-5" />} />
                    <StatItem label="أتابع" value={followedUsers.length.toString()} isDarkMode={isDarkMode} icon={<UserCheck className="w-5 h-5" />} />
                  </div>
                </div>

                <div className="space-y-4">
                  <div className={`flex gap-4 border-b px-2 transition-colors ${isDarkMode ? 'border-[#c8ad7f]/10' : 'border-[#8d6e63]/10'}`}>
                    <button 
                      onClick={() => setProfileTab('posts')}
                      className={`pb-3 text-sm transition-all ${profileTab === 'posts' ? 'font-bold' : (isDarkMode ? 'text-[#c8ad7f]/40 font-medium' : 'text-[#a1887f] font-medium')}`}
                      style={profileTab === 'posts' ? { borderBottom: `2px solid ${profile.themeColor}`, color: profile.themeColor } : {}}
                    >
                      منشوراتي
                    </button>
                    <button 
                      onClick={() => setProfileTab('media')}
                      className={`pb-3 text-sm transition-all ${profileTab === 'media' ? 'font-bold' : (isDarkMode ? 'text-[#c8ad7f]/40 font-medium' : 'text-[#a1887f] font-medium')}`}
                      style={profileTab === 'media' ? { borderBottom: `2px solid ${profile.themeColor}`, color: profile.themeColor } : {}}
                    >
                      الوسائط
                    </button>
                    <button 
                      onClick={() => setProfileTab('likes')}
                      className={`pb-3 text-sm transition-all ${profileTab === 'likes' ? 'font-bold' : (isDarkMode ? 'text-[#c8ad7f]/40 font-medium' : 'text-[#a1887f] font-medium')}`}
                      style={profileTab === 'likes' ? { borderBottom: `2px solid ${profile.themeColor}`, color: profile.themeColor } : {}}
                    >
                      الإعجابات
                    </button>
                    <button 
                      onClick={() => setProfileTab('playlists')}
                      className={`pb-3 text-sm transition-all ${profileTab === 'playlists' ? 'font-bold' : (isDarkMode ? 'text-[#c8ad7f]/40 font-medium' : 'text-[#a1887f] font-medium')}`}
                      style={profileTab === 'playlists' ? { borderBottom: `2px solid ${profile.themeColor}`, color: profile.themeColor } : {}}
                    >
                      قوائم التشغيل
                    </button>
                    <button 
                      onClick={() => setProfileTab('friends')}
                      className={`pb-3 text-sm transition-all ${profileTab === 'friends' ? 'font-bold' : (isDarkMode ? 'text-[#c8ad7f]/40 font-medium' : 'text-[#a1887f] font-medium')}`}
                      style={profileTab === 'friends' ? { borderBottom: `2px solid ${profile.themeColor}`, color: profile.themeColor } : {}}
                    >
                      الأصدقاء
                    </button>
                  </div>

                  {/* Posts Grid */}
                  {profileTab !== 'playlists' && profileTab !== 'friends' && (
                    <div className="grid grid-cols-3 gap-2">
                      {(profileTab === 'posts' ? posts : profileTab === 'media' ? posts.filter(p => p.type !== 'text') : posts.filter(p => likedPosts.includes(p.id))).length > 0 ? (
                        (profileTab === 'posts' ? posts : profileTab === 'media' ? posts.filter(p => p.type !== 'text') : posts.filter(p => likedPosts.includes(p.id)))
                          .sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0))
                          .map((post) => (
                          <button 
                            key={post.id} 
                            onClick={() => setSelectedPost(post)}
                            className={`aspect-square rounded-2xl border overflow-hidden flex items-center justify-center group relative transition-all ${
                              isDarkMode 
                              ? 'bg-white/5 border-[#c8ad7f]/5' 
                              : 'bg-[#8d6e63]/5 border-[#8d6e63]/5'
                            }`}
                            style={post.type === 'text' && post.background ? { background: post.background } : {}}
                          >
                            {post.isPinned && (
                              <div className={`absolute top-2 left-2 z-10 p-1 rounded-full backdrop-blur-md ${isDarkMode ? 'bg-[#c8ad7f]/40 text-[#c8ad7f]' : 'bg-[#8d6e63]/40 text-[#8d6e63]'}`}>
                                <Pin className="w-2.5 h-2.5 fill-current" />
                              </div>
                            )}
                            {post.type === 'text' ? (
                              <div className={`p-2 text-[10px] font-bold text-center overflow-hidden line-clamp-4 ${post.background ? 'text-white drop-shadow-md' : (isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]')}`}>{post.content}</div>
                            ) : post.type === 'image' ? (
                              <img src={post.content} alt="Post" className="w-full h-full object-cover" />
                            ) : (
                              <video src={post.content} className="w-full h-full object-cover" />
                            )}
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Sparkles className="w-4 h-4 text-white" />
                            </div>
                          </button>
                        ))
                      ) : (
                        <div className="col-span-3 py-20 text-center opacity-40">
                          <ImageIcon className="w-12 h-12 mx-auto mb-2" />
                          <p className="text-sm">لا توجد منشورات هنا بعد</p>
                        </div>
                      )}
                    </div>
                  )}

                  {profileTab === 'friends' && (
                    <div className="space-y-4">
                      {followedUsers.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3">
                          {combinedUsers
                            .filter(u => followedUsers.includes(u.id))
                            .map(user => (
                              <div 
                                key={user.id} 
                                onClick={() => openChatWithUser(user)}
                                className={`backdrop-blur-md border p-4 rounded-3xl flex items-center gap-4 transition-all cursor-pointer group ${
                                  isDarkMode 
                                  ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                                  : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                                }`}
                              >
                                <div className={`w-12 h-12 rounded-2xl overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                                  <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
                                </div>
                                <div className="flex-1">
                                  <div className={`font-bold text-sm transition-colors ${isDarkMode ? 'group-hover:text-[#c8ad7f]' : 'group-hover:text-[#8d6e63]'}`}>{user.name}</div>
                                  <div className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>@{user.username || user.name?.replace(/\s+/g, '_').toLowerCase()}</div>
                                </div>
                                <div className="flex gap-2">
                                  <button 
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFollow(user.id);
                                    }}
                                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                                      isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412]' : 'bg-[#8d6e63] text-white'
                                    }`}
                                  >
                                    متابع
                                  </button>
                                </div>
                              </div>
                            ))}
                        </div>
                      ) : (
                        <div className="py-20 text-center opacity-40">
                          <Users className="w-12 h-12 mx-auto mb-2" />
                          <p className="text-sm">لا تتابع أحداً بعد</p>
                          <button 
                            onClick={() => setActiveTab('explore')}
                            className={`mt-4 px-6 py-2 rounded-xl text-sm font-bold transition-all ${
                              isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f] hover:bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10 text-[#8d6e63] hover:bg-[#8d6e63]/20'
                            }`}
                          >
                            استكشف أشخاصاً
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {profileTab === 'playlists' && (
                    <div className="grid grid-cols-2 gap-4">
                      {playlists.map(playlist => (
                        <div key={playlist.id} className={`p-4 rounded-3xl border transition-all ${isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'}`}>
                          <div className="aspect-square rounded-2xl overflow-hidden mb-3 relative group">
                            <img src={playlist.thumbnail} alt={playlist.name} className="w-full h-full object-cover" />
                            <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                              <Video className="w-8 h-8 text-white" />
                            </div>
                            <div className="absolute bottom-2 right-2 bg-black/60 backdrop-blur-md px-2 py-1 rounded-lg text-[10px] text-white font-bold">
                              {playlist.videoIds.length} فيديو
                            </div>
                          </div>
                          <h4 className="font-bold text-sm mb-1">{playlist.name}</h4>
                          <p className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'} line-clamp-1`}>{playlist.description}</p>
                        </div>
                      ))}
                      <button 
                        onClick={() => setIsCreatingPlaylist(true)}
                        className={`aspect-square rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-2 transition-all ${isDarkMode ? 'border-[#c8ad7f]/20 text-[#c8ad7f]/40 hover:border-[#c8ad7f]/40 hover:text-[#c8ad7f]/60' : 'border-[#8d6e63]/20 text-[#a1887f] hover:border-[#8d6e63]/40 hover:text-[#8d6e63]'}`}
                      >
                        <Plus className="w-8 h-8" />
                        <span className="text-xs font-bold">إنشاء قائمة</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Daily Briefing Modal */}
        <AnimatePresence>
          {isBriefingOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsBriefingOpen(false)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className={`relative w-full max-w-lg rounded-[3rem] p-8 shadow-2xl overflow-hidden border transition-colors ${
                  isDarkMode ? 'bg-[#1a1412] border-[#c8ad7f]/20' : 'bg-[#f9f7f2] border-[#8d6e63]/10'
                }`}
              >
                {/* Decorative Elements */}
                <div className={`absolute top-0 left-0 w-full h-2 ${isDarkMode ? 'bg-gradient-to-r from-transparent via-[#c8ad7f]/40 to-transparent' : 'bg-gradient-to-r from-transparent via-[#8d6e63]/40 to-transparent'}`} />
                
                <div className="flex justify-between items-center mb-8">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-2xl ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'}`}>
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-xl font-serif font-bold">ملخص اليوم</h3>
                      <p className={`text-[10px] uppercase tracking-widest opacity-50 font-bold`}>DKLAS AI INSIGHTS</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsBriefingOpen(false)}
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-white/5 text-[#c8ad7f]' : 'hover:bg-black/5 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="min-h-[200px] flex flex-col">
                  {isBriefingLoading ? (
                    <div className="flex-1 flex flex-col items-center justify-center space-y-4 py-10">
                      <div className="relative">
                        <motion.div 
                          animate={{ rotate: 360 }}
                          transition={{ duration: 4, repeat: Infinity, ease: "linear" }}
                          className={`w-16 h-16 rounded-full border-2 border-dashed ${isDarkMode ? 'border-[#c8ad7f]/40' : 'border-[#8d6e63]/40'}`}
                        />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <Sparkles className={`w-6 h-6 animate-pulse ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        </div>
                      </div>
                      <p className={`text-sm font-serif italic ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>جاري استحضار أحداث اليوم...</p>
                    </div>
                  ) : (
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="flex-1"
                    >
                      <div className={`prose prose-sm max-w-none ${isDarkMode ? 'prose-invert text-[#f9f7f2]/90' : 'text-[#4e342e]'}`}>
                        <div className="leading-relaxed whitespace-pre-wrap font-serif text-lg italic">
                          {dailyBriefing}
                        </div>
                      </div>
                      
                      <div className="mt-10 pt-6 border-t border-dashed border-current opacity-10 flex justify-between items-center">
                        <span className="text-[10px] font-bold">DKLAS AI v1.0</span>
                        <span className="text-[10px] font-bold">{new Date().toLocaleDateString('ar-SA')}</span>
                      </div>
                    </motion.div>
                  )}
                </div>

                {!isBriefingLoading && (
                  <button 
                    onClick={() => setIsBriefingOpen(false)}
                    className={`w-full mt-8 py-4 rounded-2xl font-bold transition-all ${
                      isDarkMode 
                      ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#c8ad7f]/90' 
                      : 'bg-[#8d6e63] text-white hover:bg-[#8d6e63]/90'
                    }`}
                  >
                    فهمت، شكراً
                  </button>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Story Creator Modal */}
        <AnimatePresence>
          {isStoryCreatorOpen && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsStoryCreatorOpen(false)}
                className="absolute inset-0 bg-[#1a1412]/80 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className={`relative w-full max-w-md rounded-[3rem] p-8 shadow-2xl border transition-colors ${
                  isDarkMode ? 'bg-[#1a1412] border-[#c8ad7f]/20' : 'bg-[#f9f7f2] border-[#8d6e63]/10'
                }`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-xl font-serif font-bold">إضافة قصة جديدة</h3>
                  <button 
                    onClick={() => setIsStoryCreatorOpen(false)}
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-white/5 text-[#c8ad7f]' : 'hover:bg-black/5 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div 
                    className={`aspect-[9/16] rounded-3xl border-2 border-dashed flex flex-col items-center justify-center gap-4 cursor-pointer overflow-hidden relative ${
                      isDarkMode ? 'border-[#c8ad7f]/20 hover:border-[#c8ad7f]/40' : 'border-[#8d6e63]/20 hover:border-[#8d6e63]/40'
                    }`}
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*,video/*';
                      input.onchange = (e: any) => {
                        const file = e.target.files[0];
                        if (file) {
                          setStoryMediaType(file.type.startsWith('video') ? 'video' : 'image');
                          const reader = new FileReader();
                          reader.onload = (re) => setStoryMedia(re.target?.result as string);
                          reader.readAsDataURL(file);
                        }
                      };
                      input.click();
                    }}
                  >
                    {storyMedia ? (
                      <>
                        {storyMediaType === 'image' ? (
                          <img src={storyMedia} className="w-full h-full object-cover" />
                        ) : (
                          <video src={storyMedia} className="w-full h-full object-cover" autoPlay muted loop />
                        )}
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 hover:opacity-100 transition-opacity">
                          <span className="text-white font-bold">تغيير</span>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className={`p-4 rounded-full ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'}`}>
                          <Camera className="w-8 h-8" />
                        </div>
                        <p className={`text-xs font-bold ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>اختر صورة أو فيديو</p>
                      </>
                    )}
                  </div>

                  <button 
                    disabled={!storyMedia || isUploadingStory}
                    onClick={handleUploadStory}
                    className={`w-full py-4 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${
                      !storyMedia || isUploadingStory
                      ? 'opacity-50 cursor-not-allowed bg-gray-500 text-white'
                      : (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#c8ad7f]/90' : 'bg-[#8d6e63] text-white hover:bg-[#8d6e63]/90')
                    }`}
                  >
                    {isUploadingStory ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        نشر القصة
                      </>
                    )}
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Story Viewer Modal */}
        <AnimatePresence>
          {isStoryViewerOpen && groupedStories[selectedStoryIndex] && (
            <div className="fixed inset-0 z-[120] flex items-center justify-center">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsStoryViewerOpen(false)}
                className="absolute inset-0 bg-black/95 backdrop-blur-xl"
              />
              
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className="relative w-full max-w-lg aspect-[9/16] max-h-[90vh] rounded-[2rem] overflow-hidden shadow-2xl"
              >
                {/* Story Content */}
                <div className="w-full h-full bg-black flex items-center justify-center">
                  {groupedStories[selectedStoryIndex][0].mediaType === 'image' ? (
                    <img 
                      src={groupedStories[selectedStoryIndex][0].mediaUrl} 
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <video 
                      src={groupedStories[selectedStoryIndex][0].mediaUrl} 
                      className="w-full h-full object-contain" 
                      autoPlay 
                      controls 
                    />
                  )}
                </div>

                {/* Header Info */}
                <div className="absolute top-0 left-0 right-0 p-6 bg-gradient-to-b from-black/60 to-transparent flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <img 
                      src={groupedStories[selectedStoryIndex][0].authorPhoto} 
                      className="w-10 h-10 rounded-full border-2 border-white/20"
                      referrerPolicy="no-referrer"
                    />
                    <div>
                      <div className="text-white font-bold text-sm">{groupedStories[selectedStoryIndex][0].authorName}</div>
                      <div className="text-white/60 text-[10px]">{new Date(groupedStories[selectedStoryIndex][0].createdAt).toLocaleTimeString('ar-SA')}</div>
                    </div>
                  </div>
                  <button 
                    onClick={() => setIsStoryViewerOpen(false)}
                    className="p-2 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* Navigation Controls */}
                <div className="absolute inset-y-0 left-0 right-0 flex items-center justify-between px-4 pointer-events-none">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (selectedStoryIndex > 0) setSelectedStoryIndex(prev => prev - 1);
                    }}
                    className={`p-3 rounded-full bg-black/20 text-white backdrop-blur-md pointer-events-auto transition-opacity ${selectedStoryIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronLeft className="w-8 h-8" />
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      if (selectedStoryIndex < groupedStories.length - 1) setSelectedStoryIndex(prev => prev + 1);
                    }}
                    className={`p-3 rounded-full bg-black/20 text-white backdrop-blur-md pointer-events-auto transition-opacity ${selectedStoryIndex === groupedStories.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'}`}
                  >
                    <ChevronRight className="w-8 h-8" />
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Bottom Navigation */}
        <nav className="fixed bottom-6 left-6 right-6 z-50">
          <div className={`max-w-md mx-auto backdrop-blur-2xl border rounded-[2.5rem] p-2 flex justify-between items-center shadow-2xl transition-colors duration-500 ${
            isDarkMode 
            ? 'bg-[#1a1412]/80 border-[#c8ad7f]/20 shadow-black/40' 
            : 'bg-white/60 border-[#8d6e63]/10 shadow-[#8d6e63]/10'
          }`}>
            {/* Left Side */}
            <NavButton active={activeTab === "profile"} onClick={() => setActiveTab("profile")} icon={<User />} label="أنا" isDarkMode={isDarkMode} themeColor={profile.themeColor} />
            <NavButton active={activeTab === "chat"} onClick={() => setActiveTab("chat")} icon={<MessageSquare />} label="دردشة" isDarkMode={isDarkMode} themeColor={profile.themeColor} />
            <NavButton active={activeTab === "apps"} onClick={() => setActiveTab("apps")} icon={<LayoutGrid />} label="تطبيقات" isDarkMode={isDarkMode} themeColor={profile.themeColor} />
            
            {/* Center Plus Button & Menu */}
            <div className="relative">
              <AnimatePresence>
                {isCreateMenuOpen && (
                  <>
                    <motion.div 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsCreateMenuOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div 
                      initial={{ opacity: 0, y: 20, scale: 0.9 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.9 }}
                      className={`absolute bottom-full left-1/2 -translate-x-1/2 mb-4 w-48 rounded-3xl p-2 shadow-2xl z-50 ${
                        isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'
                      }`}
                    >
                      <button 
                        onClick={() => {
                          setIsCreateMenuOpen(false);
                          setIsPublishing(true);
                        }}
                        className={`w-full flex items-center gap-3 p-3 rounded-2xl transition-colors ${
                          isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-[#8d6e63]/5 text-[#4e342e]'
                        }`}
                      >
                        <div className={`p-2 rounded-xl`} style={{ backgroundColor: `${profile.themeColor}22`, color: profile.themeColor }}>
                          <Edit2 className="w-5 h-5" />
                        </div>
                        <span className="font-bold text-sm">منشور جديد</span>
                      </button>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
              
              <button 
                onClick={() => setIsPublishing(true)}
                className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all hover:scale-110 active:scale-95 relative z-50 text-white`}
                style={{ backgroundColor: profile.themeColor, boxShadow: `0 10px 15px -3px ${profile.themeColor}33` }}
              >
                <Plus className="w-8 h-8" />
              </button>
            </div>

            {/* Right Side */}
            <NavButton active={activeTab === "videos"} onClick={() => setActiveTab("videos")} icon={<Video />} label="فيديوهات" isDarkMode={isDarkMode} themeColor={profile.themeColor} />
            <NavButton active={activeTab === "home"} onClick={() => setActiveTab("home")} icon={<Home />} label="الرئيسية" isDarkMode={isDarkMode} themeColor={profile.themeColor} />
          </div>
        </nav>

        {/* Publishing Modal */}
        <AnimatePresence>
          {isPublishing && (
            <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setIsPublishing(false);
                  setPublishingType(null);
                  setPublishingContent("");
                }}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className={`relative w-full max-w-md rounded-t-[3rem] sm:rounded-[3rem] p-8 shadow-2xl transition-colors ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-serif font-bold">
                    {publishingType ? "تأكيد النشر" : "ماذا تريد أن تنشر؟"}
                  </h3>
                  <button 
                    onClick={() => {
                      setIsPublishing(false);
                      setPublishingType(null);
                      setPublishingContent("");
                    }} 
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {!publishingType ? (
                  <div className="grid grid-cols-3 gap-4">
                    <label className="flex flex-col items-center gap-3 group cursor-pointer">
                      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm ${
                        isDarkMode ? 'bg-emerald-500/20' : 'bg-emerald-500/10'
                      }`}>
                        <Video className={`w-8 h-8 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                      </div>
                      <span className="text-sm font-bold">فيديو</span>
                      <input type="file" accept="video/*" className="hidden" onChange={(e) => handlePublishFile(e, 'video')} />
                    </label>
                    <label className="flex flex-col items-center gap-3 group cursor-pointer">
                      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm ${
                        isDarkMode ? 'bg-pink-500/20' : 'bg-pink-500/10'
                      }`}>
                        <ImageIcon className={`w-8 h-8 ${isDarkMode ? 'text-pink-400' : 'text-pink-600'}`} />
                      </div>
                      <span className="text-sm font-bold">صورة</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePublishFile(e, 'image')} />
                    </label>
                    <button 
                      onClick={() => setPublishingType('text')}
                      className="flex flex-col items-center gap-3 group"
                    >
                      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm ${
                        isDarkMode ? 'bg-blue-500/20' : 'bg-blue-500/10'
                      }`}>
                        <Type className={`w-8 h-8 ${isDarkMode ? 'text-blue-400' : 'text-blue-600'}`} />
                      </div>
                      <span className="text-sm font-bold">نص</span>
                    </button>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {uploadProgress !== null && (
                      <div className="space-y-2">
                        <div className="flex justify-between text-xs font-bold">
                          <span>جاري الرفع...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                          <motion.div 
                            className="h-full bg-emerald-500"
                            initial={{ width: 0 }}
                            animate={{ width: `${uploadProgress}%` }}
                          />
                        </div>
                      </div>
                    )}
                    {publishingType === 'text' ? (
                      <div className="space-y-4">
                        <div 
                          className="relative w-full rounded-3xl overflow-hidden min-h-[250px] flex items-center justify-center p-8 shadow-inner"
                          style={{ background: publishingBg || (isDarkMode ? 'rgba(255,255,255,0.05)' : 'white') }}
                        >
                          <textarea 
                            autoFocus
                            placeholder="اكتب ما يدور في ذهنك..."
                            className={`w-full bg-transparent border-none focus:outline-none focus:ring-0 transition-all resize-none text-center text-2xl font-serif ${
                              publishingBg ? 'text-white drop-shadow-md' : (isDarkMode ? 'text-white' : 'text-[#4e342e]')
                            }`}
                            value={publishingContent}
                            onChange={(e) => setPublishingContent(e.target.value)}
                          />
                          {publishingStickers.map(sticker => (
                            <motion.div
                              key={sticker.id}
                              drag
                              dragMomentum={false}
                              onDragEnd={(_, info) => {
                                setPublishingStickers(prev => prev.map(s => 
                                  s.id === sticker.id ? { ...s, x: s.x + info.offset.x, y: s.y + info.offset.y } : s
                                ));
                              }}
                              className="absolute cursor-move text-4xl select-none"
                              style={{ left: sticker.x, top: sticker.y }}
                            >
                              {sticker.emoji}
                              <button 
                                onClick={() => setPublishingStickers(prev => prev.filter(s => s.id !== sticker.id))}
                                className="absolute -top-2 -right-2 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center text-[8px]"
                              >
                                <X className="w-2 h-2" />
                              </button>
                            </motion.div>
                          ))}
                        </div>

                        <div className="space-y-3">
                          <p className="text-xs font-bold opacity-60">اختر خلفية:</p>
                          <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                            <button 
                              onClick={() => setPublishingBg(null)}
                              className={`w-10 h-10 rounded-xl border-2 flex-shrink-0 ${!publishingBg ? 'border-[#8d6e63]' : 'border-transparent'}`}
                              style={{ background: isDarkMode ? '#1a1412' : '#f9f7f2' }}
                            />
                            {TEXT_BACKGROUNDS.map((bg, i) => (
                              <button 
                                key={`${bg}-${i}`}
                                onClick={() => setPublishingBg(bg)}
                                className={`w-10 h-10 rounded-xl border-2 flex-shrink-0 ${publishingBg === bg ? 'border-[#8d6e63]' : 'border-transparent'}`}
                                style={{ background: bg }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="space-y-3">
                          <p className="text-xs font-bold opacity-60">أضف ملصقات:</p>
                          <div className="flex gap-3 overflow-x-auto pb-2 no-scrollbar">
                            {STICKERS.map((emoji, i) => (
                              <button 
                                key={`${emoji}-${i}`}
                                onClick={() => setPublishingStickers(prev => [...prev, { id: Date.now() + Math.random(), x: 100, y: 100, emoji }])}
                                className="text-2xl hover:scale-125 transition-transform flex-shrink-0"
                              >
                                {emoji}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        <div className={`relative aspect-video rounded-3xl overflow-hidden border ${
                          isDarkMode ? 'bg-black/20 border-[#c8ad7f]/10' : 'bg-black/5 border-[#8d6e63]/10'
                        }`}>
                          {publishingType === 'image' ? (
                            <img src={publishingContent} alt="Preview" className="w-full h-full object-contain" />
                          ) : (
                            <video src={publishingContent} className="w-full h-full object-contain" controls />
                          )}
                          <button 
                            onClick={() => {
                              setPublishingType(null);
                              setPublishingContent("");
                            }}
                            className="absolute top-4 right-4 p-2 bg-black/50 text-white rounded-full backdrop-blur-md"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <textarea 
                          placeholder="أضف وصفاً للمنشور..."
                          className={`w-full p-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all resize-none min-h-[100px] ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                          value={publishingDescription}
                          onChange={(e) => setPublishingDescription(e.target.value)}
                        />
                      </div>
                    )}

                    {publishingType !== 'text' && (
                      <div className="space-y-2">
                        <div className="relative group">
                          <Hash className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`} />
                          <input 
                            type="text"
                            placeholder="هاشتاقات (مثال: #هدوء #فن)"
                            className={`w-full pl-10 pr-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                              isDarkMode 
                              ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                              : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                            }`}
                            value={publishingHashtags}
                            onChange={(e) => setPublishingHashtags(e.target.value)}
                          />
                        </div>
                      </div>
                    )}

                    <button 
                      onClick={() => {
                        const tags = publishingType === 'text' ? [] : publishingHashtags.split(/\s+/).filter(t => t.startsWith('#'));
                        createPost(publishingType!, publishingContent, publishingDescription, tags, publishingBg || undefined, publishingStickers);
                      }}
                      disabled={(!publishingContent.trim() && publishingType === 'text') || (uploadProgress !== null && uploadProgress < 100)}
                      className={`w-full py-5 rounded-2xl font-bold transition-all shadow-lg active:scale-[0.98] text-white hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed`}
                      style={{ backgroundColor: profile.themeColor, boxShadow: `0 10px 15px -3px ${profile.themeColor}33` }}
                    >
                      نشر الآن
                    </button>
                  </div>
                )}
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Edit Post Modal */}
        <AnimatePresence>
          {isEditingPost && (
            <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditingPost(null)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                className={`relative w-full max-w-md rounded-t-[3rem] sm:rounded-[3rem] p-8 shadow-2xl transition-colors ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-serif font-bold">تعديل المنشور</h3>
                  <button 
                    onClick={() => setIsEditingPost(null)} 
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-4">
                    {posts.find(p => p.id === isEditingPost)?.type === 'text' ? (
                      <textarea 
                        placeholder="ماذا يدور في ذهنك؟"
                        className={`w-full p-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all resize-none min-h-[150px] ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                          : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                        }`}
                        value={publishingContent}
                        onChange={(e) => setPublishingContent(e.target.value)}
                      />
                    ) : (
                      <>
                        <textarea 
                          placeholder="أضف وصفاً للمنشور..."
                          className={`w-full p-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all resize-none min-h-[100px] ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                          value={publishingDescription}
                          onChange={(e) => setPublishingDescription(e.target.value)}
                        />
                        <div className="relative group">
                          <Hash className={`absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`} />
                          <input 
                            type="text"
                            placeholder="هاشتاقات (مثال: #هدوء #فن)"
                            className={`w-full pl-10 pr-4 py-3 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                              isDarkMode 
                              ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                              : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                            }`}
                            value={publishingHashtags}
                            onChange={(e) => setPublishingHashtags(e.target.value)}
                          />
                        </div>
                      </>
                    )}
                  </div>

                  <button 
                    onClick={() => {
                      const tags = publishingHashtags.split(/\s+/).filter(t => t.startsWith('#'));
                      handleEditPost(isEditingPost, publishingContent, publishingDescription, tags);
                    }}
                    className={`w-full py-4 rounded-2xl font-bold transition-all shadow-lg active:scale-[0.98] ${
                      isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#b89d6f]' : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55]'
                    }`}
                  >
                    حفظ التعديلات
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Create Playlist Modal */}
        <AnimatePresence>
          {isCreatingPlaylist && (
            <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCreatingPlaylist(false)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, y: 100, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 100, scale: 0.95 }}
                className={`relative w-full max-w-lg rounded-[2.5rem] p-8 shadow-2xl overflow-hidden ${isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'}`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-serif font-bold">إنشاء قائمة تشغيل</h3>
                  <button onClick={() => setIsCreatingPlaylist(false)} className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className={`text-xs font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>اسم القائمة</label>
                    <input 
                      type="text"
                      value={playlistName}
                      onChange={(e) => setPlaylistName(e.target.value)}
                      placeholder="أدخل اسم القائمة..."
                      className={`w-full px-6 py-4 rounded-2xl border focus:outline-none focus:ring-2 transition-all ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                        : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className={`text-xs font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>الوصف</label>
                    <textarea 
                      value={playlistDescription}
                      onChange={(e) => setPlaylistDescription(e.target.value)}
                      placeholder="أدخل وصفاً للقائمة..."
                      className={`w-full px-6 py-4 rounded-2xl border focus:outline-none focus:ring-2 transition-all min-h-[100px] resize-none ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                        : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  <button 
                    onClick={createPlaylist}
                    disabled={!playlistName.trim()}
                    className={`w-full py-5 rounded-2xl font-bold transition-all shadow-lg active:scale-[0.98] ${
                      isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#b89d6f] shadow-[#c8ad7f]/20' : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55] shadow-[#8d6e63]/20'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    إنشاء القائمة
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Add to Playlist Modal */}
        <AnimatePresence>
          {isAddingToPlaylist && (
            <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAddingToPlaylist(null)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, y: 100, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 100, scale: 0.95 }}
                className={`relative w-full max-w-md rounded-[2.5rem] p-8 shadow-2xl overflow-hidden ${isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/20' : 'bg-white border border-[#8d6e63]/10'}`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-serif font-bold">إضافة إلى قائمة</h3>
                  <button onClick={() => setIsAddingToPlaylist(null)} className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'hover:bg-white/5' : 'hover:bg-black/5'}`}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 no-scrollbar">
                  {playlists.length > 0 ? (
                    playlists.map(playlist => (
                      <button 
                        key={playlist.id}
                        onClick={() => addVideoToPlaylist(playlist.id, isAddingToPlaylist)}
                        className={`w-full p-4 rounded-2xl border flex items-center gap-4 transition-all group ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10 hover:border-[#c8ad7f]/30' 
                          : 'bg-white border border-[#8d6e63]/10 hover:bg-[#8d6e63]/5 hover:border-[#8d6e63]/30'
                        }`}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden">
                          <img src={playlist.thumbnail} alt={playlist.name} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 text-right">
                          <div className="font-bold text-sm">{playlist.name}</div>
                          <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{playlist.videoIds.length} فيديو</div>
                        </div>
                        <Plus className={`w-5 h-5 transition-transform group-hover:scale-125 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                      </button>
                    ))
                  ) : (
                    <div className="text-center py-8 opacity-40">
                      <p className="text-sm mb-4">ليس لديك قوائم تشغيل بعد</p>
                      <button 
                        onClick={() => {
                          setIsAddingToPlaylist(null);
                          setIsCreatingPlaylist(true);
                        }}
                        className={`px-6 py-2 rounded-xl text-xs font-bold ${isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412]' : 'bg-[#8d6e63] text-white'}`}
                      >
                        إنشاء قائمة جديدة
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Post View Modal */}
        <AnimatePresence>
          {selectedPost && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => { setSelectedPost(null); setIsZoomed(false); }}
                className="absolute inset-0 bg-[#1a1412]/80 backdrop-blur-md"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-lg rounded-[3rem] overflow-hidden shadow-2xl transition-colors duration-500 ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className={`p-6 border-b flex justify-between items-center transition-colors ${
                  isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/50 border-[#8d6e63]/10'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full overflow-hidden ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                      {profile.avatar ? (
                        <img src={profile.avatar} alt={profile.name} className="w-full h-full object-cover" />
                      ) : (
                        <User className={`w-full h-full p-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                      )}
                    </div>
                    <div>
                      <div className="text-sm font-bold">{profile.name}</div>
                      <div className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{selectedPost.timestamp.toLocaleString('ar-EG')}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 relative">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePostMenu(activePostMenu === selectedPost.id ? null : selectedPost.id);
                      }}
                      className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                    >
                      <MoreVertical className="w-5 h-5" />
                    </button>

                    <AnimatePresence>
                      {activePostMenu === selectedPost.id && (
                        <motion.div
                          initial={{ opacity: 0, scale: 0.95, y: 10 }}
                          animate={{ opacity: 1, scale: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.95, y: 10 }}
                          className={`absolute top-full left-0 mt-2 w-48 rounded-2xl shadow-xl border z-50 overflow-hidden ${
                            isDarkMode ? 'bg-[#1a1412] border-[#c8ad7f]/20' : 'bg-white border-[#8d6e63]/20'
                          }`}
                        >
                          <div className="flex flex-col py-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                togglePin(selectedPost.id);
                                setActivePostMenu(null);
                              }}
                              className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                              }`}
                            >
                              <Pin className={`w-4 h-4 ${selectedPost.isPinned ? 'fill-current' : ''}`} />
                              <span>{selectedPost.isPinned ? 'إلغاء التثبيت' : 'تثبيت المنشور'}</span>
                            </button>
                            
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setIsEditingPost(selectedPost.id);
                                if (selectedPost.type === 'text') {
                                  setPublishingContent(selectedPost.content);
                                } else {
                                  setPublishingDescription(selectedPost.description || "");
                                  setPublishingHashtags(selectedPost.hashtags?.join(" ") || "");
                                }
                                setActivePostMenu(null);
                                setSelectedPost(null);
                              }}
                              className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                              }`}
                            >
                              <Edit2 className="w-4 h-4" />
                              <span>تعديل المنشور</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleArchive(selectedPost.id);
                                setActivePostMenu(null);
                              }}
                              className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                              }`}
                            >
                              <Archive className="w-4 h-4" />
                              <span>{selectedPost.isArchived ? 'إلغاء الأرشفة' : 'أرشفة المنشور'}</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleComments(selectedPost.id);
                                setActivePostMenu(null);
                              }}
                              className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                              }`}
                            >
                              <MessageSquareOff className="w-4 h-4" />
                              <span>{selectedPost.commentsDisabled ? 'تفعيل التعليقات' : 'إيقاف التعليقات'}</span>
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleLikeCount(selectedPost.id);
                                setActivePostMenu(null);
                              }}
                              className={`flex items-center gap-3 px-4 py-3 text-sm transition-colors ${
                                isDarkMode ? 'hover:bg-white/5 text-[#f9f7f2]' : 'hover:bg-black/5 text-[#4e342e]'
                              }`}
                            >
                              <EyeOff className="w-4 h-4" />
                              <span>{selectedPost.likeCountHidden ? 'إظهار عدد الإعجابات' : 'إخفاء عدد الإعجابات'}</span>
                            </button>

                            <div className={`h-px w-full my-1 ${isDarkMode ? 'bg-white/10' : 'bg-black/10'}`} />

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                setPostToDelete(selectedPost.id);
                                setActivePostMenu(null);
                              }}
                              className="flex items-center gap-3 px-4 py-3 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                              <span>حذف المنشور</span>
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                    <button onClick={() => { setSelectedPost(null); setIsZoomed(false); }} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'}`}>
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className={`p-8 min-h-[200px] flex items-center justify-center overflow-hidden transition-colors ${
                  isDarkMode ? 'bg-white/5' : 'bg-white/30'
                }`}>
                  {selectedPost.type === 'text' ? (
                    <p className={`text-xl text-center font-serif leading-relaxed ${isDarkMode ? 'text-white/90' : 'text-[#4e342e]'}`}>{selectedPost.content}</p>
                  ) : (
                    <div 
                      className={`relative transition-all duration-500 ease-in-out ${isZoomed ? 'scale-150 cursor-zoom-out' : 'scale-100 cursor-zoom-in'}`}
                      onClick={() => setIsZoomed(!isZoomed)}
                    >
                      {selectedPost.type === 'image' ? (
                        <img src={selectedPost.content} alt="Post Content" className="w-full h-auto rounded-2xl shadow-lg" />
                      ) : (
                        <video src={selectedPost.content} className="w-full h-auto rounded-2xl shadow-lg" controls={!isZoomed} />
                      )}
                    </div>
                  )}
                </div>

                <div className={`p-6 flex justify-between items-center transition-colors ${
                  isDarkMode ? 'bg-white/5' : 'bg-white/50'
                }`}>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => toggleLike(selectedPost.id)}
                      className={`flex items-center gap-2 hover:scale-110 transition-transform ${
                        likedPosts.includes(selectedPost.id) 
                        ? (isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]') 
                        : (isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]')
                      }`}
                    >
                      <Heart className={`w-5 h-5 ${likedPosts.includes(selectedPost.id) ? 'fill-current' : ''}`} />
                      {!selectedPost.likeCountHidden && (
                        <span className="text-xs font-bold">{selectedPost.likes || 0}</span>
                      )}
                    </button>
                    {!selectedPost.commentsDisabled && (
                      <button onClick={() => setActiveCommentPostId(selectedPost.id)} className={`flex items-center gap-2 hover:scale-110 transition-transform ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                        <MessageSquare className="w-5 h-5" />
                        <span className="text-xs font-bold">{selectedPost.comments?.length || 0}</span>
                      </button>
                    )}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Comment Modal */}
        <AnimatePresence>
          {activeCommentPostId && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                onClick={() => setActiveCommentPostId(null)}
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 20 }}
                className={`relative w-full max-w-lg rounded-3xl overflow-hidden shadow-2xl ${
                  isDarkMode ? 'bg-[#1a1412] text-[#f9f7f2]' : 'bg-[#fdfbf7] text-[#4e342e]'
                }`}
                dir="rtl"
              >
                <div className={`p-4 border-b flex justify-between items-center ${isDarkMode ? 'border-white/10' : 'border-black/10'}`}>
                  <h3 className="font-bold text-lg">التعليقات</h3>
                  <button 
                    onClick={() => setActiveCommentPostId(null)}
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-white/10' : 'hover:bg-black/5'}`}
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="max-h-[50vh] overflow-y-auto p-4 space-y-4">
                  {posts.find(p => p.id === activeCommentPostId)?.comments?.map(comment => (
                    <div key={comment.id} className={`p-4 rounded-2xl ${isDarkMode ? 'bg-white/5' : 'bg-black/5'}`}>
                      <div className="flex items-center gap-3 mb-2">
                        <img src={comment.authorAvatar || `https://picsum.photos/seed/${comment.authorId}/200`} alt={comment.authorName} className="w-8 h-8 rounded-full object-cover" />
                        <div>
                          <p className="font-bold text-sm">{comment.authorName}</p>
                          <p className={`text-xs ${isDarkMode ? 'text-white/50' : 'text-black/50'}`}>@{comment.authorUsername}</p>
                        </div>
                      </div>
                      <p className="text-sm whitespace-pre-wrap">{comment.content}</p>
                    </div>
                  ))}
                  {(!posts.find(p => p.id === activeCommentPostId)?.comments || posts.find(p => p.id === activeCommentPostId)?.comments?.length === 0) && (
                    <p className={`text-center py-8 ${isDarkMode ? 'text-white/50' : 'text-black/50'}`}>لا توجد تعليقات بعد. كن أول من يعلق!</p>
                  )}
                </div>

                <div className={`p-4 border-t ${isDarkMode ? 'border-white/10 bg-[#1a1412]' : 'border-black/10 bg-[#fdfbf7]'}`}>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={commentContent}
                      onChange={(e) => setCommentContent(e.target.value)}
                      placeholder="أضف تعليقاً... (يمكنك الإشارة للمستخدمين بـ @)"
                      className={`flex-1 px-4 py-3 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 ${
                        isDarkMode 
                        ? 'bg-white/5 border-white/10 focus:ring-[#c8ad7f] focus:bg-white/10' 
                        : 'bg-black/5 border-black/10 focus:ring-[#8d6e63] focus:bg-white'
                      }`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          addComment();
                        }
                      }}
                    />
                    <button
                      onClick={addComment}
                      disabled={!commentContent.trim()}
                      className={`p-3 rounded-xl transition-all ${
                        !commentContent.trim()
                        ? 'opacity-50 cursor-not-allowed'
                        : isDarkMode ? 'bg-[#c8ad7f] text-black hover:bg-[#d4be93]' : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55]'
                      }`}
                    >
                      <Send className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Edit Profile Modal */}
        <AnimatePresence>
          {isEditingProfile && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsEditingProfile(false)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-md rounded-[3rem] p-8 shadow-2xl overflow-y-auto max-h-[90vh] transition-colors duration-500 ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className="flex justify-between items-center mb-8">
                  <h3 className="text-2xl font-serif font-bold">تعديل الملف الشخصي</h3>
                  <button onClick={() => setIsEditingProfile(false)} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'}`}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div onKeyDown={(e) => { if (e.key === 'Enter') handleSaveProfile(e as any); }} className="space-y-6">
                  {/* Cover Upload Preview */}
                  <div className="space-y-2">
                    <div className="flex justify-between items-center px-2">
                      <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>صورة الغلاف</label>
                      <button 
                        type="button"
                        onClick={() => handleGenerateAIImage('cover')}
                        disabled={isGeneratingImage}
                        className={`text-[10px] font-bold flex items-center gap-1 hover:underline disabled:opacity-50 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}
                      >
                        <Sparkles className="w-3 h-3" />
                        توليد بالذكاء الاصطناعي
                      </button>
                    </div>
                    <div className={`relative group h-32 w-full rounded-2xl overflow-hidden border-2 border-dashed transition-colors ${
                      isDarkMode ? 'bg-white/5 border-[#c8ad7f]/20' : 'bg-[#8d6e63]/5 border-[#8d6e63]/20'
                    }`}>
                      {editForm.cover ? (
                        <img src={editForm.cover} alt="Cover Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className={`w-full h-full flex flex-col items-center justify-center gap-2 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`}>
                          <ImageIcon className="w-8 h-8 opacity-20" />
                          <span className="text-[10px]">اختر صورة للغلاف</span>
                        </div>
                      )}
                      <label className="absolute inset-0 cursor-pointer flex items-center justify-center bg-black/0 group-hover:bg-black/10 transition-colors">
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={(e) => handleFileChange(e, 'cover')} 
                          className="hidden" 
                        />
                      </label>
                    </div>
                  </div>

                  {/* Avatar Upload Preview */}
                  <div className="flex flex-col items-center gap-4 mb-4">
                    <div className="relative group">
                      <div className={`w-28 h-28 rounded-[2rem] overflow-hidden border-4 shadow-lg transition-colors ${isDarkMode ? 'bg-white/5 border-white/10' : 'bg-[#8d6e63]/10 border-white'}`}>
                        {editForm.avatar ? (
                          <img src={editForm.avatar} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <User className={`w-12 h-12 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                          </div>
                        )}
                      </div>
                      <label className={`absolute bottom-0 right-0 p-2 rounded-xl shadow-lg cursor-pointer hover:scale-110 transition-all ${isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412]' : 'bg-[#8d6e63] text-white'}`}>
                        <Plus className="w-5 h-5" />
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={(e) => handleFileChange(e, 'avatar')} 
                          className="hidden" 
                        />
                      </label>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <span className={`text-xs font-bold ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>اضغط لتغيير الصورة الشخصية</span>
                      <button 
                        type="button"
                        onClick={() => handleGenerateAIImage('avatar')}
                        disabled={isGeneratingImage}
                        className={`text-[10px] font-bold flex items-center gap-1 hover:underline disabled:opacity-50 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}
                      >
                        <Sparkles className="w-3 h-3" />
                        توليد بالذكاء الاصطناعي
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>الاسم</label>
                    <input 
                      type="text"
                      value={editForm.name}
                      onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                        : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>اسم المستخدم</label>
                    <input 
                      type="text"
                      value={editForm.username}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditForm({ ...editForm, username: val });
                        setUsernameError(validateUsername(val));
                      }}
                      className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                        usernameError ? 'border-red-500' : (isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]')
                      }`}
                    />
                    {usernameError && (
                      <p className="text-xs text-red-500 px-2 font-bold">{usernameError}</p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>النبذة التعريفية (Bio)</label>
                    <textarea 
                      rows={3}
                      value={editForm.bio}
                      onChange={(e) => setEditForm({ ...editForm, bio: e.target.value })}
                      className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all resize-none ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                        : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>الموقع</label>
                      <input 
                        type="text"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        placeholder="المدينة، الدولة"
                        className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                          : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                        }`}
                      />
                    </div>
                    <div className="space-y-2">
                      <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>الموقع الإلكتروني</label>
                      <input 
                        type="url"
                        value={editForm.website}
                        onChange={(e) => setEditForm({ ...editForm, website: e.target.value })}
                        placeholder="https://example.com"
                        className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                          : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>لون الملف الشخصي</label>
                    <div className="flex flex-wrap gap-3 px-2">
                      {["#c8ad7f", "#8d6e63", "#4caf50", "#2196f3", "#e91e63", "#ff9800", "#9c27b0", "#00bcd4", "#795548", "#607d8b"].map((color) => (
                        <button 
                          key={color}
                          type="button"
                          onClick={() => setEditForm({ ...editForm, themeColor: color })}
                          className={`w-8 h-8 rounded-full border-2 transition-all ${editForm.themeColor === color ? 'border-white scale-110 shadow-lg' : 'border-transparent opacity-60 hover:opacity-100'}`}
                          style={{ backgroundColor: color }}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className={`text-sm font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>روابط التواصل الاجتماعي</label>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#c8ad7f]/40"><Twitter className="w-4 h-4" /></span>
                        <input 
                          type="text"
                          value={editForm.socialLinks.twitter}
                          onChange={(e) => setEditForm({ ...editForm, socialLinks: { ...editForm.socialLinks, twitter: e.target.value } })}
                          placeholder="تويتر"
                          className={`w-full pl-10 pr-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                        />
                      </div>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#c8ad7f]/40"><Instagram className="w-4 h-4" /></span>
                        <input 
                          type="text"
                          value={editForm.socialLinks.instagram}
                          onChange={(e) => setEditForm({ ...editForm, socialLinks: { ...editForm.socialLinks, instagram: e.target.value } })}
                          placeholder="إنستغرام"
                          className={`w-full pl-10 pr-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                        />
                      </div>
                      <div className="relative col-span-2">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#c8ad7f]/40"><Github className="w-4 h-4" /></span>
                        <input 
                          type="text"
                          value={editForm.socialLinks.github}
                          onChange={(e) => setEditForm({ ...editForm, socialLinks: { ...editForm.socialLinks, github: e.target.value } })}
                          placeholder="جيت هاب (GitHub)"
                          className={`w-full pl-10 pr-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                        />
                      </div>
                    </div>
                  </div>

                  <button 
                    type="button"
                    onClick={handleSaveProfile}
                    className={`w-full py-5 rounded-2xl font-bold transition-all shadow-lg ${
                      isDarkMode 
                      ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#b89d6f] shadow-[#c8ad7f]/10' 
                      : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55] shadow-[#8d6e63]/20'
                    }`}
                  >
                    حفظ التغييرات
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {postToDelete !== null && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPostToDelete(null)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-xs rounded-[2.5rem] p-8 shadow-2xl text-center space-y-6 transition-colors duration-500 ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-500">
                  <Trash2 className="w-8 h-8" />
                </div>
                <div className="space-y-2">
                  <h3 className={`text-xl font-serif font-bold ${isDarkMode ? 'text-[#f9f7f2]' : 'text-[#4e342e]'}`}>هل أنت متأكد؟</h3>
                  <p className={`text-sm ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>لا يمكن التراجع عن حذف هذا المنشور بعد تأكيده.</p>
                </div>
                <div className="flex flex-col gap-3">
                  <button 
                    onClick={() => deletePost(postToDelete)}
                    className="w-full py-4 bg-red-500 text-white rounded-2xl font-bold hover:bg-red-600 transition-all shadow-lg shadow-red-500/20 active:scale-95"
                  >
                    حذف المنشور
                  </button>
                  <button 
                    onClick={() => setPostToDelete(null)}
                    className={`w-full py-4 rounded-2xl font-bold transition-all active:scale-95 ${
                      isDarkMode ? 'bg-white/5 text-[#c8ad7f] hover:bg-white/10' : 'bg-[#8d6e63]/5 text-[#8d6e63] hover:bg-[#8d6e63]/10'
                    }`}
                  >
                    إلغاء
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Settings Modal */}
        <AnimatePresence>
          {isNotificationsOpen && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsNotificationsOpen(false)}
                className="absolute inset-0 bg-[#1a1412]/60 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className={`relative w-full max-w-md rounded-[3rem] p-8 shadow-2xl overflow-hidden flex flex-col max-h-[80vh] transition-colors duration-500 ${
                  isDarkMode ? 'bg-[#1a1412] border border-[#c8ad7f]/10' : 'bg-[#f9f7f2]'
                }`}
              >
                <div className="flex justify-between items-center mb-6">
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl transition-colors ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                      <Bell className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                    </div>
                    <h3 className="text-2xl font-serif font-bold">التنبيهات</h3>
                  </div>
                  <button onClick={() => setIsNotificationsOpen(false)} className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10' : 'hover:bg-[#8d6e63]/10'}`}>
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto space-y-3 pr-2 no-scrollbar">
                  {notifications.length > 0 ? (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id}
                        className={`p-4 rounded-2xl flex gap-4 items-start transition-all ${
                          isDarkMode 
                          ? (notif.isRead ? 'bg-white/5' : 'bg-white/10 border border-[#c8ad7f]/20 shadow-sm')
                          : (notif.isRead ? 'bg-white/40' : 'bg-white/80 border border-[#8d6e63]/20 shadow-sm')
                        }`}
                      >
                        <div className={`w-10 h-10 rounded-xl flex-shrink-0 overflow-hidden flex items-center justify-center transition-colors ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                          {notif.avatar ? (
                            <img src={notif.avatar} alt="Avatar" className="w-full h-full object-cover" />
                          ) : (
                            <div className={`${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>
                              {notif.type === 'like' && <Heart className="w-5 h-5 fill-current" />}
                              {notif.type === 'follow' && <User className="w-5 h-5" />}
                              {notif.type === 'community' && <Zap className="w-5 h-5" />}
                              {notif.type === 'comment' && <MessageSquare className="w-5 h-5" />}
                            </div>
                          )}
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-sm font-bold">{notif.title}</span>
                            <span className={`text-[10px] ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                              {notif.timestamp.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-[#f9f7f2]/80' : 'text-[#4e342e]'}`}>{notif.message}</p>
                        </div>
                        {!notif.isRead && (
                          <div className={`w-2 h-2 rounded-full mt-2 ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]'}`} />
                        )}
                      </div>
                    ))
                  ) : (
                    <div className="py-20 text-center space-y-4 opacity-40">
                      <Bell className="w-12 h-12 mx-auto" />
                      <p className="text-sm">لا توجد تنبيهات جديدة</p>
                    </div>
                  )}
                </div>

                <button 
                  onClick={() => setNotifications([])}
                  className="mt-6 w-full py-4 text-xs font-bold text-red-500 hover:bg-red-500/5 rounded-xl transition-colors"
                >
                  مسح جميع التنبيهات
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Game Player Modal */}
        <AnimatePresence>
          {selectedGame && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setSelectedGame(null);
                  setGameState(null);
                }}
                className="absolute inset-0 bg-black/80 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className={`relative w-full max-w-lg border rounded-[3rem] p-8 shadow-2xl overflow-hidden transition-colors duration-500 ${
                  isDarkMode 
                  ? 'bg-[#1a1412] border-[#c8ad7f]/20 text-[#f9f7f2]' 
                  : 'bg-[#f9f7f2] border-[#8d6e63]/10 text-[#4e342e]'
                }`}
              >
                <div className="flex items-center justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-2xl ${selectedGame.color} text-white shadow-lg`}>
                      {selectedGame.icon}
                    </div>
                    <div>
                      <h3 className="text-2xl font-serif font-bold">{selectedGame.title}</h3>
                      <p className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{selectedGame.desc}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setSelectedGame(null);
                      setGameState(null);
                    }} 
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className={`aspect-square rounded-[2rem] flex flex-col items-center justify-center border-2 border-dashed ${
                  isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'
                }`}>
                  {/* Simple Game Implementations */}
                  {selectedGame.id === 'ttt' || selectedGame.id === 'ai-ttt' ? (
                    <TicTacToe gameId={selectedGame.id} isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'math' ? (
                    <MathQuiz isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'memory' ? (
                    <MemoryGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'snake' ? (
                    <SnakeGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'typing' ? (
                    <TypingGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'ai-rps' ? (
                    <RPSGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'ai-guess' ? (
                    <GuessNumberGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'reflex' ? (
                    <ReflexGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'color' ? (
                    <ColorGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'mines' ? (
                    <MinesGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === '2048' ? (
                    <Game2048 isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'aim' ? (
                    <AimGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'sequence' ? (
                    <SequenceGame isDarkMode={isDarkMode} />
                  ) : selectedGame.id === 'ai-story' ? (
                    <AIStoryGame isDarkMode={isDarkMode} />
                  ) : (
                    <div className="text-center space-y-4 p-8">
                      <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto animate-bounce ${selectedGame.color} text-white`}>
                        {selectedGame.icon}
                      </div>
                      <h4 className="text-xl font-bold">جاري التحميل...</h4>
                      <p className="text-sm opacity-60 italic">استعد للمتعة، اللعبة ستبدأ قريباً!</p>
                      <button 
                        className={`px-8 py-3 rounded-2xl font-bold text-white shadow-lg transition-transform active:scale-95 ${selectedGame.color}`}
                        onClick={() => addNotification('follow', 'قريباً', `لعبة ${selectedGame.title} ستتوفر بشكل كامل في التحديث القادم!`, "")}
                      >
                        ابدأ اللعب
                      </button>
                    </div>
                  )}
                </div>

                <div className="mt-8 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse" />
                    <span className="text-[10px] font-bold opacity-60">أنت تلعب الآن</span>
                  </div>
                  <div className="flex gap-2">
                    <button className={`p-3 rounded-xl ${isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-white/60 hover:bg-white/80'} transition-all`}>
                      <Settings className="w-4 h-4" />
                    </button>
                    <button className={`p-3 rounded-xl ${isDarkMode ? 'bg-white/5 hover:bg-white/10' : 'bg-white/60 hover:bg-white/80'} transition-all`}>
                      <Users className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Create Group Modal */}
        <AnimatePresence>
          {isCreateGroupModalOpen && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsCreateGroupModalOpen(false)}
                className={`absolute inset-0 backdrop-blur-md transition-colors duration-500 ${isDarkMode ? 'bg-[#1a1412]/80' : 'bg-[#1a1412]/40'}`}
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-md border rounded-[3rem] p-8 shadow-2xl overflow-hidden transition-colors duration-500 ${
                  isDarkMode 
                  ? 'bg-[#1a1412] border-[#c8ad7f]/20 text-[#f9f7f2]' 
                  : 'bg-[#f9f7f2] border-[#8d6e63]/10 text-[#4e342e]'
                }`}
              >
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-serif font-bold">إنشاء قناة جديدة</h3>
                  <button 
                    onClick={() => setIsCreateGroupModalOpen(false)} 
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className={`text-xs font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>اسم القناة</label>
                    <input 
                      type="text"
                      placeholder="مثلاً: عشاق القهوة"
                      value={newGroupName}
                      onChange={(e) => setNewGroupName(e.target.value)}
                      className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all text-sm ${
                        isDarkMode 
                        ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                        : 'bg-white/60 border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                      }`}
                    />
                  </div>

                  <div className="space-y-2">
                    <label className={`text-xs font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#8d6e63]/60'}`}>إضافة أعضاء</label>
                    <div className={`max-h-48 overflow-y-auto space-y-2 p-2 rounded-2xl border ${
                      isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'
                    }`}>
                      {combinedUsers.filter(u => followedUsers.includes(u.id)).map(user => (
                        <button 
                          key={user.id}
                          onClick={() => {
                            if (selectedMembers.includes(user.id)) {
                              setSelectedMembers(prev => prev.filter(id => id !== user.id));
                            } else {
                              setSelectedMembers(prev => [...prev, user.id]);
                            }
                          }}
                          className={`w-full p-3 rounded-xl flex items-center justify-between transition-all ${
                            selectedMembers.includes(user.id)
                            ? (isDarkMode ? 'bg-[#c8ad7f]/20' : 'bg-[#8d6e63]/10')
                            : 'hover:bg-white/5'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-full object-cover" />
                            <span className="text-sm font-bold">{user.name}</span>
                          </div>
                          {selectedMembers.includes(user.id) && <Check className={`w-4 h-4 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button 
                    onClick={handleCreateGroup}
                    disabled={!newGroupName.trim() || selectedMembers.length === 0}
                    className={`w-full py-5 rounded-2xl font-bold transition-all shadow-lg active:scale-[0.98] ${
                      newGroupName.trim() && selectedMembers.length > 0
                      ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] shadow-[#c8ad7f]/20' : 'bg-[#8d6e63] text-white shadow-[#8d6e63]/20 hover:bg-[#7b5e55]')
                      : 'bg-gray-200 text-gray-400 cursor-not-allowed'
                    }`}
                  >
                    إنشاء القناة
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Background Customization Modal */}
        <AnimatePresence>
          {isBackgroundModalOpen && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsBackgroundModalOpen(false)}
                className="absolute inset-0 bg-black/80 backdrop-blur-xl"
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className={`relative w-full max-w-md border rounded-[3rem] p-8 shadow-2xl overflow-hidden transition-colors duration-500 ${
                  isDarkMode 
                  ? 'bg-[#1a1412] border-[#c8ad7f]/20 text-[#f9f7f2]' 
                  : 'bg-[#f9f7f2] border-[#8d6e63]/10 text-[#4e342e]'
                }`}
              >
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-2xl font-serif font-bold">تخصيص خلفية الدردشة</h3>
                  <button 
                    onClick={() => setIsBackgroundModalOpen(false)} 
                    className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-6">
                  <div className="grid grid-cols-3 gap-3">
                    {chatBackgrounds.map((bg) => (
                      <button
                        key={bg.id}
                        onClick={() => setChatBackground(bg.id)}
                        className={`relative aspect-square rounded-2xl overflow-hidden border-2 transition-all ${
                          chatBackground === bg.id 
                          ? (isDarkMode ? 'border-[#c8ad7f]' : 'border-[#8d6e63]') 
                          : 'border-transparent'
                        }`}
                      >
                        <div 
                          className="absolute inset-0"
                          style={{ 
                            backgroundImage: bg.value,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                            backgroundColor: bg.id === 'default' ? (isDarkMode ? '#2a2422' : '#f0f0f0') : 'transparent'
                          }}
                        />
                        <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                          <span className="text-[10px] font-bold text-white">{bg.name}</span>
                        </div>
                        {chatBackground === bg.id && (
                          <div className={`absolute top-1 right-1 p-1 rounded-full ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]'} text-white`}>
                            <Check className="w-2 h-2" />
                          </div>
                        )}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-4">
                    <div className={`h-px w-full ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`} />
                    <div className="flex flex-col gap-3">
                      <label className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed rounded-3xl cursor-pointer transition-all hover:bg-white/5 border-[#c8ad7f]/20">
                        <Plus className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        <span className="text-xs font-bold">رفع صورة مخصصة</span>
                        <input 
                          type="file" 
                          className="hidden" 
                          accept="image/*"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const reader = new FileReader();
                              reader.onload = (event) => {
                                setCustomBackground(event.target?.result as string);
                                setChatBackground('custom');
                              };
                              reader.readAsDataURL(file);
                            }
                          }}
                        />
                      </label>
                      {customBackground && (
                        <button
                          onClick={() => setChatBackground('custom')}
                          className={`relative h-12 rounded-xl overflow-hidden border-2 transition-all ${
                            chatBackground === 'custom' 
                            ? (isDarkMode ? 'border-[#c8ad7f]' : 'border-[#8d6e63]') 
                            : 'border-transparent'
                          }`}
                        >
                          <img src={customBackground} alt="Custom" className="w-full h-full object-cover opacity-50" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold">الخلفية المرفوعة</span>
                          </div>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  onClick={() => setIsBackgroundModalOpen(false)}
                  className={`w-full mt-8 py-4 rounded-2xl font-bold transition-all shadow-lg ${
                    isDarkMode 
                    ? 'bg-[#c8ad7f] text-[#1a1412] hover:bg-[#b89d6f]' 
                    : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55]'
                  }`}
                >
                  حفظ التغييرات
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Settings Modal */}
        <AnimatePresence>
          {isSettingsOpen && (
            <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsSettingsOpen(false)}
                className={`absolute inset-0 backdrop-blur-md transition-colors duration-500 ${isDarkMode ? 'bg-[#1a1412]/80' : 'bg-[#1a1412]/40'}`}
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-md border rounded-[3rem] p-8 shadow-2xl overflow-hidden transition-colors duration-500 ${
                  isDarkMode 
                  ? 'bg-[#1a1412] border-[#c8ad7f]/20 text-[#f9f7f2]' 
                  : 'bg-[#f9f7f2] border-[#8d6e63]/10 text-[#4e342e]'
                }`}
              >
                <div className="flex items-center gap-4 mb-8">
                  {settingsTab !== "main" && (
                    <button 
                      onClick={() => setSettingsTab("main")} 
                      className={`p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                    >
                      <ChevronLeft className="w-6 h-6" />
                    </button>
                  )}
                  <h3 className="text-2xl font-serif font-bold">
                    {settingsTab === "main" ? "الإعدادات" : 
                     settingsTab === "privacy" ? "الخصوصية" :
                     settingsTab === "language" ? "اللغة" : "الحساب"}
                  </h3>
                  <button 
                    onClick={() => setIsSettingsOpen(false)} 
                    className={`mr-auto p-2 rounded-full transition-colors ${isDarkMode ? 'hover:bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'hover:bg-[#8d6e63]/10 text-[#8d6e63]'}`}
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                <div className="space-y-2">
                  {settingsTab === "main" && (
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <SettingsItem icon={<Shield />} label="الخصوصية" onClick={() => setSettingsTab("privacy")} isDarkMode={isDarkMode} />
                        <SettingsItem icon={<Globe />} label="لغة التطبيق" onClick={() => setSettingsTab("language")} isDarkMode={isDarkMode} />
                        <SettingsItem icon={<User />} label="الحساب" onClick={() => setSettingsTab("account")} isDarkMode={isDarkMode} />
                      </div>

                      <div className={`p-4 border rounded-2xl space-y-4 ${isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'}`}>
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/5 text-[#8d6e63]'}`}>
                              {isDarkMode ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
                            </div>
                            <span className="font-bold text-sm">الوضع الليلي</span>
                          </div>
                          <button 
                            onClick={() => setIsDarkMode(!isDarkMode)}
                            className={`w-12 h-6 rounded-full relative transition-colors ${isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]/20'}`}
                          >
                            <motion.div 
                              animate={{ x: isDarkMode ? 24 : 4 }}
                              className={`absolute top-1 w-4 h-4 rounded-full shadow-sm ${isDarkMode ? 'bg-[#1a1412]' : 'bg-white'}`}
                            />
                          </button>
                        </div>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/5 text-[#8d6e63]'}`}>
                              <Sparkles className="w-5 h-5" />
                            </div>
                            <span className="font-bold text-sm">نمط الخلفية</span>
                          </div>
                          <div className="flex gap-2">
                            {(['default', 'aurora', 'mesh', 'minimal'] as const).map((style) => (
                              <button
                                key={style}
                                onClick={() => setBgStyle(style)}
                                className={`w-6 h-6 rounded-full border-2 transition-all ${
                                  bgStyle === style 
                                  ? (isDarkMode ? 'border-[#c8ad7f] scale-110' : 'border-[#8d6e63] scale-110') 
                                  : 'border-transparent opacity-40 hover:opacity-100'
                                } ${
                                  style === 'default' ? 'bg-gradient-to-br from-[#c8ad7f] to-[#8d6e63]' :
                                  style === 'aurora' ? 'bg-gradient-to-br from-emerald-400 to-blue-500' :
                                  style === 'mesh' ? 'bg-gradient-to-br from-purple-500 to-pink-500' :
                                  'bg-gray-400'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {settingsTab === "privacy" && (
                    <div className="space-y-4 py-4">
                      <button 
                        onClick={() => setPrivacySettings(prev => ({ ...prev, private: !prev.private }))}
                        className={`w-full text-right p-4 border rounded-2xl transition-colors ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                          : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-bold">حساب خاص</h4>
                          <div className={`w-10 h-5 rounded-full transition-colors relative ${privacySettings.private ? (isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]') : 'bg-gray-300'}`}>
                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${privacySettings.private ? 'left-1' : 'left-6'}`} />
                          </div>
                        </div>
                        <p className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>عند تفعيل هذا الخيار، سيتمكن المتابعون المعتمدون فقط من رؤية منشوراتك.</p>
                      </button>
                      <button 
                        onClick={() => setPrivacySettings(prev => ({ ...prev, hideActivity: !prev.hideActivity }))}
                        className={`w-full text-right p-4 border rounded-2xl transition-colors ${
                          isDarkMode 
                          ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
                          : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <h4 className="font-bold">إخفاء حالة النشاط</h4>
                          <div className={`w-10 h-5 rounded-full transition-colors relative ${privacySettings.hideActivity ? (isDarkMode ? 'bg-[#c8ad7f]' : 'bg-[#8d6e63]') : 'bg-gray-300'}`}>
                            <div className={`absolute top-1 w-3 h-3 bg-white rounded-full transition-all ${privacySettings.hideActivity ? 'left-1' : 'left-6'}`} />
                          </div>
                        </div>
                        <p className={`text-xs ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>لن يتمكن الآخرون من معرفة متى كنت نشطاً آخر مرة.</p>
                      </button>

                      {/* Blocked Users Section */}
                      <div className="pt-4 border-t border-gray-200/10">
                        <h4 className={`text-sm font-bold mb-3 flex items-center gap-2 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>
                          <UserX className="w-4 h-4" />
                          المستخدمون المحظورون
                        </h4>
                        {blockedUsers.length > 0 ? (
                          <div className="space-y-2">
                            {combinedUsers.filter(u => blockedUsers.includes(u.id)).map(user => (
                              <div key={user.id} className={`flex items-center justify-between p-3 rounded-xl ${isDarkMode ? 'bg-white/5' : 'bg-white/60'}`}>
                                <div className="flex items-center gap-3">
                                  <img src={user.avatar} alt={user.name} className="w-8 h-8 rounded-lg object-cover" />
                                  <div className="text-xs">
                                    <div className="font-bold">{user.name}</div>
                                    <div className="opacity-60">@{user.username}</div>
                                  </div>
                                </div>
                                <button 
                                  onClick={() => toggleBlock(user.id)}
                                  className={`px-3 py-1 rounded-lg text-[10px] font-bold transition-all ${
                                    isDarkMode ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-500 hover:bg-red-100'
                                  }`}
                                >
                                  إلغاء الحظر
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className={`text-xs text-center py-4 opacity-40 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#a1887f]'}`}>لا يوجد مستخدمون محظورون</p>
                        )}
                      </div>
                    </div>
                  )}

                  {settingsTab === "language" && (
                    <div className="space-y-2 py-4">
                      <button 
                        onClick={() => setAppLanguage('ar')}
                        className={`w-full p-4 rounded-2xl flex justify-between items-center transition-all ${
                          appLanguage === 'ar' 
                          ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] font-bold' : 'bg-[#8d6e63] text-white font-bold') 
                          : (isDarkMode ? 'bg-white/5 text-[#c8ad7f]/60 font-medium hover:bg-white/10' : 'bg-white/40 text-[#4e342e] font-medium hover:bg-white/60')
                        }`}
                      >
                        <span>العربية</span>
                        {appLanguage === 'ar' && <Sparkles className="w-4 h-4" />}
                      </button>
                      <button 
                        onClick={() => setAppLanguage('en')}
                        className={`w-full p-4 rounded-2xl flex justify-between items-center transition-all ${
                          appLanguage === 'en' 
                          ? (isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412] font-bold' : 'bg-[#8d6e63] text-white font-bold') 
                          : (isDarkMode ? 'bg-white/5 text-[#c8ad7f]/60 font-medium hover:bg-white/10' : 'bg-white/40 text-[#4e342e] font-medium hover:bg-white/60')
                        }`}
                      >
                        <span>English</span>
                        {appLanguage === 'en' && <Sparkles className="w-4 h-4" />}
                      </button>
                    </div>
                  )}

                  {settingsTab === "account" && (
                    <div className="space-y-2 py-4">
                      <SettingsItem icon={<Key />} label="تغيير الرمز" onClick={() => setSettingsTab("password")} isDarkMode={isDarkMode} />
                      <SettingsItem icon={<LinkIcon />} label="الحسابات المرتبطة" onClick={() => setSettingsTab("linked")} isDarkMode={isDarkMode} />
                      <SettingsItem 
                        icon={<LogOut />} 
                        label="تسجيل الخروج" 
                        color="text-red-500" 
                        onClick={() => {
                          setIsLoggedIn(false);
                          setIsSettingsOpen(false);
                        }} 
                        isDarkMode={isDarkMode}
                      />
                      <div className={`pt-4 border-t mt-4 ${isDarkMode ? 'border-[#c8ad7f]/10' : 'border-[#8d6e63]/10'}`}>
                        <button 
                          onClick={() => setIsDeletingAccount(true)}
                          className="w-full p-4 bg-red-500/10 text-red-600 rounded-2xl flex items-center gap-3 font-bold hover:bg-red-500/20 transition-colors"
                        >
                          <AlertTriangle className="w-5 h-5" />
                          <span>حذف الحساب نهائياً</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {settingsTab === "password" && (
                    <div className="space-y-6 py-4">
                      <div className="space-y-2">
                        <label className={`text-xs font-bold px-2 ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>الرمز الجديد</label>
                        <input 
                          type="password" 
                          placeholder="••••••" 
                          className={`w-full px-6 py-4 border rounded-2xl focus:outline-none focus:ring-2 transition-all ${
                            isDarkMode 
                            ? 'bg-white/5 border-[#c8ad7f]/10 focus:ring-[#c8ad7f]/20 text-white placeholder:text-white/20' 
                            : 'bg-white border border-[#8d6e63]/10 focus:ring-[#8d6e63]/20 text-[#4e342e]'
                          }`}
                        />
                      </div>
                      <button 
                        onClick={() => setSettingsTab("account")}
                        className={`w-full py-4 rounded-2xl font-bold transition-all shadow-lg active:scale-95 ${
                          isDarkMode 
                          ? 'bg-[#c8ad7f] text-[#1a1412] shadow-[#c8ad7f]/20 hover:bg-[#b89d6f]' 
                          : 'bg-[#8d6e63] text-white shadow-[#8d6e63]/20 hover:bg-[#7b5e55]'
                        }`}
                      >
                        حفظ الرمز الجديد
                      </button>
                    </div>
                  )}

                  {settingsTab === "linked" && (
                    <div className="space-y-3 py-4">
                      <div className={`p-4 border rounded-2xl flex justify-between items-center transition-colors ${
                        isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'
                      }`}>
                        <div className="flex items-center gap-3">
                          <Instagram className="w-5 h-5 text-pink-600" />
                          <span className="font-bold text-sm">Instagram</span>
                        </div>
                        <button className={`text-xs font-bold ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`}>ربط</button>
                      </div>
                      <div className={`p-4 border rounded-2xl flex justify-between items-center transition-colors ${
                        isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10' : 'bg-white/40 border-[#8d6e63]/10'
                      }`}>
                        <div className="flex items-center gap-3">
                          <Github className={`w-5 h-5 ${isDarkMode ? 'text-white' : 'text-black'}`} />
                          <span className="font-bold text-sm">GitHub</span>
                        </div>
                        <button className="text-xs font-bold text-red-500">إلغاء الربط</button>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Account Confirmation Modal */}
        <AnimatePresence>
          {isDeletingAccount && (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsDeletingAccount(false)}
                className={`absolute inset-0 backdrop-blur-md transition-colors duration-500 ${isDarkMode ? 'bg-[#1a1412]/80' : 'bg-[#1a1412]/40'}`}
              />
              <motion.div 
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`relative w-full max-w-md border rounded-[3rem] p-10 shadow-2xl text-center space-y-8 transition-colors duration-500 ${
                  isDarkMode 
                  ? 'bg-[#1a1412] border-[#c8ad7f]/20 text-[#f9f7f2]' 
                  : 'bg-[#f9f7f2] border-[#8d6e63]/10 text-[#4e342e]'
                }`}
              >
                <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto text-red-500">
                  <AlertTriangle className="w-10 h-10" />
                </div>
                <div className="space-y-3">
                  <h3 className="text-2xl font-serif font-bold">حذف الحساب نهائياً</h3>
                  <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>
                    هذا الإجراء سيؤدي إلى حذف جميع بياناتك ومنشوراتك بشكل دائم. 
                    لتأكيد الحذف، يرجى كتابة العبارة التالية باللغة الإنجليزية:
                  </p>
                  <div className="py-3 px-4 bg-red-500/5 border border-red-500/20 rounded-xl font-mono font-bold text-red-600 select-all">
                    DELETE ACCOUNT
                  </div>
                </div>

                <div className="space-y-4">
                  <input 
                    type="text"
                    placeholder="اكتب العبارة هنا..."
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    className={`w-full px-6 py-4 border rounded-2xl text-center focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all ${
                      isDarkMode 
                      ? 'bg-white/5 border-[#c8ad7f]/10 text-white placeholder:text-white/20' 
                      : 'bg-white border-[#8d6e63]/20 text-[#4e342e]'
                    }`}
                  />
                  <div className="flex flex-col gap-3">
                    <button 
                      disabled={deleteConfirmText !== "DELETE ACCOUNT"}
                      onClick={() => {
                        setIsLoggedIn(false);
                        setIsDeletingAccount(false);
                        setIsSettingsOpen(false);
                        setDeleteConfirmText("");
                      }}
                      className={`w-full py-5 rounded-2xl font-bold transition-all shadow-lg active:scale-95 ${
                        deleteConfirmText === "DELETE ACCOUNT" 
                        ? "bg-red-500 text-white shadow-red-500/20 hover:bg-red-600" 
                        : (isDarkMode ? "bg-white/10 text-white/20 cursor-not-allowed" : "bg-gray-200 text-gray-400 cursor-not-allowed")
                      }`}
                    >
                      تأكيد الحذف النهائي
                    </button>
                    <button 
                      onClick={() => {
                        setIsDeletingAccount(false);
                        setDeleteConfirmText("");
                      }}
                      className={`w-full py-4 font-bold transition-colors ${isDarkMode ? 'text-[#c8ad7f]/60 hover:text-[#c8ad7f]' : 'text-[#a1887f] hover:text-[#8d6e63]'}`}
                    >
                      تراجع عن القرار
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
          {/* Undo Deletion Snackbar */}
          <AnimatePresence>
            {undoSnackbar.visible && (
              <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 50 }}
                className="fixed bottom-32 left-1/2 -translate-x-1/2 z-[100] w-full max-w-sm px-4"
              >
                <div className={`p-4 rounded-2xl backdrop-blur-xl border shadow-2xl flex items-center justify-between gap-4 ${
                  isDarkMode ? 'bg-white/10 border-[#c8ad7f]/20' : 'bg-white/80 border-[#8d6e63]/20 shadow-lg shadow-[#8d6e63]/10'
                }`}>
                  <div className="flex items-center gap-3">
                    <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/10 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'}`}>
                      <Trash2 className="w-4 h-4" />
                    </div>
                    <span className="text-sm font-bold">تم حذف المنشور</span>
                  </div>
                  <button 
                    onClick={undoDelete}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                      isDarkMode ? 'bg-[#c8ad7f] text-[#1a1412]' : 'bg-[#8d6e63] text-white hover:bg-[#7b5e55]'
                    }`}
                  >
                    <Undo2 className="w-4 h-4" />
                    تراجع
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Share Modal */}
          <AnimatePresence>
            {isShareModalOpen && (
              <div className="fixed inset-0 z-[200] flex items-center justify-center p-6">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setIsShareModalOpen(false)}
                  className="absolute inset-0 bg-black/60 backdrop-blur-sm"
                />
                <motion.div 
                  initial={{ opacity: 0, scale: 0.9, y: 20 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: 20 }}
                  className={`w-full max-w-sm backdrop-blur-2xl border rounded-[3rem] p-10 shadow-2xl relative z-10 ${
                    isDarkMode ? 'bg-[#1a1412]/90 border-[#c8ad7f]/10' : 'bg-white/90 border-[#8d6e63]/10'
                  }`}
                >
                  <div className="space-y-8">
                    <div className="text-center space-y-2">
                      <div className={`w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-4 ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/10'}`}>
                        <Share2 className={`w-8 h-8 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                      </div>
                      <h3 className="text-2xl font-serif font-bold">مشاركة المنشور</h3>
                      <p className={`text-sm ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>اختر كيف تريد مشاركة هذا المحتوى</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <button 
                        onClick={() => {
                          addNotification('community', 'تم النسخ', 'تم نسخ رابط المنشور بنجاح', profile.avatar);
                          setIsShareModalOpen(false);
                        }}
                        className={`p-6 rounded-3xl border flex flex-col items-center gap-3 transition-all hover:scale-105 ${
                          isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' : 'bg-white border-[#8d6e63]/10 hover:bg-white/60'
                        }`}
                      >
                        <LinkIcon className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        <span className="text-xs font-bold">نسخ الرابط</span>
                      </button>
                      <button 
                        onClick={() => {
                          addNotification('community', 'تمت المشاركة', 'تمت مشاركة المنشور في DKLAS', profile.avatar);
                          setIsShareModalOpen(false);
                        }}
                        className={`p-6 rounded-3xl border flex flex-col items-center gap-3 transition-all hover:scale-105 ${
                          isDarkMode ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' : 'bg-white border-[#8d6e63]/10 hover:bg-white/60'
                        }`}
                      >
                        <Users className={`w-6 h-6 ${isDarkMode ? 'text-[#c8ad7f]' : 'text-[#8d6e63]'}`} />
                        <span className="text-xs font-bold">داخل المنصة</span>
                      </button>
                    </div>

                    <button 
                      onClick={() => setIsShareModalOpen(false)}
                      className={`w-full py-4 font-bold transition-colors ${isDarkMode ? 'text-[#c8ad7f]/60 hover:text-[#c8ad7f]' : 'text-[#a1887f] hover:text-[#8d6e63]'}`}
                    >
                      إلغاء
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </AnimatePresence>
      </div>
    );
  }

  return (
    <div className={`min-h-screen transition-colors duration-500 flex items-center justify-center p-4 font-sans selection:bg-[#c8ad7f]/30 ${isDarkMode ? 'bg-[#1a1412] text-[#f9f7f2]' : 'bg-[#f9f7f2] text-[#4e342e]'}`}>
      {/* Soft Background Elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        {bgStyle === 'default' && (
          <>
            <div className={`absolute top-[-10%] left-[-10%] w-[60%] h-[60%] blur-[120px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-[#c8ad7f]/5' : 'bg-[#c8ad7f]/10'}`} />
            <div className={`absolute bottom-[-10%] right-[-10%] w-[60%] h-[60%] blur-[120px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-[#8d6e63]/5' : 'bg-[#e6beae]/10'}`} />
          </>
        )}
        {bgStyle === 'aurora' && (
          <>
            <div className={`absolute top-[-20%] right-[-10%] w-[70%] h-[70%] blur-[150px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-emerald-500/10' : 'bg-emerald-500/20'}`} />
            <div className={`absolute bottom-[-10%] left-[-10%] w-[70%] h-[70%] blur-[150px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-blue-500/10' : 'bg-blue-500/20'}`} />
          </>
        )}
        {bgStyle === 'mesh' && (
          <>
            <div className={`absolute top-[10%] left-[10%] w-[50%] h-[50%] blur-[130px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-purple-500/10' : 'bg-purple-500/15'}`} />
            <div className={`absolute bottom-[10%] right-[10%] w-[50%] h-[50%] blur-[130px] rounded-full transition-colors duration-700 ${isDarkMode ? 'bg-pink-500/10' : 'bg-pink-500/15'}`} />
          </>
        )}
        {bgStyle === 'minimal' && (
          <div className={`absolute inset-0 transition-colors duration-700 ${isDarkMode ? 'bg-black/20' : 'bg-white/20'}`} />
        )}
        <div className={`absolute inset-0 opacity-20 mix-blend-multiply transition-opacity ${isDarkMode ? 'opacity-5' : 'opacity-20'} bg-[url('https://www.transparenttextures.com/patterns/paper-fibers.png')]`} />
      </div>

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className={`w-full max-w-md backdrop-blur-2xl border rounded-[3rem] p-10 shadow-2xl relative z-10 transition-colors duration-500 ${
          isDarkMode 
          ? 'bg-white/5 border-[#c8ad7f]/10 shadow-black/40' 
          : 'bg-white/40 border-[#8d6e63]/10 shadow-[0_20px_50px_rgba(141,110,99,0.08)]'
        }`}
      >
        <AnimatePresence mode="wait">
          {step === "choice" && (
            <motion.div
              key="choice"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.05 }}
              className="space-y-10 w-full max-w-md"
            >
              <div className="text-center space-y-4">
                <div className="flex justify-center">
                  <motion.div 
                    whileHover={{ rotate: 10, scale: 1.1 }}
                    className="p-5 bg-[#8d6e63]/10 rounded-[2.5rem] border border-[#8d6e63]/20 shadow-xl shadow-[#8d6e63]/5"
                  >
                    <Coffee className="w-10 h-10 text-[#8d6e63]" />
                  </motion.div>
                </div>
                <div className="space-y-2">
                  <h1 className="text-5xl font-serif font-bold tracking-tight text-[#4e342e]">DKLAS</h1>
                  <p className="text-[#a1887f] font-medium italic text-lg">مساحتك الهادئة للتواصل</p>
                </div>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {authError}
                </div>
              )}

              <div className="space-y-4">
                <button 
                  onClick={() => { setAuthError(null); setStep("login"); }}
                  className="w-full flex items-center justify-between px-8 py-6 bg-white/80 border border-[#8d6e63]/10 rounded-3xl font-bold hover:bg-white transition-all group backdrop-blur-xl shadow-md hover:shadow-lg active:scale-[0.99]"
                >
                  <div className="flex items-center gap-5">
                    <div className="p-3 bg-[#8d6e63]/10 rounded-2xl group-hover:bg-[#8d6e63]/20 transition-colors">
                      <LogIn className="w-6 h-6 text-[#8d6e63]" />
                    </div>
                    <span className="text-xl">تسجيل الدخول</span>
                  </div>
                  <ArrowRight className="w-6 h-6 text-[#a1887f] group-hover:translate-x-1 transition-transform" />
                </button>

                <button 
                  onClick={() => { setAuthError(null); setStep("signup"); }}
                  className="w-full flex items-center justify-between px-8 py-6 bg-[#8d6e63] text-white rounded-3xl font-bold hover:bg-[#7b5e55] transition-all group shadow-xl shadow-[#8d6e63]/20 active:scale-[0.99]"
                >
                  <div className="flex items-center gap-5">
                    <div className="p-3 bg-white/10 rounded-2xl group-hover:bg-white/20 transition-colors">
                      <UserPlus className="w-6 h-6 text-white" />
                    </div>
                    <span className="text-xl">إنشاء حساب جديد</span>
                  </div>
                  <ArrowRight className="w-6 h-6 text-white/80 group-hover:translate-x-1 transition-transform" />
                </button>

                <div className="relative py-4">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-[#8d6e63]/10"></div>
                  </div>
                  <div className="relative flex justify-center text-sm">
                    <span className="px-4 bg-[#f9f7f2] text-[#a1887f] font-medium">أو عبر</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <button 
                    onClick={handleGoogleSignIn}
                    className="flex items-center justify-center gap-3 px-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl font-bold hover:bg-white transition-all group backdrop-blur-xl shadow-md hover:shadow-lg active:scale-[0.99]"
                  >
                    <Chrome className="w-6 h-6 text-[#8d6e63]" />
                    <span className="text-lg">Google</span>
                  </button>
                  <button 
                    onClick={handleGithubSignIn}
                    className="flex items-center justify-center gap-3 px-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl font-bold hover:bg-white transition-all group backdrop-blur-xl shadow-md hover:shadow-lg active:scale-[0.99]"
                  >
                    <Github className="w-6 h-6 text-[#8d6e63]" />
                    <span className="text-lg">GitHub</span>
                  </button>
                </div>
              </div>

              <div className="flex justify-center gap-8 opacity-40 text-[#8d6e63]">
                <MessageSquare className="w-6 h-6" />
                <Video className="w-6 h-6" />
                <Instagram className="w-6 h-6" />
                <Hash className="w-6 h-6" />
              </div>
            </motion.div>
          )}

          {step === "login" && (
            <motion.div
              key="login"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8 w-full max-w-md"
            >
              <button 
                onClick={() => { setAuthError(null); setStep("choice"); }}
                className="p-3 hover:bg-white/80 rounded-2xl transition-all border border-transparent hover:border-[#8d6e63]/10 shadow-sm"
              >
                <ChevronLeft className="w-6 h-6 text-[#a1887f]" />
              </button>
              
              <div className="space-y-2">
                <h2 className="text-4xl font-serif font-bold text-[#4e342e]">مرحباً بعودتك</h2>
                <p className="text-[#a1887f] text-lg">أدخل بياناتك للمتابعة</p>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {authError}
                </div>
              )}

              <div onKeyDown={(e) => { if (e.key === 'Enter') handleFirebaseLogin(e as any); }} className="space-y-6">
                <div className="space-y-4">
                  <div className="relative group">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type="email"
                      required
                      placeholder="البريد الإلكتروني"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-14 pr-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="رمز الدخول"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-14 pr-14 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-[#a1887f] hover:text-[#8d6e63] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end">
                  <button 
                    type="button"
                    onClick={() => setStep("forgot-password")}
                    className="text-sm text-[#a1887f] hover:text-[#8d6e63] transition-colors font-bold"
                  >
                    نسيت رمز الدخول؟
                  </button>
                </div>

                <button 
                  type="button"
                  onClick={handleFirebaseLogin}
                  disabled={authLoading}
                  className="w-full py-5 bg-[#8d6e63] text-white rounded-3xl font-bold hover:bg-[#7b5e55] transition-all shadow-xl shadow-[#8d6e63]/20 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-xl"
                >
                  {authLoading ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "دخول"
                  )}
                </button>

                <p className="text-center text-[#a1887f] font-medium">
                  ليس لديك حساب؟{" "}
                  <button 
                    type="button"
                    onClick={() => setStep("signup")}
                    className="text-[#8d6e63] font-bold hover:underline"
                  >
                    أنشئ حساباً الآن
                  </button>
                </p>
              </div>
            </motion.div>
          )}

          {step === "signup" && (
            <motion.div
              key="signup"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8 w-full max-w-md"
            >
              <button 
                onClick={() => { setAuthError(null); setStep("choice"); }}
                className="p-3 hover:bg-white/80 rounded-2xl transition-all border border-transparent hover:border-[#8d6e63]/10 shadow-sm"
              >
                <ChevronLeft className="w-6 h-6 text-[#a1887f]" />
              </button>
              
              <div className="space-y-2">
                <h2 className="text-4xl font-serif font-bold text-[#4e342e]">انضم إلينا</h2>
                <p className="text-[#a1887f] text-lg">ابدأ رحلتك في DKLAS اليوم</p>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {authError}
                </div>
              )}

              <div onKeyDown={(e) => { if (e.key === 'Enter') handleFirebaseSignUp(e as any); }} className="space-y-6">
                <div className="space-y-4">
                  <div className="relative group">
                    <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type="email"
                      required
                      placeholder="البريد الإلكتروني"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-14 pr-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="رمز الدخول"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full pl-14 pr-14 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                    <button 
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-5 top-1/2 -translate-y-1/2 text-[#a1887f] hover:text-[#8d6e63] transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type={showPassword ? "text" : "password"}
                      required
                      placeholder="تأكيد رمز الدخول"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full pl-14 pr-14 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                  </div>
                  <p className="text-xs text-[#a1887f] px-2">يجب أن يكون رمز الدخول 6 أحرف على الأقل</p>
                </div>

                <button 
                  type="button"
                  onClick={handleFirebaseSignUp}
                  disabled={authLoading}
                  className="w-full py-5 bg-[#8d6e63] text-white rounded-3xl font-bold hover:bg-[#7b5e55] transition-all shadow-xl shadow-[#8d6e63]/20 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-xl"
                >
                  {authLoading ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "إنشاء الحساب"
                  )}
                </button>

                <p className="text-center text-[#a1887f] font-medium">
                  لديك حساب بالفعل؟{" "}
                  <button 
                    type="button"
                    onClick={() => setStep("login")}
                    className="text-[#8d6e63] font-bold hover:underline"
                  >
                    سجل دخولك
                  </button>
                </p>
              </div>
            </motion.div>
          )}

          {step === "profile-setup" && (
            <motion.div
              key="profile-setup"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-8 w-full max-w-md"
            >
              <div className="space-y-2 text-center">
                <h2 className="text-4xl font-serif font-bold text-[#4e342e]">أكمل ملفك</h2>
                <p className="text-[#a1887f] text-lg">كيف تود أن يراك الآخرون؟</p>
              </div>

              {authError && (
                <div className="p-4 bg-red-50 border border-red-100 text-red-600 rounded-2xl text-sm font-medium flex items-center gap-3">
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {authError}
                </div>
              )}

              <div onKeyDown={(e) => { if (e.key === 'Enter') handleProfileSetup(e as any); }} className="space-y-6">
                <div className="flex justify-center">
                  <div className="relative group">
                    <div className="w-32 h-32 rounded-[2.5rem] overflow-hidden border-4 border-white shadow-xl">
                      <img 
                        src={profile.avatar || `https://picsum.photos/seed/${auth.currentUser?.uid}/200`} 
                        alt="Avatar" 
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <label 
                      className="absolute bottom-0 right-0 p-3 bg-[#8d6e63] text-white rounded-2xl shadow-lg hover:bg-[#7b5e55] transition-all cursor-pointer"
                    >
                      <Camera className="w-5 h-5" />
                      <input 
                        type="file" 
                        accept="image/*" 
                        className="hidden" 
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            const reader = new FileReader();
                            reader.onloadend = () => {
                              setProfile({ ...profile, avatar: reader.result as string });
                            };
                            reader.readAsDataURL(file);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="relative group">
                    <User className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type="text"
                      required
                      placeholder="الاسم الكامل"
                      value={profile.name}
                      onChange={(e) => setProfile({...profile, name: e.target.value})}
                      className="w-full pl-14 pr-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                  </div>
                  <div className="relative group">
                    <Hash className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                    <input 
                      type="text"
                      required
                      placeholder="اسم المستخدم"
                      value={profile.username}
                      onChange={(e) => setProfile({...profile, username: e.target.value})}
                      className="w-full pl-14 pr-6 py-5 bg-white/80 border border-[#8d6e63]/10 rounded-3xl focus:outline-none focus:ring-4 focus:ring-[#8d6e63]/5 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40 text-lg"
                    />
                  </div>
                </div>

                <button 
                  type="button"
                  onClick={handleProfileSetup}
                  disabled={authLoading || !profile.name || !profile.username}
                  className="w-full py-5 bg-[#8d6e63] text-white rounded-3xl font-bold hover:bg-[#7b5e55] transition-all shadow-xl shadow-[#8d6e63]/20 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-3 text-xl"
                >
                  {authLoading ? (
                    <div className="w-6 h-6 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    "إتمام الملف والدخول"
                  )}
                </button>
              </div>
            </motion.div>
          )}

          {step === "forgot-password" && (
            <motion.div
              key="forgot-password"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              <button 
                onClick={() => setStep("login")}
                className="p-3 hover:bg-white/60 rounded-2xl transition-colors border border-transparent hover:border-[#8d6e63]/10"
              >
                <ChevronLeft className="w-6 h-6 text-[#a1887f]" />
              </button>
              
              <div className="space-y-2">
                <h2 className="text-3xl font-serif font-bold text-[#4e342e]">نسيت الرمز؟</h2>
                <p className="text-[#a1887f]">أدخل بريدك الإلكتروني لاستعادة الوصول</p>
              </div>

              <div onKeyDown={(e) => { if (e.key === 'Enter') handleForgotPasswordSubmit(e as any); }} className="space-y-6">
                <div className="relative group">
                  <Mail className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#a1887f] group-focus-within:text-[#8d6e63] transition-colors" />
                  <input 
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full pl-14 pr-6 py-5 bg-white/60 border border-[#8d6e63]/10 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#8d6e63]/20 focus:border-[#8d6e63]/30 transition-all placeholder:text-[#a1887f]/40"
                  />
                </div>
                <button 
                  type="button"
                  onClick={handleForgotPasswordSubmit}
                  className="w-full py-5 bg-[#8d6e63] text-white rounded-2xl font-bold hover:bg-[#7b5e55] transition-all shadow-lg shadow-[#8d6e63]/20 active:scale-[0.98]"
                >
                  إرسال رابط الاستعادة
                </button>
              </div>
            </motion.div>
          )}

          {/* Removed OTP and Reset Password steps as they are handled by Firebase or no longer needed */}
        </AnimatePresence>
      </motion.div>

      {/* Footer Quote */}
      <p className="fixed bottom-8 text-[#8d6e63]/40 text-sm font-serif italic">
        "التواصل الحقيقي يبدأ بهدوء"
      </p>
    </div>
  );
}

function FeatureCard({ icon, title, desc, color, isDarkMode }: { icon: React.ReactNode, title: string, desc: string, color: string, isDarkMode?: boolean }) {
  return (
    <div className={`backdrop-blur-md border p-6 rounded-[2rem] space-y-3 hover:shadow-md transition-all ${
      isDarkMode 
      ? 'bg-white/5 border-[#c8ad7f]/10 shadow-black/20' 
      : 'bg-white/60 border-[#8d6e63]/10 shadow-[#8d6e63]/5'
    }`}>
      <div className={`p-3 rounded-2xl w-fit ${color}`}>
        {icon}
      </div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className={`text-sm leading-relaxed ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{desc}</p>
    </div>
  );
}

function StatItem({ label, value, isDarkMode, icon }: { label: string, value: string, isDarkMode?: boolean, icon?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1">
      {icon && <div className={`p-2 rounded-full mb-1 ${isDarkMode ? 'bg-white/5 text-[#c8ad7f]' : 'bg-[#8d6e63]/10 text-[#8d6e63]'}`}>{icon}</div>}
      <div className={`text-xl font-bold transition-colors ${isDarkMode ? 'text-[#f9f7f2]' : 'text-[#4e342e]'}`}>{value}</div>
      <div className={`text-xs font-medium transition-colors ${isDarkMode ? 'text-[#c8ad7f]/60' : 'text-[#a1887f]'}`}>{label}</div>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, isDarkMode, themeColor }: { active: boolean, onClick: () => void, icon: React.ReactElement<any>, label: string, isDarkMode?: boolean, themeColor?: string }) {
  return (
    <button 
      onClick={onClick}
      className={`flex flex-col items-center gap-1 px-4 py-2 rounded-2xl transition-all ${
        active 
          ? 'text-white scale-105 shadow-lg' 
          : (isDarkMode ? 'text-[#c8ad7f]/40 hover:bg-[#c8ad7f]/5' : 'text-[#a1887f] hover:bg-[#8d6e63]/5')
      }`}
      style={active ? { backgroundColor: themeColor || '#8d6e63', boxShadow: `0 10px 15px -3px ${(themeColor || '#8d6e63')}33` } : {}}
    >
      {React.cloneElement(icon, { className: "w-5 h-5" })}
      <span className="text-[10px] font-bold">{label}</span>
    </button>
  );
}

function PublishOption({ icon, label, color, onClick }: { icon: React.ReactNode, label: string, color: string, onClick?: () => void }) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center gap-3 group"
    >
      <div className={`w-16 h-16 ${color} rounded-3xl flex items-center justify-center group-hover:scale-110 transition-transform shadow-sm`}>
        {React.cloneElement(icon as React.ReactElement<any>, { className: "w-8 h-8" })}
      </div>
      <span className="text-sm font-bold">{label}</span>
    </button>
  );
}

function SettingsItem({ icon, label, onClick, color, isDarkMode }: { icon: React.ReactNode, label: string, onClick: () => void, color?: string, isDarkMode?: boolean }) {
  const defaultColor = isDarkMode ? 'text-[#f9f7f2]' : 'text-[#4e342e]';
  const activeColor = color || defaultColor;
  
  return (
    <button 
      onClick={onClick}
      className={`w-full p-5 backdrop-blur-md border rounded-2xl flex items-center gap-4 transition-all group ${
        isDarkMode 
        ? 'bg-white/5 border-[#c8ad7f]/10 hover:bg-white/10' 
        : 'bg-white/40 border-[#8d6e63]/10 hover:bg-white/60'
      }`}
    >
      <div className={`p-2 rounded-xl ${isDarkMode ? 'bg-[#c8ad7f]/10' : 'bg-[#8d6e63]/5'} ${activeColor}`}>
        {React.cloneElement(icon as React.ReactElement<any>, { className: "w-5 h-5" })}
      </div>
      <span className={`flex-1 text-right font-bold text-sm ${activeColor}`}>{label}</span>
      <ChevronLeft className={`w-5 h-5 transition-transform group-hover:-translate-x-1 ${isDarkMode ? 'text-[#c8ad7f]/40' : 'text-[#a1887f]'}`} />
    </button>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MainApp />
    </ErrorBoundary>
  );
}
