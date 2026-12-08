import { Moon, Sun } from 'lucide-react'
import { useTheme } from '../context/ThemeContext'

export default function ThemeToggle() {
  const { theme, toggleTheme } = useTheme()

  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={
        isDark
          ? 'Hindura ujye ku mucyo'
          : 'Hindura ujye mu ijoro'
      }
      title={isDark ? 'Umucyo' : 'Ijoro'}
      className="
        inline-flex items-center gap-2
        rounded-xl border
        border-slate-200 dark:border-slate-700
        bg-white dark:bg-slate-800
        px-4 py-2.5
        text-sm font-medium
        text-slate-700 dark:text-slate-200
        hover:bg-slate-100 dark:hover:bg-slate-700
        transition-all duration-200
      "
    >
      {isDark ? (
        <Sun size={18} />
      ) : (
        <Moon size={18} />
      )}

      <span>{isDark ? 'Umucyo' : 'Ijoro'}</span>
    </button>
  )
}