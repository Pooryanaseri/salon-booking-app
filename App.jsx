import React, { useState, useEffect, useMemo } from "react";
import {
  Scissors, Palette, Sparkles, Hand, Eye, Droplet,
  Clock, Phone, Check, X, Calendar as CalendarIcon,
  Sun, Moon, MoreVertical, Search, ArrowRight, Percent, Banknote,
  CheckCircle2, XCircle, RotateCcw, MessageSquareText, User,
  Copy, Lock, Plus, Trash2, Pencil, CalendarX, Settings, LayoutList,
  Brain, TrendingUp, TrendingDown, BarChart3, Wand2, Hourglass,
  ChevronLeft, ChevronRight, History, CalendarClock,
  Wallet, Coins, CalendarCheck,
  Home, Package, Users, Megaphone, Zap, Receipt, PiggyBank, UserPlus, Repeat2
} from "lucide-react";

/* ============================================================
   Jalali (Persian) calendar conversion — pure math, no deps
   ============================================================ */
function gregorianToJalali(gy, gm, gd) {
  const g_d_m = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  let jy = gy <= 1600 ? 0 : 979;
  gy -= gy <= 1600 ? 621 : 1600;
  const gy2 = gm > 2 ? gy + 1 : gy;
  let days =
    365 * gy +
    Math.floor((gy2 + 3) / 4) -
    Math.floor((gy2 + 99) / 100) +
    Math.floor((gy2 + 399) / 400) -
    80 +
    gd +
    g_d_m[gm - 1];
  jy += 33 * Math.floor(days / 12053);
  days %= 12053;
  jy += 4 * Math.floor(days / 1461);
  days %= 1461;
  if (days > 365) {
    jy += Math.floor((days - 1) / 365);
    days = (days - 1) % 365;
  }
  let jm, jd;
  if (days < 186) {
    jm = 1 + Math.floor(days / 31);
    jd = 1 + (days % 31);
  } else {
    jm = 7 + Math.floor((days - 186) / 30);
    jd = 1 + ((days - 186) % 30);
  }
  return { jy, jm, jd };
}

const MONTHS_FA = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
const WEEKDAYS_FA_SHORT = ["ی", "د", "س", "چ", "پ", "ج", "ش"]; // JS getDay index 0..6 (Sun..Sat)
const WEEKDAYS_FA_FULL = ["یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه", "شنبه"];
const SCHEMA_DAY_LABELS = ["شنبه", "یکشنبه", "دوشنبه", "سه‌شنبه", "چهارشنبه", "پنجشنبه", "جمعه"]; // day_of_week 0..6, 0=Saturday

const FA_DIGITS = ["۰", "۱", "۲", "۳", "۴", "۵", "۶", "۷", "۸", "۹"];
function toFa(input) {
  return String(input).replace(/[0-9]/g, (d) => FA_DIGITS[+d]);
}
function formatToman(n) {
  return toFa(Math.round(n).toLocaleString("en-US")) + " تومان";
}
function jalaliLabel(date, { withWeekday = true, short = false } = {}) {
  const { jy, jm, jd } = gregorianToJalali(date.getFullYear(), date.getMonth() + 1, date.getDate());
  const day = toFa(jd);
  const month = MONTHS_FA[jm - 1];
  if (short) return `${day} ${month}`;
  const wd = WEEKDAYS_FA_FULL[date.getDay()];
  return withWeekday ? `${wd} ${day} ${month} ${toFa(jy)}` : `${day} ${month} ${toFa(jy)}`;
}
function formatClock(mins) {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return toFa(String(h).padStart(2, "0")) + ":" + toFa(String(m).padStart(2, "0"));
}
function hhmmToMin(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}
function dateKey(d) {
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}
function parseDateKey(key) {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function bookingTimestamp(b) {
  return parseDateKey(b.date).getTime() + b.start_min * 60000;
}

/* ============================================================
   Design tokens (from spec) — applied via CSS variables
   ============================================================ */
const TOKENS_CSS = `
.salon-app {
  --color-bg: oklch(97% 0.004 60);
  --color-surface: oklch(100% 0 0);
  --color-surface-raised: oklch(95% 0.006 60);
  --color-border: oklch(88% 0.008 60);
  --color-muted: oklch(62% 0.012 60);
  --color-body: oklch(28% 0.015 60);
  --color-heading: oklch(16% 0.012 60);

  --color-accent-50: oklch(97% 0.03 80);
  --color-accent-100: oklch(93% 0.06 80);
  --color-accent-300: oklch(82% 0.12 75);
  --color-accent-500: oklch(68% 0.18 72);
  --color-accent-700: oklch(50% 0.16 68);
  --color-accent-900: oklch(32% 0.10 65);

  --color-success: oklch(60% 0.15 145);
  --color-warning: oklch(72% 0.18 85);
  --color-danger: oklch(55% 0.20 25);
  --color-info: oklch(58% 0.16 240);

  /* Section tints — women's (rose) / men's (teal) so each area feels distinct */
  --color-female-500: oklch(66% 0.14 15);
  --color-female-100: oklch(93% 0.03 15);
  --color-male-500: oklch(55% 0.10 220);
  --color-male-100: oklch(92% 0.02 220);

  --space-1: 4px; --space-2: 8px; --space-3: 12px;
  --space-4: 16px; --space-6: 24px; --space-8: 32px;
  --space-10: 40px; --space-12: 48px; --space-16: 64px;

  --radius-sm: 6px; --radius-md: 10px; --radius-lg: 16px; --radius-full: 9999px;

  --font-sans: 'Vazirmatn', system-ui, sans-serif;
  --text-xs: 0.75rem; --text-sm: 0.875rem; --text-base: 1rem;
  --text-lg: 1.125rem; --text-xl: 1.25rem; --text-2xl: 1.5rem; --text-3xl: 1.875rem;
  --leading-tight: 1.35; --leading-normal: 1.6; --leading-relaxed: 1.75;

  --duration-fast: 120ms; --duration-base: 200ms; --ease-standard: cubic-bezier(.4,0,.2,1);

  background: var(--color-bg);
  color: var(--color-body);
  font-family: var(--font-sans);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
  direction: rtl;
  min-height: 100%;
}
.salon-app[data-theme="dark"] {
  --color-bg: oklch(14% 0.010 60);
  --color-surface: oklch(18% 0.012 60);
  --color-surface-raised: oklch(22% 0.014 60);
  --color-border: oklch(30% 0.014 60);
  --color-muted: oklch(55% 0.012 60);
  --color-body: oklch(88% 0.010 60);
  --color-heading: oklch(96% 0.006 60);
  --color-accent-500: oklch(72% 0.16 75);
  --color-female-100: oklch(28% 0.04 15);
  --color-male-100: oklch(26% 0.03 220);
}
.salon-app * { font-family: var(--font-sans); box-sizing: border-box; }
.salon-app .tabular { font-variant-numeric: tabular-nums; }
.salon-app .card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
}
.salon-app .surface-raised { background: var(--color-surface-raised); }
.salon-app .tap {
  min-height: 44px;
  transition: transform var(--duration-fast) var(--ease-standard), background var(--duration-base) var(--ease-standard), opacity var(--duration-base) var(--ease-standard), border-color var(--duration-base) var(--ease-standard);
}
.salon-app .tap:active { transform: scale(0.97); }
.salon-app .accent-btn {
  background: var(--color-accent-500);
  color: oklch(16% 0.02 70);
  border-radius: var(--radius-md);
  font-weight: 700;
}
.salon-app .accent-btn:hover { background: var(--color-accent-700); }
.salon-app .accent-btn:disabled { opacity: 0.4; cursor: not-allowed; }
.salon-app .ghost-btn {
  background: transparent;
  border: 1px solid var(--color-border);
  color: var(--color-body);
  border-radius: var(--radius-md);
}
.salon-app .ghost-btn:hover { border-color: var(--color-accent-500); }
.salon-app h1, .salon-app h2, .salon-app h3, .salon-app h4 { color: var(--color-heading); font-weight: 700; }
.salon-app .muted { color: var(--color-muted); }
.salon-app .badge { border-radius: var(--radius-full); font-weight: 700; font-size: var(--text-xs); padding: 4px 10px; display: inline-flex; align-items: center; gap: 4px; }
@media (prefers-reduced-motion: reduce) {
  .salon-app * { transition-duration: 0.01ms !important; animation-duration: 0.01ms !important; }
}
.salon-app input, .salon-app select, .salon-app textarea {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-heading);
  font-family: var(--font-sans);
}
.salon-app input:focus, .salon-app select:focus, .salon-app textarea:focus {
  outline: 2px solid var(--color-accent-500);
  outline-offset: 1px;
  border-color: var(--color-accent-500);
}
.salon-app .fade-in { animation: salonFadeIn 260ms var(--ease-standard); }
@keyframes salonFadeIn { from { opacity: 0; transform: translateY(4px); } to { opacity: 1; transform: translateY(0); } }
.salon-app .scrollbar-none::-webkit-scrollbar { display: none; }
.salon-app .switch { width: 40px; height: 24px; border-radius: var(--radius-full); position: relative; transition: background var(--duration-fast) var(--ease-standard); flex-shrink: 0; }
.salon-app .switch-knob { width: 18px; height: 18px; border-radius: 50%; background: white; position: absolute; top: 3px; transition: transform var(--duration-fast) var(--ease-standard); }
`;

/* ============================================================
   Seed data
   ============================================================ */
const SALON_NAME = "آرایشگاه و سالن زیبایی مانا";
const SALON_ABBR = "MN";
const SALON_GENDER_TYPE = "both"; // 'male' | 'female' | 'both'
const GENDER_TYPE_LABEL = { male: "مردانه", female: "زنانه", both: "زنانه و مردانه" };

// Each customer-facing "section" is modeled independently — its own services, categories and accent tint.
const SECTION_META = {
  female: { label: "بخش زنانه", short: "زنانه", Icon: Sparkles, color: "var(--color-female-500)", tint: "var(--color-female-100)" },
  male: { label: "بخش مردانه", short: "مردانه", Icon: Scissors, color: "var(--color-male-500)", tint: "var(--color-male-100)" },
};

const CATEGORY_LABEL = { hair: "مو", beard: "ریش", color: "رنگ", makeup: "میکاپ", nails: "ناخن", skin: "پوست", permanent_makeup: "خدمات دائم" };
const SERVICE_ICONS = { hair: Scissors, beard: Scissors, color: Palette, makeup: Sparkles, nails: Hand, skin: Droplet, permanent_makeup: Eye };

// Business expenses tracked in the accounting tab — categorized so the dashboard can
// break spending down visually (each category gets its own icon + accent color).
const EXPENSE_CATEGORY_META = {
  rent: { label: "اجاره", Icon: Home, color: "var(--color-info)" },
  supplies: { label: "مواد مصرفی", Icon: Package, color: "var(--color-accent-700)" },
  salary: { label: "حقوق و دستمزد", Icon: Users, color: "var(--color-female-500)" },
  marketing: { label: "تبلیغات", Icon: Megaphone, color: "var(--color-male-500)" },
  utilities: { label: "قبوض", Icon: Zap, color: "var(--color-warning)" },
  other: { label: "سایر", Icon: Receipt, color: "var(--color-muted)" },
};

const SEED_SERVICES = [
  // ---- Women's section ----
  { id: "f1", name: "کوتاهی و مدل مو", gender: "female", category: "hair", duration_minutes: 45, price: 250000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "f2", name: "رنگ مو کامل", gender: "female", category: "color", duration_minutes: 120, price: 950000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 15 },
  { id: "f3", name: "رنگ ریشه", gender: "female", category: "color", duration_minutes: 60, price: 450000, is_active: true, discount_type: "percent", discount_value: 10, discount_reason: "تشویقی مشتریان ثابت", buffer_minutes: 10 },
  { id: "f4", name: "کراتینه و بوتاکس مو", gender: "female", category: "hair", duration_minutes: 180, price: 1800000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 20 },
  { id: "f5", name: "میکاپ عروس", gender: "female", category: "makeup", duration_minutes: 90, price: 2500000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "f6", name: "میکاپ روزانه", gender: "female", category: "makeup", duration_minutes: 45, price: 600000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "f7", name: "مانیکور", gender: "female", category: "nails", duration_minutes: 45, price: 350000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "f8", name: "پاکسازی پوست صورت", gender: "female", category: "skin", duration_minutes: 60, price: 700000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "f9", name: "لمینت و کاشت ابرو", gender: "female", category: "permanent_makeup", duration_minutes: 50, price: null, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  // ---- Men's section ----
  { id: "m1", name: "کوتاهی مو مردانه", gender: "male", category: "hair", duration_minutes: 30, price: 180000, is_active: true, discount_type: "fixed", discount_value: 20000, discount_reason: "تخفیف افتتاحیه", buffer_minutes: 0 },
  { id: "m2", name: "اصلاح و فرم ریش", gender: "male", category: "beard", duration_minutes: 20, price: 120000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "m3", name: "پکیج مو و ریش", gender: "male", category: "hair", duration_minutes: 45, price: 270000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
  { id: "m4", name: "رنگ مو و ریش", gender: "male", category: "color", duration_minutes: 40, price: 300000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 10 },
  { id: "m5", name: "پاکسازی پوست صورت", gender: "male", category: "skin", duration_minutes: 40, price: 400000, is_active: true, discount_type: "none", discount_value: 0, discount_reason: "", buffer_minutes: 0 },
];

// schema day_of_week: 0=Saturday .. 6=Friday (Iran week)
const SEED_WORKING_HOURS = [
  { day_of_week: 0, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 1, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 2, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 3, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 4, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 5, start_time: "09:00", end_time: "21:00", is_closed: false },
  { day_of_week: 6, start_time: "00:00", end_time: "00:00", is_closed: true },
];
function schemaDayOf(date) {
  return (date.getDay() + 1) % 7;
}

const KNOWN_CUSTOMER = { phone: "09121234567", name: "سارا محمدی", gender: "female" };
const STAFF_PHONE = "09120000000";
const DEMO_OTP = "1234";

function randomTrackingCode() {
  const n = Math.floor(10000 + Math.random() * 90000);
  return `${SALON_ABBR}-${n}`;
}

// Price and discount are both optional — a stylist can leave a service unpriced
// ("price announced in salon") and/or skip the discount entirely.
function hasPrice(service) {
  return !!service && service.price != null && service.price > 0;
}
// Discount now lives on the SERVICE, not the booking/customer — compute the effective price from it.
function discountAmountFor(service) {
  if (!hasPrice(service) || service.discount_type === "none" || !service.discount_value) return 0;
  return service.discount_type === "percent"
    ? Math.round((service.price * service.discount_value) / 100)
    : service.discount_value;
}
function finalPriceFor(service) {
  if (!hasPrice(service)) return null;
  return Math.max(0, service.price - discountAmountFor(service));
}
function priceLabel(service) {
  return hasPrice(service) ? formatToman(service.price) : "قیمت در سالن اعلام می‌شود";
}

function makeSeedBooking(overrides) {
  const today = new Date();
  return {
    id: crypto.randomUUID(),
    customer_name: "",
    customer_phone: "",
    customer_gender: "female",
    service_id: "f1",
    date: dateKey(today),
    start_min: 10 * 60,
    end_min: 10 * 60 + 45,
    buffer_minutes: 0, // snapshot of the service's touch-up/cleanup time at booking time
    status: "confirmed",
    tracking_code: randomTrackingCode(),
    original_price: 0,
    discount_type: "none",
    discount_value: 0,
    discount_reason: "",
    final_price: 0,
    sms_sent_confirmation: true,
    sms_sent_reminder: false,
    created_at: Date.now(),
    ...overrides,
  };
}

function makeSeedExpense(overrides) {
  return {
    id: crypto.randomUUID(),
    title: "",
    category: "other",
    amount: 0,
    date: dateKey(new Date()),
    note: "",
    created_at: Date.now(),
    ...overrides,
  };
}

// A booking blocks the calendar until its service ends *plus* any touch-up/cleanup buffer.
function occupiedEndFor(booking) {
  return booking.end_min + (booking.buffer_minutes || 0);
}

// Is this exact minute literally inside an existing booking's blocked range?
// (independent of whatever service the *next* customer might want — this is what "someone
// already has this time" actually means, and the only thing that should render as reserved/red.)
function isOccupied(t, dayBookings) {
  return dayBookings.some((b) => t >= b.start_min && t < occupiedEndFor(b));
}

// Could a service of the given duration (plus its OWN touch-up buffer, since that occupies
// the calendar too) start at t without overlapping ANY booking that day? This is a strict
// superset of isOccupied — a tick can fail this while still being free (e.g. a 15-minute gap
// that's too short for a 40-minute service), and that case must never be presented to the
// customer as "reserved" — it just doesn't fit *this* selection.
function fitsWithoutOverlap(t, durationMinutes, dayBookings, bufferMinutes = 0) {
  const candidateEnd = t + durationMinutes + bufferMinutes;
  return !dayBookings.some((b) => t < occupiedEndFor(b) && candidateEnd > b.start_min);
}

// Status badge styling per spec: confirmed -> accent-500 bg, completed -> success,
// cancelled -> muted + strikethrough, no_show -> warning. pending/rescheduled use info/accent-700.
const STATUS_META = {
  pending: { label: "در انتظار تایید", bg: "var(--color-info)", fg: "white", Icon: Clock, strike: false },
  confirmed: { label: "تایید شده", bg: "var(--color-accent-500)", fg: "oklch(16% 0.02 70)", Icon: CheckCircle2, strike: false },
  cancelled: { label: "لغو شده", bg: "var(--color-muted)", fg: "white", Icon: XCircle, strike: true },
  rescheduled: { label: "تغییر زمان", bg: "var(--color-accent-700)", fg: "white", Icon: RotateCcw, strike: false },
  completed: { label: "انجام شده", bg: "var(--color-success)", fg: "white", Icon: Check, strike: false },
  no_show: { label: "عدم حضور", bg: "var(--color-warning)", fg: "oklch(16% 0.02 70)", Icon: X, strike: false },
};

/* ============================================================
   Small shared UI atoms
   ============================================================ */
function Badge({ status }) {
  const meta = STATUS_META[status];
  const Icon = meta.Icon;
  return (
    <span className="badge" style={{ background: meta.bg, color: meta.fg }}>
      <Icon size={13} /> {meta.label}
    </span>
  );
}

function GenderBadge({ gender }) {
  const meta = SECTION_META[gender];
  if (!meta) return null;
  const Icon = meta.Icon;
  return (
    <span className="badge" style={{ background: meta.tint, color: meta.color }}>
      <Icon size={12} /> {meta.short}
    </span>
  );
}

function Switch({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className="switch tap"
      style={{ background: checked ? "var(--color-accent-500)" : "var(--color-border)", border: "none", padding: 0 }}
      aria-pressed={checked}
    >
      <span className="switch-knob" style={{ transform: checked ? "translateX(-19px)" : "translateX(-3px)", right: 0 }} />
    </button>
  );
}

function Toast({ message, onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2600);
    return () => clearTimeout(t);
  }, [message, onDone]);
  if (!message) return null;
  return (
    <div
      className="fade-in tap"
      style={{
        position: "fixed", bottom: 20, left: "50%", transform: "translateX(-50%)",
        background: "var(--color-heading)", color: "var(--color-bg)",
        padding: "10px 18px", borderRadius: "var(--radius-md)", fontSize: 14,
        display: "flex", alignItems: "center", gap: 8, zIndex: 100, boxShadow: "0 8px 24px rgba(0,0,0,.25)",
        maxWidth: "92vw",
      }}
    >
      <MessageSquareText size={16} />
      {message}
    </div>
  );
}

function Modal({ title, onClose, children, danger, wide }) {
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", display: "flex", alignItems: "flex-end", justifyContent: "center", zIndex: 90 }}
      onClick={onClose}
    >
      <div
        className="card fade-in"
        style={{ width: "100%", maxWidth: wide ? 520 : 480, margin: "0 auto 0", borderBottomLeftRadius: 0, borderBottomRightRadius: 0, padding: 20, maxHeight: "88vh", overflowY: "auto" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 style={{ fontSize: 17, color: danger ? "var(--color-danger)" : undefined }}>{title}</h3>
          <button className="tap ghost-btn" style={{ width: 36, height: 36, padding: 0 }} onClick={onClose}>
            <X size={18} style={{ margin: "auto" }} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

function Row({ label, value, bold, strike }) {
  return (
    <div className="flex items-center justify-between" style={{ padding: "6px 0", fontSize: 13.5 }}>
      <span className="muted">{label}</span>
      <span style={{ fontWeight: bold ? 800 : 600, color: "var(--color-heading)", fontSize: bold ? 15 : 13.5, textDecoration: strike ? "line-through" : "none", opacity: strike ? 0.6 : 1 }}>
        {value}
      </span>
    </div>
  );
}

// Horizontal, RTL-aware day timeline. Renders a soft pill-shaped track with hour ticks,
// shadowed rounded blocks for booked ranges, a tinted dashed outline for the range the
// customer is about to pick, and a live "now" marker — so busy vs. free reads at a glance.
function DayTimeline({ startMin, endMin, blocks, selectedRange, compact }) {
  const trackHeight = compact ? 40 : 46;
  const tickAreaHeight = compact ? 20 : 22;
  const trackTop = tickAreaHeight + 4;
  const rowHeight = trackTop + trackHeight + 6;
  const totalMin = Math.max(1, endMin - startMin);
  const pct = (min) => `${(min / totalMin) * 100}%`;
  const minBlockPx = compact ? 34 : 40;

  const firstHour = Math.ceil(startMin / 60);
  const lastHour = Math.floor(endMin / 60);
  const totalHours = lastHour - firstHour;
  // Thin out hour labels on wide ranges so they never overlap on a narrow screen —
  // the whole day always fits in view, so density has to adapt instead of scrolling.
  const hourStep = totalHours > 9 ? 3 : totalHours > 5 ? 2 : 1;
  const hourMarks = [];
  for (let h = firstHour; h <= lastHour; h += hourStep) hourMarks.push(h);
  if (hourMarks[hourMarks.length - 1] !== lastHour) hourMarks.push(lastHour);

  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  const showNow = nowMin >= startMin && nowMin <= endMin;

  return (
    <div className="surface-raised" style={{ borderRadius: "var(--radius-lg)", padding: "10px 10px 14px" }}>
      <div style={{ position: "relative", width: "100%", height: rowHeight }}>
        {/* baseline pill track */}
        <div style={{ position: "absolute", right: 0, left: 0, top: trackTop, height: trackHeight, background: "var(--color-bg)", borderRadius: "var(--radius-full)", border: "1px solid var(--color-border)" }} />

        {/* hour ticks */}
        {hourMarks.map((h) => (
          <div key={h} style={{ position: "absolute", right: pct(h * 60 - startMin), top: 0, transform: "translateX(50%)", textAlign: "center" }}>
            <div style={{ width: 1, height: 8, background: "var(--color-border)", margin: "0 auto" }} />
            <span className="muted tabular" style={{ fontSize: compact ? 9 : 10, whiteSpace: "nowrap", display: "block", marginTop: 1 }}>{formatClock(h * 60)}</span>
          </div>
        ))}

        {/* booked blocks — span the whole day, sized generously so they're unmistakable even for short bookings */}
        {blocks.map((b, i) => {
          const spanFrac = (Math.min(b.end, endMin) - Math.max(b.start, startMin)) / totalMin;
          const roomy = spanFrac * 100 > 14; // wide enough to fit the "رزرو شده" label
          return (
            <div
              key={i}
              title={b.title}
              style={{
                position: "absolute",
                right: pct(Math.max(0, b.start - startMin)),
                width: `max(${pct(Math.min(b.end, endMin) - Math.max(b.start, startMin))}, ${minBlockPx}px)`,
                top: trackTop + 1, height: trackHeight - 2,
                background: b.color, borderRadius: "var(--radius-full)",
                border: "2px solid var(--color-surface)",
                boxShadow: "0 3px 10px -1px rgba(0,0,0,.35)",
                display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden",
                fontSize: compact ? 10.5 : 11.5, color: b.textColor || "white", fontWeight: 800, whiteSpace: "nowrap", padding: "0 8px",
              }}
            >
              {roomy ? b.label : <Lock size={compact ? 13 : 15} />}
            </div>
          );
        })}

        {/* selected range highlight */}
        {selectedRange && (
          <div
            className="fade-in"
            style={{
              position: "absolute",
              right: pct(Math.max(0, selectedRange.start - startMin)),
              width: `max(${pct(selectedRange.end - selectedRange.start)}, ${minBlockPx}px)`,
              top: trackTop - 3, height: trackHeight + 6,
              border: "2px dashed var(--color-accent-500)", borderRadius: "var(--radius-full)",
              background: "color-mix(in oklch, var(--color-accent-500) 16%, transparent)",
            }}
          />
        )}

        {/* live "now" marker */}
        {showNow && (
          <div style={{ position: "absolute", right: pct(nowMin - startMin), top: trackTop - 5, height: trackHeight + 10, width: 2, background: "var(--color-danger)", borderRadius: 1, transform: "translateX(50%)" }}>
            <div style={{ width: 7, height: 7, borderRadius: "50%", background: "var(--color-danger)", position: "absolute", top: -4, right: -2.5, boxShadow: "0 0 0 2px var(--color-surface-raised)" }} />
          </div>
        )}
      </div>
    </div>
  );
}

// Horizontal, RTL-aware date picker. Each day is a soft rounded card that lifts with a
// tinted shadow when selected, dims and labels itself "تعطیل" when the salon is closed
// that day, and shows a small dot under today's date when it isn't the active selection.
function DateStrip({ days, selectedDate, onSelect, isClosedFn, reasonFn, accentColor = "var(--color-accent-500)", compact }) {
  const todayKey = dateKey(new Date());
  const size = compact ? 50 : 60;
  return (
    <div className="flex gap-2 scrollbar-none" style={{ overflowX: "auto", padding: "4px 2px 8px" }}>
      {days.map((d) => {
        const key = dateKey(d);
        const closed = isClosedFn(d);
        const reason = reasonFn ? reasonFn(d) : null;
        const active = key === dateKey(selectedDate);
        const isToday = key === todayKey;
        return (
          <button
            key={key}
            disabled={closed}
            onClick={() => onSelect(d)}
            className="tap"
            style={{
              minWidth: size, width: size, flexShrink: 0, textAlign: "center",
              padding: compact ? "8px 2px 7px" : "10px 2px 9px",
              borderRadius: "var(--radius-lg)",
              border: `1px solid ${active ? accentColor : "var(--color-border)"}`,
              background: active ? accentColor : "var(--color-surface)",
              color: active ? "white" : closed ? "var(--color-muted)" : "var(--color-heading)",
              opacity: closed ? 0.5 : 1,
              boxShadow: active ? `0 8px 16px -6px color-mix(in oklch, ${accentColor} 60%, transparent)` : "none",
              transform: active ? "translateY(-2px)" : "none",
            }}
          >
            <div style={{ fontSize: compact ? 9.5 : 10.5, fontWeight: 700, opacity: active ? 0.9 : 0.7, letterSpacing: 0.3 }}>
              {WEEKDAYS_FA_SHORT[d.getDay()]}
            </div>
            {closed ? (
              <div style={{ fontSize: compact ? 9 : 9.5, fontWeight: 700, marginTop: 5 }}>{reason === "notApproved" ? "به‌زودی" : "تعطیل"}</div>
            ) : (
              <div className="tabular" style={{ fontSize: compact ? 14 : 16, fontWeight: 800, marginTop: 3 }}>{toFa(d.getDate())}</div>
            )}
            {isToday && !active && !closed && (
              <div style={{ width: 4, height: 4, borderRadius: "50%", background: accentColor, margin: "4px auto 0" }} />
            )}
          </button>
        );
      })}
    </div>
  );
}

/* ============================================================
   Main App
   ============================================================ */
export default function App() {
  const [theme, setTheme] = useState("light");
  const [tab, setTab] = useState("book"); // book | track | panel
  const [toast, setToast] = useState("");
  const [panelAuthed, setPanelAuthed] = useState(false);

  const [services, setServices] = useState(SEED_SERVICES);
  const [workingHours, setWorkingHours] = useState(SEED_WORKING_HOURS);
  const [timeOff, setTimeOff] = useState([]); // [{id, date:'Y-M-D', reason}]
  // A day only accepts new customer bookings once the stylist has explicitly opened it —
  // by day, by week, or by month (all of which just add date keys to this same flat set).
  const [approvedDates, setApprovedDates] = useState(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const arr = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push(dateKey(d));
    }
    return arr;
  });

  const [bookings, setBookings] = useState(() => {
    const t = new Date();
    return [
      makeSeedBooking({
        customer_name: "الهام رضایی", customer_phone: "09351112233", customer_gender: "female",
        service_id: "f2", date: dateKey(t), start_min: 11 * 60, end_min: 13 * 60,
        status: "confirmed", original_price: 950000, final_price: 950000,
      }),
      makeSeedBooking({
        customer_name: "نگار احمدی", customer_phone: "09121112233", customer_gender: "female",
        service_id: "f7", date: dateKey(t), start_min: 14 * 60, end_min: 14 * 60 + 45,
        status: "pending", original_price: 350000, final_price: 350000,
      }),
      makeSeedBooking({
        customer_name: "سارا محمدی", customer_phone: KNOWN_CUSTOMER.phone, customer_gender: "female",
        service_id: "f1", date: dateKey(t), start_min: 9 * 60, end_min: 9 * 60 + 45,
        status: "completed", original_price: 250000, final_price: 250000,
      }),
      makeSeedBooking({
        customer_name: "کیان تهرانی", customer_phone: "09190001122", customer_gender: "male",
        service_id: "m2", date: dateKey(t), start_min: 16 * 60, end_min: 16 * 60 + 20,
        status: "no_show", original_price: 120000, final_price: 120000,
      }),
      makeSeedBooking({
        customer_name: "آرش نوری", customer_phone: "09190002233", customer_gender: "male",
        service_id: "m1", date: dateKey(t), start_min: 17 * 60, end_min: 17 * 60 + 30,
        status: "confirmed", original_price: 180000, final_price: 160000, discount_type: "fixed", discount_value: 20000, discount_reason: "تخفیف افتتاحیه",
      }),
    ];
  });

  const [expenses, setExpenses] = useState(() => {
    const t = new Date();
    const daysAgo = (n) => {
      const d = new Date(t);
      d.setDate(d.getDate() - n);
      return dateKey(d);
    };
    return [
      makeSeedExpense({ title: "اجارهٔ ماهانهٔ سالن", category: "rent", amount: 45000000, date: daysAgo(5) }),
      makeSeedExpense({ title: "خرید مواد رنگ مو و مراقبتی", category: "supplies", amount: 3200000, date: daysAgo(2) }),
      makeSeedExpense({ title: "حقوق دستیار سالن", category: "salary", amount: 12000000, date: daysAgo(1) }),
      makeSeedExpense({ title: "تبلیغات اینستاگرام", category: "marketing", amount: 1500000, date: daysAgo(3) }),
      makeSeedExpense({ title: "قبض برق و آب", category: "utilities", amount: 950000, date: daysAgo(6) }),
    ];
  });

  useEffect(() => {
    const link = document.createElement("link");
    link.rel = "stylesheet";
    link.href = "https://cdn.jsdelivr.net/gh/rastikerdar/vazirmatn@v33.003/Vazirmatn-font-face.css";
    document.head.appendChild(link);
    return () => document.head.removeChild(link);
  }, []);

  function notify(msg) {
    setToast(msg);
  }

  function addBooking(b) {
    setBookings((prev) => [...prev, b]);
  }

  function updateBooking(id, patch, logMsg) {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, ...patch } : b)));
    if (logMsg) notify(logMsg);
  }

  function addExpense(e) {
    setExpenses((prev) => [...prev, e]);
    notify("هزینه ثبت شد");
  }

  function removeExpense(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    notify("هزینه حذف شد");
  }

  const tabs = [
    { id: "book", label: "نوبت‌دهی" },
    { id: "track", label: "پیگیری نوبت" },
    { id: "panel", label: "پنل مدیریت" },
  ];

  return (
    <div className="salon-app" data-theme={theme} style={{ minHeight: 640, paddingBottom: 24 }}>
      <style>{TOKENS_CSS}</style>

      {/* Header */}
      <header style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
        <div style={{ maxWidth: 480, margin: "0 auto", padding: "14px 16px" }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div
                style={{
                  width: 36, height: 36, borderRadius: "var(--radius-md)",
                  background: "var(--color-accent-500)", display: "flex", alignItems: "center", justifyContent: "center",
                }}
              >
                <Sparkles size={18} color="oklch(16% 0.02 70)" />
              </div>
              <div>
                <h1 style={{ fontSize: 15, lineHeight: 1.2 }}>{SALON_NAME}</h1>
                <p className="muted" style={{ fontSize: 11 }}>رزرو آنلاین نوبت · {GENDER_TYPE_LABEL[SALON_GENDER_TYPE]}</p>
              </div>
            </div>
            <button
              className="tap ghost-btn"
              style={{ width: 40, height: 40, padding: 0 }}
              onClick={() => setTheme((t) => (t === "light" ? "dark" : "light"))}
              aria-label="تغییر پوسته"
            >
              {theme === "light" ? <Moon size={17} style={{ margin: "auto" }} /> : <Sun size={17} style={{ margin: "auto" }} />}
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 mt-3" style={{ background: "var(--color-bg)", padding: 4, borderRadius: "var(--radius-md)" }}>
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className="tap"
                style={{
                  flex: 1, padding: "8px 4px", borderRadius: "var(--radius-sm)", fontSize: 13, fontWeight: 700,
                  background: tab === t.id ? "var(--color-surface)" : "transparent",
                  color: tab === t.id ? "var(--color-heading)" : "var(--color-muted)",
                  boxShadow: tab === t.id ? "0 1px 3px rgba(0,0,0,.08)" : "none",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main style={{ maxWidth: 480, margin: "0 auto", padding: "16px" }}>
        {tab === "book" && (
          <BookingFlow services={services} bookings={bookings} workingHours={workingHours} timeOff={timeOff} approvedDates={approvedDates} addBooking={addBooking} notify={notify} />
        )}
        {tab === "track" && (
          <TrackView bookings={bookings} services={services} workingHours={workingHours} timeOff={timeOff} approvedDates={approvedDates} updateBooking={updateBooking} notify={notify} />
        )}
        {tab === "panel" && !panelAuthed && <LoginScreen onSuccess={() => setPanelAuthed(true)} />}
        {tab === "panel" && panelAuthed && (
          <PanelView
            bookings={bookings}
            services={services}
            setServices={setServices}
            workingHours={workingHours}
            setWorkingHours={setWorkingHours}
            timeOff={timeOff}
            setTimeOff={setTimeOff}
            approvedDates={approvedDates}
            setApprovedDates={setApprovedDates}
            updateBooking={updateBooking}
            expenses={expenses}
            addExpense={addExpense}
            removeExpense={removeExpense}
            notify={notify}
            onLogout={() => setPanelAuthed(false)}
          />
        )}
      </main>

      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

/* ============================================================
   Login screen (staff — phone + OTP, demo only)
   ============================================================ */
function LoginScreen({ onSuccess }) {
  const [phone, setPhone] = useState("");
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const phoneValid = /^09\d{9}$/.test(phone);

  return (
    <div className="fade-in" style={{ paddingTop: 24, textAlign: "center" }}>
      <div
        style={{
          width: 56, height: 56, borderRadius: "50%", background: "var(--color-accent-100)",
          display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 14px",
        }}
      >
        <Lock size={24} color="var(--color-accent-700)" />
      </div>
      <h2 style={{ fontSize: 18 }}>ورود پرسنل سالن</h2>
      <p className="muted" style={{ fontSize: 13, marginTop: 4, marginBottom: 20 }}>
        {step === 1 ? "شماره موبایل خود را وارد کنید" : `کد ۴ رقمی ارسال‌شده به ${toFa(phone)} را وارد کنید`}
      </p>

      {step === 1 && (
        <>
          <input
            dir="ltr"
            inputMode="numeric"
            value={phone}
            onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 11)); setError(""); }}
            placeholder="09xxxxxxxxx"
            className="tabular"
            style={{ width: "100%", padding: "12px 14px", fontSize: 14, textAlign: "center" }}
          />
          <button
            disabled={!phoneValid}
            onClick={() => setStep(2)}
            className="tap accent-btn w-full mt-4"
            style={{ padding: 13 }}
          >
            ارسال کد
          </button>
          <p className="muted" style={{ fontSize: 11.5, marginTop: 12 }}>
            برای دمو از شماره <span className="tabular" dir="ltr">{toFa(STAFF_PHONE)}</span> استفاده کنید
          </p>
        </>
      )}

      {step === 2 && (
        <>
          <input
            dir="ltr"
            inputMode="numeric"
            maxLength={4}
            value={otp}
            onChange={(e) => { setOtp(e.target.value.replace(/\D/g, "").slice(0, 4)); setError(""); }}
            placeholder="----"
            className="tabular"
            style={{ width: "100%", padding: "12px 14px", fontSize: 22, letterSpacing: 8, textAlign: "center" }}
          />
          {error && <p style={{ color: "var(--color-danger)", fontSize: 12.5, marginTop: 8 }}>{error}</p>}
          <button
            disabled={otp.length !== 4}
            onClick={() => {
              if (otp === DEMO_OTP) onSuccess();
              else setError("کد وارد شده صحیح نیست");
            }}
            className="tap accent-btn w-full mt-4"
            style={{ padding: 13 }}
          >
            ورود
          </button>
          <button className="muted mt-3" style={{ fontSize: 12.5 }} onClick={() => setStep(1)}>بازگشت</button>
          <p className="muted" style={{ fontSize: 11.5, marginTop: 10 }}>
            کد دمو: <span className="tabular">{toFa(DEMO_OTP)}</span>
          </p>
        </>
      )}
    </div>
  );
}

/* ============================================================
   Booking flow (customer) — gender section chosen first, each
   section then shows only its own services/categories.
   ============================================================ */
function BookingFlow({ services, bookings, workingHours, timeOff, approvedDates, addBooking, notify }) {
  const [step, setStep] = useState(1); // 1 gender, 2 service, 3 date/time, 4 phone, 5 confirm, 6 done
  const [gender, setGender] = useState(null);
  const [category, setCategory] = useState("all");
  const [serviceId, setServiceId] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [phone, setPhone] = useState("");
  const [lookedUp, setLookedUp] = useState(false);
  const [name, setName] = useState("");
  const [custGender, setCustGender] = useState("female");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const sectionServices = services.filter((s) => s.is_active && s.gender === gender);
  const categories = ["all", ...Array.from(new Set(sectionServices.map((s) => s.category)))];
  const visibleServices = category === "all" ? sectionServices : sectionServices.filter((s) => s.category === category);
  const service = services.find((s) => s.id === serviceId);
  const section = gender ? SECTION_META[gender] : null;

  function whFor(date) {
    return workingHours.find((w) => w.day_of_week === schemaDayOf(date));
  }
  function isTimeOff(date) {
    return timeOff.some((t) => t.date === dateKey(date));
  }
  function isApproved(date) {
    return approvedDates.includes(dateKey(date));
  }
  // One combined check for "can a customer even land on this day" — used by both the
  // date strip and the slot generator so the two never disagree with each other.
  function unavailableReason(date) {
    const wh = whFor(date);
    if (!wh || wh.is_closed) return "closed";
    if (isTimeOff(date)) return "timeoff";
    if (!isApproved(date)) return "notApproved";
    return null;
  }

  const days = useMemo(() => {
    const arr = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  const dayBookings = useMemo(() => {
    const dKey = dateKey(selectedDate);
    return bookings.filter(
      (b) => b.date === dKey && (b.status === "confirmed" || b.status === "pending" || b.status === "rescheduled")
    );
  }, [bookings, selectedDate]);

  const slotTicks = useMemo(() => {
    if (!service) return [];
    if (unavailableReason(selectedDate)) return [];
    const wh = whFor(selectedDate);
    const start = hhmmToMin(wh.start_time);
    const end = hhmmToMin(wh.end_time);
    const dKey = dateKey(selectedDate);
    const isToday = dKey === dateKey(new Date());
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const out = [];
    for (let t = start; t + service.duration_minutes <= end; t += 15) {
      if (isToday && t <= nowMin + 10) continue;
      const occupied = isOccupied(t, dayBookings);
      const fits = fitsWithoutOverlap(t, service.duration_minutes, dayBookings, service.buffer_minutes || 0);
      out.push({ t, occupied, fits });
    }
    return out;
  }, [service, selectedDate, dayBookings, workingHours, timeOff, approvedDates]);

  const slots = useMemo(() => slotTicks.filter((x) => x.fits).map((x) => x.t), [slotTicks]);

  function lookupPhone() {
    setLookedUp(true);
    if (phone === KNOWN_CUSTOMER.phone) {
      setName(KNOWN_CUSTOMER.name);
      setCustGender(KNOWN_CUSTOMER.gender);
    } else {
      setName("");
      setCustGender(gender || "female");
    }
  }

  const knownCustomer = lookedUp && phone === KNOWN_CUSTOMER.phone;
  const phoneValid = /^09\d{9}$/.test(phone);
  const discount = service ? discountAmountFor(service) : 0;
  const finalPrice = service ? finalPriceFor(service) : 0;

  function confirmBooking() {
    const code = randomTrackingCode();
    const booking = makeSeedBooking({
      customer_name: name || "مشتری",
      customer_phone: phone,
      customer_gender: custGender,
      service_id: service.id,
      date: dateKey(selectedDate),
      start_min: selectedSlot,
      end_min: selectedSlot + service.duration_minutes,
      buffer_minutes: service.buffer_minutes || 0,
      status: "pending",
      original_price: service.price,
      discount_type: service.discount_type,
      discount_value: service.discount_value,
      discount_reason: service.discount_reason,
      final_price: finalPriceFor(service),
      tracking_code: code,
      sms_sent_confirmation: true,
    });
    addBooking(booking);
    setResult(booking);
    notify("پیامک تایید نوبت ارسال شد");
    setStep(6);
  }

  function reset() {
    setStep(1); setGender(null); setServiceId(null); setSelectedSlot(null); setPhone(""); setLookedUp(false);
    setName(""); setCustGender("female"); setResult(null); setCopied(false); setCategory("all");
  }

  return (
    <div className="fade-in">
      {step >= 2 && step <= 5 && (
        <div className="flex items-center gap-1 mb-4">
          {[2, 3, 4, 5].map((n) => (
            <div key={n} style={{ flex: 1, height: 4, borderRadius: 2, background: n <= step ? "var(--color-accent-500)" : "var(--color-border)" }} />
          ))}
        </div>
      )}

      {/* Step 1 — choose section (this is what makes the two salons feel like separate models) */}
      {step === 1 && (
        <div>
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>بخش مورد نظر را انتخاب کنید</h2>
          <p className="muted" style={{ fontSize: 13, marginBottom: 16 }}>{SALON_NAME} دارای دو بخش مجزای زنانه و مردانه است</p>
          <div className="flex flex-col gap-3">
            {["female", "male"].map((g) => {
              const meta = SECTION_META[g];
              const Icon = meta.Icon;
              const count = services.filter((s) => s.is_active && s.gender === g).length;
              return (
                <button
                  key={g}
                  onClick={() => { setGender(g); setCategory("all"); setStep(2); }}
                  className="tap card"
                  style={{ padding: 18, display: "flex", alignItems: "center", gap: 14, textAlign: "right", borderColor: "var(--color-border)" }}
                >
                  <div style={{ width: 52, height: 52, borderRadius: "var(--radius-lg)", background: meta.tint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={26} color={meta.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 800, fontSize: 15.5, color: "var(--color-heading)" }}>{meta.label}</div>
                    <div className="muted tabular" style={{ fontSize: 12, marginTop: 2 }}>{toFa(count)} خدمت فعال</div>
                  </div>
                  <ArrowRight size={16} className="muted" style={{ transform: "rotate(180deg)" }} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Step 2 — service selection, scoped to the chosen section */}
      {step === 2 && section && (
        <div>
          <button
            className="flex items-center gap-1.5 mb-3"
            style={{ fontSize: 12.5, fontWeight: 700, color: section.color }}
            onClick={() => { setStep(1); setServiceId(null); }}
          >
            <section.Icon size={14} /> {section.label} <span className="muted" style={{ fontWeight: 400 }}>· تغییر بخش</span>
          </button>
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>انتخاب خدمت</h2>
          <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>خدمت مورد نظرتان را انتخاب کنید</p>

          {categories.length > 2 && (
            <div className="flex gap-2 scrollbar-none mb-3" style={{ overflowX: "auto", paddingBottom: 4 }}>
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setCategory(c)}
                  className="tap"
                  style={{
                    flexShrink: 0, padding: "7px 14px", borderRadius: "var(--radius-full)", fontSize: 12.5, fontWeight: 700,
                    border: `1px solid ${category === c ? section.color : "var(--color-border)"}`,
                    background: category === c ? section.color : "var(--color-surface)",
                    color: category === c ? "white" : "var(--color-body)",
                  }}
                >
                  {c === "all" ? "همه" : CATEGORY_LABEL[c]}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            {visibleServices.map((s) => {
              const Icon = SERVICE_ICONS[s.category] || Sparkles;
              const dAmt = discountAmountFor(s);
              const fPrice = finalPriceFor(s);
              return (
                <button
                  key={s.id}
                  onClick={() => { setServiceId(s.id); setStep(3); }}
                  className="tap card"
                  style={{ padding: 14, display: "flex", alignItems: "center", gap: 12, textAlign: "right" }}
                >
                  <div style={{ width: 40, height: 40, borderRadius: "var(--radius-md)", background: section.tint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={19} color={section.color} />
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 700, color: "var(--color-heading)", fontSize: 14 }}>{s.name}</div>
                    <div className="muted tabular" style={{ fontSize: 12, marginTop: 2 }}>
                      {toFa(s.duration_minutes)} دقیقه
                      {!hasPrice(s) ? (
                        <> · {priceLabel(s)}</>
                      ) : dAmt > 0 ? (
                        <>
                          {" · "}<span style={{ textDecoration: "line-through" }}>{formatToman(s.price)}</span>{" "}
                          <span style={{ color: "var(--color-danger)", fontWeight: 700 }}>{formatToman(fPrice)}</span>
                        </>
                      ) : (
                        <> · {formatToman(s.price)}</>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
            {visibleServices.length === 0 && (
              <div className="card" style={{ padding: 20, textAlign: "center" }}>
                <p className="muted" style={{ fontSize: 13 }}>خدمتی در این دسته یافت نشد</p>
              </div>
            )}
          </div>
        </div>
      )}

      {step === 3 && service && section && (
        <div>
          <button className="muted flex items-center gap-1 mb-3" style={{ fontSize: 13 }} onClick={() => setStep(2)}>
            <ArrowRight size={14} /> بازگشت
          </button>
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>انتخاب تاریخ و ساعت</h2>
          <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>{service.name} · {toFa(service.duration_minutes)} دقیقه</p>

          <DateStrip
            days={days}
            selectedDate={selectedDate}
            onSelect={(d) => { setSelectedDate(d); setSelectedSlot(null); }}
            isClosedFn={(d) => !!unavailableReason(d)}
            reasonFn={unavailableReason}
            accentColor={section.color}
          />

          <p style={{ fontSize: 13, fontWeight: 700, color: "var(--color-heading)", margin: "16px 0 8px" }}>
            {jalaliLabel(selectedDate)}
          </p>

          {slotTicks.length === 0 ? (
            <div className="card" style={{ padding: 20, textAlign: "center" }}>
              <p className="muted" style={{ fontSize: 13 }}>
                {unavailableReason(selectedDate) === "timeoff"
                  ? "سالن در این روز تعطیل موقت است"
                  : unavailableReason(selectedDate) === "notApproved"
                  ? "این روز هنوز توسط سالن برای رزرو باز نشده است"
                  : "سالن در این روز تعطیل است"}
              </p>
            </div>
          ) : (
            <>
              <div className="flex items-center gap-3 mb-2 flex-wrap">
                <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--color-danger)", opacity: 0.5, display: "inline-block" }} /> رزرو شده
                </span>
                <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--color-border)", display: "inline-block" }} /> زمان کافی نیست
                </span>
                <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: section.color, display: "inline-block" }} /> زمان انتخابی شما
                </span>
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 8 }}>
                {slotTicks.map(({ t, occupied, fits }) => (
                  <button
                    key={t}
                    disabled={!fits}
                    title={occupied ? "این زمان رزرو شده است" : !fits ? "زمان کافی برای این خدمت باقی نمانده" : undefined}
                    onClick={() => setSelectedSlot(t)}
                    className="tap tabular"
                    style={{
                      padding: "10px 2px", borderRadius: "var(--radius-md)", fontSize: 13, fontWeight: 700,
                      border: `1px solid ${occupied ? "var(--color-danger)" : !fits ? "var(--color-border)" : selectedSlot === t ? section.color : "var(--color-border)"}`,
                      background: occupied
                        ? "color-mix(in oklch, var(--color-danger) 12%, var(--color-surface))"
                        : !fits ? "var(--color-surface-raised)"
                        : selectedSlot === t ? section.color : "var(--color-surface)",
                      color: occupied ? "var(--color-danger)" : !fits ? "var(--color-muted)" : selectedSlot === t ? "white" : "var(--color-body)",
                      textDecoration: occupied ? "line-through" : "none",
                      opacity: !fits ? (occupied ? 0.8 : 0.55) : 1,
                      cursor: !fits ? "not-allowed" : "pointer",
                    }}
                  >
                    {formatClock(t)}
                  </button>
                ))}
              </div>
            </>
          )}

          {selectedSlot != null && (
            <p className="muted tabular fade-in" style={{ fontSize: 12, marginTop: 10 }}>
              پایان تقریبی: {formatClock(selectedSlot + service.duration_minutes)}
            </p>
          )}

          <button disabled={selectedSlot == null} onClick={() => setStep(4)} className="tap accent-btn w-full mt-5" style={{ padding: "13px" }}>
            ادامه
          </button>
        </div>
      )}

      {step === 4 && service && (
        <div>
          <button className="muted flex items-center gap-1 mb-3" style={{ fontSize: 13 }} onClick={() => setStep(3)}>
            <ArrowRight size={14} /> بازگشت
          </button>
          <h2 style={{ fontSize: 18, marginBottom: 4 }}>شماره تماس</h2>
          <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>برای پیگیری و اطلاع‌رسانی نوبت لازم است</p>

          <div className="flex gap-2">
            <input
              dir="ltr"
              inputMode="numeric"
              value={phone}
              onChange={(e) => { setPhone(e.target.value.replace(/\D/g, "").slice(0, 11)); setLookedUp(false); }}
              placeholder="09xxxxxxxxx"
              className="tabular"
              style={{ flex: 1, padding: "11px 14px", fontSize: 14, textAlign: "left" }}
            />
            <button disabled={!phoneValid} onClick={lookupPhone} className="tap ghost-btn" style={{ padding: "0 16px", fontSize: 13, fontWeight: 700 }}>
              بررسی
            </button>
          </div>

          {lookedUp && knownCustomer && (
            <div className="card fade-in mt-3" style={{ padding: 12, display: "flex", alignItems: "center", gap: 10 }}>
              <User size={18} color="var(--color-accent-500)" />
              <p style={{ fontSize: 13 }}>خوش برگشتید، <b style={{ color: "var(--color-heading)" }}>{KNOWN_CUSTOMER.name}</b> عزیز</p>
            </div>
          )}

          {lookedUp && !knownCustomer && phoneValid && (
            <div className="fade-in mt-3 flex flex-col gap-3">
              <div>
                <label className="muted" style={{ fontSize: 12 }}>نام و نام‌خانوادگی</label>
                <input value={name} onChange={(e) => setName(e.target.value)} placeholder="مثلاً مریم کریمی" style={{ width: "100%", padding: "11px 14px", fontSize: 14, marginTop: 4 }} />
              </div>
            </div>
          )}

          <button
            disabled={!lookedUp || !phoneValid || (!knownCustomer && !name.trim())}
            onClick={() => setStep(5)}
            className="tap accent-btn w-full mt-5"
            style={{ padding: "13px" }}
          >
            ادامه
          </button>
        </div>
      )}

      {step === 5 && service && (
        <div>
          <button className="muted flex items-center gap-1 mb-3" style={{ fontSize: 13 }} onClick={() => setStep(4)}>
            <ArrowRight size={14} /> بازگشت
          </button>
          <h2 style={{ fontSize: 18, marginBottom: 14 }}>تایید نهایی</h2>

          <div className="card" style={{ padding: 16 }}>
            <Row label="بخش" value={section.label} />
            <Row label="خدمت" value={service.name} />
            <Row label="تاریخ" value={jalaliLabel(selectedDate, { short: true })} />
            <Row label="ساعت" value={formatClock(selectedSlot)} />
            <Row label="مشتری" value={knownCustomer ? KNOWN_CUSTOMER.name : name} />
            <Row label="شماره تماس" value={<span dir="ltr">{toFa(phone)}</span>} />
            <div style={{ borderTop: "1px dashed var(--color-border)", margin: "10px 0" }} />
            {!hasPrice(service) && <Row label="مبلغ" value={priceLabel(service)} bold />}
            {hasPrice(service) && discount > 0 && <Row label="قیمت اصلی" value={formatToman(service.price)} strike />}
            {hasPrice(service) && discount > 0 && <Row label="تخفیف" value={"- " + formatToman(discount)} />}
            {hasPrice(service) && <Row label="مبلغ نهایی" value={formatToman(finalPrice)} bold />}
          </div>

          <button onClick={confirmBooking} className="tap accent-btn w-full mt-5" style={{ padding: "13px" }}>
            ثبت نهایی نوبت
          </button>
        </div>
      )}

      {step === 6 && result && (
        <div className="fade-in" style={{ textAlign: "center", paddingTop: 12 }}>
          <div style={{ width: 64, height: 64, borderRadius: "50%", background: "color-mix(in oklch, var(--color-success) 18%, transparent)", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 16px" }}>
            <Check size={30} color="var(--color-success)" />
          </div>
          <h2 style={{ fontSize: 18 }}>نوبت شما ثبت شد</h2>
          <p className="muted" style={{ fontSize: 13, marginTop: 4 }}>پیامک تایید ارسال شد</p>

          <div className="card mt-4" style={{ padding: 16, textAlign: "right" }}>
            <Row label="خدمت" value={service.name} />
            <Row label="تاریخ" value={jalaliLabel(selectedDate, { short: true })} />
            <Row label="ساعت" value={formatClock(selectedSlot)} />
            <div style={{ borderTop: "1px dashed var(--color-border)", margin: "10px 0" }} />
            {result.final_price == null ? (
              <Row label="مبلغ" value="قیمت در سالن اعلام می‌شود" bold />
            ) : (
              <>
                {result.discount_type !== "none" && result.discount_value > 0 && (
                  <>
                    <Row label="قیمت اصلی" value={formatToman(result.original_price)} strike />
                    <Row label="تخفیف" value={"- " + formatToman(result.original_price - result.final_price)} />
                  </>
                )}
                <Row label="مبلغ نهایی" value={formatToman(result.final_price)} bold />
              </>
            )}
          </div>

          <div className="card mt-3" style={{ padding: 14, background: "var(--color-surface-raised)", border: "1px dashed var(--color-accent-500)" }}>
            <p className="muted" style={{ fontSize: 12 }}>کد پیگیری</p>
            <div className="flex items-center justify-center gap-2 mt-1">
              <p className="tabular" style={{ fontSize: 22, fontWeight: 800, letterSpacing: 1, color: "var(--color-heading)" }}>
                {toFa(result.tracking_code)}
              </p>
              <button
                className="tap ghost-btn"
                style={{ width: 34, height: 34, padding: 0 }}
                onClick={() => {
                  navigator.clipboard?.writeText(result.tracking_code);
                  setCopied(true);
                  notify("کد پیگیری کپی شد");
                }}
              >
                <Copy size={15} style={{ margin: "auto" }} />
              </button>
            </div>
          </div>

          <button onClick={reset} className="tap ghost-btn w-full mt-5" style={{ padding: "12px", fontWeight: 700 }}>
            رزرو نوبت جدید
          </button>
        </div>
      )}
    </div>
  );
}

/* ============================================================
   Track view (public, restricted fields only)
   ============================================================ */
function TrackView({ bookings, services, workingHours, timeOff, approvedDates, updateBooking, notify }) {
  const [code, setCode] = useState("");
  const [searched, setSearched] = useState(false);
  const [action, setAction] = useState(null); // "cancel" | "reschedule"

  const found = bookings.find(
    (b) => b.tracking_code.replace("-", "").toLowerCase() === code.replace(/[^A-Za-z0-9]/g, "").toLowerCase()
  );
  const service = found ? services.find((s) => s.id === found.service_id) : null;
  const hasDiscount = found && found.discount_type !== "none" && found.discount_value > 0;
  const changeable = found && ["pending", "confirmed", "rescheduled"].includes(found.status);

  return (
    <div className="fade-in">
      <h2 style={{ fontSize: 18, marginBottom: 4 }}>پیگیری نوبت</h2>
      <p className="muted" style={{ fontSize: 13, marginBottom: 14 }}>کد پیگیری را وارد کنید</p>

      <div className="flex gap-2">
        <input
          dir="ltr"
          value={code}
          onChange={(e) => { setCode(e.target.value.toUpperCase()); setSearched(false); }}
          placeholder="MN-12345"
          className="tabular"
          style={{ flex: 1, padding: "11px 14px", fontSize: 14, textAlign: "left" }}
        />
        <button onClick={() => setSearched(true)} className="tap accent-btn" style={{ padding: "0 20px", fontSize: 13 }}>
          <Search size={16} style={{ display: "inline", marginLeft: 4 }} /> پیگیری
        </button>
      </div>

      {searched && !found && (
        <div className="card fade-in mt-4" style={{ padding: 20, textAlign: "center" }}>
          <p className="muted" style={{ fontSize: 13 }}>نوبتی با این کد پیدا نشد</p>
        </div>
      )}

      {found && service && (
        <div className="card fade-in mt-4" style={{ padding: 16 }}>
          <div className="flex items-center justify-between mb-3">
            <h3 style={{ fontSize: 15 }}>{service.name}</h3>
            <Badge status={found.status} />
          </div>
          <Row label="کد پیگیری" value={<span className="tabular">{toFa(found.tracking_code)}</span>} />
          <Row label="تاریخ" value={jalaliLabel(parseDateKey(found.date), { short: true })} />
          <Row label="ساعت" value={formatClock(found.start_min)} />
          <div style={{ borderTop: "1px dashed var(--color-border)", margin: "10px 0" }} />
          {found.final_price == null ? (
            <Row label="مبلغ" value="قیمت در سالن اعلام می‌شود" bold />
          ) : (
            <>
              {hasDiscount && <Row label="قیمت اصلی" value={formatToman(found.original_price)} strike />}
              {hasDiscount && <Row label="تخفیف" value={"- " + formatToman(found.original_price - found.final_price)} />}
              <Row label="مبلغ نهایی" value={formatToman(found.final_price)} bold />
            </>
          )}
          {/* discount_reason and other internal fields intentionally not rendered here */}

          {changeable ? (
            <div className="flex gap-2 mt-4">
              <button className="tap ghost-btn flex-1" style={{ padding: 11, fontSize: 13, fontWeight: 700 }} onClick={() => setAction("reschedule")}>
                تغییر زمان
              </button>
              <button
                className="tap flex-1"
                style={{ padding: 11, fontSize: 13, fontWeight: 700, borderRadius: "var(--radius-md)", border: "1px solid var(--color-danger)", background: "transparent", color: "var(--color-danger)" }}
                onClick={() => setAction("cancel")}
              >
                لغو نوبت
              </button>
            </div>
          ) : (
            <p className="muted" style={{ fontSize: 11.5, marginTop: 14, textAlign: "center" }}>
              این نوبت دیگر قابل تغییر یا لغو نیست
            </p>
          )}
        </div>
      )}

      {action === "cancel" && found && (
        <CancelModal
          booking={found}
          variant="customer"
          onClose={() => setAction(null)}
          onConfirm={() => { updateBooking(found.id, { status: "cancelled" }, "نوبت شما لغو شد"); setAction(null); }}
        />
      )}
      {action === "reschedule" && found && (
        <RescheduleModal
          booking={found}
          services={services}
          bookings={bookings}
          workingHours={workingHours}
          timeOff={timeOff}
          approvedDates={approvedDates}
          variant="customer"
          onClose={() => setAction(null)}
          onConfirm={(newStart, newDate) => {
            const svc = services.find((s) => s.id === found.service_id);
            updateBooking(found.id, { start_min: newStart, end_min: newStart + svc.duration_minutes, date: newDate, status: "rescheduled" }, "نوبت شما جابه‌جا شد");
            setAction(null);
          }}
        />
      )}
    </div>
  );
}

/* ============================================================
   Panel view (staff) — dashboard / services / schedule
   ============================================================ */
function PanelView({ bookings, services, setServices, workingHours, setWorkingHours, timeOff, setTimeOff, approvedDates, setApprovedDates, updateBooking, expenses, addExpense, removeExpense, notify, onLogout }) {
  const [subTab, setSubTab] = useState("dashboard");

  const subTabs = [
    { id: "dashboard", label: "نوبت‌های امروز", Icon: LayoutList },
    { id: "accounting", label: "حسابداری", Icon: Wallet },
    { id: "services", label: "خدمات", Icon: Settings },
    { id: "schedule", label: "ساعات کاری", Icon: CalendarIcon },
    { id: "ai", label: "تحلیل هوشمند", Icon: Brain },
  ];

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-3" style={{ gap: 8 }}>
        <div
          className="flex gap-1 scrollbar-none"
          style={{ background: "var(--color-surface-raised)", padding: 3, borderRadius: "var(--radius-md)", overflowX: "auto", flex: 1, minWidth: 0 }}
        >
          {subTabs.map((t) => (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className="tap flex items-center gap-1"
              style={{
                padding: "6px 10px", borderRadius: "var(--radius-sm)", fontSize: 12, fontWeight: 700,
                background: subTab === t.id ? "var(--color-surface)" : "transparent",
                color: subTab === t.id ? "var(--color-heading)" : "var(--color-muted)",
                boxShadow: subTab === t.id ? "0 1px 3px rgba(0,0,0,.08)" : "none",
                whiteSpace: "nowrap", flexShrink: 0,
              }}
            >
              <t.Icon size={13} /> {t.label}
            </button>
          ))}
        </div>
        <button className="muted" style={{ fontSize: 12, flexShrink: 0, marginRight: 8 }} onClick={onLogout}>خروج</button>
      </div>

      {subTab === "dashboard" && (
        <DashboardTab bookings={bookings} services={services} workingHours={workingHours} timeOff={timeOff} updateBooking={updateBooking} />
      )}
      {subTab === "accounting" && (
        <AccountingTab bookings={bookings} services={services} expenses={expenses} addExpense={addExpense} removeExpense={removeExpense} notify={notify} />
      )}
      {subTab === "services" && <ServicesTab services={services} setServices={setServices} notify={notify} />}
      {subTab === "schedule" && (
        <ScheduleTab workingHours={workingHours} setWorkingHours={setWorkingHours} timeOff={timeOff} setTimeOff={setTimeOff} approvedDates={approvedDates} setApprovedDates={setApprovedDates} notify={notify} />
      )}
      {subTab === "ai" && <AIAnalysisTab />}
    </div>
  );
}

function DashboardTab({ bookings, services, workingHours, timeOff, updateBooking }) {
  const [menuFor, setMenuFor] = useState(null);
  const [action, setAction] = useState(null);
  const [genderFilter, setGenderFilter] = useState("all");
  const [view, setView] = useState("list"); // "list" | "timeline"
  const [viewDate, setViewDate] = useState(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; });

  const viewDateKey = dateKey(viewDate);
  const isToday = viewDateKey === dateKey(new Date());

  function shiftDay(delta) {
    setViewDate((d) => { const n = new Date(d); n.setDate(n.getDate() + delta); return n; });
  }

  const dayBookings = bookings
    .filter((b) => b.date === viewDateKey)
    .sort((a, b) => a.start_min - b.start_min);
  const todays = dayBookings.filter((b) => genderFilter === "all" || b.customer_gender === genderFilter);

  const billable = dayBookings.filter((b) => b.status !== "cancelled");
  const summary = {
    total: dayBookings.length,
    confirmed: dayBookings.filter((b) => b.status === "confirmed").length,
    pending: dayBookings.filter((b) => b.status === "pending").length,
    revenue: billable.filter((b) => b.final_price != null).reduce((s, b) => s + b.final_price, 0),
    unpriced: billable.filter((b) => b.final_price == null).length,
  };

  const dayWH = workingHours.find((w) => w.day_of_week === schemaDayOf(viewDate));
  const timelineRange = dayWH && !dayWH.is_closed
    ? { start: hhmmToMin(dayWH.start_time), end: hhmmToMin(dayWH.end_time) }
    : { start: 9 * 60, end: 21 * 60 };

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-1">
          <button className="tap ghost-btn" style={{ width: 32, height: 32, padding: 0 }} onClick={() => shiftDay(-1)} aria-label="روز قبل">
            <ChevronRight size={15} style={{ margin: "auto" }} />
          </button>
          <div style={{ minWidth: 92, textAlign: "center" }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: "var(--color-heading)" }}>{jalaliLabel(viewDate, { short: true })}</p>
          </div>
          <button className="tap ghost-btn" style={{ width: 32, height: 32, padding: 0 }} onClick={() => shiftDay(1)} aria-label="روز بعد">
            <ChevronLeft size={15} style={{ margin: "auto" }} />
          </button>
          {!isToday && (
            <button className="muted" style={{ fontSize: 11.5, marginRight: 4 }} onClick={() => { const d = new Date(); d.setHours(0, 0, 0, 0); setViewDate(d); }}>
              امروز
            </button>
          )}
        </div>
        <div className="flex gap-1" style={{ background: "var(--color-surface-raised)", padding: 3, borderRadius: "var(--radius-md)" }}>
          {[{ v: "all", l: "همه" }, { v: "female", l: "زنانه" }, { v: "male", l: "مردانه" }].map((f) => (
            <button
              key={f.v}
              onClick={() => setGenderFilter(f.v)}
              className="tap"
              style={{
                padding: "5px 10px", borderRadius: "var(--radius-sm)", fontSize: 11.5, fontWeight: 700,
                background: genderFilter === f.v ? "var(--color-surface)" : "transparent",
                color: genderFilter === f.v ? "var(--color-heading)" : "var(--color-muted)",
              }}
            >
              {f.l}
            </button>
          ))}
        </div>
      </div>
      <p className="muted" style={{ fontSize: 11.5, marginBottom: 12 }}>{jalaliLabel(viewDate)}</p>

      <div className="flex gap-2 mb-4">
        <StatCard label="تعداد" value={toFa(summary.total)} />
        <StatCard label="تایید شده" value={toFa(summary.confirmed)} />
        <StatCard label="در انتظار" value={toFa(summary.pending)} />
      </div>
      <div className="card mb-4" style={{ padding: 14 }}>
        <Row label={isToday ? "مجموع درآمد امروز" : "مجموع درآمد این روز"} value={formatToman(summary.revenue)} bold />
        {summary.unpriced > 0 && (
          <p className="muted" style={{ fontSize: 11.5, marginTop: 4 }}>
            + {toFa(summary.unpriced)} نوبت بدون قیمت تعیین‌شده (در محاسبه لحاظ نشده)
          </p>
        )}
      </div>

      <div className="flex items-center justify-between mb-3">
        <p className="muted" style={{ fontSize: 11.5 }}>نمای نوبت‌ها</p>
        <div className="flex gap-1" style={{ background: "var(--color-surface-raised)", padding: 3, borderRadius: "var(--radius-md)" }}>
          {[{ v: "list", l: "لیست", Icon: LayoutList }, { v: "timeline", l: "جدول زمانی", Icon: CalendarClock }].map((o) => (
            <button
              key={o.v}
              onClick={() => setView(o.v)}
              className="tap flex items-center gap-1"
              style={{
                padding: "5px 10px", borderRadius: "var(--radius-sm)", fontSize: 11.5, fontWeight: 700,
                background: view === o.v ? "var(--color-surface)" : "transparent",
                color: view === o.v ? "var(--color-heading)" : "var(--color-muted)",
              }}
            >
              <o.Icon size={12} /> {o.l}
            </button>
          ))}
        </div>
      </div>

      {view === "timeline" && (
        <div className="fade-in mb-4">
          {todays.length === 0 ? (
            <div className="card" style={{ padding: 20, textAlign: "center" }}>
              <p className="muted" style={{ fontSize: 13 }}>نوبتی برای این بخش {isToday ? "امروز" : "این روز"} ثبت نشده</p>
            </div>
          ) : (
            <DayTimeline
              startMin={timelineRange.start}
              endMin={timelineRange.end}
              blocks={todays.map((b) => ({
                start: b.start_min,
                end: occupiedEndFor(b),
                color: STATUS_META[b.status].bg,
                textColor: STATUS_META[b.status].fg,
                label: b.customer_name,
                title: `${b.customer_name} · ${formatClock(b.start_min)}`,
              }))}
            />
          )}
          <div className="flex flex-wrap gap-2 mt-2">
            {Object.entries(STATUS_META).map(([key, meta]) => (
              <span key={key} className="flex items-center gap-1 muted" style={{ fontSize: 10.5 }}>
                <span style={{ width: 9, height: 9, borderRadius: 3, background: meta.bg, display: "inline-block" }} /> {meta.label}
              </span>
            ))}
          </div>
        </div>
      )}

      {view === "list" && (
      <div className="flex flex-col gap-2">
        {todays.length === 0 && (
          <div className="card" style={{ padding: 20, textAlign: "center" }}>
            <p className="muted" style={{ fontSize: 13 }}>نوبتی برای این بخش {isToday ? "امروز" : "این روز"} ثبت نشده</p>
          </div>
        )}
        {todays.map((b, idx) => {
          const service = services.find((s) => s.id === b.service_id);
          const meta = STATUS_META[b.status];
          const prevB = todays[idx - 1];
          const nextB = todays[idx + 1];
          const gapBefore = prevB ? b.start_min - occupiedEndFor(prevB) : null;
          return (
            <React.Fragment key={b.id}>
              {prevB && gapBefore != null && gapBefore > 0 && (
                <div className="muted flex items-center justify-center gap-1" style={{ fontSize: 10.5, padding: "1px 0" }}>
                  <History size={10} /> {toFa(gapBefore)} دقیقه فاصله تا نوبت قبل
                </div>
              )}
              <div className="card" style={{ padding: 12, position: "relative" }}>
              <div className="flex items-start justify-between">
                <div className="flex items-start gap-3">
                  <div className="tabular" style={{ textAlign: "center", minWidth: 44 }}>
                    <div style={{ fontWeight: 800, fontSize: 14, color: "var(--color-heading)" }}>{formatClock(b.start_min)}</div>
                    <div className="muted" style={{ fontSize: 10 }}>{toFa(service?.duration_minutes)} د</div>
                  </div>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--color-heading)", textDecoration: meta.strike ? "line-through" : "none" }}>
                        {b.customer_name}
                      </span>
                      <GenderBadge gender={b.customer_gender} />
                    </div>
                    <div className="muted" style={{ fontSize: 12, marginTop: 1, textDecoration: meta.strike ? "line-through" : "none" }}>{service?.name}</div>
                    <div className="mt-1.5"><Badge status={b.status} /></div>
                    <div className="muted tabular" style={{ fontSize: 10.5, marginTop: 4 }}>
                      {prevB ? <>قبلی: {formatClock(prevB.start_min)} · {prevB.customer_name}</> : "اولین نوبت این روز"}
                      {" — "}
                      {nextB ? <>بعدی: {formatClock(nextB.start_min)} · {nextB.customer_name}</> : "آخرین نوبت این روز"}
                    </div>
                  </div>
                </div>
                <button onClick={() => setMenuFor(menuFor === b.id ? null : b.id)} className="tap" style={{ width: 32, height: 32, borderRadius: "var(--radius-sm)" }}>
                  <MoreVertical size={16} style={{ margin: "auto" }} />
                </button>
              </div>

              {menuFor === b.id && (
                <div className="fade-in card" style={{ position: "absolute", left: 12, top: 44, zIndex: 20, minWidth: 170, padding: 6, boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
                  <MenuItem label="تغییر زمان" onClick={() => { setAction({ type: "reschedule", booking: b }); setMenuFor(null); }} />
                  <MenuItem label="انجام شد" onClick={() => { updateBooking(b.id, { status: "completed" }, "وضعیت به «انجام شده» تغییر کرد"); setMenuFor(null); }} />
                  <MenuItem label="عدم حضور" onClick={() => { updateBooking(b.id, { status: "no_show" }, "وضعیت به «عدم حضور» تغییر کرد"); setMenuFor(null); }} />
                  <MenuItem danger label="لغو نوبت" onClick={() => { setAction({ type: "cancel", booking: b }); setMenuFor(null); }} />
                </div>
              )}
              </div>
            </React.Fragment>
          );
        })}
      </div>
      )}

      {action?.type === "cancel" && (
        <CancelModal
          booking={action.booking}
          onClose={() => setAction(null)}
          onConfirm={() => { updateBooking(action.booking.id, { status: "cancelled" }, "نوبت لغو شد؛ پیامک برای مشتری ارسال شد"); setAction(null); }}
        />
      )}
      {action?.type === "reschedule" && (
        <RescheduleModal
          booking={action.booking}
          services={services}
          bookings={bookings}
          workingHours={workingHours}
          timeOff={timeOff}
          onClose={() => setAction(null)}
          onConfirm={(newStart, newDate) => {
            const svc = services.find((s) => s.id === action.booking.service_id);
            updateBooking(action.booking.id, { start_min: newStart, end_min: newStart + svc.duration_minutes, date: newDate, status: "rescheduled" }, "نوبت جابه‌جا شد؛ پیامک برای مشتری ارسال شد");
            setAction(null);
          }}
        />
      )}
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone = "default", trend }) {
  const toneColor = tone === "success" ? "var(--color-success)" : tone === "danger" ? "var(--color-danger)" : "var(--color-heading)";
  return (
    <div className="card" style={{ flex: 1, padding: "10px 12px" }}>
      <div className="flex items-center justify-between">
        <div className="tabular" style={{ fontSize: 18, fontWeight: 800, color: toneColor }}>{value}</div>
        {Icon && <Icon size={14} color="var(--color-muted)" style={{ flexShrink: 0 }} />}
      </div>
      <div className="flex items-center justify-between" style={{ marginTop: 2, gap: 6 }}>
        <div className="muted" style={{ fontSize: 11 }}>{label}</div>
        {trend && <div className="tabular" style={{ fontSize: 10, fontWeight: 700, color: toneColor, whiteSpace: "nowrap" }}>{trend}</div>}
      </div>
    </div>
  );
}

function MenuItem({ label, onClick, danger }) {
  return (
    <button onClick={onClick} className="tap w-full" style={{ padding: "9px 12px", textAlign: "right", fontSize: 13, borderRadius: "var(--radius-sm)", color: danger ? "var(--color-danger)" : "var(--color-body)" }}>
      {label}
    </button>
  );
}

function CancelModal({ booking, onClose, onConfirm, variant = "staff" }) {
  const [confirmed, setConfirmed] = useState(false);
  return (
    <Modal title="لغو نوبت" onClose={onClose} danger>
      <p style={{ fontSize: 13.5, marginBottom: 14 }}>
        {variant === "customer" ? (
          <>
            نوبت شما در تاریخ <b className="tabular">{jalaliLabel(parseDateKey(booking.date), { short: true })}</b> ساعت{" "}
            <b className="tabular">{formatClock(booking.start_min)}</b> لغو می‌شود. برای رزرو نوبت جدید می‌توانید از تب «نوبت‌دهی» استفاده کنید.
          </>
        ) : (
          <>
            نوبت <b>{booking.customer_name}</b> ساعت <span className="tabular">{formatClock(booking.start_min)}</span> لغو می‌شود و پیامک اطلاع‌رسانی همراه با لینک رزرو مجدد برای مشتری ارسال خواهد شد.
          </>
        )}
      </p>
      <label className="flex items-center gap-2" style={{ fontSize: 13, marginBottom: 16 }}>
        <input type="checkbox" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} style={{ width: 16, height: 16 }} />
        متوجه شدم و تایید می‌کنم
      </label>
      <div className="flex gap-2">
        <button className="tap ghost-btn flex-1" style={{ padding: 12, fontWeight: 700 }} onClick={onClose}>بازگشت</button>
        <button
          disabled={!confirmed}
          className="tap flex-1"
          style={{ padding: 12, fontWeight: 700, borderRadius: "var(--radius-md)", background: "var(--color-danger)", color: "white", opacity: confirmed ? 1 : 0.5 }}
          onClick={onConfirm}
        >
          بله، لغو کن
        </button>
      </div>
    </Modal>
  );
}

function RescheduleModal({ booking, services, bookings, workingHours, timeOff, approvedDates, onClose, onConfirm, variant = "staff" }) {
  const service = services.find((s) => s.id === booking.service_id);
  const [date, setDate] = useState(() => parseDateKey(booking.date));
  const [slot, setSlot] = useState(null);
  const [confirming, setConfirming] = useState(false);

  const days = useMemo(() => {
    const arr = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    for (let i = 0; i < 30; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  function whFor(d) {
    if (workingHours) return workingHours.find((w) => w.day_of_week === schemaDayOf(d));
    return { start_time: "09:00", end_time: "21:00", is_closed: d.getDay() === 5 };
  }
  function isTimeOff(d) {
    return timeOff ? timeOff.some((t) => t.date === dateKey(d)) : false;
  }
  // Staff can move a booking into any open working day at their own discretion; a customer
  // rescheduling their own appointment is still bound by whatever the salon has released.
  function isApproved(d) {
    if (!approvedDates) return true;
    return approvedDates.includes(dateKey(d));
  }
  function unavailableReason(d) {
    const wh = whFor(d);
    if (!wh || wh.is_closed) return "closed";
    if (isTimeOff(d)) return "timeoff";
    if (variant === "customer" && !isApproved(d)) return "notApproved";
    return null;
  }

  const dayBookings = useMemo(() => {
    const dKey = dateKey(date);
    return bookings.filter((b) => b.date === dKey && b.id !== booking.id && (b.status === "confirmed" || b.status === "pending" || b.status === "rescheduled"));
  }, [date, bookings, booking.id]);

  const wh = whFor(date);
  const whClosed = !!unavailableReason(date);

  const slotTicks = useMemo(() => {
    if (whClosed) return [];
    const start = hhmmToMin(wh.start_time);
    const end = hhmmToMin(wh.end_time);
    const dKey = dateKey(date);
    const isToday = dKey === dateKey(new Date());
    const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
    const out = [];
    for (let t = start; t + service.duration_minutes <= end; t += 15) {
      if (isToday && t <= nowMin + 10) continue;
      const occupied = isOccupied(t, dayBookings);
      const fits = fitsWithoutOverlap(t, service.duration_minutes, dayBookings, service.buffer_minutes || 0);
      out.push({ t, occupied, fits });
    }
    return out;
  }, [whClosed, wh, date, dayBookings, service]);

  const slots = useMemo(() => slotTicks.filter((x) => x.fits).map((x) => x.t), [slotTicks]);

  if (confirming) {
    return (
      <Modal title="تایید جابه‌جایی" onClose={onClose}>
        <p style={{ fontSize: 13.5, marginBottom: 16 }}>
          {variant === "customer" ? (
            <>
              نوبت شما از ساعت <span className="tabular">{formatClock(booking.start_min)}</span> به{" "}
              <b className="tabular">{jalaliLabel(date, { short: true })} ساعت {formatClock(slot)}</b> منتقل شود؟
            </>
          ) : (
            <>
              نوبت <b>{booking.customer_name}</b> از <span className="tabular">{formatClock(booking.start_min)}</span> به{" "}
              <b className="tabular">{jalaliLabel(date, { short: true })} ساعت {formatClock(slot)}</b> منتقل شود؟ پیامک اطلاع‌رسانی برای مشتری ارسال می‌شود.
            </>
          )}
        </p>
        <div className="flex gap-2">
          <button className="tap ghost-btn flex-1" style={{ padding: 12, fontWeight: 700 }} onClick={() => setConfirming(false)}>بازگشت</button>
          <button className="tap accent-btn flex-1" style={{ padding: 12 }} onClick={() => onConfirm(slot, dateKey(date))}>بله، ثبت شود</button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title="تغییر زمان نوبت" onClose={onClose}>
      <p className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>
        {variant === "customer" ? service.name : <>{booking.customer_name} · {service.name}</>}
      </p>
      <DateStrip
        days={days}
        selectedDate={date}
        onSelect={(d) => { setDate(d); setSlot(null); }}
        isClosedFn={(d) => !!unavailableReason(d)}
        reasonFn={unavailableReason}
        compact
      />

      {!whClosed && dayBookings.length > 0 && (
        <p className="muted" style={{ fontSize: 11.5, marginTop: 10 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: "var(--color-danger)", display: "inline-block", marginLeft: 5, verticalAlign: -1 }} />
          زمان‌های خط‌خورده در این روز قبلاً رزرو شده‌اند
        </p>
      )}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginTop: 12, maxHeight: 220, overflowY: "auto" }}>
        {whClosed && (
          <p className="muted" style={{ fontSize: 12.5, gridColumn: "1/-1" }}>
            {unavailableReason(date) === "timeoff"
              ? "سالن در این روز تعطیل موقت است"
              : unavailableReason(date) === "notApproved"
              ? "این روز هنوز توسط سالن برای رزرو باز نشده است"
              : "سالن در این روز تعطیل است"}
          </p>
        )}
        {!whClosed && slotTicks.length === 0 && <p className="muted" style={{ fontSize: 12.5, gridColumn: "1/-1" }}>زمانی برای این روز باقی نمانده</p>}
        {slotTicks.map(({ t, occupied, fits }) => (
          <button
            key={t}
            disabled={!fits}
            title={occupied ? "این زمان رزرو شده است" : !fits ? "زمان کافی برای این خدمت باقی نمانده" : undefined}
            onClick={() => setSlot(t)}
            className="tap tabular"
            style={{
              padding: "8px 2px", borderRadius: "var(--radius-md)", fontSize: 12.5, fontWeight: 700,
              border: `1px solid ${occupied ? "var(--color-danger)" : !fits ? "var(--color-border)" : slot === t ? "var(--color-accent-500)" : "var(--color-border)"}`,
              background: occupied
                ? "color-mix(in oklch, var(--color-danger) 12%, var(--color-surface))"
                : !fits ? "var(--color-surface-raised)"
                : slot === t ? "var(--color-accent-500)" : "var(--color-surface)",
              color: occupied ? "var(--color-danger)" : !fits ? "var(--color-muted)" : slot === t ? "oklch(16% 0.02 70)" : "var(--color-body)",
              textDecoration: occupied ? "line-through" : "none",
              opacity: !fits ? (occupied ? 0.8 : 0.55) : 1,
              cursor: !fits ? "not-allowed" : "pointer",
            }}
          >
            {formatClock(t)}
          </button>
        ))}
      </div>

      <button disabled={slot == null} className="tap accent-btn w-full mt-4" style={{ padding: 12 }} onClick={() => setConfirming(true)}>
        ادامه
      </button>
    </Modal>
  );
}

/* ============================================================
   Services management tab — discounts are configured HERE, per
   service, and apply to every booking of that service.
   ============================================================ */
function ServicesTab({ services, setServices, notify }) {
  const [editing, setEditing] = useState(null); // service object or 'new'
  const [genderFilter, setGenderFilter] = useState("all");

  function toggleActive(id) {
    setServices((prev) => prev.map((s) => (s.id === id ? { ...s, is_active: !s.is_active } : s)));
  }
  function removeService(id) {
    setServices((prev) => prev.filter((s) => s.id !== id));
    notify("خدمت حذف شد");
  }
  function saveService(data) {
    if (data.id) {
      setServices((prev) => prev.map((s) => (s.id === data.id ? { ...s, ...data } : s)));
      notify("خدمت ویرایش شد");
    } else {
      setServices((prev) => [...prev, { ...data, id: crypto.randomUUID() }]);
      notify("خدمت جدید اضافه شد");
    }
    setEditing(null);
  }

  const filtered = genderFilter === "all" ? services : services.filter((s) => s.gender === genderFilter);

  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <div className="flex gap-1" style={{ background: "var(--color-surface-raised)", padding: 3, borderRadius: "var(--radius-md)" }}>
          {[{ v: "all", l: "همه" }, { v: "female", l: "زنانه" }, { v: "male", l: "مردانه" }].map((f) => (
            <button
              key={f.v}
              onClick={() => setGenderFilter(f.v)}
              className="tap"
              style={{
                padding: "5px 10px", borderRadius: "var(--radius-sm)", fontSize: 11.5, fontWeight: 700,
                background: genderFilter === f.v ? "var(--color-surface)" : "transparent",
                color: genderFilter === f.v ? "var(--color-heading)" : "var(--color-muted)",
              }}
            >
              {f.l}
            </button>
          ))}
        </div>
        <button className="tap accent-btn flex items-center gap-1" style={{ padding: "8px 14px", fontSize: 13 }} onClick={() => setEditing("new")}>
          <Plus size={15} /> افزودن خدمت
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {filtered.map((s) => {
          const Icon = SERVICE_ICONS[s.category] || Sparkles;
          const dAmt = discountAmountFor(s);
          const fPrice = finalPriceFor(s);
          return (
            <div key={s.id} className="card" style={{ padding: 12, display: "flex", alignItems: "center", gap: 10, opacity: s.is_active ? 1 : 0.55 }}>
              <div style={{ width: 36, height: 36, borderRadius: "var(--radius-md)", background: SECTION_META[s.gender].tint, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                <Icon size={16} color={SECTION_META[s.gender].color} />
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="flex items-center gap-1.5">
                  <span style={{ fontWeight: 700, fontSize: 13.5, color: "var(--color-heading)" }}>{s.name}</span>
                  <GenderBadge gender={s.gender} />
                </div>
                <div className="muted tabular" style={{ fontSize: 11.5, marginTop: 1 }}>
                  {CATEGORY_LABEL[s.category]} · {toFa(s.duration_minutes)} د
                  {s.buffer_minutes > 0 && <> (+{toFa(s.buffer_minutes)} د تایم اصلاح)</>}
                  {" · "}
                  {!hasPrice(s) ? (
                    priceLabel(s)
                  ) : dAmt > 0 ? (
                    <>
                      <span style={{ textDecoration: "line-through" }}>{formatToman(s.price)}</span>{" "}
                      <span style={{ color: "var(--color-danger)", fontWeight: 700 }}>{formatToman(fPrice)}</span>
                    </>
                  ) : (
                    formatToman(s.price)
                  )}
                </div>
              </div>
              <Switch checked={s.is_active} onChange={() => toggleActive(s.id)} />
              <button className="tap ghost-btn" style={{ width: 32, height: 32, padding: 0 }} onClick={() => setEditing(s)}>
                <Pencil size={14} style={{ margin: "auto" }} />
              </button>
              <button className="tap ghost-btn" style={{ width: 32, height: 32, padding: 0, color: "var(--color-danger)" }} onClick={() => removeService(s.id)}>
                <Trash2 size={14} style={{ margin: "auto" }} />
              </button>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="card" style={{ padding: 20, textAlign: "center" }}>
            <p className="muted" style={{ fontSize: 13 }}>خدمتی در این بخش ثبت نشده</p>
          </div>
        )}
      </div>

      {editing && <ServiceEditModal service={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSave={saveService} />}
    </div>
  );
}

function ServiceEditModal({ service, onClose, onSave }) {
  const [name, setName] = useState(service?.name || "");
  const [gender, setGender] = useState(service?.gender || "female");
  const [category, setCategory] = useState(service?.category || "hair");
  const [duration, setDuration] = useState(service?.duration_minutes || 30);
  // Buffer ("touch-up"/cleanup time) is optional and stylist-defined per service — added after the
  // appointment before the next one can start; not shown to the customer as part of the duration.
  const [buffer, setBuffer] = useState(service?.buffer_minutes ? String(service.buffer_minutes) : "");
  // Price is optional — an empty field means "price announced in salon", not zero.
  const [price, setPrice] = useState(service?.price != null ? String(service.price) : "");
  const [discountType, setDiscountType] = useState(service?.discount_type || "none");
  const [discountValue, setDiscountValue] = useState(service?.discount_value || 0);
  const [discountReason, setDiscountReason] = useState(service?.discount_reason || "");

  const priceNum = price === "" ? null : Number(price);
  const priceSet = priceNum != null && priceNum > 0;
  const previewAmount = !priceSet || discountType === "none" || !discountValue ? 0
    : discountType === "percent" ? Math.round((priceNum * discountValue) / 100) : discountValue;
  const previewFinal = priceSet ? Math.max(0, priceNum - previewAmount) : 0;

  return (
    <Modal title={service ? "ویرایش خدمت" : "افزودن خدمت جدید"} onClose={onClose} wide>
      <div className="flex flex-col gap-3">
        <div>
          <label className="muted" style={{ fontSize: 12 }}>بخش</label>
          <div className="flex gap-2 mt-1">
            {["female", "male"].map((g) => {
              const meta = SECTION_META[g];
              const Icon = meta.Icon;
              return (
                <button
                  key={g}
                  onClick={() => setGender(g)}
                  className="tap flex-1 flex items-center justify-center gap-1.5"
                  style={{
                    padding: 10, borderRadius: "var(--radius-md)", fontSize: 13, fontWeight: 700,
                    border: `1px solid ${gender === g ? meta.color : "var(--color-border)"}`,
                    background: gender === g ? meta.tint : "var(--color-surface)",
                    color: gender === g ? meta.color : "var(--color-body)",
                  }}
                >
                  <Icon size={14} /> {meta.short}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label className="muted" style={{ fontSize: 12 }}>نام خدمت</label>
          <input value={name} onChange={(e) => setName(e.target.value)} style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }} />
        </div>
        <div>
          <label className="muted" style={{ fontSize: 12 }}>دسته‌بندی</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}>
            {Object.entries(CATEGORY_LABEL).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </div>
        <div className="flex gap-3">
          <div style={{ flex: 1 }}>
            <label className="muted" style={{ fontSize: 12 }}>مدت (دقیقه)</label>
            <input type="number" min={5} step={5} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="tabular" style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }} />
          </div>
          <div style={{ flex: 1 }}>
            <label className="muted" style={{ fontSize: 12 }}>تایم اصلاح (دقیقه) — اختیاری</label>
            <input
              type="number" min={0} step={5} value={buffer}
              onChange={(e) => setBuffer(e.target.value)}
              placeholder="بدون تایم اصلاح"
              className="tabular" style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}
            />
          </div>
        </div>
        <p className="muted" style={{ fontSize: 11.5, marginTop: -6 }}>
          تایم اصلاح بعد از پایان نوبت به‌صورت خودکار خالی نگه داشته می‌شود (مثلاً برای تمیزکاری یا آماده‌سازی) و به مشتری نمایش داده نمی‌شود
        </p>
        <div>
          <label className="muted" style={{ fontSize: 12 }}>قیمت (تومان) — اختیاری</label>
          <input
            type="number" min={0} step={1000} value={price}
            onChange={(e) => setPrice(e.target.value)}
            placeholder="تعیین نشده"
            className="tabular" style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}
          />
        </div>
        {!priceSet && (
          <p className="muted" style={{ fontSize: 11.5, marginTop: -6 }}>
            اگر قیمت خالی بماند، به مشتری «قیمت در سالن اعلام می‌شود» نمایش داده می‌شود
          </p>
        )}

        <div style={{ borderTop: "1px dashed var(--color-border)", paddingTop: 12, opacity: priceSet ? 1 : 0.5 }}>
          <label className="muted" style={{ fontSize: 12 }}>تخفیف این خدمت (اختیاری — برای همه مشتریان این خدمت اعمال می‌شود)</label>
          {!priceSet ? (
            <p className="muted" style={{ fontSize: 12, marginTop: 8 }}>برای تعریف تخفیف، ابتدا قیمت خدمت را وارد کنید</p>
          ) : (
            <>
              <div className="flex gap-2 mt-2">
                {[{ v: "none", l: "بدون تخفیف" }, { v: "percent", l: "درصدی", Icon: Percent }, { v: "fixed", l: "مبلغ ثابت", Icon: Banknote }].map((o) => (
                  <button
                    key={o.v}
                    onClick={() => { setDiscountType(o.v); if (o.v === "none") setDiscountValue(0); }}
                    className="tap flex-1 flex items-center justify-center gap-1"
                    style={{
                      padding: 9, borderRadius: "var(--radius-md)", fontSize: 12, fontWeight: 700,
                      border: `1px solid ${discountType === o.v ? "var(--color-accent-500)" : "var(--color-border)"}`,
                      background: discountType === o.v ? "var(--color-accent-500)" : "var(--color-surface)",
                      color: discountType === o.v ? "oklch(16% 0.02 70)" : "var(--color-body)",
                    }}
                  >
                    {o.Icon && <o.Icon size={12} />} {o.l}
                  </button>
                ))}
              </div>

              {discountType !== "none" && (
                <div className="fade-in mt-3">
                  <label className="muted" style={{ fontSize: 12 }}>{discountType === "percent" ? "درصد تخفیف" : "مبلغ تخفیف (تومان)"}</label>
                  <input
                    type="number" min={0} max={discountType === "percent" ? 100 : priceNum}
                    value={discountValue} onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
                    className="tabular" style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}
                  />
                  <label className="muted" style={{ fontSize: 12, marginTop: 10, display: "block" }}>دلیل (یادداشت داخلی — اختیاری)</label>
                  <textarea value={discountReason} onChange={(e) => setDiscountReason(e.target.value)} rows={2} style={{ width: "100%", padding: "10px 14px", fontSize: 13, marginTop: 4, resize: "none" }} />

                  <div className="card mt-3" style={{ padding: 12 }}>
                    <Row label="قیمت اصلی" value={formatToman(priceNum)} strike={previewAmount > 0} />
                    <Row label="تخفیف" value={"- " + formatToman(previewAmount)} />
                    <div style={{ borderTop: "1px dashed var(--color-border)", margin: "8px 0" }} />
                    <Row label="قیمت نهایی مشتری" value={formatToman(previewFinal)} bold />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <button
          disabled={!name.trim()}
          className="tap accent-btn w-full mt-1"
          style={{ padding: 12 }}
          onClick={() => onSave({
            id: service?.id, name: name.trim(), gender, category, duration_minutes: duration,
            buffer_minutes: buffer === "" ? 0 : Math.max(0, Number(buffer)),
            price: priceSet ? priceNum : null,
            is_active: service?.is_active ?? true,
            discount_type: priceSet ? discountType : "none",
            discount_value: priceSet ? discountValue : 0,
            discount_reason: priceSet ? discountReason.trim() : "",
          })}
        >
          {service ? "ذخیره تغییرات" : "افزودن خدمت"}
        </button>
      </div>
    </Modal>
  );
}

/* ============================================================
   Schedule management tab (working hours + time-off)
   ============================================================ */
function ScheduleTab({ workingHours, setWorkingHours, timeOff, setTimeOff, approvedDates, setApprovedDates, notify }) {
  const [newOffDate, setNewOffDate] = useState("");
  const [newOffReason, setNewOffReason] = useState("");

  function updateDay(day, patch) {
    setWorkingHours((prev) => prev.map((w) => (w.day_of_week === day ? { ...w, ...patch } : w)));
  }
  function addTimeOff() {
    if (!newOffDate) return;
    setTimeOff((prev) => [...prev, { id: crypto.randomUUID(), date: newOffDate, reason: newOffReason.trim() }]);
    setNewOffDate(""); setNewOffReason("");
    notify("تعطیلی موقت اضافه شد");
  }
  function removeTimeOff(id) {
    setTimeOff((prev) => prev.filter((t) => t.id !== id));
  }

  function isDayLocked(d) {
    const wh = workingHours.find((w) => w.day_of_week === schemaDayOf(d));
    return !wh || wh.is_closed || timeOff.some((t) => t.date === dateKey(d));
  }
  function toggleApproved(d) {
    if (isDayLocked(d)) return;
    const k = dateKey(d);
    setApprovedDates((prev) => (prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k]));
  }
  function approveNext(count, label) {
    const keys = upcomingDates.slice(0, count).filter((d) => !isDayLocked(d)).map((d) => dateKey(d));
    setApprovedDates((prev) => Array.from(new Set([...prev, ...keys])));
    notify(`${label} برای رزرو باز شد`);
  }
  function revokeAllApproved() {
    setApprovedDates([]);
    notify("همهٔ تاییدها لغو شد");
  }

  const upcomingDates = useMemo(() => {
    const arr = [];
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    for (let i = 0; i < 60; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, []);

  return (
    <div>
      <p className="muted" style={{ fontSize: 13, marginBottom: 10 }}>ساعات کاری هفتگی (مشترک برای هر دو بخش)</p>
      <div className="flex flex-col gap-2 mb-6">
        {workingHours.slice().sort((a, b) => a.day_of_week - b.day_of_week).map((w) => (
          <div key={w.day_of_week} className="card" style={{ padding: 12, display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <div style={{ width: 68, fontWeight: 700, fontSize: 13, color: "var(--color-heading)" }}>{SCHEMA_DAY_LABELS[w.day_of_week]}</div>
            <Switch checked={!w.is_closed} onChange={(v) => updateDay(w.day_of_week, { is_closed: !v })} />
            {!w.is_closed ? (
              <div className="flex items-center gap-1.5 tabular" style={{ marginRight: "auto" }} dir="ltr">
                <input type="time" value={w.start_time} onChange={(e) => updateDay(w.day_of_week, { start_time: e.target.value })} style={{ padding: "6px 8px", fontSize: 12.5 }} />
                <span className="muted" style={{ fontSize: 12 }}>تا</span>
                <input type="time" value={w.end_time} onChange={(e) => updateDay(w.day_of_week, { end_time: e.target.value })} style={{ padding: "6px 8px", fontSize: 12.5 }} />
              </div>
            ) : (
              <span className="muted" style={{ fontSize: 12.5, marginRight: "auto" }}>تعطیل</span>
            )}
          </div>
        ))}
      </div>

      <p className="muted" style={{ fontSize: 13, marginBottom: 4 }}>روزهای باز برای رزرو</p>
      <p className="muted" style={{ fontSize: 11.5, marginBottom: 10, lineHeight: 1.7 }}>
        مشتری فقط می‌تواند روزی را رزرو کند که شما برای آن روز تایید کرده باشید — تک‌روز، یک هفته، یا یک ماه.
      </p>
      <div className="flex gap-2 mb-3 flex-wrap">
        <button className="tap accent-btn flex items-center gap-1.5" style={{ padding: "8px 14px", fontSize: 12.5 }} onClick={() => approveNext(1, "امروز")}>
          <Check size={13} /> تایید امروز
        </button>
        <button className="tap accent-btn flex items-center gap-1.5" style={{ padding: "8px 14px", fontSize: 12.5 }} onClick={() => approveNext(7, "این هفته")}>
          <Check size={13} /> تایید این هفته
        </button>
        <button className="tap accent-btn flex items-center gap-1.5" style={{ padding: "8px 14px", fontSize: 12.5 }} onClick={() => approveNext(30, "این ماه")}>
          <Check size={13} /> تایید این ماه
        </button>
        <button
          className="tap ghost-btn flex items-center gap-1.5"
          style={{ padding: "8px 14px", fontSize: 12.5, color: "var(--color-danger)", borderColor: "var(--color-danger)" }}
          onClick={revokeAllApproved}
        >
          <X size={13} /> لغو همه تاییدها
        </button>
      </div>

      <div className="card mb-6" style={{ padding: 12 }}>
        <div className="flex items-center gap-3 mb-3">
          <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: "var(--color-accent-500)", display: "inline-block" }} /> تاییدشده
          </span>
          <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, border: "1px solid var(--color-border)", display: "inline-block" }} /> هنوز تاییدنشده
          </span>
          <span className="flex items-center gap-1 muted" style={{ fontSize: 11 }}>
            <Lock size={9} /> تعطیل
          </span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 6 }}>
          {upcomingDates.slice(0, 30).map((d) => {
            const k = dateKey(d);
            const locked = isDayLocked(d);
            const approved = approvedDates.includes(k);
            return (
              <button
                key={k}
                disabled={locked}
                onClick={() => toggleApproved(d)}
                className="tap tabular"
                title={locked ? "این روز تعطیل یا غیرفعال است" : approved ? "لغو تایید این روز" : "تایید این روز برای رزرو"}
                style={{
                  padding: "6px 2px", borderRadius: "var(--radius-md)", textAlign: "center",
                  border: `1px solid ${approved ? "var(--color-accent-500)" : "var(--color-border)"}`,
                  background: approved ? "var(--color-accent-500)" : "var(--color-surface)",
                  color: approved ? "white" : locked ? "var(--color-muted)" : "var(--color-heading)",
                  opacity: locked ? 0.4 : 1,
                }}
              >
                <div style={{ fontSize: 9, fontWeight: 700, opacity: 0.8 }}>{WEEKDAYS_FA_SHORT[d.getDay()]}</div>
                <div className="tabular" style={{ fontSize: 12.5, fontWeight: 800, marginTop: 1 }}>{toFa(d.getDate())}</div>
                {locked && <Lock size={9} style={{ margin: "2px auto 0" }} />}
              </button>
            );
          })}
        </div>
      </div>

      <p className="muted" style={{ fontSize: 13, marginBottom: 10 }}>تعطیلی‌های موقت</p>
      <div className="card mb-3" style={{ padding: 12 }}>
        <div className="flex gap-2">
          <select value={newOffDate} onChange={(e) => setNewOffDate(e.target.value)} style={{ flex: 1, padding: "9px 10px", fontSize: 12.5 }}>
            <option value="">انتخاب تاریخ...</option>
            {upcomingDates.map((d) => (
              <option key={dateKey(d)} value={dateKey(d)}>{jalaliLabel(d, { short: false })}</option>
            ))}
          </select>
        </div>
        <input
          value={newOffReason} onChange={(e) => setNewOffReason(e.target.value)} placeholder="دلیل (اختیاری)"
          style={{ width: "100%", padding: "9px 10px", fontSize: 12.5, marginTop: 8 }}
        />
        <button disabled={!newOffDate} className="tap accent-btn w-full mt-2 flex items-center justify-center gap-1.5" style={{ padding: 10, fontSize: 13 }} onClick={addTimeOff}>
          <CalendarX size={14} /> ثبت تعطیلی
        </button>
      </div>

      <div className="flex flex-col gap-2">
        {timeOff.length === 0 && <p className="muted" style={{ fontSize: 12.5 }}>تعطیلی موقتی ثبت نشده</p>}
        {timeOff
          .slice()
          .sort((a, b) => a.date.localeCompare(b.date))
          .map((t) => {
            const [y, m, d] = t.date.split("-").map(Number);
            return (
              <div key={t.id} className="card" style={{ padding: 10, display: "flex", alignItems: "center", gap: 10 }}>
                <CalendarX size={15} color="var(--color-danger)" style={{ flexShrink: 0 }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: "var(--color-heading)" }}>{jalaliLabel(new Date(y, m - 1, d), { short: true })}</div>
                  {t.reason && <div className="muted" style={{ fontSize: 11.5 }}>{t.reason}</div>}
                </div>
                <button className="tap ghost-btn" style={{ width: 30, height: 30, padding: 0 }} onClick={() => removeTimeOff(t.id)}>
                  <X size={13} style={{ margin: "auto" }} />
                </button>
              </div>
            );
          })}
      </div>
    </div>
  );
}

/* ============================================================
   Accounting tab — real numbers computed from booking + expense data
   (no external service; range toggle over today/7d/30d).
   Tracks revenue, expenses, net profit, growth vs. the previous
   period, cancellation loss, completion rate and new-vs-returning
   customer mix — everything sourced from bookings/expenses props.
   ============================================================ */
function AccountingTab({ bookings, services, expenses, addExpense, removeExpense }) {
  const [range, setRange] = useState("7"); // "1" | "7" | "30"
  const [showAddExpense, setShowAddExpense] = useState(false);

  const { rangeBookings, days, prevRangeBookings } = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const spanDays = Number(range);
    const dayList = [];
    for (let i = spanDays - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      dayList.push(d);
    }
    const keys = new Set(dayList.map((d) => dateKey(d)));
    const prevDayList = [];
    for (let i = spanDays * 2 - 1; i >= spanDays; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      prevDayList.push(d);
    }
    const prevKeys = new Set(prevDayList.map((d) => dateKey(d)));
    return {
      rangeBookings: bookings.filter((b) => keys.has(b.date)),
      days: dayList,
      prevRangeBookings: bookings.filter((b) => prevKeys.has(b.date)),
    };
  }, [bookings, range]);

  const completed = rangeBookings.filter((b) => b.status === "completed");
  const upcoming = rangeBookings.filter((b) => ["pending", "confirmed", "rescheduled"].includes(b.status));
  const cancelled = rangeBookings.filter((b) => b.status === "cancelled" || b.status === "no_show");
  const priced = (list) => list.filter((b) => b.final_price != null);

  const realizedRevenue = priced(completed).reduce((s, b) => s + b.final_price, 0);
  const expectedRevenue = priced(upcoming).reduce((s, b) => s + b.final_price, 0);
  const discountGiven = priced(completed).reduce((s, b) => s + Math.max(0, (b.original_price || 0) - b.final_price), 0);
  const avgTicket = priced(completed).length > 0 ? Math.round(realizedRevenue / priced(completed).length) : 0;
  const unpricedCount = rangeBookings.filter((b) => b.final_price == null).length;
  const lostRevenue = priced(cancelled).reduce((s, b) => s + b.final_price, 0);
  const completionRate = completed.length + cancelled.length > 0 ? completed.length / (completed.length + cancelled.length) : null;

  // Growth vs. the previous equally-sized window (e.g. this 7 days vs. the 7 days before that)
  const prevCompleted = prevRangeBookings.filter((b) => b.status === "completed");
  const prevRealizedRevenue = priced(prevCompleted).reduce((s, b) => s + b.final_price, 0);
  const growthPct = prevRealizedRevenue > 0 ? Math.round(((realizedRevenue - prevRealizedRevenue) / prevRealizedRevenue) * 100) : null;

  const bySection = ["female", "male"].map((g) => ({
    gender: g,
    revenue: priced(completed).filter((b) => b.customer_gender === g).reduce((s, b) => s + b.final_price, 0),
  }));
  const sectionTotal = bySection.reduce((s, x) => s + x.revenue, 0) || 1;

  // New vs. returning: a customer counts as "returning" if they had an earlier
  // completed booking (any time before this range started) under the same phone number.
  const { newRevenue, returningRevenue, newCount, returningCount } = useMemo(() => {
    const rangeStartTs = days.length ? days[0].getTime() : 0;
    let nr = 0, rr = 0, nc = 0, rc = 0;
    for (const b of completed.filter((x) => x.final_price != null)) {
      const hadPriorVisit = bookings.some(
        (ob) => ob.customer_phone === b.customer_phone && ob.status === "completed" && bookingTimestamp(ob) < rangeStartTs
      );
      if (hadPriorVisit) { rr += b.final_price; rc += 1; } else { nr += b.final_price; nc += 1; }
    }
    return { newRevenue: nr, returningRevenue: rr, newCount: nc, returningCount: rc };
  }, [completed, bookings, days]);
  const customerMixTotal = newRevenue + returningRevenue || 1;

  const byService = useMemo(() => {
    const map = new Map();
    for (const b of priced(completed)) {
      const cur = map.get(b.service_id) || { revenue: 0, count: 0 };
      cur.revenue += b.final_price;
      cur.count += 1;
      map.set(b.service_id, cur);
    }
    return Array.from(map.entries())
      .map(([serviceId, v]) => ({ service: services.find((s) => s.id === serviceId), ...v }))
      .filter((x) => x.service)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);
  }, [completed, services]);
  const topServiceMax = byService[0]?.revenue || 1;

  const dailyRevenue = useMemo(() => {
    return days.map((d) => {
      const key = dateKey(d);
      const amt = priced(completed.filter((b) => b.date === key)).reduce((s, b) => s + b.final_price, 0);
      return { date: d, amount: amt };
    });
  }, [days, completed]);

  // For the "year" range, 365 daily bars would be unreadable — bucket the same
  // dailyRevenue data into Jalali months for the trend chart only. All the actual
  // revenue/expense/profit numbers above still cover the full 365-day range.
  const monthlyRevenue = useMemo(() => {
    if (range !== "365") return [];
    const map = new Map(); // "jy-jm" -> { jy, jm, amount }
    for (const d of dailyRevenue) {
      const { jy, jm } = gregorianToJalali(d.date.getFullYear(), d.date.getMonth() + 1, d.date.getDate());
      const key = `${jy}-${jm}`;
      const cur = map.get(key) || { jy, jm, amount: 0 };
      cur.amount += d.amount;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.jy - b.jy || a.jm - b.jm);
  }, [dailyRevenue, range]);

  const trendData = range === "365" ? monthlyRevenue : dailyRevenue;
  const trendMax = Math.max(1, ...trendData.map((d) => d.amount));

  // Expenses for the same range, categorized for the breakdown bar + list
  const rangeExpenses = useMemo(() => {
    const keys = new Set(days.map((d) => dateKey(d)));
    return expenses.filter((e) => keys.has(e.date));
  }, [expenses, days]);
  const totalExpenses = rangeExpenses.reduce((s, e) => s + e.amount, 0);
  const netProfit = realizedRevenue - totalExpenses;
  const profitMargin = realizedRevenue > 0 ? netProfit / realizedRevenue : null;

  const byExpenseCategory = useMemo(() => {
    const map = new Map();
    for (const e of rangeExpenses) map.set(e.category, (map.get(e.category) || 0) + e.amount);
    return Array.from(map.entries())
      .map(([category, amount]) => ({ category, amount, meta: EXPENSE_CATEGORY_META[category] || EXPENSE_CATEGORY_META.other }))
      .sort((a, b) => b.amount - a.amount);
  }, [rangeExpenses]);

  return (
    <div className="fade-in">
      <div className="flex items-center justify-between mb-3" style={{ gap: 8 }}>
        <p className="muted" style={{ fontSize: 11.5, flexShrink: 0 }}>بازهٔ گزارش</p>
        <div
          className="flex gap-1 scrollbar-none"
          style={{ background: "var(--color-surface-raised)", padding: 3, borderRadius: "var(--radius-md)", overflowX: "auto" }}
        >
          {[{ v: "1", l: "امروز" }, { v: "7", l: "۷ روز اخیر" }, { v: "30", l: "۳۰ روز اخیر" }, { v: "365", l: "یک سال اخیر" }].map((o) => (
            <button
              key={o.v}
              onClick={() => setRange(o.v)}
              className="tap"
              style={{
                padding: "5px 10px", borderRadius: "var(--radius-sm)", fontSize: 11.5, fontWeight: 700,
                background: range === o.v ? "var(--color-surface)" : "transparent",
                color: range === o.v ? "var(--color-heading)" : "var(--color-muted)",
                whiteSpace: "nowrap", flexShrink: 0,
              }}
            >
              {o.l}
            </button>
          ))}
        </div>
      </div>

      {/* Headline numbers, with a growth badge vs. the previous equally-sized period */}
      <div className="card mb-3" style={{ padding: 16, background: "linear-gradient(135deg, var(--color-accent-500), var(--color-accent-700))" }}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2" style={{ color: "oklch(16% 0.02 70)" }}>
            <Wallet size={16} />
            <span style={{ fontSize: 12, fontWeight: 700, opacity: 0.85 }}>درآمد تحقق‌یافته</span>
          </div>
          {growthPct != null && (
            <span
              className="tabular flex items-center gap-1"
              style={{ fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: "var(--radius-full)", background: "rgba(255,255,255,.3)", color: "oklch(16% 0.02 70)" }}
            >
              {growthPct >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
              {growthPct >= 0 ? "+" : ""}{toFa(growthPct)}٪
            </span>
          )}
        </div>
        <div className="tabular" style={{ fontSize: 24, fontWeight: 800, color: "oklch(16% 0.02 70)", marginTop: 4 }}>
          {formatToman(realizedRevenue)}
        </div>
        <div className="flex items-center gap-3 mt-2" style={{ color: "oklch(16% 0.02 70)", opacity: 0.85, fontSize: 11 }}>
          <span>{toFa(priced(completed).length)} نوبت تکمیل‌شده</span>
          {unpricedCount > 0 && <span>· {toFa(unpricedCount)} بدون قیمت</span>}
          {growthPct != null && <span>· نسبت به بازهٔ قبل</span>}
        </div>
      </div>

      <div className="flex gap-2 mb-2">
        <StatCard label="میانگین هر نوبت" value={formatToman(avgTicket)} icon={Banknote} />
        <StatCard label="درآمد در انتظار" value={formatToman(expectedRevenue)} icon={Hourglass} />
        <StatCard label="تخفیف اعطاشده" value={formatToman(discountGiven)} icon={Percent} />
      </div>

      <div className="flex gap-2 mb-3">
        <StatCard
          label="سود خالص"
          value={formatToman(netProfit)}
          icon={PiggyBank}
          tone={netProfit >= 0 ? "success" : "danger"}
          trend={profitMargin != null ? `حاشیه ${toFa(Math.round(profitMargin * 100))}٪` : undefined}
        />
        <StatCard label="مجموع هزینه‌ها" value={formatToman(totalExpenses)} icon={Receipt} />
        <StatCard label="درآمد ازدست‌رفته" value={formatToman(lostRevenue)} icon={XCircle} tone={lostRevenue > 0 ? "danger" : "default"} />
      </div>

      {/* Completion-rate gauge */}
      <div className="card mb-4" style={{ padding: 14, display: "flex", alignItems: "center", gap: 14 }}>
        <div
          style={{
            width: 56, height: 56, borderRadius: "50%", flexShrink: 0,
            background: completionRate == null
              ? "var(--color-surface-raised)"
              : `conic-gradient(var(--color-success) ${Math.round(completionRate * 360)}deg, var(--color-surface-raised) 0deg)`,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}
        >
          <div style={{ width: 42, height: 42, borderRadius: "50%", background: "var(--color-surface)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span className="tabular" style={{ fontSize: 12, fontWeight: 800, color: "var(--color-heading)" }}>
              {completionRate == null ? "—" : `${toFa(Math.round(completionRate * 100))}٪`}
            </span>
          </div>
        </div>
        <div>
          <p style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-heading)" }}>نرخ تکمیل نوبت‌ها</p>
          <p className="muted" style={{ fontSize: 11, marginTop: 2, lineHeight: 1.6 }}>
            {completed.length + cancelled.length > 0
              ? `${toFa(completed.length)} تکمیل‌شده از ${toFa(completed.length + cancelled.length)} نوبت قطعی‌شده`
              : "هنوز نوبت قطعی‌شده‌ای در این بازه نیست"}
          </p>
        </div>
      </div>

      {/* Revenue trend — daily for short ranges, monthly for the year view */}
      {range !== "1" && (
        <div className="card mb-4" style={{ padding: 14 }}>
          <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>
            {range === "365" ? "روند درآمد ماهانه" : "روند درآمد روزانه"}
          </p>
          <div className="flex items-end gap-1.5 scrollbar-none" style={{ overflowX: "auto", height: 110, paddingBottom: 2 }}>
            {trendData.map((d, i) => {
              const h = Math.max(4, Math.round((d.amount / trendMax) * 86));
              const isToday = range !== "365" && dateKey(d.date) === dateKey(new Date());
              return (
                <div key={i} className="flex flex-col items-center" style={{ flexShrink: 0, width: range === "30" ? 16 : range === "365" ? 40 : 34 }}>
                  <div
                    title={formatToman(d.amount)}
                    style={{
                      width: "100%", height: h, borderRadius: 5,
                      background: isToday ? "var(--color-accent-500)" : "linear-gradient(180deg, var(--color-accent-300), var(--color-accent-500))",
                      opacity: d.amount === 0 ? 0.25 : 1,
                    }}
                  />
                  {(range === "7" || range === "365") && (
                    <span className="muted tabular" style={{ fontSize: 9, marginTop: 4, whiteSpace: "nowrap" }}>
                      {range === "365" ? MONTHS_FA[d.jm - 1] : jalaliLabel(d.date, { short: true })}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Expenses */}
      <div className="card mb-4" style={{ padding: 14 }}>
        <div className="flex items-center justify-between mb-3">
          <p className="muted" style={{ fontSize: 12 }}>هزینه‌های این بازه</p>
          <button className="tap accent-btn flex items-center gap-1" style={{ padding: "6px 10px", fontSize: 11.5 }} onClick={() => setShowAddExpense(true)}>
            <Plus size={13} /> ثبت هزینه
          </button>
        </div>

        {byExpenseCategory.length > 0 && (
          <>
            <div className="flex" style={{ height: 10, borderRadius: "var(--radius-full)", overflow: "hidden", background: "var(--color-surface-raised)", marginBottom: 10 }}>
              {byExpenseCategory.map((c) => (
                <div key={c.category} style={{ width: `${(c.amount / (totalExpenses || 1)) * 100}%`, background: c.meta.color }} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mb-3">
              {byExpenseCategory.map((c) => (
                <span key={c.category} className="flex items-center gap-1.5" style={{ fontSize: 11 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: c.meta.color, display: "inline-block" }} />
                  <span className="muted">{c.meta.label}:</span>
                  <span className="tabular" style={{ fontWeight: 700, color: "var(--color-heading)" }}>{formatToman(c.amount)}</span>
                </span>
              ))}
            </div>
          </>
        )}

        {rangeExpenses.length === 0 ? (
          <p className="muted" style={{ fontSize: 12.5, textAlign: "center", padding: "8px 0" }}>هنوز هزینه‌ای برای این بازه ثبت نشده</p>
        ) : (
          <div className="flex flex-col gap-2">
            {[...rangeExpenses].sort((a, b) => b.created_at - a.created_at).map((e) => {
              const meta = EXPENSE_CATEGORY_META[e.category] || EXPENSE_CATEGORY_META.other;
              const Icon = meta.Icon;
              return (
                <div key={e.id} className="flex items-center gap-2 surface-raised" style={{ padding: "8px 10px", borderRadius: "var(--radius-md)" }}>
                  <div style={{ width: 30, height: 30, borderRadius: "var(--radius-sm)", background: "var(--color-surface)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                    <Icon size={14} color={meta.color} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-heading)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{e.title}</div>
                    <div className="muted" style={{ fontSize: 10.5 }}>{meta.label} · {jalaliLabel(parseDateKey(e.date), { short: true })}</div>
                  </div>
                  <span className="tabular" style={{ fontSize: 12, fontWeight: 700, color: "var(--color-heading)", flexShrink: 0 }}>{formatToman(e.amount)}</span>
                  <button className="tap ghost-btn" style={{ width: 26, height: 26, padding: 0, flexShrink: 0 }} onClick={() => removeExpense(e.id)}>
                    <X size={12} style={{ margin: "auto" }} />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Section split */}
      <div className="card mb-4" style={{ padding: 14 }}>
        <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>سهم هر بخش از درآمد</p>
        <div className="flex" style={{ height: 10, borderRadius: "var(--radius-full)", overflow: "hidden", background: "var(--color-surface-raised)" }}>
          {bySection.map((s) => (
            <div key={s.gender} style={{ width: `${(s.revenue / sectionTotal) * 100}%`, background: SECTION_META[s.gender].color }} />
          ))}
        </div>
        <div className="flex justify-between mt-2">
          {bySection.map((s) => (
            <span key={s.gender} className="flex items-center gap-1.5" style={{ fontSize: 12 }}>
              <span style={{ width: 9, height: 9, borderRadius: 3, background: SECTION_META[s.gender].color, display: "inline-block" }} />
              <span className="muted">{SECTION_META[s.gender].short}:</span>
              <span className="tabular" style={{ fontWeight: 700, color: "var(--color-heading)" }}>{formatToman(s.revenue)}</span>
            </span>
          ))}
        </div>
      </div>

      {/* New vs. returning customer mix */}
      <div className="card mb-4" style={{ padding: 14 }}>
        <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>مشتریان جدید در برابر بازگشتی</p>
        {priced(completed).length === 0 ? (
          <p className="muted" style={{ fontSize: 12.5 }}>هنوز نوبت تکمیل‌شده‌ای در این بازه ثبت نشده</p>
        ) : (
          <>
            <div className="flex" style={{ height: 10, borderRadius: "var(--radius-full)", overflow: "hidden", background: "var(--color-surface-raised)" }}>
              <div style={{ width: `${(newRevenue / customerMixTotal) * 100}%`, background: "var(--color-info)" }} />
              <div style={{ width: `${(returningRevenue / customerMixTotal) * 100}%`, background: "var(--color-accent-500)" }} />
            </div>
            <div className="flex justify-between mt-2" style={{ flexWrap: "wrap", gap: 6 }}>
              <span className="flex items-center gap-1.5" style={{ fontSize: 12 }}>
                <UserPlus size={12} color="var(--color-info)" />
                <span className="muted">جدید ({toFa(newCount)}):</span>
                <span className="tabular" style={{ fontWeight: 700, color: "var(--color-heading)" }}>{formatToman(newRevenue)}</span>
              </span>
              <span className="flex items-center gap-1.5" style={{ fontSize: 12 }}>
                <Repeat2 size={12} color="var(--color-accent-700)" />
                <span className="muted">بازگشتی ({toFa(returningCount)}):</span>
                <span className="tabular" style={{ fontWeight: 700, color: "var(--color-heading)" }}>{formatToman(returningRevenue)}</span>
              </span>
            </div>
          </>
        )}
      </div>

      {/* Top services */}
      <div className="card mb-4" style={{ padding: 14 }}>
        <p className="muted" style={{ fontSize: 12, marginBottom: 10 }}>پردرآمدترین خدمات</p>
        {byService.length === 0 ? (
          <p className="muted" style={{ fontSize: 12.5 }}>هنوز نوبت تکمیل‌شده‌ای در این بازه ثبت نشده</p>
        ) : (
          <div className="flex flex-col gap-3">
            {byService.map((row, idx) => (
              <div key={row.service.id}>
                <div className="flex items-center justify-between mb-1">
                  <span className="flex items-center gap-1.5" style={{ fontSize: 12.5, fontWeight: 700, color: "var(--color-heading)" }}>
                    <span
                      className="tabular"
                      style={{
                        width: 18, height: 18, borderRadius: "50%", background: "var(--color-accent-100)", color: "var(--color-accent-700)",
                        fontSize: 10, fontWeight: 800, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
                      }}
                    >
                      {toFa(idx + 1)}
                    </span>
                    {row.service.name} <GenderBadge gender={row.service.gender} />
                  </span>
                  <span className="tabular muted" style={{ fontSize: 11.5 }}>{formatToman(row.revenue)} · {toFa(row.count)} نوبت</span>
                </div>
                <div style={{ height: 6, borderRadius: "var(--radius-full)", background: "var(--color-surface-raised)", overflow: "hidden" }}>
                  <div style={{ width: `${(row.revenue / topServiceMax) * 100}%`, height: "100%", background: SECTION_META[row.service.gender].color, borderRadius: "var(--radius-full)" }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {cancelled.length > 0 && (
        <p className="muted" style={{ fontSize: 11.5, textAlign: "center" }}>
          <Coins size={11} style={{ display: "inline", marginLeft: 4, verticalAlign: -1 }} />
          {toFa(cancelled.length)} نوبت لغو‌شده/عدم‌حضور در این بازه
          {lostRevenue > 0 && <> · معادل {formatToman(lostRevenue)} خارج از محاسبهٔ درآمد</>}
        </p>
      )}

      {showAddExpense && (
        <AddExpenseModal
          onClose={() => setShowAddExpense(false)}
          onSave={(expense) => { addExpense(expense); setShowAddExpense(false); }}
        />
      )}
    </div>
  );
}

function AddExpenseModal({ onClose, onSave }) {
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("supplies");
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(dateKey(new Date()));

  const recentDates = useMemo(() => {
    const base = new Date();
    base.setHours(0, 0, 0, 0);
    const arr = [];
    for (let i = 0; i < 45; i++) {
      const d = new Date(base);
      d.setDate(base.getDate() - i);
      arr.push(d);
    }
    return arr;
  }, []);

  const canSave = title.trim().length > 0 && Number(amount) > 0;

  return (
    <Modal title="ثبت هزینهٔ جدید" onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div>
          <label className="muted" style={{ fontSize: 12 }}>عنوان هزینه</label>
          <input
            value={title} onChange={(e) => setTitle(e.target.value)} placeholder="مثلاً خرید مواد رنگ مو"
            style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}
          />
        </div>
        <div>
          <label className="muted" style={{ fontSize: 12 }}>دسته‌بندی</label>
          <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}>
            {Object.entries(EXPENSE_CATEGORY_META).map(([k, m]) => (
              <option key={k} value={k}>{m.label}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-3">
          <div style={{ flex: 1 }}>
            <label className="muted" style={{ fontSize: 12 }}>مبلغ (تومان)</label>
            <input
              type="number" min={0} step={1000} value={amount} onChange={(e) => setAmount(e.target.value)}
              className="tabular" style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}
            />
          </div>
          <div style={{ flex: 1 }}>
            <label className="muted" style={{ fontSize: 12 }}>تاریخ</label>
            <select value={date} onChange={(e) => setDate(e.target.value)} style={{ width: "100%", padding: "10px 14px", fontSize: 14, marginTop: 4 }}>
              {recentDates.map((d) => (
                <option key={dateKey(d)} value={dateKey(d)}>{jalaliLabel(d, { short: true })}</option>
              ))}
            </select>
          </div>
        </div>
        <button
          disabled={!canSave}
          className="tap accent-btn w-full"
          style={{ padding: 12, fontSize: 14, marginTop: 4 }}
          onClick={() => canSave && onSave(makeSeedExpense({ title: title.trim(), category, amount: Number(amount), date }))}
        >
          <Receipt size={14} style={{ display: "inline", verticalAlign: -2, marginLeft: 6 }} />
          ثبت هزینه
        </button>
      </div>
    </Modal>
  );
}

/* ============================================================
   AI Analysis tab — placeholder only. Not implemented yet;
   this UI reserves the spot and previews what will land here.
   ============================================================ */
function AIAnalysisTab() {
  const PLANNED = [
    { Icon: TrendingUp, title: "پیش‌بینی ساعات پرترافیک", desc: "پیشنهاد بهترین بازه‌های زمانی برای رزرو بر اساس روند نوبت‌های گذشته." },
    { Icon: BarChart3, title: "پیش‌بینی درآمد ماه آینده", desc: "برآورد درآمد بر اساس روند تاریخی، جدا از اعداد واقعی موجود در بخش حسابداری." },
    { Icon: Wand2, title: "پیشنهاد قیمت‌گذاری و تخفیف", desc: "پیشنهاد خودکار تخفیف برای خدمات کم‌مشتری در ساعات خلوت." },
    { Icon: Sparkles, title: "شناسایی مشتریان درخطر ریزش", desc: "هشدار برای مشتریانی که مدتی است نوبت جدید ثبت نکرده‌اند." },
  ];

  return (
    <div className="fade-in">
      <div className="card" style={{ padding: 22, textAlign: "center", marginBottom: 16 }}>
        <div
          style={{
            width: 52, height: 52, borderRadius: "50%", background: "var(--color-accent-100)",
            display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px",
          }}
        >
          <Brain size={24} color="var(--color-accent-700)" />
        </div>
        <h2 style={{ fontSize: 16 }}>آنالیز هوش مصنوعی</h2>
        <p className="muted" style={{ fontSize: 12.5, marginTop: 4, lineHeight: 1.7 }}>
          این بخش هنوز پیاده‌سازی نشده و به‌زودی اضافه خواهد شد
        </p>
        <span className="badge mt-3" style={{ background: "var(--color-surface-raised)", color: "var(--color-muted)", border: "1px solid var(--color-border)" }}>
          <Hourglass size={12} /> به‌زودی
        </span>
      </div>

      <p className="muted" style={{ fontSize: 12.5, marginBottom: 10 }}>پیش‌نمایش قابلیت‌های برنامه‌ریزی‌شده</p>
      <div className="flex flex-col gap-2">
        {PLANNED.map((item, i) => (
          <div key={i} className="card" style={{ padding: 14, display: "flex", alignItems: "center", gap: 12, opacity: 0.6 }}>
            <div style={{ width: 38, height: 38, borderRadius: "var(--radius-md)", background: "var(--color-surface-raised)", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
              <item.Icon size={17} color="var(--color-muted)" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: 13.5, color: "var(--color-heading)" }}>{item.title}</div>
              <div className="muted" style={{ fontSize: 11.5, marginTop: 2, lineHeight: 1.6 }}>{item.desc}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
