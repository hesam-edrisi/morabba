import { createContext, useContext, useEffect, useMemo, type ReactNode } from 'react'

import { content, type Content, type Lang } from '../content'
import { contentFa } from '../content.fa'
import { usePersistent } from './persist'

// Language: 'en' (left to right) or 'fa' (Persian, right to left).
// The choice persists in localStorage and sets <html lang dir>.

interface LangStore {
  lang: Lang
  setLang: (l: Lang) => void
  t: Content
}

const Ctx = createContext<LangStore | null>(null)
const isLang = (v: unknown): v is Lang => v === 'en' || v === 'fa'

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = usePersistent<Lang>('cedrina-lang', 'en', isLang)
  useEffect(() => {
    const root = document.documentElement
    root.lang = lang
    root.dir = lang === 'fa' ? 'rtl' : 'ltr'
  }, [lang])
  const value = useMemo<LangStore>(() => ({ lang, setLang, t: lang === 'fa' ? contentFa : content }), [lang, setLang])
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

// Worker error messages arrive in English. Show the Persian version when we know it.
const FA_ERRORS: Record<string, string> = {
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
}

export function apiError(msg: string, lang: Lang) {
  if (lang !== 'fa') return msg
  if (FA_ERRORS[msg]) return FA_ERRORS[msg]
  const out = /^Sorry, (.+) is sold out\.$/.exec(msg)
  if (out) return `متأسفانه ${out[1]} تمام شده است.`
  const low = /^Sorry, (.+) is down to (\d+)\.$/.exec(msg)
  if (low) return `متأسفانه از ${low[1]} فقط ${low[2]} عدد مانده است.`
  return msg
}
