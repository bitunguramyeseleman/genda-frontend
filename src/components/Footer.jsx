import { useState } from 'react'
import { Link } from 'react-router'

import {
  BusFront,
  Phone,
  Mail,
  MessageCircle,
  Send,
  CheckCircle2,
  Clock3,
} from 'lucide-react'

import { useLanguage } from '../context/LanguageContext'

function Footer() {
  const { language } = useLanguage()
  const [submitted, setSubmitted] = useState(false)

  const isEN = language === 'EN'

  const text = {
    description: isEN
      ? 'Discover bus agencies, compare departure times and plan your journey easily.'
      : 'Menya ibigo by’imodoka, gereranya amasaha yo guhaguruka kandi utegure urugendo rwawe mu buryo bworoshye.',

    links: isEN ? 'Quick links' : 'Ahantu wahera',
    services: isEN ? 'Our services' : 'Serivisi zacu',
    contact: isEN ? 'Contact us' : 'Twandikire',
    messageTitle: isEN ? 'Send us a message' : 'Twoherereze ubutumwa',

    home: isEN ? 'Home' : 'Ahabanza',
    agencies: isEN ? 'Bus agencies' : 'Ibigo by’imodoka',
    trips: isEN ? 'Find trips' : 'Shaka ingendo',
    login: isEN ? 'Login' : 'Injira',

    search: isEN ? 'Search for trips' : 'Gushaka ingendo',
    tickets: isEN ? 'Buy bus tickets' : 'Kugura amatike',
    support: isEN ? 'Passenger support' : 'Ubufasha ku bagenzi',

    phone: isEN ? 'Phone' : 'Telefone',
    email: 'Email',
    whatsapp: 'WhatsApp',
    comingSoon: isEN ? 'Coming soon' : 'Bizashyirwamo',

    name: isEN ? 'Full name' : 'Amazina yawe',
    contactDetail: isEN ? 'Email or phone' : 'Email cyangwa telefone',
    subject: isEN ? 'Subject' : 'Umutwe w’ubutumwa',
    message: isEN ? 'Your message' : 'Ubutumwa bwawe',

    namePlaceholder: isEN ? 'Enter your name' : 'Andika amazina yawe',
    contactPlaceholder: isEN
      ? 'Enter your contact'
      : 'Andika telefone cyangwa email',
    messagePlaceholder: isEN
      ? 'Write your message...'
      : 'Andika ubutumwa bwawe hano...',

    chooseSubject: isEN ? 'Choose a subject' : 'Hitamo icyo utwandikira',
    booking: isEN ? 'Booking assistance' : 'Ubufasha kuri booking',
    payment: isEN ? 'Payment question' : 'Ikibazo cy’ubwishyu',
    account: isEN ? 'Account assistance' : 'Ubufasha kuri konti',
    other: isEN ? 'Other' : 'Ikindi',

    send: isEN ? 'Send message' : 'Ohereza ubutumwa',

    preview: isEN
      ? 'Your message has not been sent. The contact form will be connected to the backend later.'
      : 'Ubutumwa bwawe ntiburoherezwa. Iyi form tuzayihuza na backend nyuma.',

    privacy: isEN
      ? 'Your contact information will only be used to respond to your message.'
      : 'Amakuru yawe azakoreshwa gusa mu kugusubiza ku butumwa bwawe.',

    copyright: isEN
      ? 'All rights reserved.'
      : 'Uburenganzira bwose burubahirijwe.',
  }

  function handleSubmit(event) {
    event.preventDefault()
    setSubmitted(true)
  }

  return (
    <footer className="border-t border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-[#080F1C] dark:text-white">

      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">

        <div className="grid gap-12 lg:grid-cols-2">

          {/* LEFT SIDE */}
          <div className="space-y-10">

            {/* BRAND */}
            <div>
              <Link to="/" className="inline-flex items-center gap-3">

                <div className="rounded-xl bg-blue-600 p-3 text-white">
                  <BusFront size={27} />
                </div>

                <div>
                  <h2 className="text-2xl font-extrabold">
                    Genda<span className="text-blue-600">Com</span>
                  </h2>

                  <p className="text-xs text-slate-400">
                    Travel made easy
                  </p>
                </div>

              </Link>

              <p className="mt-5 max-w-md text-sm leading-7 text-slate-500 dark:text-slate-400">
                {text.description}
              </p>
            </div>

            {/* LINKS */}
            <div className="grid grid-cols-2 gap-8">

              <div>
                <h3 className="mb-5 font-bold">
                  {text.links}
                </h3>

                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">

                  <Link to="/">{text.home}</Link>
                  <Link to="/ibigo">{text.agencies}</Link>
                  <Link to="/ingendo">{text.trips}</Link>
                  <Link to="/injira">{text.login}</Link>

                </div>
              </div>

              <div>
                <h3 className="mb-5 font-bold">
                  {text.services}
                </h3>

                <div className="flex flex-col gap-4 text-sm text-slate-500 dark:text-slate-400">

                  <span>{text.search}</span>
                  <span>{text.tickets}</span>
                  <span>{text.support}</span>

                </div>
              </div>

            </div>

            {/* CONTACT DETAILS */}
            <div>

              <h3 className="mb-5 font-bold">
                {text.contact}
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <Phone className="text-blue-600" size={20} />

                  <div>
                    <p className="text-xs text-slate-500">
                      {text.phone}
                    </p>
                    <p className="text-sm font-semibold">
                      {text.comingSoon}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <Mail className="text-blue-600" size={20} />

                  <div>
                    <p className="text-xs text-slate-500">
                      {text.email}
                    </p>
                    <p className="text-sm font-semibold">
                      {text.comingSoon}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <MessageCircle className="text-green-600" size={20} />

                  <div>
                    <p className="text-xs text-slate-500">
                      {text.whatsapp}
                    </p>
                    <p className="text-sm font-semibold">
                      {text.comingSoon}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <Clock3 className="text-amber-500" size={20} />

                  <div>
                    <p className="text-xs text-slate-500">
                      {isEN ? 'Support hours' : 'Amasaha y’ubufasha'}
                    </p>
                    <p className="text-sm font-semibold">
                      {text.comingSoon}
                    </p>
                  </div>
                </div>

              </div>
            </div>

          </div>

          {/* RIGHT SIDE: CONTACT FORM */}
          <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5 sm:p-8 dark:border-slate-800 dark:bg-[#0D1829]">

            <div className="mb-7">
              <div className="mb-4 inline-flex rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400">
                <MessageCircle size={25} />
              </div>

              <h3 className="text-2xl font-extrabold">
                {text.messageTitle}
              </h3>

              <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
                {isEN
                  ? 'We would love to hear from you.'
                  : 'Twishimiye kwakira ibitekerezo n’ibibazo byawe.'}
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              onChange={() => setSubmitted(false)}
              className="space-y-5"
            >

              <div>
                <label
                  htmlFor="contact-name"
                  className="mb-2 block text-sm font-semibold"
                >
                  {text.name}
                </label>

                <input
                  id="contact-name"
                  name="name"
                  type="text"
                  required
                  minLength={2}
                  placeholder={text.namePlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-detail"
                  className="mb-2 block text-sm font-semibold"
                >
                  {text.contactDetail}
                </label>

                <input
                  id="contact-detail"
                  name="contact"
                  type="text"
                  required
                  placeholder={text.contactPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                />
              </div>

              <div>
                <label
                  htmlFor="contact-subject"
                  className="mb-2 block text-sm font-semibold"
                >
                  {text.subject}
                </label>

                <select
                  id="contact-subject"
                  name="subject"
                  required
                  defaultValue=""
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                >
                  <option value="" disabled>
                    {text.chooseSubject}
                  </option>

                  <option value="booking">{text.booking}</option>
                  <option value="payment">{text.payment}</option>
                  <option value="account">{text.account}</option>
                  <option value="other">{text.other}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="mb-2 block text-sm font-semibold"
                >
                  {text.message}
                </label>

                <textarea
                  id="contact-message"
                  name="message"
                  required
                  minLength={10}
                  rows={4}
                  placeholder={text.messagePlaceholder}
                  className="w-full resize-y rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
                />
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                <Send size={17} />
                {text.send}
              </button>

              {submitted && (
                <div
                  role="status"
                  className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-500/20 dark:bg-blue-500/10 dark:text-blue-300"
                >
                  <CheckCircle2 size={20} className="shrink-0" />
                  <p>{text.preview}</p>
                </div>
              )}

              <p className="text-xs leading-5 text-slate-500 dark:text-slate-400">
                {text.privacy}
              </p>

            </form>
          </div>

        </div>

        {/* COPYRIGHT */}
        <div className="mt-14 border-t border-slate-200 pt-7 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
          © {new Date().getFullYear()} GendaCom. {text.copyright}
        </div>

      </div>
    </footer>
  )
}

export default Footer