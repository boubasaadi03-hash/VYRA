// VYRA
import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  StatusBar,
  ScrollView,
  Dimensions,
  TextInput,
  ActivityIndicator,
  Share,
  Modal,
  KeyboardAvoidingView,
  Alert,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useVideoPlayer, VideoView, createVideoPlayer } from 'expo-video';
import { Vibration } from 'react-native';
import * as Notifications from 'expo-notifications';
import { Animated, Pressable, Switch, Linking, AppState, RefreshControl } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as LiveKitAll from '@livekit/react-native';
import {
  registerGlobals,
  LiveKitRoom,
  useTracks,
  VideoTrack,
  isTrackReference,
  AudioSession,
} from '@livekit/react-native';
import { Track } from 'livekit-client';
import { requireOptionalNativeModule } from 'expo';

registerGlobals();
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';

const SUPABASE_URL = 'https://izaovotpdkfabizdzpew.supabase.co';
const SUPABASE_KEY = 'sb_publishable_pZGo3ceCADgIYO_NF85Ujw_exlkdErd';
const LIVEKIT_URL = 'wss://vyra-4d6a4baa.livekit.cloud';

const { width, height } = Dimensions.get('window');

let currentToken = null;

const api = (path, options = {}) =>
  fetch(SUPABASE_URL + '/rest/v1/' + path, {
    ...options,
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...(currentToken ? { Authorization: 'Bearer ' + currentToken } : {}),
      ...(options.headers || {}),
    },
  });

const authFetch = async (path, body, token) => {
  const res = await fetch(SUPABASE_URL + '/auth/v1' + path, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_KEY,
      'Content-Type': 'application/json',
      ...(token ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
};

const toSession = (d) => ({
  access_token: d.access_token,
  refresh_token: d.refresh_token,
  expires_at: Math.floor(Date.now() / 1000) + (d.expires_in || 3600),
  user: d.user,
});

const formatCount = (n) => {
  if (n >= 1000000) return (n / 1000000).toFixed(1).replace('.0', '') + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1).replace('.0', '') + 'K';
  return String(n);
};

const STRINGS = {
  en: {
    tabForYou: 'For You',
    tabFollowing: 'Following',
    tabTrending: 'Discover',
    points: 'Points',
    level: 'Level',
    btnFollow: 'Follow',
    btnFollowing: 'Following',
    share: 'Share',
    shareLink: 'Watch this video on VYRA: ',
    shareGeneric: 'Join me on VYRA - Your world. Your moments.',
    commentsTitle: 'Comments',
    noComments: 'No comments yet. Be the first!',
    addComment: 'Add a comment...',
    send: 'Send',
    navHome: 'Home',
    navFriends: 'Friends',
    navFollow: 'Follow',
    navLive: 'LIVE',
    navChat: 'Chat',
    navProfile: 'Profile',
    posts: 'Posts',
    followers: 'Followers',
    followingCount: 'Following',
    myVideos: 'My Videos',
    videosInFeed: 'Your videos are in the Home feed.',
    videosWillAppear: 'Your videos will appear here.',
    language: 'Language',
    publishVideo: '＋ Post a video',
    discoverTitle: 'Discover creators',
    explore: 'Follow creators to see their videos',
    friendsTitle: 'Friends',
    friendsEmpty: 'Follow creators to find them here.',
    messagesTitle: 'Chat ✉️',
    yourConvos: 'Your conversations',
    noMessages: 'No messages yet.',
    startConnecting: 'Start connecting with people on VYRA.',
    liveTitle: 'LIVE',
    liveSoon: 'Live streaming is coming soon.',
    liveInfo: 'Go live and talk with people around the world, with real-time subtitles.',
    createTitle: 'Post on VYRA',
    chooseVideo: 'Choose a video',
    changeVideo: 'Change video',
    videoSelected: 'Video selected ✓',
    captionPlaceholder: 'Write a caption...',
    upload: 'Upload',
    uploadFailed: 'Upload failed:',
    noVideos: 'No videos yet',
    followHint: 'Follow creators in For You to see their videos here.',
    tagline: 'Your world. Your moments.',
    login: 'Log in',
    register: 'Sign up',
    email: 'Email',
    password: 'Password',
    username: 'Username',
    noAccount: "Don't have an account? Sign up",
    haveAccount: 'Already have an account? Log in',
    adultConfirm: 'I confirm that I am 18 or older',
    orWith: 'or continue with',
    withGoogle: 'Continue with Google',
    withFacebook: 'Continue with Facebook',
    logout: 'Log out',
    errUsername: 'Username: 3-20 characters, lowercase letters, numbers and _ only.',
    errEmail: 'Enter a valid email.',
    errPassword: 'Password must be at least 8 characters.',
    errAdult: 'You must be 18 or older to join.',
    errLogin: 'Wrong email or password.',
    usernameTaken: 'This username is already taken.',
    confirmEmail: 'Check your email to confirm your account, then log in.',
    errGeneric: 'Something went wrong. Try again.',
    roomNamePh: 'Room name',
    roomCodePh: 'Private code (6+ characters)',
    joinCodePh: 'Enter a room code',
    joinBtn: 'Join',
    noRooms: 'No rooms yet. Create the first one!',
    codeShort: 'The code must be at least 6 characters.',
    wrongCode: 'Wrong code.',
    micLabel: 'Mic',
    camLabel: 'Camera',
    roomMsgPh: 'Message the room...',
    goLive: 'Go live',
    liveTitlePlaceholder: 'Live title (optional)',
    liveNow: 'Live now',
    noLives: 'No one is live right now.',
    endLive: 'End',
    livePerm: 'Camera and microphone permission is required.',
    liveEnded: 'This live has ended.',
    liveMsgPlaceholder: 'Say something...',
    navDiscover: 'Discover',
    navCreate: 'Create',
    navRanking: 'Ranking',
    roomsTitle: 'Chat rooms',
    roomsSub: 'Join rooms from around the world',
    roomGeneral: 'General rooms',
    roomVoice: 'Voice rooms',
    roomVideo: 'Video rooms',
    roomPrivate: 'Private rooms',
    createRoom: 'Create a room',
    rewardsTitle: 'Rewards',
    rewardsSub: 'Earn points and gifts',
    myPoints: 'My points',
    seeMore: 'See more',
    adsTitle: 'Ads',
    adsSub: 'Discover our partners',
    adsBanner: 'Advertise with us!',
    adsSoon: 'The ads platform is coming soon.',
    soon: 'Coming soon',
    soonText: 'This feature is not available yet.',
    pointsRule: '1 point per like received, 2 per comment, 5 per video posted.',
    giftsSoon: 'Gifts and badges are coming soon.',
    rankingTitle: 'Ranking',
    rankingSub: 'Top creators',
    noRanking: 'No ranking yet.',
    messagePlaceholder: 'Write a message...',
    messageBtn: 'Message',
    noChats: 'No conversations yet. Open a profile and tap Message.',
    chatWithFollowed: 'People you follow',
    reportMessage: 'Report this message',
    reportTitle: 'Report',
    reasonSpam: 'Spam or scam',
    reasonHarass: 'Harassment or bullying',
    reasonSexual: 'Nudity or sexual content',
    reasonViolence: 'Violence or dangerous acts',
    reasonHate: 'Hate speech',
    reasonMinor: 'Involves a minor / child safety',
    reasonOther: 'Something else',
    reportDetails: 'Add details (optional)',
    reportSent: 'Thank you. Our team will review your report.',
    reportVideo: 'Report video',
    reportUser: 'Report user',
    block: 'Block',
    unblock: 'Unblock',
    blockUser: 'Block user',
    blockConfirm: "You won't see their videos or comments anymore.",
    blockedList: 'Blocked users',
    noBlocked: 'No blocked users.',
    cancel: 'Cancel',
    bannedTitle: 'Account disabled',
    bannedText: 'Your account was disabled because it broke the community rules.',
    demo1: 'Welcome to VYRA! 🌍',
    demo2: 'Discover the world with VYRA ✈️',
    demo3: 'Share your best moments ❤️',
    originalSound: 'Original sound',
    travelVibes: 'Travel vibes',
    dailyMoments: 'Daily moments',
  },
  ar: {
    tabForYou: 'لك',
    tabFollowing: 'المتابَعون',
    tabTrending: 'اكتشف',
    points: 'نقاط',
    level: 'المستوى',
    btnFollow: 'متابعة',
    btnFollowing: 'تتابعه',
    share: 'مشاركة',
    shareLink: 'شاهد هذا الفيديو على VYRA: ',
    shareGeneric: 'انضم إليّ على VYRA - عالمك. لحظاتك.',
    commentsTitle: 'التعليقات',
    noComments: 'لا توجد تعليقات بعد. كن أول من يعلّق!',
    addComment: 'أضف تعليقاً...',
    send: 'إرسال',
    navHome: 'الرئيسية',
    navFriends: 'الأصدقاء',
    navFollow: 'متابعة',
    navLive: 'مباشر',
    navChat: 'الدردشة',
    navProfile: 'حسابي',
    posts: 'منشورات',
    followers: 'متابعون',
    followingCount: 'يتابع',
    myVideos: 'فيديوهاتي',
    videosInFeed: 'فيديوهاتك في الصفحة الرئيسية.',
    videosWillAppear: 'ستظهر فيديوهاتك هنا.',
    language: 'اللغة',
    publishVideo: '＋ انشر فيديو',
    discoverTitle: 'اكتشف المبدعين',
    explore: 'تابع المبدعين لتشاهد فيديوهاتهم',
    friendsTitle: 'الأصدقاء',
    friendsEmpty: 'تابع مبدعين لتجدهم هنا.',
    messagesTitle: 'الدردشة ✉️',
    yourConvos: 'محادثاتك',
    noMessages: 'لا توجد رسائل بعد.',
    startConnecting: 'ابدأ بالتواصل مع الناس على VYRA.',
    liveTitle: 'مباشر',
    liveSoon: 'البث المباشر قادم قريباً.',
    liveInfo: 'ابدأ بثاً مباشراً وتحدث مع الناس حول العالم، مع ترجمة فورية مكتوبة.',
    createTitle: 'انشر على VYRA',
    chooseVideo: 'اختر فيديو',
    changeVideo: 'غيّر الفيديو',
    videoSelected: 'تم اختيار الفيديو ✓',
    captionPlaceholder: 'اكتب وصفاً...',
    upload: 'نشر',
    uploadFailed: 'فشل الرفع:',
    noVideos: 'لا توجد فيديوهات بعد',
    followHint: 'تابع مبدعين في «لك» لتظهر فيديوهاتهم هنا.',
    tagline: 'عالمك. لحظاتك.',
    login: 'تسجيل الدخول',
    register: 'إنشاء حساب',
    email: 'البريد الإلكتروني',
    password: 'كلمة السر',
    username: 'اسم المستخدم',
    noAccount: 'ليس لديك حساب؟ أنشئ حساباً',
    haveAccount: 'لديك حساب؟ سجّل الدخول',
    adultConfirm: 'أؤكد أن عمري 18 سنة أو أكثر',
    orWith: 'أو تابع باستخدام',
    withGoogle: 'المتابعة عبر Google',
    withFacebook: 'المتابعة عبر Facebook',
    logout: 'تسجيل الخروج',
    errUsername: 'اسم المستخدم من 3 إلى 20 حرفاً: أحرف إنجليزية صغيرة وأرقام و _ فقط.',
    errEmail: 'أدخل بريداً إلكترونياً صحيحاً.',
    errPassword: 'كلمة السر 8 أحرف على الأقل.',
    errAdult: 'يجب أن يكون عمرك 18 سنة أو أكثر للانضمام.',
    errLogin: 'البريد أو كلمة السر غير صحيحة.',
    usernameTaken: 'اسم المستخدم مستخدم من قبل.',
    confirmEmail: 'افتح بريدك لتأكيد الحساب ثم سجّل الدخول.',
    errGeneric: 'حدث خطأ. حاول مرة أخرى.',
    roomNamePh: 'اسم الغرفة',
    roomCodePh: 'رمز الدخول (6 أحرف فأكثر)',
    joinCodePh: 'أدخل رمز غرفة',
    joinBtn: 'انضمام',
    noRooms: 'لا توجد غرف بعد. أنشئ أول غرفة!',
    codeShort: 'الرمز 6 أحرف على الأقل.',
    wrongCode: 'الرمز غير صحيح.',
    micLabel: 'الميكروفون',
    camLabel: 'الكاميرا',
    roomMsgPh: 'اكتب في الغرفة...',
    goLive: 'ابدأ بثاً مباشراً',
    liveTitlePlaceholder: 'عنوان البث (اختياري)',
    liveNow: 'مباشر الآن',
    noLives: 'لا يوجد بث مباشر الآن.',
    endLive: 'إنهاء',
    livePerm: 'نحتاج إذن الكاميرا والميكروفون.',
    liveEnded: 'انتهى هذا البث.',
    liveMsgPlaceholder: 'اكتب شيئاً...',
    navDiscover: 'اكتشف',
    navCreate: 'إنشاء',
    navRanking: 'الترتيب',
    roomsTitle: 'غرف الدردشة',
    roomsSub: 'انضم إلى غرف من حول العالم',
    roomGeneral: 'غرف عامة',
    roomVoice: 'غرف صوتية',
    roomVideo: 'غرف فيديو',
    roomPrivate: 'غرف خاصة',
    createRoom: 'أنشئ غرفة',
    rewardsTitle: 'المكافآت',
    rewardsSub: 'اكسب نقاطاً وهدايا',
    myPoints: 'نقاطي',
    seeMore: 'المزيد',
    adsTitle: 'الإعلانات',
    adsSub: 'تعرّف على شركائنا',
    adsBanner: 'أعلن معنا!',
    adsSoon: 'منصة الإعلانات قادمة قريباً.',
    soon: 'قريباً',
    soonText: 'هذه الميزة غير متاحة بعد.',
    pointsRule: 'نقطة لكل إعجاب، ونقطتان لكل تعليق، و5 نقاط لكل فيديو تنشره.',
    giftsSoon: 'الهدايا والأوسمة قادمة قريباً.',
    rankingTitle: 'الترتيب',
    rankingSub: 'أفضل المبدعين',
    noRanking: 'لا ترتيب بعد.',
    messagePlaceholder: 'اكتب رسالة...',
    messageBtn: 'مراسلة',
    noChats: 'لا توجد محادثات بعد. افتح ملف شخص واضغط مراسلة.',
    chatWithFollowed: 'من تتابعهم',
    reportMessage: 'الإبلاغ عن هذه الرسالة',
    reportTitle: 'إبلاغ',
    reasonSpam: 'محتوى مزعج أو احتيال',
    reasonHarass: 'تحرش أو تنمر',
    reasonSexual: 'عري أو محتوى جنسي',
    reasonViolence: 'عنف أو أفعال خطيرة',
    reasonHate: 'خطاب كراهية',
    reasonMinor: 'يتعلق بقاصر / سلامة الأطفال',
    reasonOther: 'سبب آخر',
    reportDetails: 'أضف تفاصيل (اختياري)',
    reportSent: 'شكراً لك. سيراجع فريقنا بلاغك.',
    reportVideo: 'الإبلاغ عن الفيديو',
    reportUser: 'الإبلاغ عن المستخدم',
    block: 'حظر',
    unblock: 'إلغاء الحظر',
    blockUser: 'حظر المستخدم',
    blockConfirm: 'لن ترى فيديوهاته ولا تعليقاته بعد الآن.',
    blockedList: 'المستخدمون المحظورون',
    noBlocked: 'لا يوجد مستخدمون محظورون.',
    cancel: 'إلغاء',
    bannedTitle: 'الحساب معطّل',
    bannedText: 'تم تعطيل حسابك لمخالفته قواعد المجتمع.',
    demo1: 'مرحباً بك في VYRA! 🌍',
    demo2: 'اكتشف العالم مع VYRA ✈️',
    demo3: 'شارك أجمل لحظاتك ❤️',
    originalSound: 'صوت أصلي',
    travelVibes: 'أجواء السفر',
    dailyMoments: 'لحظات يومية',
  },
  fr: {
    tabForYou: 'Pour Vous',
    tabFollowing: 'Suivis',
    tabTrending: 'Découvrir',
    points: 'Points',
    level: 'Niveau',
    btnFollow: 'Suivre',
    btnFollowing: 'Suivi',
    share: 'Partager',
    shareLink: 'Regarde cette vidéo sur VYRA : ',
    shareGeneric: 'Rejoins-moi sur VYRA - Ton monde. Tes moments.',
    commentsTitle: 'Commentaires',
    noComments: 'Pas encore de commentaires. Sois le premier !',
    addComment: 'Ajouter un commentaire...',
    send: 'Envoyer',
    navHome: 'Accueil',
    navFriends: 'Amis',
    navFollow: 'Suivre',
    navLive: 'LIVE',
    navChat: 'Chat',
    navProfile: 'Profil',
    posts: 'Publications',
    followers: 'Abonnés',
    followingCount: 'Abonnements',
    myVideos: 'Mes vidéos',
    videosInFeed: "Tes vidéos sont dans le fil d'accueil.",
    videosWillAppear: 'Tes vidéos apparaîtront ici.',
    language: 'Langue',
    publishVideo: '＋ Publier une vidéo',
    discoverTitle: 'Découvrir des créateurs',
    explore: 'Suis des créateurs pour voir leurs vidéos',
    friendsTitle: 'Amis',
    friendsEmpty: 'Suis des créateurs pour les retrouver ici.',
    messagesTitle: 'Chat ✉️',
    yourConvos: 'Tes conversations',
    noMessages: 'Aucun message pour le moment.',
    startConnecting: 'Commence à échanger avec des gens sur VYRA.',
    liveTitle: 'LIVE',
    liveSoon: 'Le direct arrive bientôt.',
    liveInfo: 'Passe en direct et parle avec des gens du monde entier, avec sous-titres en temps réel.',
    createTitle: 'Publier sur VYRA',
    chooseVideo: 'Choisir une vidéo',
    changeVideo: 'Changer de vidéo',
    videoSelected: 'Vidéo sélectionnée ✓',
    captionPlaceholder: 'Écris une légende...',
    upload: 'Publier',
    uploadFailed: "Échec de l'envoi :",
    noVideos: 'Pas encore de vidéos',
    followHint: 'Suis des créateurs dans « Pour toi » pour voir leurs vidéos ici.',
    tagline: 'Ton monde. Tes moments.',
    login: 'Se connecter',
    register: "S'inscrire",
    email: 'E-mail',
    password: 'Mot de passe',
    username: "Nom d'utilisateur",
    noAccount: "Pas de compte ? S'inscrire",
    haveAccount: 'Déjà un compte ? Se connecter',
    adultConfirm: "Je confirme avoir 18 ans ou plus",
    orWith: "ou continuer avec",
    withGoogle: "Continuer avec Google",
    withFacebook: "Continuer avec Facebook",
    logout: 'Se déconnecter',
    errUsername: "Nom d'utilisateur : 3 à 20 caractères, minuscules, chiffres et _ uniquement.",
    errEmail: 'Entre un e-mail valide.',
    errPassword: 'Le mot de passe doit faire au moins 8 caractères.',
    errAdult: 'Tu dois avoir 18 ans ou plus pour rejoindre VYRA.',
    errLogin: 'E-mail ou mot de passe incorrect.',
    usernameTaken: "Ce nom d'utilisateur est déjà pris.",
    confirmEmail: 'Vérifie ton e-mail pour confirmer ton compte, puis connecte-toi.',
    errGeneric: "Une erreur s'est produite. Réessaie.",
    roomNamePh: 'Nom du salon',
    roomCodePh: 'Code privé (6+ caractères)',
    joinCodePh: 'Entrer un code de salon',
    joinBtn: 'Rejoindre',
    noRooms: 'Aucun salon. Crée le premier !',
    codeShort: 'Le code doit faire au moins 6 caractères.',
    wrongCode: 'Code incorrect.',
    micLabel: 'Micro',
    camLabel: 'Caméra',
    roomMsgPh: 'Écris dans le salon...',
    goLive: 'Passer en direct',
    liveTitlePlaceholder: 'Titre du direct (facultatif)',
    liveNow: 'En direct maintenant',
    noLives: "Personne n'est en direct pour le moment.",
    endLive: 'Terminer',
    livePerm: "L'autorisation caméra et micro est requise.",
    liveEnded: 'Ce direct est terminé.',
    liveMsgPlaceholder: 'Dis quelque chose...',
    navDiscover: 'Découvrir',
    navCreate: 'Créer',
    navRanking: 'Classement',
    roomsTitle: 'Salons de Chat',
    roomsSub: 'Rejoignez des salons du monde entier',
    roomGeneral: 'Salons Généraux',
    roomVoice: 'Salons Vocaux',
    roomVideo: 'Salons Vidéo',
    roomPrivate: 'Salons Privés',
    createRoom: 'Créer un Salon',
    rewardsTitle: 'Récompenses',
    rewardsSub: 'Gagnez des points et des cadeaux',
    myPoints: 'Mes Points',
    seeMore: 'Voir Plus',
    adsTitle: 'Publicités',
    adsSub: 'Découvrez nos partenaires',
    adsBanner: 'Annoncez avec nous !',
    adsSoon: 'La plateforme publicitaire arrive bientôt.',
    soon: 'Bientôt',
    soonText: "Cette fonctionnalité n'est pas encore disponible.",
    pointsRule: "1 point par J'aime reçu, 2 par commentaire, 5 par vidéo publiée.",
    giftsSoon: 'Les cadeaux et badges arrivent bientôt.',
    rankingTitle: 'Classement',
    rankingSub: 'Meilleurs créateurs',
    noRanking: 'Pas encore de classement.',
    messagePlaceholder: 'Écris un message...',
    messageBtn: 'Message',
    noChats: "Aucune conversation. Ouvre un profil et touche Message.",
    chatWithFollowed: 'Personnes que tu suis',
    reportMessage: 'Signaler ce message',
    reportTitle: 'Signaler',
    reasonSpam: 'Spam ou arnaque',
    reasonHarass: 'Harcèlement ou intimidation',
    reasonSexual: 'Nudité ou contenu sexuel',
    reasonViolence: 'Violence ou actes dangereux',
    reasonHate: 'Discours haineux',
    reasonMinor: 'Concerne un mineur / sécurité des enfants',
    reasonOther: 'Autre chose',
    reportDetails: 'Ajoute des détails (facultatif)',
    reportSent: 'Merci. Notre équipe va examiner ton signalement.',
    reportVideo: 'Signaler la vidéo',
    reportUser: "Signaler l'utilisateur",
    block: 'Bloquer',
    unblock: 'Débloquer',
    blockUser: "Bloquer l'utilisateur",
    blockConfirm: 'Tu ne verras plus ses vidéos ni ses commentaires.',
    blockedList: 'Utilisateurs bloqués',
    noBlocked: 'Aucun utilisateur bloqué.',
    cancel: 'Annuler',
    bannedTitle: 'Compte désactivé',
    bannedText: 'Ton compte a été désactivé car il enfreint les règles de la communauté.',
    demo1: 'Bienvenue sur VYRA ! 🌍',
    demo2: 'Découvre le monde avec VYRA ✈️',
    demo3: 'Partage tes plus beaux moments ❤️',
    originalSound: 'Son original',
    travelVibes: 'Ambiance voyage',
    dailyMoments: 'Moments du quotidien',
  },
};

const demoVideos = [
  {
    id: 'd1',
    user: 'vyra_creator',
    descKey: 'demo1',
    musicKey: 'originalSound',
    color: '#30205B',
  },
  {
    id: 'd2',
    user: 'world_traveler',
    descKey: 'demo2',
    musicKey: 'travelVibes',
    color: '#164B65',
  },
  {
    id: 'd3',
    user: 'daily_life',
    descKey: 'demo3',
    musicKey: 'dailyMoments',
    color: '#642D48',
  },
];

const REASONS = [
  ['spam', 'reasonSpam'],
  ['harassment', 'reasonHarass'],
  ['sexual', 'reasonSexual'],
  ['violence', 'reasonViolence'],
  ['hate', 'reasonHate'],
  ['minor', 'reasonMinor'],
  ['other', 'reasonOther'],
];

const ROOM_KINDS = {
  roomGeneral: 'general',
  roomVoice: 'voice',
  roomVideo: 'video',
  roomPrivate: 'private',
};

const NAV_ICONS = { Home: 'home', Follow: 'compass', Ranking: 'trophy', Profile: 'person' };

const NAV = [
  ['Home', '🏠', 'navHome'],
  ['Follow', '🧭', 'navDiscover'],
  ['Create', '＋', 'navCreate'],
  ['Ranking', '🏆', 'navRanking'],
  ['Profile', '👤', 'navProfile'],
];

const ROOMS = [
  ['roomGeneral', '🌐', ['#7C3AED', '#4C1D95']],
  ['roomVoice', '🎙️', ['#2563EB', '#1E3A8A']],
  ['roomVideo', '🎥', ['#DB2777', '#9D174D']],
  ['roomPrivate', '👑', ['#F59E0B', '#B45309']],
];

function StageView({ mirror }) {
  const tracks = useTracks([Track.Source.Camera]);
  const ref = tracks.find((tr) => isTrackReference(tr));
  return (
    <View style={styles.stage}>
      {ref ? (
        <VideoTrack
          trackRef={ref}
          style={StyleSheet.absoluteFill}
          objectFit="cover"
          mirror={mirror}
        />
      ) : (
        <ActivityIndicator color="#A855F7" size="large" />
      )}
    </View>
  );
}

const VyraFilters = requireOptionalNativeModule('VyraFilters');

const VYRA_EFFECTS = ['🕶️', '💖', '👑', '🐱'];
// mirrors the native filter index
let vyraIndex = -1;

function selectEffect(target) {
  VyraFilters.setEnabled(false);
  if (target < 0) return;
  do {
    VyraFilters.setEnabled(false);
    VyraFilters.setEnabled(true);
    vyraIndex = (vyraIndex + 1) % VYRA_EFFECTS.length;
  } while (vyraIndex !== target);
}

function GlassesButton() {
  const tracks = useTracks([Track.Source.Camera]);
  const ref = tracks.find((tr) => isTrackReference(tr) && tr.participant.isLocal);
  const media = ref?.publication?.track?.mediaStreamTrack;
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState(-1);
  const [beauty, setBeauty] = useState(false);

  useEffect(() => () => VyraFilters?.setBeauty(false), []);

  useEffect(() => {
    if (!VyraFilters || !media) return;
    try {
      VyraFilters.register();
      media._setVideoEffects(['vyraGlasses']);
    } catch (e) {
      console.warn('filter', e);
    }
  }, [media]);

  useEffect(() => () => VyraFilters?.setEnabled(false), []);

  if (!VyraFilters || !media) return null;

  const choose = (index) => {
    selectEffect(index);
    setSelected(index);
  };
  const circle = (active) => ({
    width: 42, height: 42, borderRadius: 21, marginHorizontal: 3,
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: active ? '#A855F7' : 'rgba(0,0,0,0.55)',
    borderWidth: active ? 3 : 1, borderColor: '#FFFFFF',
  });

  if (!open) {
    return (
      <TouchableOpacity onPress={() => setOpen(true)}
        style={[circle(selected >= 0 || beauty), { position: 'absolute', right: 12, bottom: 150 }]}>
        <Text style={{ fontSize: 24 }}>✨</Text>
      </TouchableOpacity>
    );
  }
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 150,
      flexDirection: 'row', justifyContent: 'center' }}>
      <TouchableOpacity
        onPress={() => {
          VyraFilters.setBeauty(!beauty);
          setBeauty(!beauty);
        }}
        style={circle(beauty)}
      >
        <Text style={{ fontSize: 22 }}>💄</Text>
      </TouchableOpacity>
      {['🚫', ...VYRA_EFFECTS].map((icon, i) => (
        <TouchableOpacity key={icon} onPress={() => choose(i - 1)} style={circle(selected === i - 1)}>
          <Text style={{ fontSize: 24 }}>{icon}</Text>
        </TouchableOpacity>
      ))}
      <TouchableOpacity onPress={() => setOpen(false)} style={circle(false)}>
        <Text style={{ fontSize: 20, color: '#FFFFFF' }}>✕</Text>
      </TouchableOpacity>
    </View>
  );
}

const useLiveParticipants = LiveKitAll.useParticipants;

function LiveTimer({ since }) {
  const t = Date.parse(since);
  const valid = t && Date.now() - t > -5000 && Date.now() - t < 86400000;
  const start = useRef(valid ? t : Date.now());
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const sec = Math.max(0, Math.floor((now - start.current) / 1000));
  const pad = (n) => String(n).padStart(2, '0');
  const h = Math.floor(sec / 3600);
  return (
    <Text style={{ color: '#FFFFFF', fontWeight: '700', marginLeft: 8 }}>
      {h > 0 ? h + ':' : ''}{pad(Math.floor((sec % 3600) / 60))}:{pad(sec % 60)}
    </Text>
  );
}

function ViewerCount({ top }) {
  const list = useLiveParticipants ? useLiveParticipants() : [];
  const viewers = Math.max(list.length - 1, 0);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 14, top }}>
      <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>👁 {viewers}</Text>
    </View>
  );
}

// hearts floating up on the live screen
const heartControl = { fire: null };

function HeartRain() {
  const [hearts, setHearts] = useState([]);
  const counter = useRef(0);

  useEffect(() => {
    heartControl.fire = (emoji) => {
      const id = counter.current++;
      const progress = new Animated.Value(0);
      const x = Math.random() * 50 - 25;
      setHearts((list) => [...list.slice(-14), { id, progress, x, e: emoji || '❤️' }]);
      Animated.timing(progress, { toValue: 1, duration: 1800, useNativeDriver: true }).start(() =>
        setHearts((list) => list.filter((h) => h.id !== id))
      );
    };
    return () => {
      heartControl.fire = null;
    };
  }, []);

  return (
    <View pointerEvents="none" style={{ position: 'absolute', right: 14, bottom: 0, width: 80, height: 320 }}>
      {hearts.map((h) => (
        <Animated.Text
          key={h.id}
          style={{
            position: 'absolute', right: 20, bottom: 0, fontSize: 30,
            opacity: h.progress.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] }),
            transform: [
              { translateY: h.progress.interpolate({ inputRange: [0, 1], outputRange: [0, -300] }) },
              { translateX: h.progress.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, h.x, -h.x] }) },
              { scale: h.progress.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0.3, 1.1, 1] }) },
            ],
          }}
        >
          {h.e}
        </Animated.Text>
      ))}
    </View>
  );
}

function LiveStage({ serverUrl, token, publish, topOffset }) {
  const [facing, setFacing] = useState('user');
  useEffect(() => {
    (async () => {
      try {
        await AudioSession.startAudioSession();
      } catch (e) {
        // audio session not started
      }
    })();
    return () => {
      try {
        AudioSession.stopAudioSession();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={true}
      audio={publish}
      video={publish}
      options={{ adaptiveStream: { pixelDensity: 'screen' } }}
    >
      <StageView mirror={publish && facing === 'user'} />
      <ViewerCount top={topOffset || 60} />
      {publish ? <GlassesButton /> : null}
      {publish ? <FlipButton onFlip={setFacing} style={{ position: 'absolute', right: 12, top: topOffset || 100 }} /> : null}
    </LiveKitRoom>
  );
}

function RoomView({ kind }) {
  const cams = useTracks([Track.Source.Camera]).filter((tr) => isTrackReference(tr));
  const mics = useTracks([Track.Source.Microphone]);

  if (kind === 'video') {
    return (
      <View style={styles.roomGridWrap}>
        {cams.length === 0 ? (
          <ActivityIndicator color="#A855F7" size="large" />
        ) : (
          cams.map((tr) => (
            <View key={tr.participant.identity + tr.source} style={styles.camTile}>
              <VideoTrack
                trackRef={tr}
                style={StyleSheet.absoluteFill}
                objectFit="cover"
              />
              <Text style={styles.camName}>{tr.participant.name || '...'}</Text>
            </View>
          ))
        )}
      </View>
    );
  }

  const names = Array.from(
    new Set(mics.map((tr) => tr.participant.name || tr.participant.identity))
  );
  return (
    <View style={styles.voiceWrap}>
      {names.map((n) => (
        <View key={n} style={styles.voiceChip}>
          <Text style={styles.voiceChipText}>🎙️ {n}</Text>
        </View>
      ))}
    </View>
  );
}

// switches between the front and the back camera
function FlipButton({ style, always, onFlip }) {
  const tracks = useTracks([Track.Source.Camera]);
  const mine = tracks.find((tr) => isTrackReference(tr) && tr.participant.isLocal);
  const facing = useRef('user');
  const busy = useRef(false);
  if (!mine && !always) return null;
  const flip = async () => {
    if (busy.current || !mine) return;
    busy.current = true;
    const next = facing.current === 'user' ? 'environment' : 'user';
    try {
      const lt = mine.publication && mine.publication.track;
      if (lt && lt.restartTrack) {
        await lt.restartTrack({ facingMode: next });
      } else {
        const t = lt && lt.mediaStreamTrack;
        if (t && t._switchCamera) t._switchCamera();
      }
      facing.current = next;
      if (onFlip) onFlip(next);
    } catch (e) {
      try {
        const t = mine.publication.track.mediaStreamTrack;
        if (t && t._switchCamera) {
          t._switchCamera();
          facing.current = next;
          if (onFlip) onFlip(next);
        }
      } catch (e2) {
        // camera busy
      }
    }
    busy.current = false;
  };
  return (
    <TouchableOpacity onPress={flip}
      style={[{ width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(0,0,0,0.5)',
        alignItems: 'center', justifyContent: 'center', opacity: mine ? 1 : 0.5 }, style]}>
      <Ionicons name="camera-reverse-outline" size={24} color="#FFFFFF" />
    </TouchableOpacity>
  );
}

// 1:1 video call: two halves (top / bottom) or one full screen
function CallView({ focus, onFocus }) {
  const cams = useTracks([Track.Source.Camera]).filter((tr) => isTrackReference(tr));
  const remote = cams.find((tr) => !tr.participant.isLocal);
  const local = cams.find((tr) => tr.participant.isLocal);

  const video = (tr, mine) =>
    tr ? (
      <VideoTrack trackRef={tr} style={StyleSheet.absoluteFill} objectFit="cover" mirror={mine} />
    ) : (
      <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator color="#A855F7" size="large" />
      </View>
    );
  const label = (tr, mine) => (
    <Text style={{ position: 'absolute', left: 10, bottom: 10, color: '#FFFFFF', fontWeight: '700',
      backgroundColor: 'rgba(0,0,0,0.45)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
      {mine ? 'Moi' : tr && tr.participant.name ? '@' + tr.participant.name : '...'}
    </Text>
  );

  if (!focus) {
    return (
      <View style={{ flex: 1 }}>
        <TouchableOpacity activeOpacity={1} style={{ flex: 1, backgroundColor: '#111111', overflow: 'hidden' }}
          onPress={() => onFocus('remote')}>
          {video(remote, false)}
          {label(remote, false)}
        </TouchableOpacity>
        <View style={{ height: 3, backgroundColor: '#000000' }} />
        <TouchableOpacity activeOpacity={1} style={{ flex: 1, backgroundColor: '#111111', overflow: 'hidden' }}
          onPress={() => onFocus('local')}>
          {video(local, true)}
          {label(local, true)}
        </TouchableOpacity>
      </View>
    );
  }

  const bigIsRemote = focus === 'remote';
  const big = bigIsRemote ? remote : local;
  const small = bigIsRemote ? local : remote;
  return (
    <View style={{ flex: 1, backgroundColor: '#111111', overflow: 'hidden' }}>
      <TouchableOpacity activeOpacity={1} style={StyleSheet.absoluteFill} onPress={() => onFocus(null)}>
        {video(big, !bigIsRemote)}
        {label(big, !bigIsRemote)}
      </TouchableOpacity>
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => onFocus(bigIsRemote ? 'local' : 'remote')}
        style={{ position: 'absolute', top: 12, right: 12, width: 110, height: 150, borderRadius: 14,
          overflow: 'hidden', borderWidth: 2, borderColor: '#FFFFFF', backgroundColor: '#222222' }}
      >
        {video(small, bigIsRemote)}
      </TouchableOpacity>
    </View>
  );
}

// applies the micro and camera buttons straight to my local participant
function MediaSync({ mic, cam, video, token }) {
  const useLocal = LiveKitAll.useLocalParticipant;
  const lp = useLocal ? useLocal().localParticipant : null;
  const useConn = LiveKitAll.useConnectionState;
  const connState = useConn ? useConn() : 'connected';
  useEffect(() => {
    if (!lp || connState !== 'connected') return;
    try {
      Promise.resolve(lp.setMicrophoneEnabled(!!mic)).catch(() => {});
      if (video) Promise.resolve(lp.setCameraEnabled(!!cam)).catch(() => {});
    } catch (e) {
      // not connected yet
    }
  }, [lp, mic, cam, video, token, connState]);
  return null;
}

function RoomStage({ serverUrl, token, kind, mic, cam, callMode, callFocus, onFocus, custom, flip }) {
  useEffect(() => {
    (async () => {
      try {
        await AudioSession.startAudioSession();
      } catch (e) {
        // audio session not started
      }
    })();
    return () => {
      try {
        AudioSession.stopAudioSession();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect={true}
      audio={mic}
      video={kind === 'video' ? cam : false}
      options={{ adaptiveStream: { pixelDensity: 'screen' } }}
    >
      <MediaSync mic={mic} cam={cam} video={kind === 'video'} token={token} />
      {custom ? custom : callMode ? <CallView focus={callFocus} onFocus={onFocus} /> : <RoomView kind={kind} />}
      {flip ? <FlipButton style={{ position: 'absolute', top: 8, left: 8 }} /> : null}
    </LiveKitRoom>
  );
}

// one tap: pause or resume, two quick taps: like
function TapVideo({ url, active, onDoubleTap }) {
  const [paused, setPaused] = useState(false);
  const [heart, setHeart] = useState(false);
  const scale = useRef(new Animated.Value(0)).current;
  const timer = useRef(null);

  useEffect(() => {
    if (!active) {
      clearTimeout(timer.current);
      timer.current = null;
      setPaused(false);
    }
  }, [active]);
  useEffect(() => () => clearTimeout(timer.current), []);

  const press = () => {
    if (!timer.current) {
      timer.current = setTimeout(() => {
        timer.current = null;
        setPaused((p) => !p);
      }, 260);
      return;
    }
    clearTimeout(timer.current);
    timer.current = null;
    onDoubleTap();
    setHeart(true);
    scale.setValue(0.3);
    Animated.sequence([
      Animated.spring(scale, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.delay(250),
      Animated.timing(scale, { toValue: 0, duration: 200, useNativeDriver: true }),
    ]).start(({ finished }) => {
      if (finished) setHeart(false);
    });
  };

  const center = [StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }];
  return (
    <>
      <VideoPlayer url={url} active={active && !paused} />
      <Pressable style={StyleSheet.absoluteFill} onPress={press} />
      {paused ? (
        <View style={center} pointerEvents="none">
          <Text style={{ fontSize: 70, color: 'rgba(255,255,255,0.75)' }}>▶</Text>
        </View>
      ) : null}
      {heart ? (
        <View style={center} pointerEvents="none">
          <Animated.Text style={{ fontSize: 120, transform: [{ scale }] }}>❤️</Animated.Text>
        </View>
      ) : null}
    </>
  );
}

function VideoPlayer({ url, active, muted }) {
  // cache on the phone so loops and replays are not downloaded again
  const player = useVideoPlayer({ uri: url, useCaching: true }, (p) => {
    p.loop = true;
  });

  useEffect(() => {
    player.muted = !!muted;
  }, [muted, player]);

  useEffect(() => {
    if (active) {
      player.play();
    } else {
      player.pause();
    }
  }, [active, player]);

  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
    />
  );
}

// ---------- Google / Facebook sign in (PKCE) ----------
const SHA_K = [
0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2];

function sha256Bytes(text) {
  const data = [];
  for (let i = 0; i < text.length; i++) data.push(text.charCodeAt(i) & 255);
  const bitLen = data.length * 8;
  data.push(0x80);
  while (data.length % 64 !== 56) data.push(0);
  data.push(0, 0, 0, 0, (bitLen >>> 24) & 255, (bitLen >>> 16) & 255, (bitLen >>> 8) & 255, bitLen & 255);
  const h = [0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19];
  const w = new Array(64);
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < data.length; off += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = (data[off + i * 4] << 24) | (data[off + i * 4 + 1] << 16) | (data[off + i * 4 + 2] << 8) | data[off + i * 4 + 3];
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }
    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (hh + S1 + ch + SHA_K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) | 0;
      hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
    }
    h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
    h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
  }
  const out = [];
  h.forEach((x) => out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255));
  return out;
}

function base64Url(bytes) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] || 0) << 8) | (bytes[i + 2] || 0);
    out += chars[(n >> 18) & 63] + chars[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += chars[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += chars[n & 63];
  }
  return out;
}

function makeVerifier() {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let out = '';
  for (let i = 0; i < 64; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out + Date.now().toString(36);
}

function AuthScreen({ t, lang, changeLang, onSession }) {
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [adult, setAdult] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const readError = (data) => {
    const m = String(
      (data && (data.msg || data.error_description || data.message || data.error)) || ''
    );
    if (m.toLowerCase().includes('invalid login')) return t('errLogin');
    return m || t('errGeneric');
  };

  const finishOAuth = async (url) => {
    try {
      const query = (url.split('?')[1] || '').split('#')[0];
      const params = {};
      query.split('&').forEach((p) => {
        const [k, v] = p.split('=');
        if (k) params[k] = decodeURIComponent((v || '').replace(/\+/g, ' '));
      });
      if (params.error_description || params.error) {
        setError(params.error_description || params.error);
        return;
      }
      if (!params.code) return;
      const verifier = await AsyncStorage.getItem('vyra_pkce');
      if (!verifier) return;
      setLoading(true);
      const r = await authFetch('/token?grant_type=pkce', { auth_code: params.code, code_verifier: verifier });
      await AsyncStorage.removeItem('vyra_pkce');
      if (!r.ok) setError(readError(r.data));
      else onSession(toSession(r.data));
    } catch (e) {
      setError(t('errGeneric'));
    }
    setLoading(false);
  };

  useEffect(() => {
    const sub = Linking.addEventListener('url', (ev) => {
      if (ev && ev.url && ev.url.startsWith('vyra://auth')) finishOAuth(ev.url);
    });
    Linking.getInitialURL()
      .then((url) => {
        if (url && url.startsWith('vyra://auth')) finishOAuth(url);
      })
      .catch(() => {});
    return () => sub.remove();
  }, []);

  const socialLogin = async (provider) => {
    if (!adult) {
      setError(t('errAdult'));
      return;
    }
    setError('');
    try {
      const verifier = makeVerifier();
      await AsyncStorage.setItem('vyra_pkce', verifier);
      const challenge = base64Url(sha256Bytes(verifier));
      const url =
        SUPABASE_URL + '/auth/v1/authorize?provider=' + provider +
        '&redirect_to=' + encodeURIComponent('vyra://auth') +
        '&code_challenge=' + challenge + '&code_challenge_method=s256';
      await Linking.openURL(url);
    } catch (e) {
      setError(t('errGeneric'));
    }
  };

  const submit = async () => {
    setError('');
    setInfo('');
    const mail = email.trim().toLowerCase();
    if (!mail.includes('@') || mail.length < 5) {
      setError(t('errEmail'));
      return;
    }

    if (mode === 'login') {
      if (!password) {
        setError(t('errPassword'));
        return;
      }
      setLoading(true);
      try {
        const r = await authFetch('/token?grant_type=password', {
          email: mail,
          password: password,
        });
        if (!r.ok) setError(readError(r.data));
        else onSession(toSession(r.data));
      } catch (e) {
        setError(t('errGeneric'));
      }
      setLoading(false);
      return;
    }

    const name = username.trim().toLowerCase();
    if (!/^[a-z0-9_]{3,20}$/.test(name)) {
      setError(t('errUsername'));
      return;
    }
    if (password.length < 8) {
      setError(t('errPassword'));
      return;
    }
    if (!adult) {
      setError(t('errAdult'));
      return;
    }
    setLoading(true);
    try {
      const check = await fetch(
        SUPABASE_URL + '/rest/v1/profiles?select=id&username=eq.' + encodeURIComponent(name),
        { headers: { apikey: SUPABASE_KEY } }
      );
      const rows = await check.json();
      if (Array.isArray(rows) && rows.length > 0) {
        setError(t('usernameTaken'));
        setLoading(false);
        return;
      }
      const r = await authFetch('/signup', {
        email: mail,
        password: password,
        data: { username: name, adult_confirmed: true },
      });
      if (!r.ok) setError(readError(r.data));
      else if (r.data.access_token) onSession(toSession(r.data));
      else setInfo(t('confirmEmail'));
    } catch (e) {
      setError(t('errGeneric'));
    }
    setLoading(false);
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: insets.top }]}
      behavior="padding"
    >
      <ScrollView
        contentContainerStyle={styles.authWrap}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.authLogo}>VYRA</Text>
        <Text style={styles.authTagline}>{t('tagline')}</Text>
        <Text style={styles.authTitle}>
          {mode === 'login' ? t('login') : t('register')}
        </Text>

        {mode === 'register' && (
          <TextInput
            style={styles.authInput}
            placeholder={t('username')}
            placeholderTextColor="#777777"
            value={username}
            onChangeText={setUsername}
            autoCapitalize="none"
            autoCorrect={false}
            maxLength={20}
          />
        )}

        <TextInput
          style={styles.authInput}
          placeholder={t('email')}
          placeholderTextColor="#777777"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />

        <TextInput
          style={styles.authInput}
          placeholder={t('password')}
          placeholderTextColor="#777777"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
        />

        {mode === 'register' && (
          <TouchableOpacity style={styles.checkRow} onPress={() => setAdult(!adult)}>
            <View style={[styles.checkBox, adult && styles.checkBoxOn]}>
              {adult ? <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>✓</Text> : null}
            </View>
            <Text style={styles.checkText}>{t('adultConfirm')}</Text>
          </TouchableOpacity>
        )}

        {error ? <Text style={styles.authError}>{error}</Text> : null}
        {info ? <Text style={styles.authInfo}>{info}</Text> : null}

        <TouchableOpacity
          style={[styles.primaryBtn, { opacity: loading ? 0.6 : 1 }]}
          disabled={loading}
          onPress={submit}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.primaryBtnText}>
              {mode === 'login' ? t('login') : t('register')}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => {
            setMode(mode === 'login' ? 'register' : 'login');
            setError('');
            setInfo('');
          }}
        >
          <Text style={styles.authSwitch}>
            {mode === 'login' ? t('noAccount') : t('haveAccount')}
          </Text>
        </TouchableOpacity>

        <Text style={{ color: '#888888', textAlign: 'center', marginTop: 26, marginBottom: 12 }}>{t('orWith')}</Text>
        {mode === 'login' ? (
          <TouchableOpacity style={[styles.checkRow, { marginBottom: 14 }]} onPress={() => setAdult(!adult)}>
            <View style={[styles.checkBox, adult && styles.checkBoxOn]}>
              {adult ? <Text style={{ color: '#FFFFFF', fontWeight: 'bold' }}>✓</Text> : null}
            </View>
            <Text style={styles.checkText}>{t('adultConfirm')}</Text>
          </TouchableOpacity>
        ) : null}
        <TouchableOpacity onPress={() => socialLogin('google')}
          style={{ backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 14, alignItems: 'center',
            flexDirection: 'row', justifyContent: 'center', marginBottom: 10 }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#4285F4', marginRight: 10 }}>G</Text>
          <Text style={{ color: '#111111', fontWeight: '700', fontSize: 16 }}>{t('withGoogle')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => socialLogin('facebook')}
          style={{ backgroundColor: '#1877F2', borderRadius: 14, paddingVertical: 14, alignItems: 'center',
            flexDirection: 'row', justifyContent: 'center' }}>
          <Text style={{ fontSize: 18, fontWeight: '900', color: '#FFFFFF', marginRight: 10 }}>f</Text>
          <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 16 }}>{t('withFacebook')}</Text>
        </TouchableOpacity>

        <View style={[styles.langRow, { justifyContent: 'center', marginTop: 30 }]}>
          {[
            ['fr', 'Français'],
            ['ar', 'العربية'],
            ['en', 'English'],
          ].map(([code, label]) => (
            <TouchableOpacity
              key={code}
              style={[styles.langBtn, lang === code && styles.langBtnActive]}
              onPress={() => changeLang(code)}
            >
              <Text style={styles.langText}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const likingNow = {};

// emoji reactions (the heart stays in the likes table)
const EMOJIS = ['👍', '😂', '😍', '😮', '😢', '🔥', '👏'];
const reactStore = { counts: {}, mine: {}, user: undefined, busy: {}, listeners: new Set() };
const reactNotify = () => reactStore.listeners.forEach((f) => f((n) => n + 1));

async function loadReactions(myId, ensureToken) {
  try {
    if (myId) await ensureToken();
    const res = await api('rpc/reaction_counts', { method: 'POST', body: '{}' });
    const rows = await res.json();
    if (!res.ok) return;
    const counts = {};
    rows.forEach((r) => {
      counts[r.video_id] = { ...(counts[r.video_id] || {}), [r.emoji]: Number(r.total) };
    });
    const mine = {};
    if (myId) {
      const own = await api('reactions?select=video_id,emoji&user_id=eq.' + myId);
      if (own.ok) (await own.json()).forEach((r) => (mine[r.video_id] = r.emoji));
    }
    reactStore.counts = counts;
    reactStore.mine = mine;
    reactNotify();
  } catch (e) {
    // offline
  }
}

// emoji = null removes my reaction
async function writeReaction(videoId, emoji, myId, ensureToken) {
  const id = String(videoId);
  const prev = reactStore.mine[id] || null;
  if (prev === emoji || reactStore.busy[id] || !myId) return;
  reactStore.busy[id] = true;
  const counts = { ...(reactStore.counts[id] || {}) };
  if (prev) counts[prev] = Math.max(0, (counts[prev] || 0) - 1);
  if (emoji) counts[emoji] = (counts[emoji] || 0) + 1;
  reactStore.counts[id] = counts;
  reactStore.mine[id] = emoji;
  reactNotify();
  try {
    if (!(await ensureToken())) throw new Error('login');
    const res = emoji
      ? await api('reactions?on_conflict=video_id,user_id', {
          method: 'POST',
          headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
          body: JSON.stringify({ video_id: id, user_id: myId, emoji }),
        })
      : await api('reactions?video_id=eq.' + encodeURIComponent(id) + '&user_id=eq.' + myId, {
          method: 'DELETE',
        });
    if (!res.ok) throw new Error('HTTP ' + res.status);
  } catch (e) {
    Alert.alert('Réaction non enregistrée', e.message);
    await loadReactions(myId, ensureToken);
  }
  delete reactStore.busy[id];
}

function ReactionButton({ video, liked, likes, myId, ensureToken, toggleLike }) {
  const [, refresh] = useState(0);
  const [open, setOpen] = useState(false);
  const pop = useRef(new Animated.Value(1)).current;
  const id = String(video.id);

  useEffect(() => {
    reactStore.listeners.add(refresh);
    if (reactStore.user !== myId) {
      reactStore.user = myId;
      loadReactions(myId, ensureToken);
    }
    return () => reactStore.listeners.delete(refresh);
  }, [myId]);

  const mine = myId ? reactStore.mine[id] : null;
  const counts = reactStore.counts[id] || {};

  useEffect(() => {
    if (!liked && !mine) return;
    pop.setValue(0.7);
    Animated.spring(pop, { toValue: 1, friction: 3, tension: 140, useNativeDriver: true }).start();
  }, [liked, mine]);

  const choose = async (emoji) => {
    setOpen(false);
    if (emoji === '❤️') {
      toggleLike(video);
      return;
    }
    const next = mine === emoji ? null : emoji;
    // one reaction per user: an emoji replaces the heart
    if (next && liked) toggleLike(video);
    await writeReaction(id, next, myId, ensureToken);
  };

  return (
    <>
      <TouchableOpacity
        style={styles.action}
        onPress={() => (mine ? choose(mine) : toggleLike(video))}
        onLongPress={() => {
          setOpen(true);
          loadReactions(myId, ensureToken);
        }}
      >
        <Animated.View style={{ transform: [{ scale: pop }] }}>
          {mine ? (
            <Text style={{ fontSize: 30 }}>{mine}</Text>
          ) : (
            <Ionicons
              name={liked ? 'heart' : 'heart-outline'}
              size={34}
              color={liked ? '#FF3B5C' : '#FFFFFF'}
              style={styles.iconShadow}
            />
          )}
        </Animated.View>
        <Text style={styles.actionText}>{formatCount(mine ? counts[mine] || 0 : likes)}</Text>
      </TouchableOpacity>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable
          style={{ flex: 1, justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.5)' }}
          onPress={() => setOpen(false)}
        >
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center',
            margin: 24, padding: 12, borderRadius: 24, backgroundColor: '#1C1C1E' }}>
            {['❤️', ...EMOJIS].map((emoji) => {
              const active = emoji === '❤️' ? liked : mine === emoji;
              return (
                <TouchableOpacity key={emoji} onPress={() => choose(emoji)}
                  style={{ width: 64, alignItems: 'center', paddingVertical: 8, borderRadius: 16,
                    backgroundColor: active ? '#A855F7' : 'transparent' }}>
                  <Text style={{ fontSize: 32 }}>{emoji}</Text>
                  <Text style={{ color: '#FFFFFF' }}>
                    {formatCount(emoji === '❤️' ? likes : counts[emoji] || 0)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </>
  );
}

// private 1:1 calls
const callControl = { start: null };

function CallLayer({ myId, peer, ensureToken, getToken }) {
  const [call, setCall] = useState(null);
  const [mic, setMic] = useState(true);
  const [focus, setFocus] = useState(null);
  const live = useRef({});
  const starting = useRef(false);
  live.current = { call, ensureToken, getToken };

  const request = async (path, options) => {
    if (!(await live.current.ensureToken())) throw new Error('login');
    const res = await api(path, options);
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'HTTP ' + res.status);
    return data;
  };
  const write = (path, method, body) =>
    request(path, {
      method,
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(body),
    });
  const allowed = async (kind) => {
    if (Platform.OS !== 'android') return true;
    const list = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
    if (kind === 'video') list.push(PermissionsAndroid.PERMISSIONS.CAMERA);
    const r = await PermissionsAndroid.requestMultiple(list);
    return list.every((p) => r[p] === 'granted');
  };

  callControl.start = async (kind) => {
    if (live.current.call || starting.current || !peer) return;
    starting.current = true;
    try {
      if (await allowed(kind)) {
        const rows = await write('calls', 'POST', { caller_id: myId, callee_id: peer.id, kind });
        setMic(true);
        setCall({ row: rows[0], name: peer.username });
      }
    } catch (e) {
      Alert.alert('Appel impossible', 'Cette personne doit d’abord t’avoir envoyé un message. ' + e.message);
    }
    starting.current = false;
  };

  const finish = (c) => {
    setCall(null);
    const status = c.row.callee_id === myId && c.row.status === 'ringing' ? 'rejected' : 'ended';
    write('calls?id=eq.' + c.row.id, 'PATCH', { status }).catch(() => {});
  };

  const accept = async () => {
    const c = live.current.call;
    try {
      if (!(await allowed(c.row.kind))) return;
      const rows = await write('calls?id=eq.' + c.row.id, 'PATCH', { status: 'accepted' });
      setMic(true);
      setCall(rows[0] ? { ...c, row: rows[0] } : null);
    } catch (e) {
      Alert.alert('Appel impossible', e.message);
    }
  };

  const check = async () => {
    const c = live.current.call;
    if (!c) {
      const since = new Date(Date.now() - 45000).toISOString();
      const rows = await request('calls?select=*&callee_id=eq.' + myId +
        '&status=eq.ringing&created_at=gt.' + since + '&order=created_at.desc&limit=1');
      if (!rows[0]) return;
      const who = await request('profiles?select=username&id=eq.' + rows[0].caller_id);
      if (!live.current.call) setCall({ row: rows[0], name: who[0] ? who[0].username : '...' });
      return;
    }
    const rows = await request('calls?select=*&id=eq.' + c.row.id);
    const row = rows[0];
    if (!live.current.call || live.current.call.row.id !== c.row.id) return;
    if (!row || row.status === 'ended' || row.status === 'rejected') {
      setCall(null);
    } else if (row.status === 'accepted' && !c.token) {
      const token = await live.current.getToken('call-' + row.id, true);
      if (live.current.call && live.current.call.row.id === row.id) setCall({ ...c, row, token });
    } else if (row.status === 'ringing' && Date.now() - Date.parse(row.created_at) > 45000) {
      finish(c);
    }
  };

  const checkRef = useRef(check);
  checkRef.current = check;
  const callId = call ? call.row.id : null;
  useEffect(() => {
    setFocus(null);
  }, [callId]);
  useEffect(() => {
    if (!myId) return;
    let running = false;
    const timer = setInterval(async () => {
      if (running) return;
      running = true;
      try {
        await checkRef.current();
      } catch (e) {
        // offline, try again
      }
      running = false;
    }, callId ? 2000 : 5000);
    return () => clearInterval(timer);
  }, [myId, callId]);

  // ring tone and vibration while the phone is ringing (app open)
  const ringing = !!call && call.row.status === 'ringing';
  const incomingNow = ringing && call.row.callee_id === myId;
  useEffect(() => {
    if (!ringing) return;
    let player = null;
    try {
      player = createVideoPlayer(require('./assets/ring.wav'));
      player.loop = true;
      player.volume = incomingNow ? 1 : 0.4;
      player.play();
    } catch (e) {
      // no sound available
    }
    if (incomingNow) Vibration.vibrate([0, 700, 500], true);
    return () => {
      Vibration.cancel();
      try {
        player && player.release();
      } catch (e) {
        // already released
      }
    };
  }, [ringing, incomingNow]);

  if (!call) return null;
  const incoming = call.row.callee_id === myId && call.row.status === 'ringing';
  const round = (color) => ({
    width: 70, height: 70, borderRadius: 35, marginHorizontal: 24,
    alignItems: 'center', justifyContent: 'center', backgroundColor: color,
  });

  return (
    <Modal visible animationType="slide" onRequestClose={() => finish(call)}>
      <View style={{ flex: 1, backgroundColor: '#080808', paddingTop: focus ? 36 : 48, paddingBottom: 24 }}>
        {!focus || !call.token ? (
          <View style={{ marginBottom: 8 }}>
            <Text style={{ color: '#FFFFFF', fontSize: 24, textAlign: 'center' }}>@{call.name}</Text>
            <Text style={{ color: '#AAAAAA', textAlign: 'center', marginTop: 8 }}>
              {incoming
                ? (call.row.kind === 'video' ? 'Appel vidéo entrant…' : 'Appel vocal entrant…')
                : call.token ? 'En communication' : 'Connexion…'}
            </Text>
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          {call.token ? (
            <RoomStage serverUrl={LIVEKIT_URL} token={call.token}
              kind={call.row.kind} mic={mic} cam={true}
              callMode={call.row.kind === 'video'} callFocus={focus} onFocus={setFocus}
              flip={call.row.kind === 'video'} />
          ) : null}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'center', marginTop: 12 }}>
          {call.row.kind === 'video' && call.token ? (
            <TouchableOpacity onPress={() => setFocus(focus ? null : 'remote')}
              style={[round('#333333'), { marginHorizontal: 12 }]}>
              <Text style={{ fontSize: 26 }}>{focus ? '◫' : '⛶'}</Text>
            </TouchableOpacity>
          ) : null}
          {incoming ? (
            <TouchableOpacity onPress={accept} style={round('#16A34A')}>
              <Text style={{ fontSize: 28 }}>📞</Text>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity onPress={() => setMic(!mic)} style={[round('#333333'), { marginHorizontal: 12 }]}>
              <Text style={{ fontSize: 28 }}>{mic ? '🎙️' : '🔇'}</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => finish(call)} style={[round('#DC2626'), { marginHorizontal: 12 }]}>
            <Text style={{ fontSize: 28 }}>📵</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// notifications list (bell in the header)
const noteAgo = (iso) => {
  const sec = (Date.now() - Date.parse(iso)) / 1000;
  if (sec < 60) return 'maintenant';
  if (sec < 3600) return Math.floor(sec / 60) + ' min';
  if (sec < 86400) return Math.floor(sec / 3600) + ' h';
  return Math.floor(sec / 86400) + ' j';
};

function noteText(n, name) {
  const who = '@' + name;
  if (n.type === 'message') return who + ' t’a écrit : ' + n.info;
  if (n.type === 'call') return who + (n.info === 'video' ? ' t’a appelé en vidéo' : ' t’a appelé');
  if (n.type === 'like') return who + ' a aimé ta vidéo';
  if (n.type === 'reaction') return who + ' a réagi ' + n.info + ' à ta vidéo';
  if (n.type === 'battle') return who + (n.info === 'start' ? ' a accepté ton défi ⚔️' : ' te défie en Battle ⚔️');
  if (n.type === 'comment') return who + ' a commenté : ' + n.info;
  return who + ' te suit maintenant';
}

const NOTE_ICONS = { battle: '⚔️', message: '💬', call: '📞', like: '❤️', reaction: '😍', comment: '🗨️', follow: '👤' };

function NotesBell({ myId, ensureToken, openChat }) {
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [names, setNames] = useState({});
  const [fresh, setFresh] = useState({});

  const request = async (path, options) => {
    if (!(await ensureToken())) throw new Error('login');
    const res = await api(path, options);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.status === 204 ? null : res.json();
  };

  const count = async () => {
    try {
      const rows = await request('notifications?select=id&read=eq.false&limit=100');
      setUnread(rows ? rows.length : 0);
    } catch (e) {
      // offline
    }
  };

  useEffect(() => {
    if (!myId) {
      setUnread(0);
      return;
    }
    count();
    const timer = setInterval(count, 45000);
    return () => clearInterval(timer);
  }, [myId]);

  const show = async () => {
    setOpen(true);
    try {
      const rows = (await request('notifications?select=*&order=created_at.desc&limit=50')) || [];
      const ids = [...new Set(rows.map((r) => r.actor_id).filter(Boolean))];
      if (ids.length) {
        const people = await request('profiles?select=id,username&id=in.(' + ids.join(',') + ')');
        const map = {};
        people.forEach((p) => (map[p.id] = p.username));
        setNames(map);
      }
      const isNew = {};
      rows.forEach((r) => (isNew[r.id] = !r.read));
      setFresh(isNew);
      setItems(rows);
      if (rows.some((r) => !r.read)) {
        setUnread(0);
        await request('notifications?read=eq.false', {
          method: 'PATCH',
          body: JSON.stringify({ read: true }),
        });
      }
    } catch (e) {
      // keep what is shown
    }
  };

  return (
    <>
      <TouchableOpacity onPress={show}>
        <Ionicons name="notifications-outline" size={26} color="#FFFFFF" />
        {unread > 0 ? (
          <View style={styles.bellBadge}>
            <Text style={styles.badgeText}>{unread > 9 ? '9+' : unread}</Text>
          </View>
        ) : null}
      </TouchableOpacity>
      <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, backgroundColor: '#080808', paddingTop: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <Text style={{ flex: 1, color: '#FFFFFF', fontSize: 22, fontWeight: '700' }}>Notifications</Text>
            <TouchableOpacity onPress={() => setOpen(false)}>
              <Text style={{ color: '#FFFFFF', fontSize: 24 }}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView>
            {items.length === 0 ? (
              <Text style={{ color: '#888888', textAlign: 'center', marginTop: 60 }}>
                Aucune notification pour le moment
              </Text>
            ) : null}
            {items.map((n) => {
              const name = names[n.actor_id] || '...';
              const chat = n.type === 'message' || n.type === 'call' || n.type === 'battle';
              return (
                <TouchableOpacity
                  key={n.id}
                  disabled={!chat}
                  onPress={() => {
                    setOpen(false);
                    if (n.type === 'battle') battleControl.open && battleControl.open(Number(n.video_id));
                    else openChat(n.actor_id, name);
                  }}
                  style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12,
                    paddingHorizontal: 16, backgroundColor: fresh[n.id] ? '#1B1230' : 'transparent' }}
                >
                  <Text style={{ fontSize: 26, marginRight: 12 }}>{NOTE_ICONS[n.type] || '🔔'}</Text>
                  <Text style={{ flex: 1, color: '#FFFFFF' }} numberOfLines={2}>{noteText(n, name)}</Text>
                  <Text style={{ color: '#888888', marginLeft: 8 }}>{noteAgo(n.created_at)}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}

// battles between videos
const battleControl = { hub: null, open: null };

// two live cameras side by side for a duel
function DuelTiles({ aId, bId, aName, bName, lead, onTap, canFlip }) {
  const cams = useTracks([Track.Source.Camera]).filter((tr) => isTrackReference(tr));
  const tile = (id, name, side, color) => {
    const tr = cams.find((c) => c.participant.identity === id);
    return (
      <TouchableOpacity activeOpacity={1} onPress={() => onTap(side)}
        style={{ flex: 1, backgroundColor: '#12101C', borderWidth: 3, borderColor: lead === side ? color : 'transparent',
          overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {tr ? (
          <VideoTrack trackRef={tr} style={StyleSheet.absoluteFill} objectFit="cover" />
        ) : (
          <View style={{ alignItems: 'center' }}>
            <ActivityIndicator color={color} />
            <Text style={{ color: '#AAAAAA', marginTop: 8 }}>en attente…</Text>
          </View>
        )}
        <View style={{ position: 'absolute', left: 6, bottom: 6, flexDirection: 'row', alignItems: 'center',
          backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10 }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{lead === side ? '👑 ' : ''}@{name}</Text>
        </View>
      </TouchableOpacity>
    );
  };
  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#000000' }}>
      {tile(aId, aName, 'a', '#EC4899')}
      <View style={{ width: 2, backgroundColor: '#000000' }} />
      {tile(bId, bName, 'b', '#3B82F6')}
      {canFlip ? <FlipButton always style={{ position: 'absolute', top: 8, right: 8 }} /> : null}
    </View>
  );
}

function BattleLayer({ myId, ensureToken, getToken, onOpenChange }) {
  const [view, setView] = useState(null);
  useEffect(() => {
    if (onOpenChange) onOpenChange(view !== null);
  }, [view]);
  const [invites, setInvites] = useState([]);
  const [running, setRunning] = useState([]);
  const [names, setNames] = useState({});
  const [videos, setVideos] = useState([]);
  const [target, setTarget] = useState(null);
  const [nameInput, setNameInput] = useState('');
  const [pickFor, setPickFor] = useState(null);
  const [cur, setCur] = useState(null);
  const [score, setScore] = useState({ status: 'active', a: 0, b: 0, left: 0 });
  const [extra, setExtra] = useState({ a: 0, b: 0 });
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [duelToken, setDuelToken] = useState(null);
  const [friends, setFriends] = useState([]);
  const pending = useRef({ a: 0, b: 0 });
  const endAt = useRef(0);

  const call = async (path, options) => {
    if (!(await ensureToken())) throw new Error('Connecte-toi d’abord');
    const res = await api(path, options);
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    if (!res.ok) throw new Error((data && (data.message || data.error)) || 'HTTP ' + res.status);
    return data;
  };
  const rpc = (name, body) => call('rpc/' + name, { method: 'POST', body: JSON.stringify(body) });
  const fail = (e) => Alert.alert('Battle', e.message);

  const loadHub = async () => {
    try {
      const now = new Date().toISOString();
      const inv = await call('battles?select=*&opponent_id=eq.' + myId + '&status=eq.invited&order=created_at.desc&limit=10');
      const act = await call('battles?select=*&status=eq.active&ends_at=gt.' + now + '&order=ends_at.asc&limit=10');
      setInvites(inv);
      setRunning(act);
      try {
        setFriends((await rpc('friends_list', {})) || []);
      } catch (e) {
        // friends are optional
      }
      const ids = [...new Set([...inv, ...act].flatMap((b) => [b.challenger_id, b.opponent_id]))];
      if (ids.length) {
        const people = await call('profiles?select=id,username&id=in.(' + ids.join(',') + ')');
        const map = {};
        people.forEach((p) => (map[p.id] = p.username));
        setNames(map);
      }
    } catch (e) {
      // keep what is shown
    }
  };

  const startPick = async () => {
    try {
      const rows = await call('videos?select=id,description&user_id=eq.' + myId + '&order=created_at.desc&limit=20');
      setVideos(rows || []);
      setView('pick');
    } catch (e) {
      fail(e);
    }
  };

  const openBattle = async (id) => {
    try {
      const rows = await call('battles?select=*&id=eq.' + id);
      const b = rows && rows[0];
      if (!b) return;
      if (b.status === 'invited') {
        if (b.opponent_id === myId) {
          if (b.kind === 'live') {
            await rpc('battle_accept_live', { p_battle: b.id });
            await openBattle(b.id);
            return;
          }
          setPickFor({ mode: 'accept', battle: b });
          await startPick();
        } else {
          Alert.alert('Battle', 'En attente que ton adversaire accepte le défi…');
        }
        return;
      }
      if (b.kind === 'live' && b.status === 'active') {
        const people = await call('profiles?select=id,username&id=in.(' + b.challenger_id + ',' + b.opponent_id + ')');
        const map = {};
        people.forEach((p) => (map[p.id] = p.username));
        setNames((old) => ({ ...old, ...map }));
        const player = b.challenger_id === myId || b.opponent_id === myId;
        if (player && battleControl.beforeDuel) battleControl.beforeDuel();
        setDuelToken(await getToken('battle-' + b.id, player));
        pending.current = { a: 0, b: 0 };
        setExtra({ a: 0, b: 0 });
        setScore({ status: 'active', a: 0, b: 0, left: 0 });
        setCur({ battle: b });
        setView('watch');
        return;
      }
      if (b.status !== 'active' || !b.opponent_video) {
        Alert.alert('Battle', 'Ce défi n’est plus disponible.');
        return;
      }
      const vids = await call('videos?select=id,username,video_url&id=in.(' + b.challenger_video + ',' + b.opponent_video + ')');
      const byId = {};
      vids.forEach((v) => (byId[String(v.id)] = v));
      pending.current = { a: 0, b: 0 };
      setExtra({ a: 0, b: 0 });
      setScore({ status: 'active', a: 0, b: 0, left: 0 });
      setCur({ battle: b, a: byId[b.challenger_video], b: byId[b.opponent_video] });
      setView('watch');
    } catch (e) {
      fail(e);
    }
  };

  battleControl.hub = () => {
    if (!myId) {
      Alert.alert('Battle', 'Connecte-toi d’abord');
      return;
    }
    setView('hub');
    loadHub();
  };
  battleControl.open = (id) => {
    if (myId) openBattle(id);
  };

  const challenge = async (mode, picked) => {
    const name = nameInput.trim().replace(/^@/, '');
    if (!picked && !name) return;
    try {
      const rows = picked
        ? [picked]
        : await call('profiles?select=id,username&username=eq.' + encodeURIComponent(name) + '&limit=1');
      if (!rows[0] || rows[0].id === myId) {
        Alert.alert('Battle', 'Utilisateur introuvable.');
        return;
      }
      if (mode === 'live') {
        await rpc('battle_create_live', { p_opponent: rows[0].id });
        Alert.alert('Battle', 'Défi envoyé à @' + rows[0].username + ' 🎥\nQuand il accepte, ouvre la notification pour lancer le duel.');
        setNameInput('');
        loadHub();
        return;
      }
      setTarget({ id: rows[0].id, name: rows[0].username });
      setPickFor({ mode: 'create' });
      await startPick();
    } catch (e) {
      fail(e);
    }
  };

  const chooseVideo = async (video) => {
    if (busy) return;
    setBusy(true);
    try {
      if (pickFor.mode === 'accept') {
        await rpc('battle_respond', { p_battle: pickFor.battle.id, p_accept: true, p_video: String(video.id) });
        await openBattle(pickFor.battle.id);
      } else {
        await rpc('battle_create', { p_opponent: target.id, p_video: String(video.id) });
        Alert.alert('Battle', 'Défi envoyé à @' + target.name);
        setNameInput('');
        setView('hub');
        loadHub();
      }
    } catch (e) {
      fail(e);
    }
    setBusy(false);
  };

  const decline = async (b) => {
    try {
      await rpc('battle_respond', { p_battle: b.id, p_accept: false, p_video: null });
      loadHub();
    } catch (e) {
      fail(e);
    }
  };

  useEffect(() => {
    if (view !== 'watch' || !cur) return;
    let stop = false;
    const id = cur.battle.id;
    const tick = async () => {
      try {
        const st = await rpc('battle_state', { p_battle: id });
        if (stop || !st) return;
        setScore(st);
        endAt.current = Date.now() + st.left * 1000;
        setExtra({ a: pending.current.a, b: pending.current.b });
      } catch (e) {
        // try again
      }
    };
    tick();
    const poll = setInterval(tick, 3000);
    const clock = setInterval(() => setSeconds(Math.max(0, Math.round((endAt.current - Date.now()) / 1000))), 500);
    const flush = setInterval(async () => {
      for (const side of ['a', 'b']) {
        const n = Math.min(pending.current[side], 10);
        if (n > 0) {
          pending.current[side] -= n;
          try {
            await rpc('battle_vote', { p_battle: id, p_side: side, p_count: n });
          } catch (e) {
            pending.current[side] = 0;
          }
        }
      }
    }, 1500);
    return () => {
      stop = true;
      clearInterval(poll);
      clearInterval(clock);
      clearInterval(flush);
    };
  }, [view, cur]);

  const close = () => {
    setView(null);
    setCur(null);
    setDuelToken(null);
  };
  battleControl.watch = (id) => openBattle(id);
  const dark = { flex: 1, backgroundColor: '#080808', paddingTop: 44 };
  const white = { color: '#FFFFFF' };
  const button = (color) => ({ backgroundColor: color, borderRadius: 14, paddingVertical: 10, paddingHorizontal: 16 });

  if (!view) return null;

  if (view === 'pick') {
    return (
      <Modal visible animationType="slide" onRequestClose={() => setView('hub')}>
        <View style={dark}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
            <Text style={[white, { flex: 1, fontSize: 20, fontWeight: '700' }]}>
              {pickFor && pickFor.mode === 'accept' ? 'Choisis ta vidéo pour le duel' : 'Ta vidéo contre @' + (target ? target.name : '')}
            </Text>
            <TouchableOpacity onPress={() => setView('hub')}>
              <Text style={[white, { fontSize: 24 }]}>✕</Text>
            </TouchableOpacity>
          </View>
          <ScrollView>
            {videos.length === 0 ? (
              <Text style={{ color: '#888888', textAlign: 'center', marginTop: 50 }}>Tu n’as pas encore de vidéo.</Text>
            ) : null}
            {videos.map((v) => (
              <TouchableOpacity key={v.id} onPress={() => chooseVideo(v)} disabled={busy}
                style={{ padding: 16, borderBottomWidth: 1, borderBottomColor: '#222222' }}>
                <Text style={white} numberOfLines={2}>🎬 {v.description || 'Vidéo #' + v.id}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
    );
  }

  if (view === 'watch' && cur && cur.battle.kind === 'live') {
    const bt = cur.battle;
    const a = score.a + extra.a;
    const b = score.b + extra.b;
    const total = Math.max(a + b, 1);
    const isPlayer = bt.challenger_id === myId || bt.opponent_id === myId;
    const finished = score.status === 'finished';
    const lead = a === b ? null : a > b ? 'a' : 'b';
    const aName = names[bt.challenger_id] || '...';
    const bName = names[bt.opponent_id] || '...';
    const boost = !finished && seconds > 0 && seconds <= 30;
    const vote = (side) => {
      if (isPlayer || finished) return;
      pending.current[side] += 1;
      setExtra((e) => ({ ...e, [side]: e[side] + 1 }));
      if (heartControl.fire) heartControl.fire(side === 'a' ? '💖' : '💙');
    };
    return (
      <Modal visible animationType="slide" statusBarTranslucent onRequestClose={close}>
        <View style={{ flex: 1, backgroundColor: '#06030F', paddingTop: 40 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: 8 }}>
            <Text style={[white, { flex: 1, fontSize: 18, fontWeight: '900', letterSpacing: 1 }]}>⚔️ VYRA BATTLE</Text>
            <Text style={[white, { fontSize: 20, fontWeight: '800', marginRight: 14 }]}>
              {finished ? 'Terminé' : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')}
            </Text>
            <TouchableOpacity onPress={close}>
              <Text style={[white, { fontSize: 24 }]}>✕</Text>
            </TouchableOpacity>
          </View>

          <View style={{ paddingHorizontal: 14 }}>
            <View style={{ flexDirection: 'row', height: 22, borderRadius: 11, overflow: 'hidden', backgroundColor: '#222222' }}>
              <View style={{ flex: a / total, backgroundColor: '#EC4899' }} />
              <View style={{ flex: b / total, backgroundColor: '#3B82F6' }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4, marginBottom: 6 }}>
              <Text style={[white, { fontSize: 20, fontWeight: '900' }]}>{lead === 'a' ? '👑 ' : ''}{a}</Text>
              {boost ? <Text style={{ color: '#FACC15', fontWeight: '900' }}>⚡ x2 · DERNIÈRES 30 s</Text> : null}
              <Text style={[white, { fontSize: 20, fontWeight: '900' }]}>{b}{lead === 'b' ? ' 👑' : ''}</Text>
            </View>
          </View>

          <View style={{ height: Math.round(Dimensions.get('window').height * 0.5) }}>
            {duelToken ? (
              <RoomStage
                serverUrl={LIVEKIT_URL}
                token={duelToken}
                kind="video"
                mic={isPlayer}
                cam={isPlayer}
                custom={
                  <DuelTiles aId={bt.challenger_id} bId={bt.opponent_id} aName={aName} bName={bName}
                    lead={lead} onTap={vote} canFlip={isPlayer} />
                }
              />
            ) : (
              <ActivityIndicator color="#A855F7" style={{ marginTop: 60 }} />
            )}
          </View>

          <View style={{ flex: 1, padding: 14, justifyContent: 'center' }}>
            {isPlayer ? (
              <Text style={{ color: '#AAAAAA', textAlign: 'center' }}>
                Tu es en direct ! Les spectateurs te soutiennent avec des cœurs 💖
              </Text>
            ) : finished ? null : (
              <View style={{ flexDirection: 'row' }}>
                <TouchableOpacity onPress={() => vote('a')}
                  style={{ flex: 1, backgroundColor: '#EC4899', borderRadius: 18, padding: 14, alignItems: 'center', marginRight: 8 }}>
                  <Text style={{ fontSize: 26 }}>💖</Text>
                  <Text style={[white, { fontWeight: '800' }]} numberOfLines={1}>@{aName}</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => vote('b')}
                  style={{ flex: 1, backgroundColor: '#3B82F6', borderRadius: 18, padding: 14, alignItems: 'center', marginLeft: 8 }}>
                  <Text style={{ fontSize: 26 }}>💙</Text>
                  <Text style={[white, { fontWeight: '800' }]} numberOfLines={1}>@{bName}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 120 }}>
            <HeartRain />
          </View>

          {finished ? (
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(6,3,15,0.88)',
              alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 80 }}>{a === b ? '🤝' : '👑'}</Text>
              <Text style={[white, { fontSize: 26, fontWeight: '900', marginTop: 10 }]}>
                {a === b ? 'Égalité !' : '@' + (a > b ? aName : bName) + ' gagne !'}
              </Text>
              <Text style={{ color: '#AAAAAA', marginTop: 8 }}>{a} – {b}</Text>
              <TouchableOpacity onPress={close} style={[button('#A855F7'), { marginTop: 24 }]}>
                <Text style={[white, { fontWeight: '800' }]}>Fermer</Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>
      </Modal>
    );
  }

  if (view === 'watch' && cur) {
    const a = score.a + extra.a;
    const b = score.b + extra.b;
    const total = Math.max(a + b, 1);
    const isPlayer = cur.battle.challenger_id === myId || cur.battle.opponent_id === myId;
    const finished = score.status === 'finished';
    const pane = (side, v, color) => (
      <View style={{ flex: 1, backgroundColor: '#111111', overflow: 'hidden' }}>
        {v ? <VideoPlayer url={v.video_url} active muted={side === 'b'} /> : null}
        <View style={{ position: 'absolute', left: 8, bottom: 8, right: 8, flexDirection: 'row', alignItems: 'center' }}>
          <Text style={[white, { flex: 1, fontWeight: '700' }]} numberOfLines={1}>@{v ? v.username : '...'}</Text>
          {!isPlayer && !finished ? (
            <TouchableOpacity onPress={() => {
              pending.current[side] += 1;
              setExtra((e) => ({ ...e, [side]: e[side] + 1 }));
            }} style={{ width: 54, height: 54, borderRadius: 27, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontSize: 26 }}>❤️</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>
    );
    return (
      <Modal visible animationType="slide" onRequestClose={close}>
        <View style={dark}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 10 }}>
            <Text style={[white, { flex: 1, fontSize: 20, fontWeight: '800' }]}>⚔️ BATTLE</Text>
            <Text style={[white, { fontSize: 20, fontWeight: '700', marginRight: 16 }]}>
              {finished ? 'Terminé' : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')}
            </Text>
            <TouchableOpacity onPress={close}>
              <Text style={[white, { fontSize: 24 }]}>✕</Text>
            </TouchableOpacity>
          </View>
          <View style={{ flex: 1, flexDirection: 'row' }}>
            {pane('a', cur.a, '#EC4899')}
            <View style={{ width: 2, backgroundColor: '#000000' }} />
            {pane('b', cur.b, '#3B82F6')}
          </View>
          <View style={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', height: 14, borderRadius: 7, overflow: 'hidden', backgroundColor: '#222222' }}>
              <View style={{ flex: a / total, backgroundColor: '#EC4899' }} />
              <View style={{ flex: b / total, backgroundColor: '#3B82F6' }} />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 }}>
              <Text style={[white, { fontSize: 20, fontWeight: '800' }]}>{a}</Text>
              <Text style={[white, { fontSize: 20, fontWeight: '800' }]}>{b}</Text>
            </View>
            {finished ? (
              <Text style={[white, { textAlign: 'center', fontSize: 20, marginTop: 8 }]}>
                {a === b ? 'Égalité 🤝' : '🏆 Gagnant : @' + (a > b ? cur.a : cur.b).username}
              </Text>
            ) : (
              <Text style={{ color: '#888888', textAlign: 'center', marginTop: 8 }}>
                {isPlayer ? 'Tu participes à ce duel' : 'Touche ❤️ pour soutenir ta vidéo (60 max)'}
              </Text>
            )}
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible animationType="slide" onRequestClose={close}>
      <View style={dark}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
          <Text style={[white, { flex: 1, fontSize: 22, fontWeight: '800' }]}>⚔️ Battle</Text>
          <TouchableOpacity onPress={close}>
            <Text style={[white, { fontSize: 24 }]}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          <Text style={[white, { fontWeight: '700', marginBottom: 8 }]}>Défier un ami</Text>
          {friends.length === 0 ? (
            <Text style={{ color: '#888888', marginBottom: 16 }}>
              Pas encore d’amis (deux personnes qui se suivent). Utilise la recherche ci-dessous.
            </Text>
          ) : null}
          {[...friends].sort((x, y) => Number(y.online) - Number(x.online)).map((f) => (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, marginRight: 10,
                backgroundColor: f.online ? '#22C55E' : '#6B7280' }} />
              <Text style={[white, { flex: 1, fontWeight: '700' }]} numberOfLines={1}>@{f.username}</Text>
              <TouchableOpacity onPress={() => challenge('live', f)} style={[button('#EC4899'), { marginRight: 8 }]}>
                <Text style={[white, { fontWeight: '800' }]}>🎥</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => challenge('video', f)} style={button('#7C3AED')}>
                <Text style={[white, { fontWeight: '800' }]}>🎞️</Text>
              </TouchableOpacity>
            </View>
          ))}
          <Text style={[white, { fontWeight: '700', marginTop: 12, marginBottom: 8 }]}>Ou chercher par pseudo</Text>
          <View style={{ flexDirection: 'row', marginBottom: 24 }}>
            <TextInput
              style={{ flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, color: '#FFFFFF', backgroundColor: '#1C1C1E' }}
              placeholder="@pseudo"
              placeholderTextColor="#888888"
              autoCapitalize="none"
              value={nameInput}
              onChangeText={setNameInput}
            />
            <View style={{ marginLeft: 8, justifyContent: 'center' }}>
              <TouchableOpacity onPress={() => challenge('live')} style={[button('#EC4899'), { marginBottom: 6 }]}>
                <Text style={[white, { fontWeight: '800' }]}>🎥 En direct</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => challenge('video')} style={button('#7C3AED')}>
                <Text style={[white, { fontWeight: '700' }]}>🎞️ Vidéo</Text>
              </TouchableOpacity>
            </View>
          </View>

          <Text style={[white, { fontWeight: '700', marginBottom: 8 }]}>Invitations reçues</Text>
          {invites.length === 0 ? <Text style={{ color: '#888888', marginBottom: 24 }}>Aucune invitation</Text> : null}
          {invites.map((b) => (
            <View key={b.id} style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 12 }}>
              <Text style={[white, { flex: 1 }]}>⚔️ @{names[b.challenger_id] || '...'} te défie{b.kind === 'live' ? ' en direct 🎥' : ''}</Text>
              <TouchableOpacity onPress={() => openBattle(b.id)} style={button('#16A34A')}>
                <Text style={[white, { fontWeight: '700' }]}>Accepter</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => decline(b)} style={[button('#333333'), { marginLeft: 8 }]}>
                <Text style={white}>Refuser</Text>
              </TouchableOpacity>
            </View>
          ))}

          <Text style={[white, { fontWeight: '700', marginTop: 12, marginBottom: 8 }]}>Duels en cours</Text>
          {running.length === 0 ? <Text style={{ color: '#888888' }}>Aucun duel pour le moment</Text> : null}
          {running.map((b) => (
            <TouchableOpacity key={b.id} onPress={() => openBattle(b.id)}
              style={{ padding: 14, borderRadius: 14, backgroundColor: '#1C1C1E', marginBottom: 8 }}>
              <Text style={white}>
                @{names[b.challenger_id] || '...'}  ⚔️  @{names[b.opponent_id] || '...'}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- helpers for database calls ----------
async function dbCall(ensureToken, path, options) {
  if (!(await ensureToken())) throw new Error('Connecte-toi d’abord');
  const res = await api(path, options);
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error((data && (data.message || data.error)) || 'HTTP ' + res.status);
  return data;
}
const dbRpc = (ensureToken, name, body) =>
  dbCall(ensureToken, 'rpc/' + name, { method: 'POST', body: JSON.stringify(body || {}) });

// deletes a video (own video or admin) and its file in the storage
async function removeVideo(video, admin, ensureToken) {
  const numeric = Number(String(video.id).replace(/^r/, ''));
  const url = await dbRpc(
    ensureToken,
    admin ? 'admin_delete_video' : 'delete_my_video',
    admin ? { p_video: numeric, p_reason: 'admin' } : { p_video: numeric }
  );
  const marker = '/object/public/videos/';
  const at = url ? String(url).indexOf(marker) : -1;
  if (at >= 0) {
    const token = await ensureToken();
    await fetch(SUPABASE_URL + '/storage/v1/object/videos/' + String(url).slice(at + marker.length), {
      method: 'DELETE',
      headers: { apikey: SUPABASE_KEY, Authorization: 'Bearer ' + token },
    }).catch(() => {});
  }
}

const authPut = async (token, body) => {
  const res = await fetch(SUPABASE_URL + '/auth/v1/user', {
    method: 'PUT',
    headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify(body),
  });
  const d = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(d.msg || d.message || d.error_description || 'Erreur');
};

const NOTE_TYPES = [
  ['message', '💬 Messages'],
  ['call', '📞 Appels'],
  ['like', '❤️ J’aime'],
  ['reaction', '😍 Réactions'],
  ['comment', '🗨️ Commentaires'],
  ['follow', '👤 Nouveaux abonnés'],
  ['battle', '⚔️ Battle'],
];
const LEGAL_URL = 'https://boubasaadi03-hash.github.io/VYRA/';

// ---------- settings ----------
function SettingsLayer({ open, onClose, lang, changeLang, blocked, people, unblockUser, logout,
  myId, myName, ensureToken, isAdmin, openAdmin, mine }) {
  const [muted, setMuted] = useState([]);
  const [name, setName] = useState('');
  const [pwd, setPwd] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !myId) return;
    setName(myName);
    setPwd('');
    dbCall(ensureToken, 'notification_prefs?select=muted&user_id=eq.' + myId)
      .then((rows) => setMuted(rows && rows[0] ? rows[0].muted || [] : []))
      .catch(() => {});
  }, [open, myId]);

  const toggle = async (type, on) => {
    const next = on ? muted.filter((x) => x !== type) : [...muted, type];
    setMuted(next);
    try {
      await dbCall(ensureToken, 'notification_prefs?on_conflict=user_id', {
        method: 'POST',
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
        body: JSON.stringify({ user_id: myId, muted: next }),
      });
    } catch (e) {
      Alert.alert('Paramètres', e.message);
    }
  };

  const saveName = async () => {
    const value = name.trim();
    if (value.length < 3 || value.length > 30) {
      Alert.alert('Nom', 'Entre 3 et 30 caractères.');
      return;
    }
    setBusy(true);
    try {
      await dbCall(ensureToken, 'profiles?id=eq.' + myId, {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ username: value }),
      });
      await authPut(await ensureToken(), { data: { username: value } });
      Alert.alert('Nom modifié', 'Redémarre VYRA pour tout mettre à jour.');
    } catch (e) {
      Alert.alert('Nom', e.message);
    }
    setBusy(false);
  };

  const savePassword = async () => {
    if (pwd.length < 6) {
      Alert.alert('Mot de passe', '6 caractères minimum.');
      return;
    }
    setBusy(true);
    try {
      await authPut(await ensureToken(), { password: pwd });
      setPwd('');
      Alert.alert('Mot de passe', 'Mot de passe modifié.');
    } catch (e) {
      Alert.alert('Mot de passe', e.message);
    }
    setBusy(false);
  };

  const wipe = async () => {
    setBusy(true);
    try {
      for (const v of mine) {
        try {
          await removeVideo(v, false, ensureToken);
        } catch (e) {
          // the server removes the rest
        }
      }
      await dbRpc(ensureToken, 'delete_my_account');
      onClose();
      logout();
    } catch (e) {
      Alert.alert('Suppression', e.message);
    }
    setBusy(false);
  };

  const deleteAccount = () =>
    Alert.alert('Supprimer mon compte', 'Tes vidéos, messages et données seront supprimés définitivement.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Continuer',
        style: 'destructive',
        onPress: () =>
          Alert.alert('Dernière confirmation', 'Cette action est irréversible.', [
            { text: 'Annuler', style: 'cancel' },
            { text: 'Supprimer définitivement', style: 'destructive', onPress: wipe },
          ]),
      },
    ]);

  const white = { color: '#FFFFFF' };
  const title = { color: '#A855F7', fontWeight: '800', marginTop: 28, marginBottom: 10 };
  const row = { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 };
  const input = { height: 44, borderRadius: 12, paddingHorizontal: 14, color: '#FFFFFF', backgroundColor: '#1C1C1E', flex: 1 };
  const pill = (color) => ({ backgroundColor: color, borderRadius: 12, paddingVertical: 11, paddingHorizontal: 14, marginLeft: 8 });

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#080808', paddingTop: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
          <Text style={[white, { flex: 1, fontSize: 22, fontWeight: '800' }]}>⚙️ Paramètres</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={[white, { fontSize: 24 }]}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          <Text style={[title, { marginTop: 0 }]}>COMPTE</Text>
          <View style={row}>
            <TextInput style={input} value={name} onChangeText={setName} placeholder="Nom d’utilisateur"
              placeholderTextColor="#777777" autoCapitalize="none" />
            <TouchableOpacity style={pill('#A855F7')} onPress={saveName} disabled={busy}>
              <Text style={[white, { fontWeight: '700' }]}>OK</Text>
            </TouchableOpacity>
          </View>
          <View style={row}>
            <TextInput style={input} value={pwd} onChangeText={setPwd} placeholder="Nouveau mot de passe"
              placeholderTextColor="#777777" secureTextEntry autoCapitalize="none" />
            <TouchableOpacity style={pill('#A855F7')} onPress={savePassword} disabled={busy}>
              <Text style={[white, { fontWeight: '700' }]}>OK</Text>
            </TouchableOpacity>
          </View>

          <Text style={title}>NOTIFICATIONS</Text>
          {NOTE_TYPES.map(([type, label]) => (
            <View key={type} style={row}>
              <Text style={[white, { flex: 1 }]}>{label}</Text>
              <Switch value={!muted.includes(type)} onValueChange={(on) => toggle(type, on)}
                trackColor={{ true: '#A855F7', false: '#3A3A3C' }} thumbColor="#FFFFFF" />
            </View>
          ))}

          <Text style={title}>CONFIDENTIALITÉ</Text>
          {Object.keys(blocked).filter((k) => blocked[k]).length === 0 ? (
            <Text style={{ color: '#888888' }}>Aucun utilisateur bloqué</Text>
          ) : (
            Object.keys(blocked).filter((k) => blocked[k]).map((bid) => {
              const pe = people.find((x) => x.id === bid);
              return (
                <View key={bid} style={row}>
                  <Text style={[white, { flex: 1 }]}>@{pe ? pe.username : bid.slice(0, 8)}</Text>
                  <TouchableOpacity style={pill('#333333')} onPress={() => unblockUser(bid)}>
                    <Text style={white}>Débloquer</Text>
                  </TouchableOpacity>
                </View>
              );
            })
          )}

          <Text style={title}>LANGUE</Text>
          <View style={{ flexDirection: 'row' }}>
            {[['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']].map(([code, label]) => (
              <TouchableOpacity key={code} onPress={() => changeLang(code)}
                style={[pill(lang === code ? '#A855F7' : '#1C1C1E'), { marginLeft: 0, marginRight: 8 }]}>
                <Text style={white}>{label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={title}>À PROPOS</Text>
          <Text style={{ color: '#888888', marginBottom: 8 }}>VYRA · Global Video Social Platform</Text>
          <TouchableOpacity onPress={() => Linking.openURL(LEGAL_URL + 'terms.html')} style={row}>
            <Text style={white}>📄 Conditions d’utilisation</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => Linking.openURL(LEGAL_URL + 'privacy.html')} style={row}>
            <Text style={white}>🔒 Politique de confidentialité</Text>
          </TouchableOpacity>

          {isAdmin ? (
            <>
              <Text style={title}>ADMINISTRATION</Text>
              <TouchableOpacity onPress={openAdmin} style={[pill('#7C3AED'), { marginLeft: 0, alignSelf: 'flex-start' }]}>
                <Text style={[white, { fontWeight: '700' }]}>🛡️ Ouvrir la page admin</Text>
              </TouchableOpacity>
            </>
          ) : null}

          <Text style={title}>SESSION</Text>
          <TouchableOpacity onPress={logout} style={[pill('#333333'), { marginLeft: 0, alignSelf: 'flex-start' }]}>
            <Text style={white}>Se déconnecter</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={deleteAccount} disabled={busy}
            style={[pill('#7F1D1D'), { marginLeft: 0, alignSelf: 'flex-start', marginTop: 12 }]}>
            <Text style={[white, { fontWeight: '700' }]}>🗑 Supprimer mon compte</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- admin page ----------
function AdminLayer({ open, onClose, ensureToken }) {
  const [tab, setTab] = useState('stats');
  const [stats, setStats] = useState(null);
  const [reports, setReports] = useState([]);
  const [users, setUsers] = useState([]);
  const [search, setSearch] = useState('');
  const fail = (e) => Alert.alert('Admin', e.message);

  const load = async (which, q) => {
    try {
      if (which === 'stats') setStats(await dbRpc(ensureToken, 'admin_stats'));
      if (which === 'reports') {
        setReports((await dbCall(ensureToken, 'reports?select=*&status=eq.open&order=created_at.desc&limit=30')) || []);
      }
      if (which === 'users') {
        setUsers((await dbRpc(ensureToken, 'admin_list_users', { p_search: q || '', p_limit: 50 })) || []);
      }
    } catch (e) {
      fail(e);
    }
  };
  useEffect(() => {
    if (open) load(tab, search);
  }, [open, tab]);

  const resolve = async (r, status) => {
    try {
      await dbRpc(ensureToken, 'admin_resolve_report', { p_report: r.id, p_status: status, p_note: '' });
      load('reports');
    } catch (e) {
      fail(e);
    }
  };
  const ask = (text, fn) =>
    Alert.alert('Confirmer', text, [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Oui', style: 'destructive', onPress: fn },
    ]);
  const removeReported = (r) =>
    ask('Supprimer cette vidéo définitivement ?', async () => {
      try {
        await removeVideo({ id: r.target_id }, true, ensureToken);
        await resolve(r, 'actioned');
      } catch (e) {
        fail(e);
      }
    });
  const setBan = (id, banned) =>
    ask(banned ? 'Bannir cet utilisateur ?' : 'Lever le bannissement ?', async () => {
      try {
        await dbRpc(ensureToken, 'admin_set_ban', { p_user: id, p_banned: banned, p_reason: 'admin' });
        load('users', search);
      } catch (e) {
        fail(e);
      }
    });

  const white = { color: '#FFFFFF' };
  const small = (color) => ({ backgroundColor: color, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 12, marginRight: 8, marginTop: 8 });
  const LABELS = {
    users: 'Utilisateurs', users_7d: 'Nouveaux (7 j)', banned: 'Bannis', videos: 'Vidéos',
    videos_7d: 'Vidéos (7 j)', hidden_videos: 'Vidéos masquées', comments: 'Commentaires',
    likes: 'J’aime', open_reports: 'Signalements ouverts',
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#080808', paddingTop: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
          <Text style={[white, { flex: 1, fontSize: 22, fontWeight: '800' }]}>🛡️ Administration</Text>
          <TouchableOpacity onPress={onClose}>
            <Text style={[white, { fontSize: 24 }]}>✕</Text>
          </TouchableOpacity>
        </View>
        <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
          {[['stats', 'Stats'], ['reports', 'Signalements'], ['users', 'Utilisateurs']].map(([key, label]) => (
            <TouchableOpacity key={key} onPress={() => setTab(key)}
              style={{ paddingVertical: 8, paddingHorizontal: 14, borderRadius: 16, marginRight: 8,
                backgroundColor: tab === key ? '#A855F7' : '#1C1C1E' }}>
              <Text style={white}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          {tab === 'stats' && stats
            ? Object.keys(LABELS).map((k) => (
                <View key={k} style={{ flexDirection: 'row', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#1C1C1E' }}>
                  <Text style={[white, { flex: 1 }]}>{LABELS[k]}</Text>
                  <Text style={[white, { fontWeight: '800' }]}>{String(stats[k] != null ? stats[k] : '-')}</Text>
                </View>
              ))
            : null}

          {tab === 'reports' ? (
            reports.length === 0 ? (
              <Text style={{ color: '#888888', textAlign: 'center', marginTop: 40 }}>Aucun signalement ouvert 🎉</Text>
            ) : (
              reports.map((r) => (
                <View key={r.id} style={{ padding: 12, borderRadius: 14, backgroundColor: '#1C1C1E', marginBottom: 10 }}>
                  <Text style={[white, { fontWeight: '700' }]}>
                    {r.target_type} · {String(r.target_id).slice(0, 12)}
                  </Text>
                  <Text style={{ color: '#CCCCCC', marginTop: 4 }}>{r.reason}</Text>
                  {r.details ? <Text style={{ color: '#888888', marginTop: 4 }}>{r.details}</Text> : null}
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                    {r.target_type === 'video' ? (
                      <TouchableOpacity style={small('#B91C1C')} onPress={() => removeReported(r)}>
                        <Text style={white}>Supprimer la vidéo</Text>
                      </TouchableOpacity>
                    ) : null}
                    {r.target_type === 'user' ? (
                      <TouchableOpacity style={small('#B91C1C')} onPress={() => setBan(r.target_id, true)}>
                        <Text style={white}>Bannir</Text>
                      </TouchableOpacity>
                    ) : null}
                    <TouchableOpacity style={small('#166534')} onPress={() => resolve(r, 'actioned')}>
                      <Text style={white}>Traité</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={small('#333333')} onPress={() => resolve(r, 'dismissed')}>
                      <Text style={white}>Ignorer</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )
          ) : null}

          {tab === 'users' ? (
            <>
              <View style={{ flexDirection: 'row', marginBottom: 12 }}>
                <TextInput style={{ flex: 1, height: 44, borderRadius: 12, paddingHorizontal: 14, color: '#FFFFFF', backgroundColor: '#1C1C1E' }}
                  placeholder="Rechercher un pseudo" placeholderTextColor="#777777" autoCapitalize="none"
                  value={search} onChangeText={setSearch} onSubmitEditing={() => load('users', search)} />
                <TouchableOpacity style={small('#A855F7')} onPress={() => load('users', search)}>
                  <Text style={white}>OK</Text>
                </TouchableOpacity>
              </View>
              {users.map((u) => (
                <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#1C1C1E' }}>
                  <View style={{ flex: 1 }}>
                    <Text style={white}>@{u.username}{u.user_is_admin ? ' 🛡️' : ''}{u.banned ? ' 🚫' : ''}</Text>
                    <Text style={{ color: '#888888' }}>{u.video_count} vidéo(s)</Text>
                  </View>
                  {!u.user_is_admin ? (
                    <TouchableOpacity style={small(u.banned ? '#166534' : '#B91C1C')} onPress={() => setBan(u.id, !u.banned)}>
                      <Text style={white}>{u.banned ? 'Débannir' : 'Bannir'}</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
            </>
          ) : null}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- push notifications (app closed) ----------
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: false,
    shouldShowList: false,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

const pushControl = { clear: null };

function PushSetup({ myId, ensureToken }) {
  const saved = useRef(null);

  useEffect(() => {
    pushControl.clear = async () => {
      const token = saved.current;
      saved.current = null;
      if (token) await dbRpc(ensureToken, 'unregister_device', { p_token: token });
    };
    if (Platform.OS !== 'android' || !myId) return;
    let sub = null;
    const register = async (token) => {
      saved.current = token;
      await dbRpc(ensureToken, 'register_device', { p_token: token });
    };
    (async () => {
      await Notifications.setNotificationChannelAsync('calls', {
        name: 'Appels',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'ring.wav',
        vibrationPattern: [0, 600, 400, 600],
        enableVibrate: true,
        lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      });
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Notifications',
        importance: Notifications.AndroidImportance.HIGH,
      });
      const perm = await Notifications.requestPermissionsAsync();
      if (!perm.granted) return;
      const t = await Notifications.getDevicePushTokenAsync();
      await register(String(t.data));
      sub = Notifications.addPushTokenListener((n) => register(String(n.data)).catch(() => {}));
    })().catch(() => {});
    return () => {
      if (sub) sub.remove();
    };
  }, [myId]);

  return null;
}

// ---------- friends and who is online ----------
const friendsControl = { open: null };

function FriendsLayer({ myId, ensureToken, openChat }) {
  const [open, setOpen] = useState(false);
  const [friends, setFriends] = useState([]);
  const [loaded, setLoaded] = useState(false);

  // tell the server that I am online (every minute, only when the app is in front)
  useEffect(() => {
    if (!myId) return;
    let timer = null;
    const beat = () => dbRpc(ensureToken, 'touch_presence').catch(() => {});
    const start = () => {
      beat();
      if (!timer) timer = setInterval(beat, 60000);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };
    if (AppState.currentState === 'active') start();
    const sub = AppState.addEventListener('change', (st) => (st === 'active' ? start() : stop()));
    return () => {
      stop();
      sub.remove();
    };
  }, [myId]);

  const load = async () => {
    try {
      const rows = await dbRpc(ensureToken, 'friends_list');
      setFriends(rows || []);
    } catch (e) {
      // offline
    }
    setLoaded(true);
  };

  useEffect(() => {
    if (!open) return;
    load();
    const timer = setInterval(load, 30000);
    return () => clearInterval(timer);
  }, [open]);

  friendsControl.open = () => {
    if (!myId) {
      Alert.alert('Amis', 'Connecte-toi d’abord');
      return;
    }
    setLoaded(false);
    setOpen(true);
  };

  const online = friends.filter((f) => f.online);
  const offline = friends.filter((f) => !f.online);
  const row = (f) => (
    <TouchableOpacity
      key={f.id}
      onPress={() => {
        setOpen(false);
        openChat(f.id, f.username);
      }}
      style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 16 }}
    >
      <View>
        <View style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: '#A855F7',
          alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 18 }}>
            {String(f.username || '?').charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={{ position: 'absolute', right: 0, bottom: 0, width: 14, height: 14, borderRadius: 7,
          backgroundColor: f.online ? '#22C55E' : '#6B7280', borderWidth: 2, borderColor: '#080808' }} />
      </View>
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>@{f.username}</Text>
        <Text style={{ color: f.online ? '#22C55E' : '#888888', marginTop: 2 }}>
          {f.online ? 'En ligne' : f.last_seen ? 'Vu il y a ' + noteAgo(f.last_seen) : 'Hors ligne'}
        </Text>
      </View>
      <Ionicons name="chatbubble-outline" size={22} color="#FFFFFF" />
    </TouchableOpacity>
  );

  return (
    <Modal visible={open} animationType="slide" onRequestClose={() => setOpen(false)}>
      <View style={{ flex: 1, backgroundColor: '#080808', paddingTop: 44 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 16 }}>
          <Text style={{ flex: 1, color: '#FFFFFF', fontSize: 22, fontWeight: '800' }}>
            👥 Amis {online.length > 0 ? '· ' + online.length + ' en ligne' : ''}
          </Text>
          <TouchableOpacity onPress={() => setOpen(false)}>
            <Text style={{ color: '#FFFFFF', fontSize: 24 }}>✕</Text>
          </TouchableOpacity>
        </View>
        <ScrollView>
          {loaded && friends.length === 0 ? (
            <Text style={{ color: '#888888', textAlign: 'center', marginTop: 60, paddingHorizontal: 30 }}>
              Pas encore d’amis. Deux personnes qui se suivent mutuellement deviennent amies.
            </Text>
          ) : null}
          {online.length > 0 ? (
            <Text style={{ color: '#22C55E', fontWeight: '800', paddingHorizontal: 16, marginTop: 8 }}>EN LIGNE</Text>
          ) : null}
          {online.map(row)}
          {offline.length > 0 ? (
            <Text style={{ color: '#888888', fontWeight: '800', paddingHorizontal: 16, marginTop: 16 }}>HORS LIGNE</Text>
          ) : null}
          {offline.map(row)}
        </ScrollView>
      </View>
    </Modal>
  );
}

// ---------- modern salon screen ----------
const SALON_THEMES = {
  violet: ['#1B0536', '#7C3AED'],
  sunset: ['#3B0A1E', '#F97316'],
  ocean: ['#04202F', '#0EA5E9'],
  forest: ['#04241A', '#22C55E'],
  rose: ['#3A0620', '#EC4899'],
  night: ['#07070C', '#475569'],
};
const SALON_REACTIONS = ['❤️', '😂', '😍', '🔥', '👏', '👍'];
const REACTION_RE = /^(❤️|😂|😍|🔥|👏|👍)\d*$/;
const AVATAR_COLORS = ['#A855F7', '#EC4899', '#F97316', '#0EA5E9', '#22C55E', '#EAB308'];

function SpeakingProbe({ onChange }) {
  const useSpeak = LiveKitAll.useSpeakingParticipants;
  const list = useSpeak ? useSpeak() : [];
  const key = list.map((p) => p.identity).sort().join(',');
  useEffect(() => {
    onChange(list.map((p) => p.identity));
  }, [key]);
  return null;
}

// camera tiles for the host and the guests invited on stage
function StageGrid({ stage, height, speaking, myId, onManage }) {
  const cams = useTracks([Track.Source.Camera]).filter((tr) => isTrackReference(tr));
  const color = (name) => AVATAR_COLORS[(String(name || '?').charCodeAt(0) || 0) % AVATAR_COLORS.length];
  const host = stage.find((p) => p.role === 'host') || stage[0];
  const guests = stage.filter((p) => p !== host);
  const hostH = guests.length === 0 ? height : Math.round(height * 0.58);
  const gCols = Math.min(Math.max(guests.length, 1), 3);
  const gRows = Math.max(Math.ceil(guests.length / 3), 1);
  const gH = (height - hostH) / gRows;

  const tile = (p, w, h, big) => {
    const tr = cams.find((t) => t.participant.identity === p.id);
    const talking = speaking.includes(p.id);
    return (
      <TouchableOpacity
        key={p.id}
        activeOpacity={0.9}
        onPress={() => onManage(p)}
        style={{ width: w, height: h, overflow: 'hidden', backgroundColor: '#15151C',
          borderWidth: talking ? 3 : 0.5, borderColor: talking ? '#22C55E' : '#000000' }}
      >
        {tr ? (
          <VideoTrack trackRef={tr} style={StyleSheet.absoluteFill} objectFit="cover" mirror={p.id === myId} />
        ) : (
          <View style={[StyleSheet.absoluteFill, { alignItems: 'center', justifyContent: 'center' }]}>
            <View style={{ width: big ? 90 : 56, height: big ? 90 : 56, borderRadius: big ? 45 : 28,
              backgroundColor: color(p.name), alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: big ? 36 : 24 }}>
                {String(p.name || '?').charAt(0).toUpperCase()}
              </Text>
            </View>
          </View>
        )}
        <Text style={{ position: 'absolute', left: 8, bottom: 8, color: '#FFFFFF', fontWeight: '700',
          fontSize: big ? 15 : 12, backgroundColor: 'rgba(0,0,0,0.5)', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 }}>
          {p.role === 'host' ? '👑 ' : ''}{p.name}
        </Text>
      </TouchableOpacity>
    );
  };

  if (!host) return <View style={{ height, backgroundColor: '#000000' }} />;
  return (
    <View style={{ height, backgroundColor: '#000000' }}>
      {tile(host, '100%', hostH, true)}
      {guests.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {guests.map((p) => tile(p, 100 / gCols + '%', gH, false))}
        </View>
      ) : null}
    </View>
  );
}

function SalonScreen({ room, initialToken, myId, myName, ensureToken, getToken, onLeave, onClose, canClose, blocked, top, bottom }) {
  const [token, setToken] = useState(initialToken);
  const [tokenRole, setTokenRole] = useState(room.owner_id === myId ? 'host' : 'listener');
  const [permOk, setPermOk] = useState(false);
  const [people, setPeople] = useState([]);
  const [feed, setFeed] = useState([]);
  const [text, setText] = useState('');
  const [mic, setMic] = useState(true);
  const [cam, setCam] = useState(true);
  const [bigVideo, setBigVideo] = useState(false);
  const [speaking, setSpeaking] = useState([]);
  const lastRole = useRef(null);
  const seen = useRef(null);
  const pend = useRef({});

  const voice = room.kind === 'voice';
  const videoH = Math.round(Dimensions.get('window').height * (bigVideo ? 0.72 : 0.5));
  const colors = SALON_THEMES[room.theme] || SALON_THEMES.violet;
  const me = people.find((p) => p.id === myId);
  const myRole = room.owner_id === myId ? 'host' : me ? me.role : 'listener';
  const canSpeak = myRole === 'host' || myRole === 'speaker';
  // the camera and the micro start only when the new token allows publishing
  const live = canSpeak && tokenRole === myRole && permOk;

  useEffect(() => {
    if (!canSpeak) return;
    if (Platform.OS !== 'android') {
      setPermOk(true);
      return;
    }
    const list = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
    if (!voice) list.push(PermissionsAndroid.PERMISSIONS.CAMERA);
    PermissionsAndroid.requestMultiple(list)
      .then((r) => setPermOk(list.every((p) => r[p] === 'granted')))
      .catch(() => setPermOk(false));
  }, [canSpeak]);
  const onStage = people.filter((p) => p.role === 'host' || p.role === 'speaker');
  const listeners = people.filter((p) => p.role === 'listener');
  const hands = listeners.filter((p) => p.hand).length;

  useEffect(() => {
    dbRpc(ensureToken, 'room_enter', { p_room: room.id }).catch(() => {});
    return () => {
      dbRpc(ensureToken, 'room_leave', { p_room: room.id }).catch(() => {});
    };
  }, [room.id]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const rows = await dbRpc(ensureToken, 'room_people', { p_room: room.id });
        if (!stop && rows === null) {
          stop = true;
          Alert.alert('Salon', 'Ce salon a été supprimé.');
          onLeave();
          return;
        }
        if (!stop && Array.isArray(rows)) setPeople(rows);
      } catch (e) {
        // offline
      }
    };
    tick();
    const timer = setInterval(tick, 3000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [room.id]);

  // a new role (for example invited on stage) needs a fresh token
  useEffect(() => {
    if (!me) return;
    if (lastRole.current && lastRole.current !== myRole) {
      getToken('room-' + room.id, true).then((t) => {
        setToken(t);
        setTokenRole(myRole);
      }).catch(() => {});
    }
    lastRole.current = myRole;
  }, [myRole, !!me]);

  useEffect(() => {
    let stop = false;
    const tick = async () => {
      try {
        const rows = await dbRpc(ensureToken, 'room_feed', { p_room: room.id, p_after: seen.current || 0, p_limit: 30 });
        if (stop || !Array.isArray(rows)) return;
        rows.reverse();
        const first = seen.current === null;
        const fresh = first ? rows.slice(-6) : rows.filter((m) => m.id > seen.current);
        let top2 = first ? 0 : seen.current;
        rows.forEach((m) => {
          if (m.id > top2) top2 = m.id;
        });
        seen.current = top2;
        if (fresh.length === 0) return;
        const now = Date.now();
        const talk = [];
        fresh.forEach((m) => {
          if (REACTION_RE.test(m.content)) {
            if (m.user_id === myId) return;
            if (first) return;
            const emoji = SALON_REACTIONS.find((e) => m.content.startsWith(e));
            const n = Math.min(parseInt(m.content.slice(emoji.length) || '1', 10) || 1, 6);
            for (let i = 0; i < n; i++) setTimeout(() => heartControl.fire && heartControl.fire(emoji), i * 180);
          } else {
            talk.push({ id: m.id, user_id: m.user_id, username: m.username, content: m.content, at: now });
          }
        });
        if (talk.length > 0) setFeed((old) => [...old, ...talk].slice(-30));
      } catch (e) {
        // offline
      }
    };
    tick();
    const timer = setInterval(tick, 2000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [room.id]);

  const post = (content) => dbRpc(ensureToken, 'room_post', { p_room: room.id, p_text: content }).catch(() => {});

  const send = async () => {
    const value = text.trim();
    if (!value || !(await ensureToken())) return;
    setText('');
    await post(value);
  };

  const react = (emoji) => {
    if (heartControl.fire) heartControl.fire(emoji);
    const p = pend.current;
    p[emoji] = Math.min((p[emoji] || 0) + 1, 10);
    if (p.timer) return;
    p.timer = setTimeout(async () => {
      const batch = { ...pend.current };
      pend.current = {};
      await ensureToken();
      for (const e of SALON_REACTIONS) {
        if (batch[e]) await post(e + batch[e]);
      }
    }, 900);
  };

  const raise = () => dbRpc(ensureToken, 'room_hand', { p_room: room.id, p_on: !(me && me.hand) }).catch(() => {});

  const setRole = (p, role) =>
    dbRpc(ensureToken, 'room_set_role', { p_room: room.id, p_user: p.id, p_role: role }).catch((e) =>
      Alert.alert('Salon', e.message)
    );

  const manage = (p) => {
    if (myRole !== 'host' || p.id === myId) return;
    const buttons = [];
    if (p.role === 'listener') buttons.push({ text: '🎙️ Inviter sur scène', onPress: () => setRole(p, 'speaker') });
    if (p.role === 'speaker') buttons.push({ text: '⬇️ Retirer de la scène', onPress: () => setRole(p, 'listener') });
    buttons.push({ text: 'Annuler', style: 'cancel' });
    Alert.alert('@' + p.name, undefined, buttons);
  };

  const face = (p, big) => {
    const size = big ? 76 : 54;
    const color = AVATAR_COLORS[(String(p.name || '?').charCodeAt(0) || 0) % AVATAR_COLORS.length];
    const talking = speaking.includes(p.id);
    return (
      <TouchableOpacity key={p.id} onPress={() => manage(p)} activeOpacity={0.8}
        style={{ alignItems: 'center', width: big ? 92 : 70, marginBottom: 14 }}>
        <View style={{ width: size + 10, height: size + 10, borderRadius: (size + 10) / 2, alignItems: 'center',
          justifyContent: 'center', borderWidth: 3,
          borderColor: talking ? '#22C55E' : p.hand ? '#FACC15' : 'transparent' }}>
          <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color,
            alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: big ? 28 : 20 }}>
              {String(p.name || '?').charAt(0).toUpperCase()}
            </Text>
          </View>
        </View>
        {p.hand ? <Text style={{ position: 'absolute', top: 0, right: big ? 8 : 4, fontSize: 18 }}>🙋</Text> : null}
        {p.role === 'host' ? <Text style={{ position: 'absolute', bottom: 22, right: big ? 8 : 4, fontSize: 16 }}>👑</Text> : null}
        <Text style={{ color: '#FFFFFF', marginTop: 2, fontSize: 12, fontWeight: '600' }} numberOfLines={1}>
          {p.name}
        </Text>
      </TouchableOpacity>
    );
  };

  const shown = feed.filter((m) => !blocked[m.user_id]).slice(-4);
  const pill = (color) => ({ backgroundColor: color, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 14, marginRight: 8 });

  return (
    <LinearGradient colors={[colors[0], colors[0], colors[1]]} style={{ flex: 1 }}>
      <KeyboardAvoidingView style={{ flex: 1, paddingTop: top + 6 }} behavior="padding">
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14 }}>
          <TouchableOpacity onPress={onLeave} style={pill('rgba(0,0,0,0.35)')}>
            <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>⌄ Quitter</Text>
          </TouchableOpacity>
          <View style={{ flex: 1 }} />
          <Text style={{ color: '#FFFFFF', marginRight: 14 }}>👥 {people.length}</Text>
          {canClose ? (
            <TouchableOpacity onPress={onClose} style={{ marginRight: 14 }}>
              <Text style={{ fontSize: 22 }}>🗑</Text>
            </TouchableOpacity>
          ) : null}
          <TouchableOpacity
            onPress={() => Share.share({ message: 'Rejoins le salon « ' + room.name + ' » sur VYRA ! 🎙️\n' + LEGAL_URL })}
          >
            <Ionicons name="share-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <Text style={{ color: '#FFFFFF', fontSize: 22, fontWeight: '800', paddingHorizontal: 16, marginTop: 10 }} numberOfLines={2}>
          {room.name}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.7)', paddingHorizontal: 16, marginTop: 2 }}>
          {voice ? '🎙️ Salon audio' : '🎥 Salon vidéo'}{hands > 0 && myRole === 'host' ? '  ·  🙋 ' + hands : ''}
        </Text>

        <RoomStage
          serverUrl={LIVEKIT_URL}
          token={token}
          kind={room.kind}
          mic={live && mic}
          cam={!voice && live && cam}
          custom={
            voice ? (
              <SpeakingProbe onChange={setSpeaking} />
            ) : (
              <View style={{ marginTop: 10 }}>
                <StageGrid stage={onStage} height={videoH} speaking={speaking} myId={myId} onManage={manage} />
                <TouchableOpacity onPress={() => setBigVideo(!bigVideo)}
                  style={{ position: 'absolute', top: 8, right: 8, backgroundColor: 'rgba(0,0,0,0.5)',
                    borderRadius: 16, paddingHorizontal: 10, paddingVertical: 4 }}>
                  <Text style={{ color: '#FFFFFF', fontSize: 16 }}>{bigVideo ? '◫' : '⛶'}</Text>
                </TouchableOpacity>
                {canSpeak ? <FlipButton always style={{ position: 'absolute', top: 8, left: 8 }} /> : null}
                <SpeakingProbe onChange={setSpeaking} />
              </View>
            )
          }
        />

        {voice ? (
        <ScrollView style={{ flexGrow: 0, maxHeight: '48%' }} contentContainerStyle={{ padding: 16, paddingBottom: 4 }}>
          {voice ? (
            <>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '800', marginBottom: 10 }}>SUR SCÈNE</Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{onStage.map((p) => face(p, true))}</View>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontWeight: '800', marginVertical: 8 }}>
                AUDITEURS · {listeners.length}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{listeners.map((p) => face(p, false))}</View>
            </>
          ) : null}
        </ScrollView>
        ) : (
          <View style={{ paddingTop: 8 }}>
            <Text style={{ color: 'rgba(255,255,255,0.65)', fontWeight: '800', paddingHorizontal: 14, marginBottom: 4 }}>
              {myRole === 'host' ? '🙋 DEMANDES ET SPECTATEURS' : 'SPECTATEURS'} · {listeners.length}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14 }}>
              {[...listeners].sort((a, b) => (b.hand ? 1 : 0) - (a.hand ? 1 : 0)).map((p) => (
                <View key={p.id} style={{ alignItems: 'center' }}>
                  {face(p, false)}
                  {myRole === 'host' && p.hand ? (
                    <TouchableOpacity onPress={() => setRole(p, 'speaker')}
                      style={{ marginTop: -8, marginBottom: 8, backgroundColor: '#22C55E', borderRadius: 10,
                        paddingHorizontal: 8, paddingVertical: 3 }}>
                      <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 11 }}>Inviter</Text>
                    </TouchableOpacity>
                  ) : null}
                </View>
              ))}
              {listeners.length === 0 ? (
                <Text style={{ color: 'rgba(255,255,255,0.5)', paddingVertical: 14 }}>Personne ne regarde pour l’instant</Text>
              ) : null}
            </ScrollView>
          </View>
        )}

        {!voice && hands > 0 ? (
          <View style={{ paddingHorizontal: 14, paddingTop: 8 }}>
            <Text style={{ color: '#FACC15', fontWeight: '800', marginBottom: 4 }}>🙋 VEULENT MONTER · {hands}</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {listeners.filter((p) => p.hand).map((p) => face(p, false))}
            </ScrollView>
          </View>
        ) : null}

        <View style={{ flex: 1 }} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 8, right: 64, bottom: bottom + 118, maxHeight: 104,
          overflow: 'hidden', justifyContent: 'flex-end' }}>
          {shown.map((m) => (
            <Text key={m.id} style={{ color: '#FFFFFF', marginTop: 3, fontSize: 13, lineHeight: 18,
              backgroundColor: 'rgba(0,0,0,0.5)', alignSelf: 'flex-start', paddingHorizontal: 10,
              paddingVertical: 3, borderRadius: 12, overflow: 'hidden' }}>
              <Text style={{ fontWeight: '800', color: '#E9D5FF' }}>@{m.username} </Text>
              {m.content}
            </Text>
          ))}
        </View>
        <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: bottom + 130 }}>
          <HeartRain />
        </View>

        <View style={{ flexDirection: 'row', paddingHorizontal: 14, marginBottom: 8 }}>
          {SALON_REACTIONS.map((e) => (
            <TouchableOpacity key={e} onPress={() => react(e)}
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(0,0,0,0.3)',
                alignItems: 'center', justifyContent: 'center', marginRight: 8 }}>
              <Text style={{ fontSize: 22 }}>{e}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingBottom: bottom + 10 }}>
          <TextInput
            style={{ flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, color: '#FFFFFF', backgroundColor: 'rgba(0,0,0,0.35)' }}
            placeholder="Dis quelque chose…"
            placeholderTextColor="#CCCCCC"
            value={text}
            onChangeText={setText}
            maxLength={200}
          />
          <TouchableOpacity onPress={send} style={[pill('#A855F7'), { marginLeft: 8, marginRight: 0 }]}>
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>➤</Text>
          </TouchableOpacity>
          {!canSpeak ? (
            <TouchableOpacity onPress={raise} style={[pill(me && me.hand ? '#EAB308' : '#333333'), { marginLeft: 8, marginRight: 0 }]}>
              <Text style={{ fontSize: 20 }}>🙋</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity onPress={() => setMic(!mic)} style={[pill(mic ? '#16A34A' : '#7F1D1D'), { marginLeft: 8, marginRight: 0 }]}>
                <Text style={{ fontSize: 20 }}>{mic ? '🎙️' : '🔇'}</Text>
              </TouchableOpacity>
              {!voice ? (
                <TouchableOpacity onPress={() => setCam(!cam)} style={[pill(cam ? '#16A34A' : '#7F1D1D'), { marginLeft: 8, marginRight: 0 }]}>
                  <Text style={{ fontSize: 20 }}>{cam ? '🎥' : '🚫'}</Text>
                </TouchableOpacity>
              ) : null}
            </>
          )}
        </View>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

// ---------- saved videos and my videos ----------
const savedStore = { ids: {}, user: undefined, listeners: new Set() };
const savedNotify = () => savedStore.listeners.forEach((f) => f((n) => n + 1));
const numericVideoId = (v) => Number(String(v.id).replace(/^r/, ''));
const isRemoteVideo = (v) => /^r[0-9]+$/.test(String(v.id));

async function loadSaved(ensureToken) {
  try {
    if (!(await ensureToken())) return;
    const rows = await (await api('saved_videos?select=video_id&limit=500')).json();
    const map = {};
    (Array.isArray(rows) ? rows : []).forEach((r) => (map[r.video_id] = true));
    savedStore.ids = map;
    savedNotify();
  } catch (e) {
    // offline
  }
}

async function toggleSaved(video, myId, ensureToken) {
  const id = numericVideoId(video);
  if (!myId || !id) return;
  const was = !!savedStore.ids[id];
  savedStore.ids = { ...savedStore.ids, [id]: !was };
  savedNotify();
  try {
    if (!(await ensureToken())) throw new Error('offline');
    if (was) {
      await api('saved_videos?video_id=eq.' + id + '&user_id=eq.' + myId, { method: 'DELETE' });
    } else {
      await api('saved_videos', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ user_id: myId, video_id: id }),
      });
    }
  } catch (e) {
    savedStore.ids = { ...savedStore.ids, [id]: was };
    savedNotify();
  }
}

function SaveButton({ video, myId, ensureToken, styles: st }) {
  const [, refresh] = useState(0);
  useEffect(() => {
    savedStore.listeners.add(refresh);
    if (myId && savedStore.user !== myId) {
      savedStore.user = myId;
      loadSaved(ensureToken);
    }
    return () => savedStore.listeners.delete(refresh);
  }, [myId]);
  if (!isRemoteVideo(video)) return null;
  const saved = !!savedStore.ids[numericVideoId(video)];
  return (
    <TouchableOpacity
      style={st.action}
      onPress={() => (myId ? toggleSaved(video, myId, ensureToken) : Alert.alert('Enregistrer', 'Connecte-toi d’abord'))}
    >
      <Ionicons name={saved ? 'bookmark' : 'bookmark-outline'} size={28} color={saved ? '#FACC15' : '#FFFFFF'} style={st.iconShadow} />
      <Text style={st.actionText}>{saved ? 'Enregistré' : 'Enregistrer'}</Text>
    </TouchableOpacity>
  );
}

// profile: my published videos and the videos I saved, with a full screen player
function ProfileVideos({ myId, ensureToken, refreshKey, onDelete }) {
  const [tab, setTab] = useState('mine');
  const [mine, setMine] = useState(null);
  const [saved, setSaved] = useState(null);
  const [playing, setPlaying] = useState(null);
  const [, refresh] = useState(0);
  const cols = 'id,description,video_url,user_id,username,created_at';

  const load = async () => {
    try {
      if (!(await ensureToken())) return;
      const own = await (await api('videos?select=' + cols + '&user_id=eq.' + myId + '&order=created_at.desc&limit=60')).json();
      setMine(Array.isArray(own) ? own : []);
      const ids = await (await api('saved_videos?select=video_id&order=created_at.desc&limit=100')).json();
      const list = (Array.isArray(ids) ? ids : []).map((r) => r.video_id);
      if (list.length === 0) {
        setSaved([]);
      } else {
        const vids = await (await api('videos?select=' + cols + '&id=in.(' + list.join(',') + ')')).json();
        const order = {};
        list.forEach((id, i) => (order[id] = i));
        setSaved((Array.isArray(vids) ? vids : []).sort((x, y) => order[x.id] - order[y.id]));
      }
    } catch (e) {
      setMine((old) => old || []);
      setSaved((old) => old || []);
    }
  };

  useEffect(() => {
    load();
  }, [myId, refreshKey]);
  useEffect(() => {
    savedStore.listeners.add(refresh);
    return () => savedStore.listeners.delete(refresh);
  }, []);

  const list = tab === 'mine' ? mine : (saved || []).filter((v) => savedStore.ids[v.id] !== false);
  const tabBtn = (key, label) => (
    <TouchableOpacity onPress={() => setTab(key)}
      style={{ flex: 1, paddingVertical: 10, borderBottomWidth: 2, borderBottomColor: tab === key ? '#A855F7' : '#333333', alignItems: 'center' }}>
      <Text style={{ color: tab === key ? '#FFFFFF' : '#888888', fontWeight: '800' }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ alignSelf: 'stretch', marginTop: 24 }}>
      <View style={{ flexDirection: 'row' }}>
        {tabBtn('mine', '🎬 Mes vidéos' + (mine ? ' · ' + mine.length : ''))}
        {tabBtn('saved', '🔖 Enregistrées' + (saved ? ' · ' + saved.length : ''))}
      </View>
      {list === null ? (
        <ActivityIndicator color="#A855F7" style={{ marginTop: 20 }} />
      ) : list.length === 0 ? (
        <Text style={{ color: '#999999', marginTop: 16, textAlign: 'center' }}>
          {tab === 'mine' ? 'Tes vidéos publiées apparaîtront ici.' : 'Appuie sur « Enregistrer » sous une vidéo pour la retrouver ici.'}
        </Text>
      ) : (
        list.map((v) => (
          <View key={v.id} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 10,
            borderBottomWidth: 1, borderBottomColor: '#1F1F1F' }}>
            <TouchableOpacity onPress={() => setPlaying(v)} style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#2A1450', alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="play" size={22} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }} numberOfLines={1}>{v.description || 'Vidéo ' + v.id}</Text>
                <Text style={{ color: '#888888', marginTop: 2 }}>
                  {tab === 'saved' ? '@' + (v.username || '') + ' · ' : ''}{noteAgo(v.created_at)}
                </Text>
              </View>
            </TouchableOpacity>
            {tab === 'mine' ? (
              <TouchableOpacity onPress={() => onDelete({ ...v, id: 'r' + v.id })}
                style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                <Text style={{ fontSize: 20 }}>🗑</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity onPress={() => toggleSaved({ id: 'r' + v.id }, myId, ensureToken)}
                style={{ paddingHorizontal: 12, paddingVertical: 8 }}>
                <Ionicons name="bookmark" size={22} color="#FACC15" />
              </TouchableOpacity>
            )}
          </View>
        ))
      )}

      <Modal visible={!!playing} animationType="fade" statusBarTranslucent onRequestClose={() => setPlaying(null)}>
        <View style={{ flex: 1, backgroundColor: '#000000' }}>
          {playing ? <VideoPlayer url={playing.video_url} active muted={false} /> : null}
          <TouchableOpacity onPress={() => setPlaying(null)}
            style={{ position: 'absolute', top: 44, right: 16, width: 44, height: 44, borderRadius: 22,
              backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 22 }}>✕</Text>
          </TouchableOpacity>
          {playing ? (
            <Text style={{ position: 'absolute', left: 16, right: 16, bottom: 40, color: '#FFFFFF', fontWeight: '700',
              textShadowColor: '#000000', textShadowRadius: 6 }}>
              {playing.username ? '@' + playing.username + '  ' : ''}{playing.description || ''}
            </Text>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

function AppContent() {
  const [activeTab, setActiveTab] = useState('Home');
  const [activeFeed, setActiveFeed] = useState('forYou');
  const [lang, setLang] = useState('fr');
  const [following, setFollowing] = useState({});
  const [myLikes, setMyLikes] = useState({});
  const [stats, setStats] = useState({});
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const [people, setPeople] = useState([]);
  const [blocked, setBlocked] = useState({});
  const [viewUser, setViewUser] = useState(null);
  const [counts, setCounts] = useState(null);
  const [menuVideo, setMenuVideo] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState('');
  const [reportDetails, setReportDetails] = useState('');
  const [reportBusy, setReportBusy] = useState(false);
  const [reportDone, setReportDone] = useState(false);
  const [banned, setBanned] = useState(false);
  const [hubView, setHubView] = useState('home');
  const [board, setBoard] = useState([]);
  const [names, setNames] = useState({});
  const [conversations, setConversations] = useState([]);
  const [chatWith, setChatWith] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [chatText, setChatText] = useState('');
  const [chatSending, setChatSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const chatScrollRef = useRef(null);
  const [lives, setLives] = useState([]);
  const [liveSession, setLiveSession] = useState(null);
  const [liveTitle, setLiveTitle] = useState('');
  const [liveBusy, setLiveBusy] = useState(false);
  const [liveError, setLiveError] = useState('');
  const [liveMsgs, setLiveMsgs] = useState([]);
  const heartSeen = useRef(null);
  const heartPending = useRef({ n: 0, timer: null });
  const [liveText, setLiveText] = useState('');
  const [rooms, setRooms] = useState([]);
  const [roomsKind, setRoomsKind] = useState('general');
  const [roomOpen, setRoomOpen] = useState(null);
  const [duelOpen, setDuelOpen] = useState(false);
  const [liveNow, setLiveNow] = useState({ rooms: [], battles: [] });
  const [refreshing, setRefreshing] = useState(false);
  const feedScroll = useRef(null);
  const [specialsSnap, setSpecialsSnap] = useState([]);
  // the home feed stops while a live, a salon or a battle is on screen
  const overlayOpen = !!liveSession || roomOpen !== null || duelOpen;
  const [roomMsgs, setRoomMsgs] = useState([]);
  const [roomText, setRoomText] = useState('');
  const [newRoomName, setNewRoomName] = useState('');
  const [newRoomTheme, setNewRoomTheme] = useState('violet');
  const [newRoomCode, setNewRoomCode] = useState('');
  const [joinCode, setJoinCode] = useState('');
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomError, setRoomError] = useState('');
  const [roomMic, setRoomMic] = useState(true);
  const [roomCam, setRoomCam] = useState(true);
  const roomScrollRef = useRef(null);
  const [pageHeight, setPageHeight] = useState(height - 85);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [remote, setRemote] = useState([]);
  const [picked, setPicked] = useState(null);
  const [description, setDescription] = useState('');
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState('');
  const [commentsFor, setCommentsFor] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [commentsLoading, setCommentsLoading] = useState(false);
  const insets = useSafeAreaInsets();

  const t = (key) => (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;

  const me = session ? session.user : null;
  const myId = me ? me.id : null;
  const myName = (me && me.user_metadata && me.user_metadata.username) || 'user';
  const [isAdmin, setIsAdmin] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);

  useEffect(() => {
    if (!myId) {
      setIsAdmin(false);
      return;
    }
    dbRpc(ensureToken, 'is_admin')
      .then((ok) => setIsAdmin(ok === true))
      .catch(() => setIsAdmin(false));
  }, [myId]);

  const saveSession = async (sess) => {
    currentToken = sess.access_token;
    setSession(sess);
    try {
      await AsyncStorage.setItem('vyra_session', JSON.stringify(sess));
    } catch (e) {
      // not saved
    }
  };

  const logout = async () => {
    try {
      if (pushControl.clear) await pushControl.clear();
    } catch (e) {
      // ignore
    }
    try {
      if (currentToken) await authFetch('/logout', null, currentToken);
    } catch (e) {
      // ignore
    }
    currentToken = null;
    setSession(null);
    setMyLikes({});
    setActiveTab('Home');
    AsyncStorage.removeItem('vyra_session').catch(() => {});
  };

  const ensureToken = async () => {
    if (!session) return null;
    if (session.expires_at - 30 > Date.now() / 1000) return session.access_token;
    const r = await authFetch('/token?grant_type=refresh_token', {
      refresh_token: session.refresh_token,
    });
    if (r.ok) {
      const fresh = toSession(r.data);
      await saveSession(fresh);
      return fresh.access_token;
    }
    await logout();
    return null;
  };

  const videos = [...remote, ...demoVideos].filter(
    (v) => !(v.user_id && blocked[v.user_id])
  );
  const countOf = (id) => stats[id] || { likes: 0, comments: 0 };
  const score = (v) => countOf(v.id).likes * 2 + countOf(v.id).comments;

  const feedVideos =
    activeFeed === 'following'
      ? videos.filter((v) => v.user_id && following[v.user_id])
      : activeFeed === 'trending'
      ? [...videos].sort((a, b) => score(b) - score(a))
      : videos;

  const feedItems = (() => {
    if (activeFeed !== 'forYou') return feedVideos;
    const out = [];
    const queue = [...specialsSnap];
    feedVideos.forEach((v, i) => {
      out.push(v);
      if ((i === 0 || (i + 1) % 4 === 0) && queue.length) out.push(queue.shift());
    });
    out.push(...queue);
    return out;
  })();

  const loadVideos = useCallback(async () => {
    try {
      const res = await api('videos?select=*&order=created_at.desc&limit=30');
      const data = await res.json();
      if (Array.isArray(data)) {
        setRemote(
          data.map((v) => ({
            id: 'r' + v.id,
            user: v.username,
            user_id: v.user_id,
            description: v.description || '',
            musicKey: 'originalSound',
            color: '#1A1A2E',
            url: v.video_url,
          }))
        );
      }
    } catch (e) {
      // offline: demo videos only
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      const res = await api('video_stats?select=*');
      const data = await res.json();
      if (Array.isArray(data)) {
        const m = {};
        data.forEach((r) => {
          m[r.video_id] = {
            likes: Number(r.likes) || 0,
            comments: Number(r.comments) || 0,
          };
        });
        setStats(m);
      }
    } catch (e) {
      // keep zeros
    }
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const l = await AsyncStorage.getItem('vyra_lang');
        if (l && STRINGS[l]) setLang(l);
        const raw = await AsyncStorage.getItem('vyra_session');
        if (raw) {
          let sess = JSON.parse(raw);
          if (sess.expires_at - 60 < Date.now() / 1000) {
            const r = await authFetch('/token?grant_type=refresh_token', {
              refresh_token: sess.refresh_token,
            });
            sess = r.ok ? toSession(r.data) : null;
          }
          if (sess) await saveSession(sess);
          else await AsyncStorage.removeItem('vyra_session');
        }
      } catch (e) {
        // start logged out
      }
      setAuthReady(true);
    })();
    loadVideos();
    loadStats();
  }, [loadVideos, loadStats]);

  useEffect(() => {
    if (!myId) return;
    api('likes?select=video_id&user_id=eq.' + myId)
      .then((r) => r.json())
      .then((rows) => {
        if (Array.isArray(rows)) {
          const m = {};
          rows.forEach((r) => {
            m[r.video_id] = true;
          });
          setMyLikes(m);
        }
      })
      .catch(() => {});
  }, [myId]);

  const loadSocial = useCallback(async () => {
    if (!myId) return;
    try {
      const [f, b, pe] = await Promise.all([
        api('follows?select=followed_id&follower_id=eq.' + myId).then((r) => r.json()),
        api('blocks?select=blocked_id').then((r) => r.json()),
        api('profiles?select=id,username&order=created_at.desc&limit=100').then((r) => r.json()),
      ]);
      if (Array.isArray(f)) {
        const m = {};
        f.forEach((x) => {
          m[x.followed_id] = true;
        });
        setFollowing(m);
      }
      if (Array.isArray(b)) {
        const m = {};
        b.forEach((x) => {
          m[x.blocked_id] = true;
        });
        setBlocked(m);
      }
      if (Array.isArray(pe)) setPeople(pe);
    } catch (e) {
      // offline
    }
  }, [myId]);

  useEffect(() => {
    loadSocial();
  }, [loadSocial]);

  useEffect(() => {
    if ((activeTab === 'Friends' || activeTab === 'Follow') && myId) loadSocial();
  }, [activeTab, myId, loadSocial]);

  useEffect(() => {
    if (activeTab === 'Profile' && myId) {
      setCounts(null);
      loadCounts(myId);
    }
  }, [activeTab, myId]);

  useEffect(() => {
    if (!myId) {
      setBanned(false);
      return;
    }
    api('rpc/is_banned', { method: 'POST', body: '{}' })
      .then((r) => r.json())
      .then((v) => setBanned(v === true))
      .catch(() => {});
  }, [myId]);

  const changeLang = (code) => {
    setLang(code);
    AsyncStorage.setItem('vyra_lang', code).catch(() => {});
  };

  const switchFeed = (feed) => {
    setActiveFeed(feed);
    setCurrentIndex(0);
  };

  const nameOf = (id) => {
    if (names[id]) return names[id];
    const pe = people.find((x) => x.id === id);
    return pe ? pe.username : String(id).slice(0, 6);
  };

  const loadConversations = useCallback(async () => {
    if (!myId) return;
    try {
      const res = await api(
        'messages?select=*&or=(sender_id.eq.' + myId + ',recipient_id.eq.' + myId +
          ')&order=created_at.desc&limit=300'
      );
      const rows = await res.json();
      if (!Array.isArray(rows)) return;
      const map = {};
      rows.forEach((m) => {
        const other = m.sender_id === myId ? m.recipient_id : m.sender_id;
        if (!map[other]) map[other] = { id: other, last: m, unread: 0 };
        if (m.recipient_id === myId && !m.read) map[other].unread += 1;
      });
      const list = Object.values(map);
      setConversations(list);
      const ids = list.map((c) => c.id);
      if (ids.length) {
        const pr = await api('profiles?select=id,username&id=in.(' + ids.join(',') + ')').then((r) => r.json());
        if (Array.isArray(pr)) {
          const m = {};
          pr.forEach((x) => {
            m[x.id] = x.username;
          });
          setNames((prev) => ({ ...prev, ...m }));
        }
      }
    } catch (e) {
      // offline
    }
  }, [myId]);

  const loadMessages = async (otherId) => {
    if (!myId || !otherId) return;
    try {
      const res = await api(
        'messages?select=*&or=(and(sender_id.eq.' + myId + ',recipient_id.eq.' + otherId +
          '),and(sender_id.eq.' + otherId + ',recipient_id.eq.' + myId +
          '))&order=created_at.asc&limit=300'
      );
      const rows = await res.json();
      if (Array.isArray(rows)) {
        setChatMessages(rows);
        if (rows.some((m) => m.recipient_id === myId && !m.read)) {
          api(
            'messages?recipient_id=eq.' + myId + '&sender_id=eq.' + otherId + '&read=eq.false',
            {
              method: 'PATCH',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ read: true }),
            }
          ).catch(() => {});
        }
      }
    } catch (e) {
      // offline
    }
  };

  const openChat = (userId, name) => {
    if (!userId || userId === myId) return;
    setNames((prev) => ({ ...prev, [userId]: name || prev[userId] }));
    setChatWith({ id: userId, username: name || nameOf(userId) });
    setChatMessages([]);
    setChatText('');
    setChatError('');
    loadMessages(userId);
  };

  const sendMessage = async () => {
    const text = chatText.trim();
    if (!text || !chatWith || !myId || chatSending) return;
    const token = await ensureToken();
    if (!token) return;
    setChatText('');
    setChatError('');
    setChatSending(true);
    try {
      const res = await api('messages', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          sender_id: myId,
          recipient_id: chatWith.id,
          content: text,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setChatMessages((p) => [...p, data[0]]);
      } else {
        setChatText(text);
        setChatError(t('errGeneric'));
      }
    } catch (e) {
      setChatText(text);
      setChatError(t('errGeneric'));
    }
    setChatSending(false);
  };

  useEffect(() => {
    if (!myId) return;
    loadConversations();
    const timer = setInterval(loadConversations, 10000);
    return () => clearInterval(timer);
  }, [myId, loadConversations]);

  useEffect(() => {
    if (!chatWith) return;
    const timer = setInterval(() => loadMessages(chatWith.id), 3000);
    return () => clearInterval(timer);
  }, [chatWith]);

  const loadRooms = useCallback(async () => {
    try {
      const res = await api('rooms?select=*&order=created_at.desc&limit=200');
      const rows = await res.json();
      if (Array.isArray(rows)) setRooms(rows);
    } catch (e) {
      // offline
    }
  }, []);

  const enterRoom = async (room) => {
    setRoomError('');
    setRoomMsgs([]);
    setRoomText('');
    setRoomMic(true);
    setRoomCam(true);
    if (room.kind === 'voice' || room.kind === 'video') {
      try {
        if (Platform.OS === 'android') {
          const wanted = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
          if (room.kind === 'video') wanted.push(PermissionsAndroid.PERMISSIONS.CAMERA);
          const r = await PermissionsAndroid.requestMultiple(wanted);
          if (wanted.some((w) => r[w] !== 'granted')) throw new Error(t('livePerm'));
        }
        const lkToken = await getLiveToken('room-' + room.id, true);
        setRoomOpen({ room: room, token: lkToken });
      } catch (e) {
        setRoomError(String((e && e.message) || e).slice(0, 200));
      }
    } else {
      setRoomOpen({ room: room, token: null });
    }
  };

  const createRoomNow = async () => {
    const name = newRoomName.trim();
    const code = newRoomCode.trim();
    if (name.length < 2 || !myId || roomBusy) return;
    if (roomsKind === 'private' && code.length < 6) {
      setRoomError(t('codeShort'));
      return;
    }
    const token = await ensureToken();
    if (!token) return;
    setRoomBusy(true);
    setRoomError('');
    try {
      const res = await api('rooms', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          kind: roomsKind,
          name: name,
          code: roomsKind === 'private' ? code : null,
          owner_id: myId,
          theme: newRoomTheme,
        }),
      });
      const rows = await res.json();
      if (Array.isArray(rows) && rows[0]) {
        setNewRoomName('');
        setNewRoomCode('');
        setRooms((p) => [rows[0], ...p]);
        await enterRoom(rows[0]);
      } else {
        setRoomError(
          String((rows && (rows.message || rows.error)) || t('errGeneric')).slice(0, 160)
        );
      }
    } catch (e) {
      setRoomError(t('errGeneric'));
    }
    setRoomBusy(false);
  };

  const joinByCode = async () => {
    const code = joinCode.trim();
    if (!code || roomBusy) return;
    const token = await ensureToken();
    if (!token) return;
    setRoomBusy(true);
    setRoomError('');
    try {
      const res = await api('rpc/join_private_room', {
        method: 'POST',
        body: JSON.stringify({ p_code: code }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || typeof data !== 'number') {
        setRoomError(t('wrongCode'));
      } else {
        setJoinCode('');
        const rr = await api('rooms?select=*&id=eq.' + data);
        const rows = await rr.json();
        if (Array.isArray(rows) && rows[0]) {
          setRooms((p) => [rows[0], ...p.filter((x) => x.id !== rows[0].id)]);
          await enterRoom(rows[0]);
        }
      }
    } catch (e) {
      setRoomError(t('errGeneric'));
    }
    setRoomBusy(false);
  };

  const leaveRoom = () => {
    setRoomOpen(null);
    setRoomMsgs([]);
  };

  // the owner or an admin can delete a salon
  const deleteRoom = (room) => {
    Alert.alert('Supprimer le salon', '« ' + room.name + ' » sera supprimé pour tout le monde.', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await dbRpc(ensureToken, isAdmin && room.owner_id !== myId ? 'admin_delete_room' : 'delete_my_room', { p_room: room.id });
            setRooms((p) => p.filter((x) => x.id !== room.id));
            if (roomOpen && roomOpen.room.id === room.id) leaveRoom();
          } catch (e) {
            Alert.alert('Salon', e.message);
          }
        },
      },
    ]);
  };

  const loadRoomMsgs = async () => {
    if (!roomOpen) return;
    try {
      const res = await api(
        'room_messages?select=*&room_id=eq.' + roomOpen.room.id +
          '&order=created_at.desc&limit=60'
      );
      const rows = await res.json();
      if (Array.isArray(rows)) setRoomMsgs(rows.reverse());
    } catch (e) {
      // offline
    }
  };

  const sendRoomMsg = async () => {
    const text = roomText.trim();
    if (!text || !roomOpen || !myId) return;
    const token = await ensureToken();
    if (!token) return;
    setRoomText('');
    try {
      await api('room_messages', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          room_id: roomOpen.room.id,
          user_id: myId,
          username: myName,
          content: text,
        }),
      });
      loadRoomMsgs();
    } catch (e) {
      // not sent
    }
  };

  useEffect(() => {
    if (activeTab !== 'Hub' || !myId) return;
    loadRooms();
    const timer = setInterval(loadRooms, 10000);
    return () => clearInterval(timer);
  }, [activeTab, myId, loadRooms]);

  useEffect(() => {
    if (!roomOpen) return;
    loadRoomMsgs();
    const timer = setInterval(loadRoomMsgs, 2500);
    return () => clearInterval(timer);
  }, [roomOpen]);

  const soon = () => Alert.alert(t('soon'), t('soonText'));

  const openHub = (view) => {
    setHubView(view);
    setActiveTab('Hub');
  };

  const loadBoard = useCallback(async () => {
    try {
      const [vr, sr] = await Promise.all([
        api('videos?select=id,user_id,username&user_id=not.is.null&limit=1000').then((r) => r.json()),
        api('video_stats?select=*').then((r) => r.json()),
      ]);
      if (!Array.isArray(vr) || !Array.isArray(sr)) return;
      const st = {};
      sr.forEach((r) => {
        st[String(r.video_id)] = {
          likes: Number(r.likes) || 0,
          comments: Number(r.comments) || 0,
        };
      });
      const agg = {};
      vr.forEach((v) => {
        const sv = st['r' + v.id] || { likes: 0, comments: 0 };
        if (!agg[v.user_id]) {
          agg[v.user_id] = { id: v.user_id, username: v.username, posts: 0, likes: 0, comments: 0 };
        }
        agg[v.user_id].posts += 1;
        agg[v.user_id].likes += sv.likes;
        agg[v.user_id].comments += sv.comments;
      });
      const list = Object.values(agg)
        .map((a) => ({ ...a, points: a.likes + 2 * a.comments + 5 * a.posts }))
        .sort((x, y) => y.points - x.points);
      setBoard(list);
    } catch (e) {
      // keep old board
    }
  }, []);

  useEffect(() => {
    if (!myId) return;
    if (['Home', 'Hub', 'Ranking', 'Profile'].includes(activeTab)) loadBoard();
  }, [activeTab, myId, loadBoard]);

  const loadLives = useCallback(async () => {
    try {
      const since = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
      const res = await api(
        'lives?select=*&ended_at=is.null&started_at=gt.' +
          encodeURIComponent(since) +
          '&order=started_at.desc&limit=30'
      );
      const rows = await res.json();
      if (Array.isArray(rows)) setLives(rows);
    } catch (e) {
      // offline
    }
  }, []);

  // lives, duels and salons that are on right now appear in the feed like videos
  useEffect(() => {
    if (activeTab !== 'Home' || overlayOpen || !myId) return;
    let stop = false;
    const tick = async () => {
      try {
        loadLives();
        const data = await dbRpc(ensureToken, 'live_now');
        if (!stop && data) setLiveNow({ rooms: data.rooms || [], battles: data.battles || [] });
      } catch (e) {
        // offline
      }
    };
    tick();
    const timer = setInterval(tick, 40000);
    return () => {
      stop = true;
      clearInterval(timer);
    };
  }, [activeTab, overlayOpen, myId]);

  const refreshFeed = async () => {
    setRefreshing(true);
    try {
      await Promise.all([
        loadVideos(),
        loadStats(),
        loadLives(),
        dbRpc(ensureToken, 'live_now')
          .then((data) => data && setLiveNow({ rooms: data.rooms || [], battles: data.battles || [] }))
          .catch(() => {}),
      ]);
    } catch (e) {
      // offline
    }
    setCurrentIndex(0);
    if (feedScroll.current) feedScroll.current.scrollTo({ y: 0, animated: true });
    setRefreshing(false);
  };

  const specialsNow = [
    ...lives.filter((l) => l.host_id !== myId).map((l) => ({ id: 'live-' + l.id, special: 'live', live: l })),
    ...liveNow.battles
      .filter((b) => b.a_id !== myId && b.b_id !== myId)
      .map((b) => ({ id: 'battle-' + b.id, special: 'battle', battle: b })),
    ...liveNow.rooms.filter((r) => r.owner_id !== myId).map((r) => ({ id: 'salon-' + r.id, special: 'salon', room: r })),
  ];
  const specialsKey = specialsNow.map((x) => x.id).join(',');
  useEffect(() => {
    // the feed only changes while the person is at the top, so nothing jumps under the finger
    if (currentIndex <= 1) setSpecialsSnap(specialsNow);
  }, [specialsKey, currentIndex <= 1]);

  const getLiveToken = async (room, publish) => {
    const jwt = await ensureToken();
    if (!jwt) throw new Error('login required');
    const res = await api('rpc/livekit_token', {
      method: 'POST',
      body: JSON.stringify({ p_room: room, p_publish: publish, p_name: myName }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || typeof data !== 'string') {
      throw new Error((data && (data.message || data.error)) || 'HTTP ' + res.status);
    }
    return data;
  };

  const startLive = async () => {
    if (!myId || liveBusy) return;
    setLiveBusy(true);
    setLiveError('');
    try {
      if (Platform.OS === 'android') {
        const r = await PermissionsAndroid.requestMultiple([
          PermissionsAndroid.PERMISSIONS.CAMERA,
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        ]);
        if (
          r[PermissionsAndroid.PERMISSIONS.CAMERA] !== 'granted' ||
          r[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO] !== 'granted'
        ) {
          throw new Error(t('livePerm'));
        }
      }
      const room = 'live-' + myId;
      await api('lives?host_id=eq.' + myId + '&ended_at=is.null', {
        method: 'PATCH',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ ended_at: new Date().toISOString() }),
      });
      const ins = await api('lives', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          host_id: myId,
          host_name: myName,
          title: liveTitle.trim() || null,
          room: room,
        }),
      });
      const rows = await ins.json();
      if (!Array.isArray(rows) || !rows[0]) throw new Error(t('errGeneric'));
      const lkToken = await getLiveToken(room, true);
      setLiveMsgs([]);
      heartSeen.current = null;
      setLiveText('');
      setLiveSession({ live: rows[0], token: lkToken, publish: true });
    } catch (e) {
      setLiveError(String((e && e.message) || e).slice(0, 200));
    }
    setLiveBusy(false);
  };

  const joinLive = async (live) => {
    if (liveBusy) return;
    setLiveBusy(true);
    setLiveError('');
    try {
      const lkToken = await getLiveToken(live.room, false);
      setLiveMsgs([]);
      heartSeen.current = null;
      setLiveText('');
      setLiveSession({ live: live, token: lkToken, publish: false });
    } catch (e) {
      setLiveError(String((e && e.message) || e).slice(0, 200));
    }
    setLiveBusy(false);
  };

  const leaveLive = async () => {
    const sess = liveSession;
    setLiveSession(null);
    if (sess && sess.publish) {
      try {
        await api('lives?id=eq.' + sess.live.id, {
          method: 'PATCH',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ ended_at: new Date().toISOString() }),
        });
      } catch (e) {
        // will expire by itself
      }
    }
    loadLives();
  };

  // a duel needs the camera, so a running live ends when the duel starts
  battleControl.beforeDuel = () => {
    if (liveSession && liveSession.publish) leaveLive();
  };

  const loadLiveMsgs = async () => {
    if (!liveSession) return;
    try {
      const res = await api(
        'live_messages?select=*&live_id=eq.' + liveSession.live.id +
          '&order=created_at.desc&limit=40'
      );
      const rows = await res.json();
      if (Array.isArray(rows)) {
        setLiveMsgs(rows.reverse());
        // hearts sent by other people float up on this screen too
        let top = heartSeen.current === null ? 0 : heartSeen.current;
        rows.forEach((m) => {
          if (m.id > top) top = m.id;
          if (heartSeen.current !== null && m.id > heartSeen.current && m.user_id !== myId && /^❤️\d*$/.test(m.content)) {
            const n = Math.min(parseInt(m.content.slice(2) || '1', 10) || 1, 6);
            for (let i = 0; i < n; i++) setTimeout(() => heartControl.fire && heartControl.fire(), i * 180);
          }
        });
        heartSeen.current = top;
      }
      if (!liveSession.publish) {
        const lr = await api(
          'lives?select=ended_at&id=eq.' + liveSession.live.id
        ).then((r) => r.json());
        if (Array.isArray(lr) && lr[0] && lr[0].ended_at) {
          setLiveSession(null);
          setLiveError(t('liveEnded'));
          loadLives();
        }
      }
    } catch (e) {
      // offline
    }
  };

  // a heart tap is shared with everybody in the live (at most one message per second)
  const sendHeart = () => {
    if (!liveSession || !myId) return;
    heartPending.current.n = Math.min(heartPending.current.n + 1, 10);
    if (heartPending.current.timer) return;
    const liveId = liveSession.live.id;
    heartPending.current.timer = setTimeout(async () => {
      const n = heartPending.current.n;
      heartPending.current = { n: 0, timer: null };
      try {
        await api('live_messages', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ live_id: liveId, user_id: myId, username: myName, content: '❤️' + n }),
        });
      } catch (e) {
        // not sent
      }
    }, 900);
  };

  const sendLiveMsg = async () => {
    const text = liveText.trim();
    if (!text || !liveSession || !myId) return;
    setLiveText('');
    try {
      await api('live_messages', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          live_id: liveSession.live.id,
          user_id: myId,
          username: myName,
          content: text,
        }),
      });
      loadLiveMsgs();
    } catch (e) {
      // not sent
    }
  };

  useEffect(() => {
    if (activeTab !== 'Live' || !myId) return;
    loadLives();
    const timer = setInterval(loadLives, 8000);
    return () => clearInterval(timer);
  }, [activeTab, myId, loadLives]);

  useEffect(() => {
    if (!liveSession) return;
    loadLiveMsgs();
    const timer = setInterval(loadLiveMsgs, 2500);
    return () => clearInterval(timer);
  }, [liveSession]);

  const loadCounts = async (userId) => {
    try {
      const [a, b, c] = await Promise.all([
        api('follows?select=follower_id&followed_id=eq.' + userId + '&limit=1000').then((r) => r.json()),
        api('follows?select=followed_id&follower_id=eq.' + userId + '&limit=1000').then((r) => r.json()),
        api('videos?select=id&user_id=eq.' + userId + '&limit=1000').then((r) => r.json()),
      ]);
      setCounts({
        followers: Array.isArray(a) ? a.length : 0,
        following: Array.isArray(b) ? b.length : 0,
        posts: Array.isArray(c) ? c.length : 0,
      });
    } catch (e) {
      // keep dashes
    }
  };

  const openUser = (userId, name) => {
    if (!userId) return;
    if (userId === myId) {
      setActiveTab('Profile');
      return;
    }
    setViewUser({ id: userId, username: name || '?' });
    setCounts(null);
    setActiveTab('User');
    loadCounts(userId);
  };

  const toggleFollow = async (userId) => {
    if (!userId || !myId || userId === myId) return;
    const token = await ensureToken();
    if (!token) return;
    const was = !!following[userId];
    setFollowing((p) => ({ ...p, [userId]: !was }));
    setCounts((c) =>
      c && viewUser && viewUser.id === userId
        ? { ...c, followers: Math.max(0, c.followers + (was ? -1 : 1)) }
        : c
    );
    try {
      if (was) {
        await api(
          'follows?follower_id=eq.' + myId + '&followed_id=eq.' + userId,
          { method: 'DELETE' }
        );
      } else {
        await api('follows', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ follower_id: myId, followed_id: userId }),
        });
      }
    } catch (e) {
      // will resync later
    }
  };

  const blockUser = (userId, name) => {
    setMenuVideo(null);
    Alert.alert(t('blockUser') + ' @' + name, t('blockConfirm'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('block'),
        style: 'destructive',
        onPress: async () => {
          const token = await ensureToken();
          if (!token) return;
          setBlocked((p) => ({ ...p, [userId]: true }));
          setFollowing((p) => ({ ...p, [userId]: false }));
          if (activeTab === 'User') setActiveTab('Home');
          try {
            await api(
              'follows?follower_id=eq.' + myId + '&followed_id=eq.' + userId,
              { method: 'DELETE' }
            );
            await api('blocks', {
              method: 'POST',
              headers: { Prefer: 'return=minimal' },
              body: JSON.stringify({ blocker_id: myId, blocked_id: userId }),
            });
          } catch (e) {
            // will resync later
          }
        },
      },
    ]);
  };

  const unblockUser = async (userId) => {
    const token = await ensureToken();
    if (!token) return;
    setBlocked((p) => {
      const n = { ...p };
      delete n[userId];
      return n;
    });
    try {
      await api(
        'blocks?blocker_id=eq.' + myId + '&blocked_id=eq.' + userId,
        { method: 'DELETE' }
      );
    } catch (e) {
      // will resync later
    }
  };

  const confirmDelete = (video, admin) => {
    Alert.alert(
      admin ? 'Supprimer (admin)' : 'Supprimer ma vidéo',
      'Cette vidéo sera supprimée définitivement, avec ses commentaires et ses J’aime.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              await removeVideo(video, admin, ensureToken);
              setRemote((r) => r.filter((v) => v.id !== video.id));
            } catch (e) {
              Alert.alert('Erreur', e.message);
            }
          },
        },
      ]
    );
  };

  const openReport = (type, id) => {
    setMenuVideo(null);
    setReportTarget({ type: type, id: String(id) });
    setReportReason('');
    setReportDetails('');
    setReportDone(false);
  };

  const sendReport = async () => {
    if (!reportTarget || !reportReason || !myId) return;
    const token = await ensureToken();
    if (!token) return;
    setReportBusy(true);
    try {
      const res = await api('reports', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          reporter_id: myId,
          target_type: reportTarget.type,
          target_id: reportTarget.id,
          reason: reportReason,
          details: reportDetails.trim() || null,
        }),
      });
      if (res.ok) setReportDone(true);
    } catch (e) {
      // not sent
    }
    setReportBusy(false);
  };

  const toggleLike = async (video) => {
    const token = await ensureToken();
    if (!token || !myId) return;
    const id = video.id;
    const liked = !!myLikes[id];
    // one reaction per user: the heart replaces an emoji
    if (!liked) writeReaction(id, null, myId, ensureToken);
    setMyLikes((p) => ({ ...p, [id]: !liked }));
    setStats((p) => {
      const cur = p[id] || { likes: 0, comments: 0 };
      return {
        ...p,
        [id]: { ...cur, likes: Math.max(0, cur.likes + (liked ? -1 : 1)) },
      };
    });
    try {
      if (liked) {
        await api(
          'likes?video_id=eq.' + encodeURIComponent(id) + '&user_id=eq.' + myId,
          { method: 'DELETE' }
        );
      } else {
        await api('likes', {
          method: 'POST',
          headers: { Prefer: 'return=minimal' },
          body: JSON.stringify({ video_id: id, user_id: myId }),
        });
      }
    } catch (e) {
      // will resync on next launch
    }
  };

  // a double tap only adds a like, it never removes or repeats it
  const likeOnce = async (video) => {
    if (myLikes[video.id] || likingNow[video.id]) return;
    likingNow[video.id] = true;
    try {
      await toggleLike(video);
    } finally {
      delete likingNow[video.id];
    }
  };

  const shareVideo = async (video) => {
    try {
      await Share.share({
        message: video.url
          ? t('shareLink') + video.url
          : t('shareGeneric'),
      });
    } catch (e) {
      // share cancelled
    }
  };

  const openComments = async (video) => {
    setCommentsFor(video.id);
    setComments([]);
    setCommentText('');
    setCommentsLoading(true);
    try {
      const res = await api(
        'comments?select=*&video_id=eq.' +
          encodeURIComponent(video.id) +
          '&order=created_at.desc&limit=100'
      );
      const data = await res.json();
      if (Array.isArray(data)) setComments(data);
    } catch (e) {
      // keep empty list
    }
    setCommentsLoading(false);
  };

  const sendComment = async () => {
    const text = commentText.trim();
    if (!text || !commentsFor) return;
    const vid = commentsFor;
    const token = await ensureToken();
    if (!token) return;
    setCommentText('');
    try {
      const res = await api('comments', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          video_id: vid,
          user_id: myId,
          username: myName,
          content: text,
        }),
      });
      const data = await res.json();
      if (Array.isArray(data) && data[0]) {
        setComments((prev) => [data[0], ...prev]);
        setStats((p) => {
          const cur = p[vid] || { likes: 0, comments: 0 };
          return { ...p, [vid]: { ...cur, comments: cur.comments + 1 } };
        });
      }
    } catch (e) {
      // not sent
    }
  };

  const pickVideo = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['videos'],
      quality: 1,
    });
    if (!result.canceled) {
      setPicked(result.assets[0]);
      setStatus('');
    }
  };

  const uploadVideo = async () => {
    if (!picked) return;
    setUploading(true);
    setStatus('');
    try {
      const ext = (picked.uri.split('?')[0].split('.').pop() || 'mp4').toLowerCase();
      const fileName = Date.now() + '.' + ext;
      const mime = picked.mimeType || 'video/mp4';

      const token = await ensureToken();
      if (!token) throw new Error('login required');
      const blob = await (await fetch(picked.uri)).blob();
      const up = await fetch(
        SUPABASE_URL + '/storage/v1/object/videos/' + fileName,
        {
          method: 'POST',
          headers: {
            apikey: SUPABASE_KEY,
            Authorization: 'Bearer ' + token,
            'Content-Type': mime,
          },
          body: blob,
        }
      );
      if (!up.ok) throw new Error(await up.text());

      const publicUrl =
        SUPABASE_URL + '/storage/v1/object/public/videos/' + fileName;
      const ins = await api('videos', {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({
          username: myName,
          user_id: myId,
          description: description,
          video_url: publicUrl,
        }),
      });
      if (!ins.ok) throw new Error(await ins.text());

      setPicked(null);
      setDescription('');
      setStatus('');
      await loadVideos();
      await loadStats();
      setCurrentIndex(0);
      setActiveFeed('forYou');
      setActiveTab('Home');
    } catch (e) {
      setStatus(t('uploadFailed') + ' ' + String(e.message).slice(0, 200));
    }
    setUploading(false);
  };

  const renderHeader = () => (
    <View style={styles.header} pointerEvents="box-none">
      <View style={styles.headerRow}>
        <View style={styles.logoRow}>
          <Text style={styles.logoV}>V</Text>
          <Text style={styles.logoRest}>YRA</Text>
        </View>

        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={() => setActiveTab('Follow')}>
            <Ionicons name="search-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={refreshFeed}>
            <Ionicons name="refresh-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => friendsControl.open && friendsControl.open()}>
            <Ionicons name="people-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => openHub('ads')}>
            <Ionicons name="megaphone-outline" size={26} color="#FFFFFF" />
          </TouchableOpacity>
          <NotesBell myId={myId} ensureToken={ensureToken} openChat={openChat} />
          <TouchableOpacity
            style={styles.headerAvatar}
            onPress={() => setActiveTab('Profile')}
          >
            <Text style={styles.avatarLetter}>{myName.charAt(0).toUpperCase()}</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.tabsRow}>
        {[
          ['forYou', 'tabForYou'],
          ['following', 'tabFollowing'],
          ['trending', 'tabTrending'],
        ].map(([key, label]) =>
          activeFeed === key ? (
            <TouchableOpacity key={key} onPress={() => switchFeed(key)}>
              <LinearGradient
                colors={['#7C3AED', '#C026D3']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.tabPill}
              >
                <Text style={styles.tabPillText}>{t(label)}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              key={key}
              style={[styles.tabPill, styles.tabPillOff]}
              onPress={() => switchFeed(key)}
            >
              <Text style={styles.tabPillText}>{t(label)}</Text>
            </TouchableOpacity>
          )
        )}
      </View>
    </View>
  );

  const renderSpecial = (card) => {
    const cfg =
      card.special === 'live'
        ? {
            colors: ['#3B0A1E', '#E11D48'],
            tag: '🔴 EN DIRECT',
            title: '@' + (card.live.host_name || ''),
            sub: card.live.title || 'Rejoins le live !',
            cta: 'Regarder',
            go: () => joinLive(card.live),
          }
        : card.special === 'battle'
        ? {
            colors: ['#2A0A3F', '#3B82F6'],
            tag: '⚔️ BATTLE EN DIRECT',
            title: '@' + card.battle.a + '  VS  @' + card.battle.b,
            sub: 'Soutiens ton favori avec des cœurs',
            cta: 'Regarder le duel',
            go: () => battleControl.watch && battleControl.watch(card.battle.id),
          }
        : {
            colors: SALON_THEMES[card.room.theme] || SALON_THEMES.violet,
            tag: card.room.kind === 'voice' ? '🎙️ SALON AUDIO' : '🎥 SALON VIDÉO',
            title: card.room.name,
            sub: '@' + card.room.owner + ' · ' + card.room.n + ' en ligne',
            cta: 'Rejoindre',
            go: () => enterRoom(card.room),
          };
    return (
      <LinearGradient
        key={card.id}
        colors={[cfg.colors[0], cfg.colors[1]]}
        style={[styles.video, { height: pageHeight, alignItems: 'center', justifyContent: 'center', padding: 28 }]}
      >
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 16, letterSpacing: 2,
          backgroundColor: 'rgba(0,0,0,0.35)', paddingHorizontal: 16, paddingVertical: 6, borderRadius: 16, overflow: 'hidden' }}>
          {cfg.tag}
        </Text>
        <Text style={{ color: '#FFFFFF', fontWeight: '900', fontSize: 30, textAlign: 'center', marginTop: 28 }} numberOfLines={3}>
          {cfg.title}
        </Text>
        <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 17, textAlign: 'center', marginTop: 10 }} numberOfLines={2}>
          {cfg.sub}
        </Text>
        <TouchableOpacity onPress={cfg.go}
          style={{ marginTop: 36, backgroundColor: '#FFFFFF', borderRadius: 30, paddingVertical: 14, paddingHorizontal: 40 }}>
          <Text style={{ color: '#111111', fontWeight: '900', fontSize: 18 }}>{cfg.cta}</Text>
        </TouchableOpacity>
      </LinearGradient>
    );
  };

  const renderVideo = (video, index) => {
    if (video.special) return renderSpecial(video);
    const c = countOf(video.id);
    const isFollowed = !!following[video.user_id];
    const showFollow = !!video.user_id && video.user_id !== myId;
    return (
      <View
        key={video.id}
        style={[styles.video, { backgroundColor: video.color, height: pageHeight }]}
      >
        {video.url && Math.abs(index - currentIndex) <= 1 && (
          <TapVideo
            url={video.url}
            active={index === currentIndex && activeTab === 'Home' && !overlayOpen}
            onDoubleTap={() => likeOnce(video)}
          />
        )}

        {!video.url && (
          <View style={styles.centerContent}>
            <Text style={styles.videoTitle}>VYRA</Text>
            <Text style={styles.videoSubtitle}>{t('tagline')}</Text>
          </View>
        )}

        <View style={styles.bottomShade} pointerEvents="none" />

        <View style={styles.videoInfo}>
          <View style={styles.userRow}>
            <TouchableOpacity onPress={() => openUser(video.user_id, video.user)}>
              <Text style={styles.username}>@{video.user}</Text>
            </TouchableOpacity>
            {showFollow && (
              <TouchableOpacity
                style={[styles.followPill, isFollowed && styles.followPillOn]}
                onPress={() => toggleFollow(video.user_id)}
              >
                <Text style={styles.followPillText}>
                  {isFollowed ? t('btnFollowing') : '+ ' + t('btnFollow')}
                </Text>
              </TouchableOpacity>
            )}
          </View>
          <Text style={styles.description}>
            {video.descKey ? t(video.descKey) : video.description}
          </Text>
          <Text style={styles.music}>♫ {t(video.musicKey || 'originalSound')}</Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity
            style={styles.avatarWrap}
            onPress={() => openUser(video.user_id, video.user)}
          >
            <LinearGradient
              colors={['#F9CE34', '#EE2A7B', '#6228D7']}
              start={{ x: 0, y: 1 }}
              end={{ x: 1, y: 0 }}
              style={{ width: 60, height: 60, borderRadius: 30, alignItems: 'center', justifyContent: 'center' }}
            >
              <View style={[styles.avatar, { width: 54, height: 54, borderRadius: 27, borderWidth: 3, borderColor: '#0A0612' }]}>
                <Text style={styles.avatarLetter}>
                  {(video.user || '?').charAt(0).toUpperCase()}
                </Text>
              </View>
            </LinearGradient>
            {showFollow && !isFollowed && (
              <TouchableOpacity
                style={styles.avatarPlus}
                onPress={() => toggleFollow(video.user_id)}
              >
                <Text style={styles.avatarPlusText}>+</Text>
              </TouchableOpacity>
            )}
          </TouchableOpacity>

          <ReactionButton
            video={video}
            liked={!!myLikes[video.id]}
            likes={c.likes}
            myId={myId}
            ensureToken={ensureToken}
            toggleLike={toggleLike}
          />

          <TouchableOpacity style={styles.action} onPress={() => openComments(video)}>
            <Ionicons name="chatbubble-outline" size={30} color="#FFFFFF" style={styles.iconShadow} />
            <Text style={styles.actionText}>{formatCount(c.comments)}</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.action} onPress={() => shareVideo(video)}>
            <Ionicons name="paper-plane-outline" size={28} color="#FFFFFF" style={styles.iconShadow} />
            <Text style={styles.actionText}>{t('share')}</Text>
          </TouchableOpacity>

          <SaveButton video={video} myId={myId} ensureToken={ensureToken} styles={styles} />

          {showFollow && (
            <TouchableOpacity style={styles.action} onPress={() => setMenuVideo(video)}>
              <Ionicons name="ellipsis-horizontal" size={26} color="#FFFFFF" style={styles.iconShadow} />
            </TouchableOpacity>
          )}

          <View style={styles.railDivider} />

          {[
            ['radio', 'LIVE', () => setActiveTab('Live'), '#FF2D55'],
            ['chatbubbles-outline', 'CHAT', () => setActiveTab('Chat'), '#7DD3FC'],
            ['people-outline', 'ROOMS', () => openHub('rooms'), '#86EFAC'],
            ['flash', 'BATTLE', () => battleControl.hub && battleControl.hub(), '#F472B6'],
            ['trophy-outline', 'REWARDS', () => openHub('rewards'), '#FBBF24'],
          ].map(([icon, label, fn, color]) => (
            <TouchableOpacity key={label} style={styles.glassBtn} onPress={fn}>
              <Ionicons name={icon} size={20} color={color} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  const meRow = board.find((b) => b.id === myId);
  const myPoints = meRow ? meRow.points : 0;
  const myLevel = Math.floor(myPoints / 50) + 1;
  const levelProgress = (myPoints % 50) / 50;

  const totalUnread = conversations
    .filter((c) => !blocked[c.id])
    .reduce((sum, c) => sum + c.unread, 0);
  const visibleLives = lives.filter((l) => !blocked[l.host_id]);
  const followedPeople = people.filter((pe) => following[pe.id]);
  const discoverPeople = people.filter((pe) => pe.id !== myId && !blocked[pe.id]);

  const personRow = (pe) => (
    <View key={pe.id} style={styles.creatorRow}>
      <TouchableOpacity
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}
        onPress={() => openUser(pe.id, pe.username)}
      >
        <View style={styles.smallAvatar}>
          <Text style={styles.avatarLetter}>{pe.username.charAt(0).toUpperCase()}</Text>
        </View>
        <Text style={styles.creatorName}>@{pe.username}</Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[styles.followPill, following[pe.id] && styles.followPillOn]}
        onPress={() => toggleFollow(pe.id)}
      >
        <Text style={styles.followPillText}>
          {following[pe.id] ? t('btnFollowing') : '+ ' + t('btnFollow')}
        </Text>
      </TouchableOpacity>
    </View>
  );

  if (!authReady) {
    return (
      <View
        style={[
          styles.container,
          { alignItems: 'center', justifyContent: 'center' },
        ]}
      >
        <ActivityIndicator color="#A855F7" size="large" />
      </View>
    );
  }

  if (!session) {
    return (
      <AuthScreen
        t={t}
        lang={lang}
        changeLang={changeLang}
        onSession={saveSession}
      />
    );
  }

  if (banned) {
    return (
      <View
        style={[
          styles.container,
          { alignItems: 'center', justifyContent: 'center', padding: 30 },
        ]}
      >
        <Text style={styles.liveBig}>🚫</Text>
        <Text style={[styles.screenTitle, { marginTop: 16 }]}>{t('bannedTitle')}</Text>
        <Text style={styles.liveInfo}>{t('bannedText')}</Text>
        <TouchableOpacity
          style={[styles.logoutBtn, { alignSelf: 'stretch' }]}
          onPress={logout}
        >
          <Text style={styles.logoutText}>{t('logout')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {activeTab === 'Home' && (
        <View style={{ flex: 1 }}>
          <ScrollView
            key={activeFeed}
            ref={feedScroll}
            style={{ flex: 1 }}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refreshFeed} tintColor="#A855F7" colors={['#A855F7']} />}
            onLayout={(e) => setPageHeight(e.nativeEvent.layout.height)}
            onMomentumScrollEnd={(e) =>
              setCurrentIndex(
                Math.round(e.nativeEvent.contentOffset.y / pageHeight)
              )
            }
            pagingEnabled
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
          >
            {feedItems.length === 0 ? (
              <View
                style={[
                  styles.video,
                  { backgroundColor: '#101010', height: pageHeight },
                ]}
              >
                <View style={styles.centerContent}>
                  <Text style={styles.emptyTitle}>{t('noVideos')}</Text>
                  <Text style={styles.emptySub}>{t('followHint')}</Text>
                </View>
              </View>
            ) : (
              feedItems.map(renderVideo)
            )}
          </ScrollView>
          {renderHeader()}
        </View>
      )}

      {activeTab !== 'Home' && (
        <ScrollView
          style={{ flex: 1, padding: 22 }}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={styles.logo}>VYRA</Text>

          {activeTab === 'Friends' ? (
            <View style={{ marginTop: 30 }}>
              <Text style={styles.screenTitle}>{t('friendsTitle')}</Text>
              {followedPeople.length === 0 ? (
                <Text style={styles.screenSub}>{t('friendsEmpty')}</Text>
              ) : (
                followedPeople.map(personRow)
              )}
            </View>
          ) : activeTab === 'Follow' ? (
            <View style={{ marginTop: 30 }}>
              <Text style={styles.screenTitle}>{t('discoverTitle')}</Text>
              <Text style={styles.screenSub}>{t('explore')}</Text>
              {discoverPeople.map(personRow)}
            </View>
          ) : activeTab === 'User' && viewUser ? (
            <View style={{ alignItems: 'center', marginTop: 30 }}>
              <View style={styles.bigAvatar}>
                <Text style={{ fontSize: 34, color: '#FFFFFF', fontWeight: 'bold' }}>
                  {viewUser.username.charAt(0).toUpperCase()}
                </Text>
              </View>
              <Text style={{ color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: 12 }}>
                @{viewUser.username}
              </Text>
              <Text style={{ color: '#A855F7', marginTop: 18, fontSize: 16 }}>
                {counts ? counts.posts : '-'} {t('posts')}     {counts ? counts.followers : '-'} {t('followers')}     {counts ? counts.following : '-'} {t('followingCount')}
              </Text>

              <TouchableOpacity
                style={[styles.primaryBtn, { alignSelf: 'stretch' }]}
                onPress={() => toggleFollow(viewUser.id)}
              >
                <Text style={styles.primaryBtnText}>
                  {following[viewUser.id] ? t('btnFollowing') : t('btnFollow')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.logoutBtn, { marginTop: 14 }]}
                onPress={() => openChat(viewUser.id, viewUser.username)}
              >
                <Text style={styles.logoutText}>{t('messageBtn')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.logoutBtn}
                onPress={() => blockUser(viewUser.id, viewUser.username)}
              >
                <Text style={styles.logoutText}>{t('blockUser')}</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.logoutBtn, { marginTop: 12 }]}
                onPress={() => openReport('user', viewUser.id)}
              >
                <Text style={styles.logoutText}>{t('reportUser')}</Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => setActiveTab('Home')}>
                <Text style={styles.authSwitch}>‹ {t('navHome')}</Text>
              </TouchableOpacity>
            </View>
          ) : activeTab === 'Hub' ? (
            hubView === 'rooms' ? (
              <View style={{ marginTop: 20 }}>
                <TouchableOpacity style={styles.backRow} onPress={() => setHubView('home')}>
                  <Text style={styles.backArrow}>‹</Text>
                  <Text style={styles.screenTitle}>{t('roomsTitle')}</Text>
                </TouchableOpacity>
                <Text style={styles.screenSub}>{t('roomsSub')}</Text>

                <View style={[styles.roomGrid, { marginTop: 14 }]}>
                  {ROOMS.map(([key, icon, colors]) => {
                    const kind = ROOM_KINDS[key];
                    return (
                      <TouchableOpacity
                        key={key}
                        style={styles.roomTileWrap}
                        onPress={() => {
                          setRoomsKind(kind);
                          setRoomError('');
                        }}
                      >
                        <LinearGradient
                          colors={colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={[styles.roomTile, roomsKind === kind && styles.roomTileOn]}
                        >
                          <Text style={styles.roomIcon}>{icon}</Text>
                          <Text style={styles.roomName}>{t(key)}</Text>
                          <View style={styles.soonTag}>
                            <Text style={styles.soonText}>
                              {rooms.filter((r) => r.kind === kind).length}
                            </Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                {roomError ? <Text style={styles.authError}>{roomError}</Text> : null}

                {roomsKind === 'private' ? (
                  <View style={styles.joinRow}>
                    <TextInput
                      style={[styles.commentInput, { flex: 1 }]}
                      placeholder={t('joinCodePh')}
                      placeholderTextColor="#777777"
                      value={joinCode}
                      onChangeText={setJoinCode}
                      autoCapitalize="none"
                      maxLength={20}
                    />
                    <TouchableOpacity style={styles.sendBtn} onPress={joinByCode}>
                      <Text style={styles.sendBtnText}>{t('joinBtn')}</Text>
                    </TouchableOpacity>
                  </View>
                ) : null}

                {rooms.filter((r) => r.kind === roomsKind).length === 0 ? (
                  <Text style={{ color: '#777777', marginTop: 16 }}>{t('noRooms')}</Text>
                ) : (
                  rooms
                    .filter((r) => r.kind === roomsKind)
                    .map((r) => (
                      <TouchableOpacity
                        key={r.id}
                        style={styles.creatorRow}
                        onPress={() => enterRoom(r)}
                      >
                        <Text style={{ fontSize: 24 }}>
                          {{ general: '🌐', voice: '🎙️', video: '🎥', private: '👑' }[r.kind]}
                        </Text>
                        <Text style={[styles.creatorName, { flex: 1 }]} numberOfLines={1}>
                          {r.name}
                        </Text>
                        {isAdmin || r.owner_id === myId ? (
                          <TouchableOpacity onPress={() => deleteRoom(r)} style={{ paddingHorizontal: 12, paddingVertical: 6 }}>
                            <Text style={{ fontSize: 20 }}>🗑</Text>
                          </TouchableOpacity>
                        ) : null}
                        <Text style={styles.chevText}>›</Text>
                      </TouchableOpacity>
                    ))
                )}

                <TextInput
                  style={styles.input}
                  placeholder={t('roomNamePh')}
                  placeholderTextColor="#777777"
                  value={newRoomName}
                  onChangeText={setNewRoomName}
                  maxLength={40}
                />
                {roomsKind !== 'private' ? (
                  <View style={{ flexDirection: 'row', marginTop: 12 }}>
                    {Object.keys(SALON_THEMES).map((key) => (
                      <TouchableOpacity key={key} onPress={() => setNewRoomTheme(key)} style={{ marginRight: 10 }}>
                        <LinearGradient
                          colors={SALON_THEMES[key]}
                          style={{ width: 38, height: 38, borderRadius: 19, borderWidth: 3,
                            borderColor: newRoomTheme === key ? '#FFFFFF' : 'transparent' }}
                        />
                      </TouchableOpacity>
                    ))}
                  </View>
                ) : null}
                {roomsKind === 'private' ? (
                  <TextInput
                    style={styles.input}
                    placeholder={t('roomCodePh')}
                    placeholderTextColor="#777777"
                    value={newRoomCode}
                    onChangeText={setNewRoomCode}
                    autoCapitalize="none"
                    maxLength={20}
                  />
                ) : null}
                <TouchableOpacity
                  onPress={createRoomNow}
                  disabled={roomBusy}
                  style={{ marginTop: 14, opacity: roomBusy ? 0.6 : 1 }}
                >
                  <LinearGradient
                    colors={['#7C3AED', '#C026D3']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.createRoom}
                  >
                    {roomBusy ? (
                      <ActivityIndicator color="#FFFFFF" />
                    ) : (
                      <Text style={styles.createRoomText}>＋ {t('createRoom')}</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            ) : hubView === 'rewards' ? (
              <View style={{ marginTop: 20 }}>
                <TouchableOpacity style={styles.backRow} onPress={() => setHubView('home')}>
                  <Text style={styles.backArrow}>‹</Text>
                  <Text style={styles.screenTitle}>{t('rewardsTitle')}</Text>
                </TouchableOpacity>
                <LinearGradient
                  colors={['#4C1D95', '#7C3AED']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.pointsCard}
                >
                  <Text style={styles.pointsLabel}>{t('myPoints')}</Text>
                  <Text style={styles.pointsBig}>⭐ {formatCount(myPoints)}</Text>
                  <Text style={styles.pointsLevel}>
                    {t('level')} {myLevel}
                  </Text>
                  <View style={styles.progressBg}>
                    <View style={[styles.progressFill, { width: Math.round(levelProgress * 100) + '%' }]} />
                  </View>
                </LinearGradient>
                <Text style={[styles.screenSub, { marginTop: 18 }]}>{t('pointsRule')}</Text>
                <Text style={{ color: '#777777', marginTop: 12 }}>{t('giftsSoon')}</Text>
              </View>
            ) : hubView === 'ads' ? (
              <View style={{ marginTop: 20 }}>
                <TouchableOpacity style={styles.backRow} onPress={() => setHubView('home')}>
                  <Text style={styles.backArrow}>‹</Text>
                  <Text style={styles.screenTitle}>{t('adsTitle')}</Text>
                </TouchableOpacity>
                <LinearGradient
                  colors={['#1D4ED8', '#7C3AED']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.adsBanner}
                >
                  <Text style={styles.adsLogo}>VYRA ADS</Text>
                  <Text style={styles.adsText}>{t('adsBanner')}</Text>
                </LinearGradient>
                <Text style={[styles.screenSub, { marginTop: 18 }]}>{t('adsSoon')}</Text>
              </View>
            ) : (
              <View style={{ marginTop: 20 }}>
                <View style={styles.hubCard}>
                  <TouchableOpacity style={styles.hubHead} onPress={() => setHubView('rooms')}>
                    <Text style={styles.hubIcon}>💬</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hubTitle}>{t('roomsTitle')}</Text>
                      <Text style={styles.hubSub}>{t('roomsSub')}</Text>
                    </View>
                    <View style={styles.chev}>
                      <Text style={styles.chevText}>›</Text>
                    </View>
                  </TouchableOpacity>

                  <View style={styles.roomGrid}>
                    {ROOMS.map(([key, icon, colors]) => (
                      <TouchableOpacity
                        key={key}
                        style={styles.roomTileWrap}
                        onPress={() => {
                          setRoomsKind(ROOM_KINDS[key]);
                          setRoomError('');
                          setHubView('rooms');
                        }}
                      >
                        <LinearGradient
                          colors={colors}
                          start={{ x: 0, y: 0 }}
                          end={{ x: 1, y: 1 }}
                          style={styles.roomTile}
                        >
                          <Text style={styles.roomIcon}>{icon}</Text>
                          <Text style={styles.roomName}>{t(key)}</Text>
                          <View style={styles.soonTag}>
                            <Text style={styles.soonText}>
                              {rooms.filter((r) => r.kind === ROOM_KINDS[key]).length}
                            </Text>
                          </View>
                        </LinearGradient>
                      </TouchableOpacity>
                    ))}
                  </View>

                  <TouchableOpacity onPress={() => setHubView('rooms')}>
                    <LinearGradient
                      colors={['#7C3AED', '#C026D3']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.createRoom}
                    >
                      <Text style={styles.createRoomText}>＋ {t('createRoom')}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>

                <View style={styles.hubCard}>
                  <TouchableOpacity style={styles.hubHead} onPress={() => setHubView('rewards')}>
                    <Text style={styles.hubIcon}>🎁</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hubTitle}>{t('rewardsTitle')}</Text>
                      <Text style={styles.hubSub}>{t('rewardsSub')}</Text>
                    </View>
                    <View style={styles.chev}>
                      <Text style={styles.chevText}>›</Text>
                    </View>
                  </TouchableOpacity>

                  <LinearGradient
                    colors={['#2E1065', '#6D28D9']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={styles.pointsRow}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pointsLabel}>{t('myPoints')}</Text>
                      <Text style={styles.pointsMid}>⭐ {formatCount(myPoints)}</Text>
                    </View>
                    <TouchableOpacity
                      style={styles.seeMoreBtn}
                      onPress={() => setHubView('rewards')}
                    >
                      <Text style={styles.seeMoreText}>{t('seeMore')} ›</Text>
                    </TouchableOpacity>
                  </LinearGradient>
                </View>

                <View style={styles.hubCard}>
                  <TouchableOpacity style={styles.hubHead} onPress={() => setHubView('ads')}>
                    <Text style={styles.hubIcon}>📣</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.hubTitle}>{t('adsTitle')}</Text>
                      <Text style={styles.hubSub}>{t('adsSub')}</Text>
                    </View>
                    <View style={styles.chev}>
                      <Text style={styles.chevText}>›</Text>
                    </View>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => setHubView('ads')}>
                    <LinearGradient
                      colors={['#1D4ED8', '#7C3AED']}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 1 }}
                      style={styles.adsBanner}
                    >
                      <Text style={styles.adsLogo}>VYRA ADS</Text>
                      <Text style={styles.adsText}>{t('adsBanner')}</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                </View>
              </View>
            )
          ) : activeTab === 'Ranking' ? (
            <View style={{ marginTop: 20 }}>
              <Text style={styles.screenTitle}>🏆 {t('rankingTitle')}</Text>
              <Text style={styles.screenSub}>{t('rankingSub')}</Text>
              {board.filter((b) => !blocked[b.id]).length === 0 ? (
                <Text style={{ color: '#777777', marginTop: 16 }}>{t('noRanking')}</Text>
              ) : (
                board
                  .filter((b) => !blocked[b.id])
                  .slice(0, 30)
                  .map((b, i) => (
                    <TouchableOpacity
                      key={b.id}
                      style={[styles.creatorRow, b.id === myId && styles.meRow]}
                      onPress={() => openUser(b.id, b.username)}
                    >
                      <Text style={styles.rankNum}>
                        {i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}
                      </Text>
                      <View style={styles.smallAvatar}>
                        <Text style={styles.avatarLetter}>
                          {String(b.username).charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <Text style={styles.creatorName}>@{b.username}</Text>
                      <Text style={styles.rankPts}>
                        {formatCount(b.points)} {t('points')}
                      </Text>
                    </TouchableOpacity>
                  ))
              )}
            </View>
          ) : activeTab === 'Live' ? (
            <View style={{ marginTop: 30 }}>
              <Text style={styles.liveHead}>{t('liveTitle')}</Text>

              <TextInput
                style={styles.input}
                placeholder={t('liveTitlePlaceholder')}
                placeholderTextColor="#777777"
                value={liveTitle}
                onChangeText={setLiveTitle}
                maxLength={80}
              />

              <TouchableOpacity
                style={[styles.goLiveBtn, { opacity: liveBusy ? 0.6 : 1 }]}
                onPress={startLive}
                disabled={liveBusy}
              >
                {liveBusy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>📡 {t('goLive')}</Text>
                )}
              </TouchableOpacity>

              {liveError ? <Text style={styles.authError}>{liveError}</Text> : null}

              <Text style={[styles.screenSub, { marginTop: 28 }]}>{t('liveNow')}</Text>
              {visibleLives.length === 0 ? (
                <Text style={{ color: '#777777', marginTop: 10 }}>{t('noLives')}</Text>
              ) : (
                visibleLives.map((l) => (
                  <TouchableOpacity
                    key={l.id}
                    style={styles.creatorRow}
                    onPress={() => joinLive(l)}
                  >
                    <View style={styles.smallAvatar}>
                      <Text style={styles.avatarLetter}>
                        {String(l.host_name || '?').charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.convName}>@{l.host_name}</Text>
                      {l.title ? (
                        <Text numberOfLines={1} style={styles.chatPreview}>
                          {l.title}
                        </Text>
                      ) : null}
                    </View>
                    <View style={styles.liveChip}>
                      <Text style={styles.liveChipText}>LIVE</Text>
                    </View>
                  </TouchableOpacity>
                ))
              )}
            </View>
          ) : activeTab === 'Chat' ? (
            <View style={{ marginTop: 30 }}>
              <Text style={styles.screenTitle}>{t('messagesTitle')}</Text>
              {conversations.filter((c) => !blocked[c.id]).length === 0 ? (
                <Text style={styles.screenSub}>{t('noChats')}</Text>
              ) : (
                conversations
                  .filter((c) => !blocked[c.id])
                  .map((c) => (
                    <TouchableOpacity
                      key={c.id}
                      style={styles.creatorRow}
                      onPress={() => openChat(c.id, nameOf(c.id))}
                    >
                      <View style={styles.smallAvatar}>
                        <Text style={styles.avatarLetter}>
                          {nameOf(c.id).charAt(0).toUpperCase()}
                        </Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <Text style={styles.convName}>@{nameOf(c.id)}</Text>
                        <Text numberOfLines={1} style={styles.chatPreview}>
                          {c.last.content}
                        </Text>
                      </View>
                      {c.unread > 0 ? (
                        <View style={styles.badge}>
                          <Text style={styles.badgeText}>{c.unread}</Text>
                        </View>
                      ) : null}
                    </TouchableOpacity>
                  ))
              )}

              {followedPeople.length > 0 ? (
                <Text style={[styles.screenSub, { marginTop: 26 }]}>
                  {t('chatWithFollowed')}
                </Text>
              ) : null}
              {followedPeople.map((pe) => (
                <TouchableOpacity
                  key={pe.id}
                  style={styles.creatorRow}
                  onPress={() => openChat(pe.id, pe.username)}
                >
                  <View style={styles.smallAvatar}>
                    <Text style={styles.avatarLetter}>
                      {pe.username.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <Text style={styles.creatorName}>@{pe.username}</Text>
                  <Text style={{ fontSize: 20 }}>💬</Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : activeTab === 'Create' ? (
            <View style={{ marginTop: 40 }}>
              <Text style={[styles.screenTitle, { textAlign: 'center' }]}>
                {t('createTitle')}
              </Text>

              <TouchableOpacity style={styles.primaryBtn} onPress={pickVideo}>
                <Text style={styles.primaryBtnText}>
                  {picked ? t('changeVideo') : t('chooseVideo')}
                </Text>
              </TouchableOpacity>

              {picked ? (
                <Text style={{ color: '#CCCCCC', marginTop: 12, textAlign: 'center' }}>
                  {t('videoSelected')}
                </Text>
              ) : null}

              <TextInput
                style={styles.input}
                placeholder={t('captionPlaceholder')}
                placeholderTextColor="#777777"
                value={description}
                onChangeText={setDescription}
                maxLength={150}
              />

              <TouchableOpacity
                style={[
                  styles.primaryBtn,
                  { opacity: picked && !uploading ? 1 : 0.4 },
                ]}
                disabled={!picked || uploading}
                onPress={uploadVideo}
              >
                {uploading ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryBtnText}>{t('upload')}</Text>
                )}
              </TouchableOpacity>

              {status ? (
                <Text style={{ color: '#EEEEEE', marginTop: 16, textAlign: 'center' }}>
                  {status}
                </Text>
              ) : null}
            </View>
          ) : (
            <View style={{ alignItems: 'center', marginTop: 40 }}>
              <View style={styles.bigAvatar}>
                <Text style={{ fontSize: 40 }}>👤</Text>
              </View>
              <Text style={{ color: 'white', fontSize: 22, fontWeight: 'bold', marginTop: 12 }}>
                @{myName}
              </Text>
              <Text style={{ color: '#A855F7', marginTop: 18, fontSize: 16 }}>
                {counts ? counts.posts : '-'} {t('posts')}     {counts ? counts.followers : '-'} {t('followers')}     {counts ? counts.following : '-'} {t('followingCount')}
              </Text>

              <TouchableOpacity
                style={[styles.primaryBtn, { alignSelf: 'stretch' }]}
                onPress={() => setActiveTab('Create')}
              >
                <Text style={styles.primaryBtnText}>{t('publishVideo')}</Text>
              </TouchableOpacity>

              <View style={styles.quickRow}>
                <TouchableOpacity style={styles.quickBtn} onPress={() => setActiveTab('Friends')}>
                  <Text style={styles.quickText}>👥 {t('friendsTitle')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} onPress={() => setActiveTab('Chat')}>
                  <Text style={styles.quickText}>💬 Chat</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.quickBtn} onPress={() => openHub('home')}>
                  <Text style={styles.quickText}>🎁 Hub</Text>
                </TouchableOpacity>
              </View>

              <ProfileVideos myId={myId} ensureToken={ensureToken} refreshKey={remote.length}
                onDelete={(v) => confirmDelete(v, false)} />

              <TouchableOpacity
                style={[styles.logoutBtn, { marginTop: 30 }]}
                onPress={() => setSettingsOpen(true)}
              >
                <Text style={styles.logoutText}>
                  ⚙️ {lang === 'ar' ? 'الإعدادات' : lang === 'en' ? 'Settings' : 'Paramètres'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      )}

      <Modal
        visible={commentsFor !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentsFor(null)}
      >
        <KeyboardAvoidingView style={styles.modalWrap} behavior="padding">
          <View style={[styles.sheet, { paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{t('commentsTitle')}</Text>
              <TouchableOpacity onPress={() => setCommentsFor(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled">
              {commentsLoading ? (
                <ActivityIndicator color="#A855F7" style={{ marginTop: 20 }} />
              ) : comments.filter((c) => !blocked[c.user_id]).length === 0 ? (
                <Text style={styles.noComments}>{t('noComments')}</Text>
              ) : (
                comments
                  .filter((c) => !blocked[c.user_id])
                  .map((c) => (
                  <View key={c.id} style={styles.commentRow}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.commentUser}>@{c.username}</Text>
                      {c.user_id && c.user_id !== myId ? (
                        <TouchableOpacity
                          onPress={() => {
                            setCommentsFor(null);
                            setTimeout(() => openReport('comment', c.id), 350);
                          }}
                        >
                          <Text style={styles.flag}>⚑</Text>
                        </TouchableOpacity>
                      ) : null}
                    </View>
                    <Text style={styles.commentText}>{c.content}</Text>
                  </View>
                ))
              )}
            </ScrollView>

            <View style={styles.commentInputRow}>
              <TextInput
                style={styles.commentInput}
                placeholder={t('addComment')}
                placeholderTextColor="#777777"
                value={commentText}
                onChangeText={setCommentText}
                maxLength={300}
              />
              <TouchableOpacity style={styles.sendBtn} onPress={sendComment}>
                <Text style={styles.sendBtnText}>{t('send')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={roomOpen !== null && !!roomOpen.token}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={leaveRoom}
      >
        {roomOpen && roomOpen.token ? (
          <SalonScreen
            key={roomOpen.room.id}
            room={roomOpen.room}
            initialToken={roomOpen.token}
            myId={myId}
            myName={myName}
            ensureToken={ensureToken}
            getToken={getLiveToken}
            onLeave={leaveRoom}
            onClose={() => deleteRoom(roomOpen.room)}
            canClose={isAdmin || roomOpen.room.owner_id === myId}
            blocked={blocked}
            top={insets.top}
            bottom={insets.bottom}
          />
        ) : (
          <View />
        )}
      </Modal>

      <Modal
        visible={roomOpen !== null && !roomOpen.token}
        animationType="slide"
        onRequestClose={leaveRoom}
      >
        <KeyboardAvoidingView
          style={[styles.container, { paddingTop: insets.top }]}
          behavior="padding"
        >
          <View style={styles.chatHeader}>
            <TouchableOpacity onPress={leaveRoom}>
              <Text style={styles.chatBack}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.chatTitle} numberOfLines={1}>
              {roomOpen ? roomOpen.room.name : ''}
            </Text>
            <View style={{ width: 44 }} />
          </View>

          {roomOpen && roomOpen.token ? (
            <View
              style={{
                height: roomOpen.room.kind === 'video' ? 300 : 110,
                backgroundColor: '#000000',
              }}
            >
              <RoomStage
                serverUrl={LIVEKIT_URL}
                token={roomOpen.token}
                kind={roomOpen.room.kind}
                mic={roomMic}
                cam={roomCam}
              />
            </View>
          ) : null}

          {roomOpen && roomOpen.token ? (
            <View style={styles.roomControls}>
              <TouchableOpacity
                style={[styles.ctrlBtn, !roomMic && styles.ctrlBtnOff]}
                onPress={() => setRoomMic(!roomMic)}
              >
                <Text style={styles.ctrlText}>
                  {roomMic ? '🎙️' : '🔇'} {t('micLabel')}
                </Text>
              </TouchableOpacity>
              {roomOpen.room.kind === 'video' ? (
                <TouchableOpacity
                  style={[styles.ctrlBtn, !roomCam && styles.ctrlBtnOff]}
                  onPress={() => setRoomCam(!roomCam)}
                >
                  <Text style={styles.ctrlText}>
                    {roomCam ? '🎥' : '🚫'} {t('camLabel')}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}

          <ScrollView
            ref={roomScrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 14 }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              roomScrollRef.current && roomScrollRef.current.scrollToEnd({ animated: true })
            }
          >
            {roomMsgs
              .filter((m) => !blocked[m.user_id] && !/^❤️\d*$/.test(m.content))
              .map((m) => {
                const mine = m.user_id === myId;
                return (
                  <View
                    key={m.id}
                    style={[styles.bubble, mine ? styles.bubbleMe : styles.bubbleThem]}
                  >
                    {!mine ? (
                      <View style={styles.rowBetween}>
                        <Text style={styles.commentUser}>@{m.username}</Text>
                        <TouchableOpacity onPress={() => openReport('user', m.user_id)}>
                          <Text style={styles.flag}>⚑</Text>
                        </TouchableOpacity>
                      </View>
                    ) : null}
                    <Text style={styles.bubbleText}>{m.content}</Text>
                  </View>
                );
              })}
          </ScrollView>

          <View style={[styles.chatInputRow, { paddingBottom: insets.bottom + 10 }]}>
            <TextInput
              style={styles.commentInput}
              placeholder={t('roomMsgPh')}
              placeholderTextColor="#777777"
              value={roomText}
              onChangeText={setRoomText}
              maxLength={300}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={sendRoomMsg}>
              <Text style={styles.sendBtnText}>{t('send')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={liveSession !== null}
        animationType="slide"
        statusBarTranslucent
        onRequestClose={leaveLive}
      >
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: '#000000' }} behavior="padding">
          <View style={{ flex: 1, marginBottom: -(insets.bottom + 64) }}>
            {liveSession ? (
              <LiveStage
                serverUrl={LIVEKIT_URL}
                token={liveSession.token}
                publish={liveSession.publish}
                topOffset={insets.top + 58}
              />
            ) : null}

            <View
              pointerEvents="box-none"
              style={{ position: 'absolute', top: 0, left: 0, right: 0,
                paddingTop: insets.top + 8, paddingHorizontal: 12,
                flexDirection: 'row', alignItems: 'center' }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', borderRadius: 24,
                  backgroundColor: 'rgba(0,0,0,0.4)', padding: 4, paddingRight: 10 }}>
                  <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: '#A855F7',
                    alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
                      {liveSession ? String(liveSession.live.host_name || '?').charAt(0).toUpperCase() : ''}
                    </Text>
                  </View>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', marginHorizontal: 8, maxWidth: 140 }}
                    numberOfLines={1}>
                    {liveSession ? liveSession.live.host_name : ''}
                  </Text>
                  <View style={styles.liveChip}>
                    <Text style={styles.liveChipText}>LIVE</Text>
                  </View>
                  {liveSession ? (
                    <LiveTimer key={liveSession.live.id} since={liveSession.live.created_at} />
                  ) : null}
                </View>
              </View>
              {liveSession && liveSession.publish ? (
                <TouchableOpacity onPress={() => battleControl.hub && battleControl.hub()} style={{ marginRight: 12 }}>
                  <Text style={{ fontSize: 26 }}>⚔️</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity style={styles.liveCloseBtn} onPress={leaveLive}>
                <Text style={styles.liveClose}>
                  {liveSession && liveSession.publish ? t('endLive') : '✕'}
                </Text>
              </TouchableOpacity>
            </View>

            <View
              pointerEvents="box-none"
              style={{ position: 'absolute', left: 12, right: 90, bottom: insets.bottom + 64 + 8,
                maxHeight: '38%', justifyContent: 'flex-end' }}
            >
              {liveMsgs
                .filter((m) => !blocked[m.user_id] && !/^❤️\d*$/.test(m.content))
                .slice(-7)
                .map((m) => (
                  <Text key={m.id} style={styles.liveMsg}>
                    <Text style={{ fontWeight: 'bold', color: '#D8B4FE' }}>@{m.username} </Text>
                    {m.content}
                  </Text>
                ))}
            </View>

            {liveSession && !liveSession.publish ? (
              <View style={{ position: 'absolute', right: 12, bottom: insets.bottom + 64 + 8, alignItems: 'center' }}>
                <TouchableOpacity
                  onPress={() => {
                    if (heartControl.fire) heartControl.fire();
                    sendHeart();
                  }}
                  style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.4)',
                    alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}
                >
                  <Text style={{ fontSize: 26 }}>❤️</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() =>
                    Share.share({ message: 'Regarde ' + liveSession.live.host_name + ' en direct sur VYRA !' })
                  }
                  style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: 'rgba(0,0,0,0.4)',
                    alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ fontSize: 24 }}>↗️</Text>
                </TouchableOpacity>
              </View>
            ) : null}
            <HeartRain />
          </View>

          <View style={{ height: insets.bottom + 64, flexDirection: 'row', alignItems: 'center',
            paddingHorizontal: 12, paddingBottom: insets.bottom }}>
            <TextInput
              style={{ flex: 1, height: 44, borderRadius: 22, paddingHorizontal: 16, color: '#FFFFFF',
                backgroundColor: 'rgba(0,0,0,0.45)' }}
              placeholder={t('liveMsgPlaceholder')}
              placeholderTextColor="#BBBBBB"
              value={liveText}
              onChangeText={setLiveText}
              maxLength={200}
            />
            <TouchableOpacity
              onPress={sendLiveMsg}
              style={{ width: 44, height: 44, borderRadius: 22, marginLeft: 8, backgroundColor: '#A855F7',
                alignItems: 'center', justifyContent: 'center' }}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 18 }}>➤</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <PushSetup myId={myId} ensureToken={ensureToken} />
      <FriendsLayer myId={myId} ensureToken={ensureToken} openChat={openChat} />
      <BattleLayer myId={myId} ensureToken={ensureToken} getToken={getLiveToken} onOpenChange={setDuelOpen} />

      <SettingsLayer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        lang={lang}
        changeLang={changeLang}
        blocked={blocked}
        people={people}
        unblockUser={unblockUser}
        logout={logout}
        myId={myId}
        myName={myName}
        ensureToken={ensureToken}
        isAdmin={isAdmin}
        openAdmin={() => {
          setSettingsOpen(false);
          setAdminOpen(true);
        }}
        mine={remote.filter((v) => v.user_id === myId)}
      />
      <AdminLayer open={adminOpen} onClose={() => setAdminOpen(false)} ensureToken={ensureToken} />

      <CallLayer myId={myId} peer={chatWith} ensureToken={ensureToken} getToken={getLiveToken} />

      <Modal
        visible={chatWith !== null}
        animationType="slide"
        onRequestClose={() => {
          setChatWith(null);
          loadConversations();
        }}
      >
        <KeyboardAvoidingView
          style={[styles.container, { paddingTop: insets.top }]}
          behavior="padding"
        >
          <View style={styles.chatHeader}>
            <TouchableOpacity
              onPress={() => {
                setChatWith(null);
                loadConversations();
              }}
            >
              <Text style={styles.chatBack}>‹</Text>
            </TouchableOpacity>
            <Text style={styles.chatTitle}>@{chatWith ? chatWith.username : ''}</Text>
            <TouchableOpacity onPress={() => callControl.start('voice')} style={{ paddingHorizontal: 10 }}>
              <Text style={{ fontSize: 22 }}>📞</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => callControl.start('video')} style={{ paddingHorizontal: 10 }}>
              <Text style={{ fontSize: 22 }}>📹</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => chatWith && openReport('user', chatWith.id)}
            >
              <Text style={styles.flag}>⚑</Text>
            </TouchableOpacity>
          </View>

          <ScrollView
            ref={chatScrollRef}
            style={{ flex: 1 }}
            contentContainerStyle={{ padding: 14 }}
            keyboardShouldPersistTaps="handled"
            onContentSizeChange={() =>
              chatScrollRef.current && chatScrollRef.current.scrollToEnd({ animated: true })
            }
          >
            {chatMessages.map((m) => {
              const mine = m.sender_id === myId;
              return (
                <TouchableOpacity
                  key={m.id}
                  activeOpacity={0.8}
                  onLongPress={
                    mine
                      ? undefined
                      : () =>
                          Alert.alert(t('reportMessage'), '', [
                            { text: t('cancel'), style: 'cancel' },
                            {
                              text: t('reportTitle'),
                              onPress: () => openReport('message', m.id),
                            },
                          ])
                  }
                  style={[styles.bubble, mine ? styles.bubbleMe : styles.bubbleThem]}
                >
                  <Text style={styles.bubbleText}>{m.content}</Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {chatError ? <Text style={styles.chatErr}>{chatError}</Text> : null}

          <View style={[styles.chatInputRow, { paddingBottom: insets.bottom + 10 }]}>
            <TextInput
              style={styles.commentInput}
              placeholder={t('messagePlaceholder')}
              placeholderTextColor="#777777"
              value={chatText}
              onChangeText={setChatText}
              maxLength={1000}
            />
            <TouchableOpacity style={styles.sendBtn} onPress={sendMessage}>
              <Text style={styles.sendBtnText}>{t('send')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <Modal
        visible={menuVideo !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVideo(null)}
      >
        <TouchableOpacity
          style={styles.menuWrap}
          activeOpacity={1}
          onPress={() => setMenuVideo(null)}
        >
          <View style={[styles.menuSheet, { paddingBottom: insets.bottom + 12 }]}>
            {menuVideo && String(menuVideo.id).startsWith('r') ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => openReport('video', String(menuVideo.id).slice(1))}
              >
                <Text style={styles.menuText}>{t('reportVideo')}</Text>
              </TouchableOpacity>
            ) : null}
            {menuVideo && menuVideo.user_id ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => openReport('user', menuVideo.user_id)}
              >
                <Text style={styles.menuText}>{t('reportUser')}</Text>
              </TouchableOpacity>
            ) : null}
            {menuVideo && menuVideo.user_id ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => blockUser(menuVideo.user_id, menuVideo.user)}
              >
                <Text style={styles.menuText}>{t('blockUser')}</Text>
              </TouchableOpacity>
            ) : null}
            {menuVideo && String(menuVideo.id).startsWith('r') && menuVideo.user_id === myId ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  const v = menuVideo;
                  setMenuVideo(null);
                  confirmDelete(v, false);
                }}
              >
                <Text style={[styles.menuText, { color: '#EF4444' }]}>🗑 Supprimer ma vidéo</Text>
              </TouchableOpacity>
            ) : null}
            {menuVideo && String(menuVideo.id).startsWith('r') && isAdmin && menuVideo.user_id !== myId ? (
              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => {
                  const v = menuVideo;
                  setMenuVideo(null);
                  confirmDelete(v, true);
                }}
              >
                <Text style={[styles.menuText, { color: '#EF4444' }]}>🛡️ Supprimer (admin)</Text>
              </TouchableOpacity>
            ) : null}
            <TouchableOpacity style={styles.menuItem} onPress={() => setMenuVideo(null)}>
              <Text style={[styles.menuText, { color: '#999999' }]}>{t('cancel')}</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      <Modal
        visible={reportTarget !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setReportTarget(null)}
      >
        <KeyboardAvoidingView style={styles.modalWrap} behavior="padding">
          <View style={[styles.sheet, { height: '80%', paddingBottom: insets.bottom + 12 }]}>
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>{t('reportTitle')}</Text>
              <TouchableOpacity onPress={() => setReportTarget(null)}>
                <Text style={styles.sheetClose}>✕</Text>
              </TouchableOpacity>
            </View>

            {reportDone ? (
              <View>
                <Text style={styles.reportThanks}>{t('reportSent')}</Text>
                <TouchableOpacity
                  style={styles.primaryBtn}
                  onPress={() => setReportTarget(null)}
                >
                  <Text style={styles.primaryBtnText}>OK</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView keyboardShouldPersistTaps="handled">
                {REASONS.map(([key, label]) => (
                  <TouchableOpacity
                    key={key}
                    style={[styles.reasonRow, reportReason === key && styles.reasonRowOn]}
                    onPress={() => setReportReason(key)}
                  >
                    <Text style={styles.reasonText}>{t(label)}</Text>
                  </TouchableOpacity>
                ))}

                <TextInput
                  style={styles.input}
                  placeholder={t('reportDetails')}
                  placeholderTextColor="#777777"
                  value={reportDetails}
                  onChangeText={setReportDetails}
                  maxLength={500}
                  multiline
                />

                <TouchableOpacity
                  style={[
                    styles.primaryBtn,
                    { opacity: reportReason && !reportBusy ? 1 : 0.4 },
                  ]}
                  disabled={!reportReason || reportBusy}
                  onPress={sendReport}
                >
                  {reportBusy ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.primaryBtnText}>{t('send')}</Text>
                  )}
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <View
        style={[
          styles.bottomBar,
          { height: 64 + insets.bottom, paddingBottom: insets.bottom },
        ]}
      >
        {NAV.map(([key, icon, label]) => {
          if (key === 'Create') {
            return (
              <TouchableOpacity
                key={key}
                style={styles.navItem}
                onPress={() => setActiveTab('Create')}
              >
                <LinearGradient
                  colors={['#7C3AED', '#C026D3']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.navPlus}
                >
                  <Ionicons name="add" size={28} color="#FFFFFF" />
                </LinearGradient>
              </TouchableOpacity>
            );
          }
          const active = activeTab === key;
          return (
            <TouchableOpacity
              key={key}
              style={styles.navItem}
              onPress={() => setActiveTab(key)}
            >
              <Ionicons
                name={NAV_ICONS[key] + (active ? '' : '-outline')}
                size={25}
                color={active ? '#FFFFFF' : '#8E8E93'}
              />
              <Text style={[styles.navText, active && styles.activeNav]}>{t(label)}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0A0612',
  },

  video: {
    width: width,
    height: height - 85,
    position: 'relative',
  },

  bottomShade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 220,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },

  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  videoTitle: {
    color: '#FFFFFF',
    fontSize: 55,
    fontWeight: '900',
    letterSpacing: 8,
  },

  videoSubtitle: {
    color: '#DDDDDD',
    fontSize: 15,
    marginTop: 10,
  },

  header: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 12,
    paddingTop: 8,
    paddingBottom: 10,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },

  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  logo: {
    color: '#A855F7',
    fontSize: 27,
    fontWeight: '900',
    letterSpacing: 2,
  },

  headerIcon: {
    fontSize: 24,
  },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  pillIcon: {
    fontSize: 24,
  },

  pillNum: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },

  pillLabel: {
    color: '#CCCCCC',
    fontSize: 10,
  },

  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 10,
  },

  tabPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.14)',
  },

  tabPillActive: {
    backgroundColor: '#A855F7',
  },

  tabPillText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },

  videoInfo: {
    position: 'absolute',
    bottom: 24,
    left: 16,
    width: width - 100,
  },

  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },

  username: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

  followPill: {
    borderWidth: 1.5,
    borderColor: '#F43F9E',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },

  followPillOn: {
    borderColor: '#888888',
  },

  followPillText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },

  description: {
    color: '#FFFFFF',
    fontSize: 14,
    marginBottom: 8,
  },

  music: {
    color: '#EEEEEE',
    fontSize: 12,
  },

  actions: {
    position: 'absolute',
    right: 10,
    bottom: 20,
    alignItems: 'center',
    gap: 13,
  },

  avatarWrap: {
    alignItems: 'center',
    marginBottom: 10,
  },

  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#A855F7',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarLetter: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  avatarPlus: {
    position: 'absolute',
    bottom: -10,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#F43F9E',
    alignItems: 'center',
    justifyContent: 'center',
  },

  avatarPlusText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
    lineHeight: 18,
  },

  action: {
    alignItems: 'center',
  },

  actionIcon: {
    color: '#FFFFFF',
    fontSize: 26,
  },

  actionText: {
    color: '#FFFFFF',
    fontSize: 12,
    marginTop: 3,
    fontWeight: '600',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowRadius: 4,
    textShadowOffset: { width: 0, height: 1 },
  },

  iconShadow: {
    textShadowColor: 'rgba(0,0,0,0.5)',
    textShadowRadius: 6,
    textShadowOffset: { width: 0, height: 1 },
  },

  glassBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },

  bottomBar: {
    backgroundColor: '#0E0818',
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 0.5,
    borderTopColor: '#333333',
  },

  navItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navIcon: {
    fontSize: 22,
    opacity: 0.55,
  },

  navIconActive: {
    opacity: 1,
  },

  navText: {
    color: '#888888',
    fontSize: 10,
    marginTop: 3,
  },

  activeNav: {
    color: '#A855F7',
  },

  liveIcon: {
    fontSize: 30,
    opacity: 1,
  },

  liveText: {
    color: '#FF2D55',
    fontWeight: 'bold',
    fontSize: 11,
  },

  screenTitle: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: 'bold',
  },

  screenSub: {
    color: '#AAAAAA',
    marginTop: 12,
  },

  creatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#202020',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
  },

  smallAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  creatorName: {
    color: '#FFFFFF',
    fontSize: 16,
    flex: 1,
    marginLeft: 12,
  },

  bigAvatar: {
    width: 90,
    height: 90,
    borderRadius: 45,
    backgroundColor: '#202020',
    alignItems: 'center',
    justifyContent: 'center',
  },

  liveBig: {
    fontSize: 70,
  },

  liveTitle: {
    color: '#FF2D55',
    fontSize: 34,
    fontWeight: '900',
    letterSpacing: 4,
    marginTop: 10,
  },

  liveSoon: {
    color: '#FFFFFF',
    fontSize: 18,
    marginTop: 18,
    textAlign: 'center',
  },

  liveInfo: {
    color: '#999999',
    marginTop: 12,
    textAlign: 'center',
    paddingHorizontal: 20,
  },

  emptyTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
  },

  emptySub: {
    color: '#999999',
    fontSize: 14,
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 40,
  },

  langRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },

  langBtn: {
    backgroundColor: '#202020',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 20,
  },

  langBtnActive: {
    backgroundColor: '#A855F7',
  },

  langText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  modalWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },

  sheet: {
    height: '65%',
    backgroundColor: '#141414',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },

  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },

  sheetTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

  sheetClose: {
    color: '#FFFFFF',
    fontSize: 20,
  },

  noComments: {
    color: '#999999',
    textAlign: 'center',
    marginTop: 30,
  },

  commentRow: {
    marginBottom: 14,
  },

  commentUser: {
    color: '#A855F7',
    fontWeight: 'bold',
  },

  commentText: {
    color: '#FFFFFF',
    marginTop: 2,
  },

  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },

  commentInput: {
    flex: 1,
    backgroundColor: '#202020',
    color: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },

  sendBtn: {
    backgroundColor: '#A855F7',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 11,
    marginLeft: 8,
  },

  sendBtnText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  authWrap: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },

  authLogo: {
    color: '#A855F7',
    fontSize: 48,
    fontWeight: '900',
    letterSpacing: 4,
    textAlign: 'center',
  },

  authTagline: {
    color: '#AAAAAA',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 30,
  },

  authTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 6,
  },

  authInput: {
    backgroundColor: '#202020',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 14,
    fontSize: 15,
  },

  authError: {
    color: '#FF6B6B',
    marginTop: 14,
  },

  authInfo: {
    color: '#7CE3A1',
    marginTop: 14,
  },

  authSwitch: {
    color: '#C9B8F0',
    textAlign: 'center',
    marginTop: 20,
  },

  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 16,
  },

  checkBox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },

  checkBoxOn: {
    backgroundColor: '#A855F7',
  },

  checkText: {
    color: '#DDDDDD',
    flex: 1,
  },

  logoutBtn: {
    marginTop: 30,
    borderWidth: 1.5,
    borderColor: '#F43F9E',
    borderRadius: 12,
    paddingVertical: 12,
    alignSelf: 'stretch',
    alignItems: 'center',
  },

  logoutText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },

  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  flag: {
    color: '#999999',
    fontSize: 18,
    paddingHorizontal: 6,
  },

  menuWrap: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },

  menuSheet: {
    backgroundColor: '#141414',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 12,
  },

  menuItem: {
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2A2A2A',
  },

  menuText: {
    color: '#FFFFFF',
    fontSize: 16,
  },

  reasonRow: {
    backgroundColor: '#202020',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    marginBottom: 8,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },

  reasonRowOn: {
    borderColor: '#A855F7',
  },

  reasonText: {
    color: '#FFFFFF',
    fontSize: 15,
  },

  reportThanks: {
    color: '#FFFFFF',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 30,
  },

  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: '#2A2A2A',
  },

  chatBack: {
    color: '#FFFFFF',
    fontSize: 34,
    paddingHorizontal: 8,
    lineHeight: 36,
  },

  chatTitle: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: 'bold',
  },

  bubble: {
    maxWidth: '78%',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginBottom: 8,
  },

  bubbleMe: {
    alignSelf: 'flex-end',
    backgroundColor: '#A855F7',
  },

  bubbleThem: {
    alignSelf: 'flex-start',
    backgroundColor: '#242424',
  },

  bubbleText: {
    color: '#FFFFFF',
    fontSize: 15,
  },

  chatInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingTop: 8,
    borderTopWidth: 0.5,
    borderTopColor: '#2A2A2A',
  },

  chatErr: {
    color: '#FF6B6B',
    textAlign: 'center',
    marginBottom: 4,
  },

  convName: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  chatPreview: {
    color: '#999999',
    marginTop: 2,
  },

  badge: {
    backgroundColor: '#F43F9E',
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },

  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: 'bold',
  },

  navBadge: {
    position: 'absolute',
    top: -2,
    right: 14,
    backgroundColor: '#F43F9E',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },

  logoRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },

  logoV: {
    color: '#C026D3',
    fontSize: 30,
    fontWeight: '900',
  },

  logoRest: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 2,
  },

  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },

  headerAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#7C3AED',
    borderWidth: 2,
    borderColor: '#C026D3',
    alignItems: 'center',
    justifyContent: 'center',
  },

  bellBadge: {
    position: 'absolute',
    top: -6,
    right: -8,
    backgroundColor: '#F43F9E',
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },

  tabPillOff: {
    backgroundColor: 'rgba(255,255,255,0.12)',
  },

  railDivider: {
    width: 28,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.35)',
  },

  shortcut: {
    alignItems: 'center',
  },

  shortcutIcon: {
    fontSize: 21,
  },

  shortcutText: {
    fontSize: 9,
    fontWeight: '800',
    marginTop: 1,
  },

  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  backArrow: {
    color: '#FFFFFF',
    fontSize: 38,
    lineHeight: 40,
  },

  hubCard: {
    backgroundColor: '#150C26',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#2D1B4E',
    padding: 14,
    marginBottom: 16,
  },

  hubHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },

  hubIcon: {
    fontSize: 30,
  },

  hubTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },

  hubSub: {
    color: '#A99BC4',
    fontSize: 12,
    marginTop: 2,
  },

  chev: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#4C1D95',
    alignItems: 'center',
    justifyContent: 'center',
  },

  chevText: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 24,
    fontWeight: 'bold',
  },

  roomGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },

  roomTileWrap: {
    width: '48.5%',
    marginBottom: 10,
  },

  roomTile: {
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 8,
    alignItems: 'center',
    minHeight: 112,
    justifyContent: 'center',
  },

  roomIcon: {
    fontSize: 30,
  },

  roomName: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
    textAlign: 'center',
    marginTop: 6,
  },

  soonTag: {
    backgroundColor: 'rgba(0,0,0,0.35)',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginTop: 6,
  },

  soonText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },

  createRoom: {
    borderRadius: 14,
    paddingVertical: 13,
    alignItems: 'center',
  },

  createRoomText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  roomBig: {
    borderRadius: 16,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },

  roomBigIcon: {
    fontSize: 34,
  },

  roomBigName: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    flex: 1,
  },

  pointsRow: {
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },

  pointsLabel: {
    color: '#D8B4FE',
    fontSize: 13,
  },

  pointsMid: {
    color: '#FDE68A',
    fontSize: 26,
    fontWeight: '900',
    marginTop: 2,
  },

  seeMoreBtn: {
    backgroundColor: '#4C1D95',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 9,
  },

  seeMoreText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 13,
  },

  pointsCard: {
    borderRadius: 18,
    padding: 22,
    marginTop: 14,
  },

  pointsBig: {
    color: '#FDE68A',
    fontSize: 44,
    fontWeight: '900',
    marginTop: 6,
  },

  pointsLevel: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },

  progressBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    marginTop: 12,
    overflow: 'hidden',
  },

  progressFill: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FDE68A',
  },

  adsBanner: {
    borderRadius: 14,
    padding: 20,
    marginTop: 10,
  },

  adsLogo: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 1,
  },

  adsText: {
    color: '#E0E7FF',
    fontSize: 14,
    marginTop: 6,
  },

  navPlus: {
    width: 56,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  navPlusText: {
    color: '#FFFFFF',
    fontSize: 26,
    fontWeight: 'bold',
    lineHeight: 30,
  },

  rankNum: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    width: 36,
    textAlign: 'center',
  },

  rankPts: {
    color: '#FDE68A',
    fontWeight: 'bold',
  },

  meRow: {
    borderWidth: 1.5,
    borderColor: '#C026D3',
  },

  quickRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 22,
    alignSelf: 'stretch',
  },

  quickBtn: {
    flex: 1,
    backgroundColor: '#1E1233',
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },

  quickText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  stage: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    alignItems: 'center',
    justifyContent: 'center',
  },

  liveHead: {
    color: '#FF2D55',
    fontSize: 30,
    fontWeight: '900',
    letterSpacing: 3,
  },

  goLiveBtn: {
    backgroundColor: '#FF2D55',
    paddingVertical: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 18,
  },

  liveChip: {
    backgroundColor: '#FF2D55',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },

  liveChipText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
    letterSpacing: 1,
  },

  liveTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: 'rgba(0,0,0,0.35)',
  },

  liveHost: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
    flex: 1,
    marginLeft: 10,
  },

  liveCloseBtn: {
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },

  liveClose: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },

  liveChat: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 10,
  },

  liveMsg: {
    color: '#FFFFFF',
    fontSize: 14,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 4,
    overflow: 'hidden',
  },

  roomTileOn: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  joinRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
  },

  roomControls: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },

  ctrlBtn: {
    backgroundColor: '#242424',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },

  ctrlBtnOff: {
    backgroundColor: '#5B1530',
  },

  ctrlText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 14,
  },

  roomGridWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
  },

  camTile: {
    width: '50%',
    height: 150,
    overflow: 'hidden',
    backgroundColor: '#111111',
  },

  camName: {
    position: 'absolute',
    left: 6,
    bottom: 6,
    color: '#FFFFFF',
    fontSize: 12,
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: 6,
    borderRadius: 6,
    overflow: 'hidden',
  },

  voiceWrap: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    padding: 10,
    gap: 8,
  },

  voiceChip: {
    backgroundColor: '#1E1B4B',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },

  voiceChipText: {
    color: '#FFFFFF',
    fontSize: 13,
  },

  primaryBtn: {
    backgroundColor: '#A855F7',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 24,
  },

  primaryBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  input: {
    backgroundColor: '#202020',
    color: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 24,
    fontSize: 15,
  },
});

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContent />
    </SafeAreaProvider>
  );
}
