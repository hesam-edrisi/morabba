import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'

import { content, type Content, type Lang } from '../content'
import { contentAr } from '../content.ar'
import { contentFa } from '../content.fa'
import { contentFr } from '../content.fr'
import { usePersistent } from './persist'

// Language: 'en' and 'fr' are left to right; 'fa' (Persian) and 'ar' (Arabic)
// are right to left. The choice persists in localStorage and sets <html lang dir>.

interface LangStore {
  lang: Lang
  setLang: (l: Lang) => void
  t: Content
}

const Ctx = createContext<LangStore | null>(null)
const BUNDLES: Record<Lang, Content> = { en: content, fa: contentFa, ar: contentAr, fr: contentFr }
const isLang = (v: unknown): v is Lang => typeof v === 'string' && v in BUNDLES

export const isRtl = (lang: Lang) => lang === 'fa' || lang === 'ar'

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = usePersistent<Lang>('cedrina-lang', 'en', isLang)
  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = isRtl(lang) ? 'rtl' : 'ltr'
  }, [lang])
  const value = useMemo<LangStore>(() => ({ lang, setLang, t: BUNDLES[lang] }), [lang, setLang])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useLang() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useLang outside LangProvider')
  return v
}

export function useContent() {
  return useLang().t
}

// Worker error messages arrive in English. Show the active language's version when we know it.
const ERRORS: Partial<Record<Exclude<Lang, 'en'>, Record<string, string>>> = {
  fa: {
    'Enter a code.': 'یک کد وارد کنید.',
    'That code is not valid.': 'این کد معتبر نیست.',
    'Tell us your name.': 'نام خود را بنویسید.',
    'Enter a valid email address.': 'یک ایمیل معتبر وارد کنید.',
    'Enter a street address.': 'نشانی را وارد کنید.',
    'Enter a town or city.': 'شهر را وارد کنید.',
    'Enter a valid postcode.': 'کد پستی معتبر وارد کنید.',
    'Choose a country we ship to.': 'کشوری را انتخاب کنید که به آن ارسال داریم.',
    'Choose a delivery option.': 'روش ارسال را انتخاب کنید.',
    'Your bag is empty.': 'سبد شما خالی است.',
    'Check the highlighted fields.': 'خانه‌های مشخص‌شده را بررسی کنید.',
    'Something went wrong. Try again.': 'مشکلی پیش آمد. دوباره امتحان کنید.',
    'You appear to be offline. Check your connection and try again.': 'به نظر می‌رسد آفلاین هستید. اتصال را بررسی کنید و دوباره امتحان کنید.',
    'Not found': 'پیدا نشد',
  },
  ar: {
    'Enter a code.': 'أدخل رمزاً.',
    'That code is not valid.': 'هذا الرمز غير صالح.',
    'Tell us your name.': 'أخبرنا باسمك.',
    'Enter a valid email address.': 'أدخل بريداً إلكترونياً صالحاً.',
    'Enter a street address.': 'أدخل عنوان الشارع.',
    'Enter a town or city.': 'أدخل المدينة.',
    'Enter a valid postcode.': 'أدخل رمزاً بريدياً صالحاً.',
    'Choose a country we ship to.': 'اختر دولة نشحن إليها.',
    'Choose a delivery option.': 'اختر طريقة التوصيل.',
    'Your bag is empty.': 'سلّتك فارغة.',
    'Check the highlighted fields.': 'راجع الحقول المميّزة.',
    'Something went wrong. Try again.': 'حدث خطأ ما. حاول مرة أخرى.',
    'You appear to be offline. Check your connection and try again.': 'يبدو أنك غير متصل. تحقّق من اتصالك وحاول مرة أخرى.',
    'Not found': 'غير موجود',
  },
  fr: {
    'Enter a code.': 'Saisissez un code.',
    'That code is not valid.': 'Ce code n’est pas valide.',
    'Tell us your name.': 'Indiquez votre nom.',
    'Enter a valid email address.': 'Saisissez une adresse e-mail valide.',
    'Enter a street address.': 'Saisissez une adresse.',
    'Enter a town or city.': 'Saisissez une ville.',
    'Enter a valid postcode.': 'Saisissez un code postal valide.',
    'Choose a country we ship to.': 'Choisissez un pays où nous livrons.',
    'Choose a delivery option.': 'Choisissez un mode de livraison.',
    'Your bag is empty.': 'Votre panier est vide.',
    'Check the highlighted fields.': 'Vérifiez les champs indiqués.',
    'Something went wrong. Try again.': 'Une erreur est survenue. Réessayez.',
    'You appear to be offline. Check your connection and try again.': 'Vous semblez hors ligne. Vérifiez votre connexion et réessayez.',
    'Not found': 'Introuvable',
  },
}

const SOLD_OUT: Record<Exclude<Lang, 'en'>, [string, string]> = {
  fa: ['متأسفانه ', ' تمام شده است.'],
  ar: ['عذراً، ', ' نفد.'],
  fr: ['Désolé, ', ' est épuisé.'],
}
const LOW_STOCK: Record<Exclude<Lang, 'en'>, [string, string, string]> = {
  fa: ['متأسفانه از ', ' فقط ', ' عدد مانده است.'],
  ar: ['عذراً، لم يبقَ من ', ' سوى ', '.'],
  fr: ['Désolé, il ne reste que ', ' ', ' de '],
}

export function apiError(msg: string, lang: Lang) {
  if (lang === 'en') return msg
  const map = ERRORS[lang]
  if (map?.[msg]) return map[msg]
  const out = /^Sorry, (.+) is sold out\.$/.exec(msg)
  if (out) {
    const [a, b] = SOLD_OUT[lang]
    return `${a}${out[1]}${b}`
  }
  const low = /^Sorry, (.+) is down to (\d+)\.$/.exec(msg)
  if (low) {
    const [a, b, c] = LOW_STOCK[lang]
    return lang === 'fr' ? `${a}${low[2]}${c}${low[1]}.` : `${a}${low[1]}${b}${low[2]}${c}`
  }
  return msg
}
