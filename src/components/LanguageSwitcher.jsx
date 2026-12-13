import { Languages } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

export default function LanguageSwitcher({ compact = false }) {
  const { language, setLanguage, t } = useLanguage()

  return (
    <div
      className={`inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-700 dark:bg-slate-800 ${compact ? 'text-xs' : 'text-sm'}`}
      role="group"
      aria-label={t('language.label')}
    >
      <Languages size={compact ? 14 : 16} className="mx-1 text-slate-500" aria-hidden="true" />
      {['KN', 'EN'].map((code) => (
        <button
          key={code}
          type="button"
          onClick={() => setLanguage(code)}
          aria-pressed={language === code}
          className={`rounded-lg px-2.5 py-1.5 font-semibold transition ${
            language === code
              ? 'bg-blue-600 text-white shadow-sm'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-700'
          }`}
        >
          {code}
        </button>
      ))}
    </div>
  )
}
