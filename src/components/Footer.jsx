import { useState } from 'react'
import { Link } from 'react-router'
import { BusFront, Send, CheckCircle2 } from 'lucide-react'
import { useLanguage } from '../context/LanguageContext'

function Footer() {
  const { language } = useLanguage()
  const [submitted, setSubmitted] = useState(false)
  const isEN = language === 'EN'

  const text = {
    description: isEN ? 'Find trips and book tickets.' : 'Shaka ingendo kandi ubike amatike.',
    links: isEN ? 'Quick links' : 'Links',
    home: isEN ? 'Home' : 'Ahabanza',
    agencies: isEN ? 'Agencies' : 'Ibigo',
    trips: isEN ? 'Trips' : 'Ingendo',
    login: isEN ? 'Log in' : 'Injira',
    contact: isEN ? 'Contact' : 'Twandikire',
    name: isEN ? 'Name' : 'Amazina',
    contactDetail: isEN ? 'Phone or email' : 'Telefone cyangwa email',
    subject: isEN ? 'Subject' : 'Umutwe',
    message: isEN ? 'Message' : 'Ubutumwa',
    namePlaceholder: isEN ? 'Your name' : 'Amazina yawe',
    contactPlaceholder: isEN ? 'Your phone or email' : 'Telefone cyangwa email',
    messagePlaceholder: isEN ? 'Write a message' : 'Andika ubutumwa',
    chooseSubject: isEN ? 'Select a subject' : 'Hitamo umutwe',
    booking: isEN ? 'Booking' : 'Booking',
    payment: isEN ? 'Payment' : 'Ubwishyu',
    account: isEN ? 'Account' : 'Konti',
    other: isEN ? 'Other' : 'Ikindi',
    send: isEN ? 'Send' : 'Ohereza',
    preview: isEN ? 'Demo only. Message not sent.' : 'Igerageza gusa. Ubutumwa ntibwoherejwe.',
    copyright: isEN ? 'All rights reserved.' : 'Uburenganzira bwose burubahirijwe.',
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#080F1C] dark:text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8">
        <div className="space-y-6">
          <Link to="/" className="inline-flex items-center gap-3">
            <span className="rounded-xl bg-blue-600 p-2.5 text-white">
              <BusFront size={24} />
            </span>
            <span className="text-2xl font-extrabold">
              Genda<span className="text-blue-600">Com</span>
            </span>
          </Link>

          <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
            {text.description}
          </p>

          <div>
            <h3 className="mb-3 text-sm font-bold">{text.links}</h3>
            <nav className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-slate-500 dark:text-slate-400" aria-label={text.links}>
              <Link to="/" className="hover:text-blue-600">{text.home}</Link>
              <Link to="/ibigo" className="hover:text-blue-600">{text.agencies}</Link>
              <Link to="/ingendo" className="hover:text-blue-600">{text.trips}</Link>
              <Link to="/injira" className="hover:text-blue-600">{text.login}</Link>
            </nav>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#0D1829] sm:p-6">
          <h3 className="mb-4 text-lg font-bold">{text.contact}</h3>
          <form onSubmit={handleSubmit} onChange={() => setSubmitted(false)} className="grid gap-3 sm:grid-cols-2">
            <label className="grid gap-1.5 text-sm font-medium">
              {text.name}
              <input name="name" type="text" required minLength={2} placeholder={text.namePlaceholder} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium">
              {text.contactDetail}
              <input name="contact" type="text" required placeholder={text.contactPlaceholder} className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]" />
            </label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              {text.subject}
              <select name="subject" required defaultValue="" className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]">
                <option value="" disabled>{text.chooseSubject}</option>
                <option value="booking">{text.booking}</option>
                <option value="payment">{text.payment}</option>
                <option value="account">{text.account}</option>
                <option value="other">{text.other}</option>
              </select>
            </label>
            <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
              {text.message}
              <textarea name="message" required minLength={10} rows={3} placeholder={text.messagePlaceholder} className="resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]" />
            </label>
            <div className="sm:col-span-2">
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700">
                <Send size={16} /> {text.send}
              </button>
              {submitted && (
                <p role="status" className="mt-3 flex items-center gap-2 text-sm text-amber-700 dark:text-amber-300">
                  <CheckCircle2 size={17} /> {text.preview}
                </p>
              )}
            </div>
          </form>
        </div>

        <div className="border-t border-slate-200 pt-5 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 lg:col-span-2">
          © {new Date().getFullYear()} GendaCom. {text.copyright}
        </div>
      </div>
    </footer>
  )
}

export default Footer
