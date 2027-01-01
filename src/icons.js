// One icon family for the whole app (Lucide, ISC licence) — replaces system emoji,
// which look different on every phone brand.
import {
  House, BookOpen, ScrollText, CalendarDays, User, Target, Lightbulb, NotebookPen, Trophy, Search,
  RotateCcw, Star, Flame, Lock, Newspaper, Sparkles, Brain, Gamepad2, Crown, Gift, Share2, Link,
  MessageCircle, TrendingUp, ChartColumn, ClipboardList, Landmark, Building2, GraduationCap, ShieldCheck,
  Castle, Map, Scale, IndianRupee, FlaskConical, PenLine, Calculator, Divide, Puzzle, Languages, Leaf,
  Award, Earth, Bell, TriangleAlert, Pin, Timer, Check, X, Megaphone, Smartphone, Send, Zap, Telescope,
  Keyboard, Medal, Flag, ChevronRight, Repeat, CircleHelp, Recycle, Pencil, PartyPopper, Mountain,
  Library, CaseSensitive, ListChecks, ChevronLeft, Circle, CircleCheck, Clock, Play, Trash2, Heart, Bookmark, Plus, Ban, ExternalLink, Clapperboard, SlidersHorizontal, Info, Menu, Settings, LogOut, Volume2, VolumeX, Laptop, Copy, TrainFront, WandSparkles, Route, LockOpen, ArrowRight,
} from 'lucide';

const SET = {
  home: House, book: BookOpen, scroll: ScrollText, cal: CalendarDays, user: User, target: Target,
  bulb: Lightbulb, pen: NotebookPen, trophy: Trophy, search: Search, redo: RotateCcw, star: Star,
  flame: Flame, lock: Lock, news: Newspaper, sparkle: Sparkles, brain: Brain, game: Gamepad2,
  crown: Crown, gift: Gift, share: Share2, link: Link, chat: MessageCircle, trend: TrendingUp,
  chart: ChartColumn, clip: ClipboardList, landmark: Landmark, office: Building2, grad: GraduationCap,
  shield: ShieldCheck, castle: Castle, map: Map, scale: Scale, rupee: IndianRupee, flask: FlaskConical,
  penline: PenLine, calc: Calculator, divide: Divide, puzzle: Puzzle, lang: Languages, leaf: Leaf,
  award: Award, earth: Earth, bell: Bell, warn: TriangleAlert, pin: Pin, timer: Timer, check: Check,
  x: X, mega: Megaphone, phone: Smartphone, send: Send, zap: Zap, scope: Telescope, keys: Keyboard,
  play: Play, trash: Trash2, heart: Heart, bookmark: Bookmark, plus: Plus, ban: Ban, ext: ExternalLink, medal: Medal, flag: Flag, chev: ChevronRight, repeat: Repeat, help: CircleHelp, recycle: Recycle,
  pencil: Pencil, party: PartyPopper, mountain: Mountain, library: Library, abc: CaseSensitive,
  list: ListChecks, back: ChevronLeft, circle: Circle, ok: CircleCheck, clock: Clock, reel: Clapperboard, sliders: SlidersHorizontal, info: Info, menu: Menu, gear: Settings, logout: LogOut, vol: Volume2, mute: VolumeX, laptop: Laptop, copy: Copy, train: TrainFront, wand: WandSparkles, road: Route, unlock: LockOpen, arrow: ArrowRight,
};

const attr = (o) => Object.entries(o).map(([k, v]) => `${k}="${v}"`).join(' ');
const cache = {};
/** ic('book') → inline SVG. cls adds a class; filled star uses fill=currentColor. */
export function ic(name, cls = '', fill = false) {
  const key = name + '|' + cls + '|' + fill;
  if (cache[key]) return cache[key];
  const node = SET[name] || SET.sparkle;
  const inner = node.map(([t, a]) => `<${t} ${attr(a)}/>`).join('');
  return (cache[key] = `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`);
}

// Subject and exam ids → icon
export const SUBJ_IC = {
  itihas: 'castle', bhugol: 'map', rajyaghatana: 'scale', arthashastra: 'rupee', vidnyan: 'flask',
  marathi: 'penline', ganit: 'divide', buddhimatta: 'puzzle', english: 'abc', panchayat: 'home',
  mahsul: 'scroll', paryavaran: 'leaf', samanya: 'award', gk: 'earth', csat: 'calc',
  mpsc: 'grad', police: 'shield', talathi: 'scroll', zp: 'home',
  grb: 'landmark', grc: 'office', other: 'library',
};
export const sic = (id, cls = '') => ic(SUBJ_IC[id] || 'book', cls);
