import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'
import { useLanguage } from '../context/LanguageContext'

export default function ThemeToggle({ compact = false }) {
  const { theme, setTheme } = useTheme()
  const { t } = useLanguage()

  const buttonClass = (value) =>
    `inline-flex items-center justify-center gap-1.5 rounded-lg font-semibold transition-colors ${
      compact ? 'h-8 w-8' : 'px-3 py-2 text-sm'
    } ${
      theme === value
        ? 'bg-blue-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
    }`

  return (
    <div
      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800"
      role="group"
      aria-label={t('theme.label') || 'Theme'}
    >
      <button
        type="button"
        onClick={() => setTheme('light')}
        aria-label={t('theme.light')}
        aria-pressed={theme === 'light'}
        title={t('theme.light')}
        className={buttonClass('light')}
      >
        <Sun size={compact ? 17 : 16} aria-hidden="true" />
        {!compact && <span>{t('theme.light')}</span>}
      </button>
      <button
        type="button"
        onClick={() => setTheme('dark')}
        aria-label={t('theme.dark')}
        aria-pressed={theme === 'dark'}
        title={t('theme.dark')}
        className={buttonClass('dark')}
      >
        <Moon size={compact ? 17 : 16} aria-hidden="true" />
        {!compact && <span>{t('theme.dark')}</span>}
      </button>
    </div>
  )
}
