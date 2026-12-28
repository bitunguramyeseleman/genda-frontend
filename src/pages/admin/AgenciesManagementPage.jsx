import { useState } from 'react'

import {
  useQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query'

import {
  Search,
  Building2,
  RefreshCw,
  Eye,
  CheckCircle2,
  XCircle,
  Ban,
  RotateCcw,
  Clock3,
  X,
  AlertCircle,
  MapPin,
  Phone,
  Mail,
  CalendarDays,
  FileText,
  LoaderCircle,
  UserPlus,
  Copy,
} from 'lucide-react'

import { toast } from 'sonner'

import api from '../../lib/api'
import { useLanguage } from '../../context/LanguageContext'

// ==========================================
// HELPERS
// ==========================================

function formatDate(value) {
  if (!value) return '--'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '--'

  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date)
}

function StatusBadge({ status, isEN }) {
  const statuses = {
    pending: {
      label: isEN ? 'Pending' : 'Birategereje',
      style: 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
    },
    approved: {
      label: isEN ? 'Approved' : 'Byemejwe',
      style: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    },
    rejected: {
      label: isEN ? 'Rejected' : 'Byanzwe',
      style: 'bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-400',
    },
    suspended: {
      label: isEN ? 'Suspended' : 'Byahagaritswe',
      style: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
    },
  }

  const item = statuses[status] || {
    label: status,
    style: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  }

  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-bold ${item.style}`}>
      {item.label}
    </span>
  )
}

// ==========================================
// AGENCY DETAILS MODAL
// ==========================================

function AgencyDetails({
  agencyId,
  onClose,
  onAction,
  actionPending,
  actionName,
  isEN,
}) {
  const { data, isPending, isError } = useQuery({
    queryKey: ['admin-agency-details', agencyId],

    queryFn: async () => {
      const response = await api.get(
        `/admin/agencies/${agencyId}`
      )

      return response.data.data
    },

    enabled: Boolean(agencyId),
    staleTime: 0,
  })

  const [rejecting, setRejecting] = useState(false)
  const [reason, setReason] = useState('')

  const [inviteFormOpen, setInviteFormOpen] = useState(false)
  const [inviteeName, setInviteeName] = useState('')
  const [inviteePhone, setInviteePhone] = useState('')
  const [inviteeEmail, setInviteeEmail] = useState('')
  const [invitationUrl, setInvitationUrl] = useState('')

  const invitationMutation = useMutation({
    mutationFn: async () => {
      const response = await api.post(
        `/admin/agencies/${agencyId}/admin-invitations`,
        {
          invitee_name: inviteeName.trim(),
          invitee_phone: inviteePhone.trim(),
          invitee_email: inviteeEmail.trim() || null,
        }
      )

      return response.data.data
    },
    onSuccess: (invitation) => {
      setInvitationUrl(invitation.invitation_url || '')
      setInviteFormOpen(false)
      toast.success(
        isEN
          ? 'Agency Admin invitation created. Share the link with the invited person.'
          : 'Ubutumire bwa Agency Admin bwakozwe. Sangiza uwo watumiye iyi link.'
      )
    },
    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
        (isEN
          ? 'Could not create the Agency Admin invitation.'
          : 'Ntibyashobotse gukora ubutumire bwa Agency Admin.')
      )
    },
  })

  function handleCreateInvitation(event) {
    event.preventDefault()

    if (inviteeName.trim().length < 2) {
      toast.error(isEN ? 'Enter the manager’s full name.' : 'Andika amazina y’umuyobozi.')
      return
    }

    if (!inviteePhone.trim()) {
      toast.error(isEN ? 'Enter the manager’s phone number.' : 'Andika telefone y’umuyobozi.')
      return
    }

    invitationMutation.mutate()
  }

  async function copyInvitationUrl() {
    if (!invitationUrl) return

    try {
      await navigator.clipboard.writeText(invitationUrl)
      toast.success(isEN ? 'Invitation link copied.' : 'Link y’ubutumire yakoporowe.')
    } catch {
      toast.error(
        isEN
          ? 'Could not copy automatically. Select and copy the link manually.'
          : 'Ntibyashobotse kuyikoporora. Hitamo link uyikoporore n’intoki.'
      )
    }
  }

  const text = {
    details: isEN ? 'Agency details' : 'Amakuru y’ikigo',
    loading: isEN ? 'Loading details...' : 'Turimo gufungura amakuru...',
    error: isEN ? 'Unable to load agency details.' : 'Ntibyashobotse kubona amakuru y’ikigo.',
    name: isEN ? 'Agency name' : 'Izina ry’ikigo',
    registration: isEN ? 'Registration number' : 'Numero yo kwiyandikisha',
    phone: isEN ? 'Phone' : 'Telefone',
    email: isEN ? 'Email' : 'Imeyili',
    address: isEN ? 'Address' : 'Aho giherereye',
    status: isEN ? 'Current status' : 'Imiterere yacyo',
    registeredBy: isEN ? 'Registered by' : 'Uwacyandikishije',
    reviewedBy: isEN ? 'Reviewed by' : 'Uwagisuzumye',
    registeredAt: isEN ? 'Registration date' : 'Itariki cyiyandikishirije',
    reviewedAt: isEN ? 'Review date' : 'Itariki cyasuzumwe',
    rejectionReason: isEN ? 'Rejection reason' : 'Impamvu cyanzwe',
    approve: isEN ? 'Approve agency' : 'Emeza ikigo',
    reject: isEN ? 'Reject agency' : 'Anga ikigo',
    suspend: isEN ? 'Suspend agency' : 'Hagarika ikigo',
    reactivate: isEN ? 'Reactivate agency' : 'Ongera wemerere ikigo',
    reason: isEN ? 'Reason for rejection' : 'Impamvu yo kwanga ikigo',
    reasonPlaceholder: isEN ? 'Explain why this agency is being rejected...' : 'Sobanura impamvu iki kigo cyangwa...',
    cancel: isEN ? 'Cancel' : 'Hagarika',
    confirmReject: isEN ? 'Confirm rejection' : 'Emeza ko ikigo cyanzwe',
    close: isEN ? 'Close' : 'Funga',
    noValue: isEN ? 'Not provided' : 'Ntabwo byatanzwe',
    inviteAdmin: isEN ? 'Invite Agency Admin' : 'Tumira Agency Admin',
    inviteName: isEN ? 'Manager full name' : 'Amazina y’umuyobozi',
    invitePhone: isEN ? 'Manager phone number' : 'Telefone y’umuyobozi',
    inviteEmail: isEN ? 'Email (optional)' : 'Imeyili (si ngombwa)',
    createInvitation: isEN ? 'Create invitation' : 'Kora ubutumire',
    creatingInvitation: isEN ? 'Creating...' : 'Turimo gukora...',
    invitationLink: isEN ? 'Invitation link' : 'Link y’ubutumire',
    invitationExpires: isEN
      ? 'This link expires in 24 hours. It is not emailed automatically; share it securely with the invited manager.'
      : 'Iyi link irangira nyuma y’amasaha 24. Ntiyoherezwa kuri email ubwayo; yisangize umuyobozi mu buryo bwizewe.',
  }

  function handleReject() {
    if (reason.trim().length < 10) {
      toast.error(
        isEN
          ? 'Please provide at least 10 characters.'
          : 'Andika impamvu ifite nibura inyuguti 10.'
      )
      return
    }

    onAction('reject', agencyId, reason.trim())
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0D1626]">

        {/* HEADER */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0D1626] sm:p-6">

          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-3 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
              <Building2 size={22} />
            </div>

            <div>
              <h2 className="font-bold">{text.details}</h2>
              <p className="text-xs text-slate-400">
                {agencyId}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={text.close}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X size={21} />
          </button>

        </div>

        {/* CONTENT */}
        <div className="p-5 sm:p-6">

          {isPending && (
            <div className="flex items-center justify-center gap-3 py-16 text-slate-500">
              <LoaderCircle size={22} className="animate-spin" />
              {text.loading}
            </div>
          )}

          {isError && (
            <div className="py-12 text-center text-red-600">
              <AlertCircle className="mx-auto mb-3" size={28} />
              {text.error}
            </div>
          )}

          {data && (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

                <h3 className="text-xl font-extrabold">
                  {data.name}
                </h3>

                <StatusBadge
                  status={data.status}
                  isEN={isEN}
                />

              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                {[
                  {
                    label: text.registration,
                    value: data.registration_number,
                    icon: FileText,
                  },
                  {
                    label: text.phone,
                    value: data.phone,
                    icon: Phone,
                  },
                  {
                    label: text.email,
                    value: data.email,
                    icon: Mail,
                  },
                  {
                    label: text.address,
                    value: data.address,
                    icon: MapPin,
                  },
                  {
                    label: text.registeredBy,
                    value: data.created_by_name,
                    icon: Building2,
                  },
                  {
                    label: text.reviewedBy,
                    value: data.reviewed_by_name,
                    icon: CheckCircle2,
                  },
                  {
                    label: text.registeredAt,
                    value: formatDate(data.created_at),
                    icon: CalendarDays,
                  },
                  {
                    label: text.reviewedAt,
                    value: formatDate(data.reviewed_at),
                    icon: Clock3,
                  },
                ].map((item) => {
                  const Icon = item.icon

                  return (
                    <div
                      key={item.label}
                      className="rounded-xl border border-slate-200 p-4 dark:border-slate-800"
                    >
                      <div className="mb-2 flex items-center gap-2 text-xs text-slate-500">
                        <Icon size={15} />
                        {item.label}
                      </div>

                      <p className="break-words text-sm font-semibold">
                        {item.value || text.noValue}
                      </p>
                    </div>
                  )
                })}

              </div>

              {data.rejection_reason && (
                <div className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 dark:border-red-500/20 dark:bg-red-500/5">

                  <p className="mb-2 text-sm font-bold text-red-700 dark:text-red-400">
                    {text.rejectionReason}
                  </p>

                  <p className="text-sm leading-6 text-red-700 dark:text-red-300">
                    {data.rejection_reason}
                  </p>

                </div>
              )}

              {/* REJECTION FORM */}
              {rejecting && data.status === 'pending' && (
                <div className="mt-6 rounded-2xl border border-red-200 bg-red-50/50 p-4 dark:border-red-500/20 dark:bg-red-500/5">

                  <label className="mb-2 block text-sm font-bold">
                    {text.reason}
                  </label>

                  <textarea
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                    rows={3}
                    minLength={10}
                    maxLength={2000}
                    placeholder={text.reasonPlaceholder}
                    className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm outline-none focus:border-red-500 dark:border-slate-700 dark:bg-[#101E32]"
                  />

                  <div className="mt-3 flex flex-wrap justify-end gap-2">

                    <button
                      type="button"
                      onClick={() => {
                        setRejecting(false)
                        setReason('')
                      }}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700"
                    >
                      {text.cancel}
                    </button>

                    <button
                      type="button"
                      onClick={handleReject}
                      disabled={actionPending}
                      className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white disabled:opacity-50"
                    >
                      {actionPending ? '...' : text.confirmReject}
                    </button>

                  </div>

                </div>
              )}

              {/* AGENCY ADMIN INVITATION FORM */}
              {inviteFormOpen && data.status === 'approved' && (
                <form
                  onSubmit={handleCreateInvitation}
                  className="mt-6 space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-500/20 dark:bg-blue-500/5"
                >
                  <div>
                    <h3 className="font-bold">
                      {text.inviteAdmin}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                      {isEN
                        ? 'Invite a new person to manage this approved agency. The person will create their account using the secure invitation link.'
                        : 'Tumira umuntu mushya ucunge iki kigo cyemejwe. Azakora konti ye akoresheje link y’ubutumire.'}
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block text-sm font-semibold">
                      {text.inviteName}
                      <input
                        type="text"
                        required
                        minLength={2}
                        maxLength={150}
                        autoComplete="name"
                        value={inviteeName}
                        onChange={(event) => setInviteeName(event.target.value)}
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]"
                      />
                    </label>

                    <label className="block text-sm font-semibold">
                      {text.invitePhone}
                      <input
                        type="tel"
                        required
                        maxLength={25}
                        autoComplete="tel"
                        value={inviteePhone}
                        onChange={(event) => setInviteePhone(event.target.value)}
                        placeholder="+250..."
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]"
                      />
                    </label>

                    <label className="block text-sm font-semibold sm:col-span-2">
                      {text.inviteEmail}
                      <input
                        type="email"
                        maxLength={190}
                        autoComplete="email"
                        value={inviteeEmail}
                        onChange={(event) => setInviteeEmail(event.target.value)}
                        className="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-3 text-sm font-normal outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]"
                      />
                    </label>
                  </div>

                  <p className="text-xs leading-5 text-amber-700 dark:text-amber-400">
                    {isEN
                      ? 'Use a phone number that does not already have a GendaCom account. Existing accounts currently need a separate assignment flow.'
                      : 'Koresha telefone itarafungurwaho konti ya GendaCom. Konti zisanzweho zisaba ubundi buryo bwo guhabwa uburenganzira.'}
                  </p>

                  <div className="flex flex-wrap justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setInviteFormOpen(false)}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold dark:border-slate-700"
                    >
                      {text.cancel}
                    </button>
                    <button
                      type="submit"
                      disabled={invitationMutation.isPending}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      <UserPlus size={16} />
                      {invitationMutation.isPending
                        ? text.creatingInvitation
                        : text.createInvitation}
                    </button>
                  </div>
                </form>
              )}

              {/* GENERATED INVITATION LINK */}
              {invitationUrl && (
                <div className="mt-6 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/60 p-4 dark:border-emerald-500/20 dark:bg-emerald-500/5">
                  <div>
                    <h3 className="font-bold text-emerald-800 dark:text-emerald-300">
                      {text.invitationLink}
                    </h3>
                    <p className="mt-1 text-xs leading-5 text-slate-600 dark:text-slate-400">
                      {text.invitationExpires}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      readOnly
                      value={invitationUrl}
                      aria-label={text.invitationLink}
                      onFocus={(event) => event.target.select()}
                      className="min-w-0 flex-1 rounded-xl border border-emerald-200 bg-white px-3 py-3 text-xs text-slate-700 outline-none dark:border-emerald-500/20 dark:bg-[#101E32] dark:text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={copyInvitationUrl}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white hover:bg-emerald-700"
                    >
                      <Copy size={16} />
                      {isEN ? 'Copy link' : 'Koporora link'}
                    </button>
                  </div>
                </div>
              )}

              {/* ACTIONS */}
              <div className="mt-6 flex flex-wrap gap-3 border-t border-slate-200 pt-6 dark:border-slate-800">

                {data.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={() => onAction('approve', agencyId)}
                      className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 size={17} />
                      {text.approve}
                    </button>

                    {!rejecting && (
                      <button
                        type="button"
                        disabled={actionPending}
                        onClick={() => setRejecting(true)}
                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-red-700 disabled:opacity-50"
                      >
                        <XCircle size={17} />
                        {text.reject}
                      </button>
                    )}
                  </>
                )}

                {data.status === 'approved' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setInvitationUrl('')
                        setInviteFormOpen((open) => !open)
                      }}
                      className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
                    >
                      <UserPlus size={17} />
                      {text.inviteAdmin}
                    </button>

                    <button
                      type="button"
                      disabled={actionPending}
                      onClick={() => onAction('suspend', agencyId)}
                      className="inline-flex items-center gap-2 rounded-xl bg-amber-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-amber-700 disabled:opacity-50"
                    >
                      <Ban size={17} />
                      {text.suspend}
                    </button>
                  </>
                )}

                {data.status === 'suspended' && (
                  <button
                    type="button"
                    disabled={actionPending}
                    onClick={() => onAction('reactivate', agencyId)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    <RotateCcw size={17} />
                    {text.reactivate}
                  </button>
                )}

              </div>
            </>
          )}

        </div>
      </div>
    </div>
  )
}

// ==========================================
// MAIN PAGE
// ==========================================

function AgenciesManagementPage() {
  const { language } = useLanguage()
  const isEN = language === 'EN'

  const queryClient = useQueryClient()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [page, setPage] = useState(1)
  const [selectedAgencyId, setSelectedAgencyId] = useState(null)

  const limit = 10

  const text = {
    title: isEN ? 'Agencies Management' : 'Imicungire y’ibigo',
    description: isEN
      ? 'Review, approve and manage registered bus agencies.'
      : 'Suzuma, emeza kandi ucunge ibigo by’imodoka byiyandikishije.',

    search: isEN ? 'Search agencies...' : 'Shakisha ikigo...',
    all: isEN ? 'All agencies' : 'Ibigo byose',
    pending: isEN ? 'Pending' : 'Birategereje',
    approved: isEN ? 'Approved' : 'Byemejwe',
    rejected: isEN ? 'Rejected' : 'Byanzwe',
    suspended: isEN ? 'Suspended' : 'Byahagaritswe',

    agency: isEN ? 'Agency' : 'Ikigo',
    registration: isEN ? 'Registration No.' : 'Numero yo kwiyandikisha',
    phone: isEN ? 'Phone' : 'Telefone',
    date: isEN ? 'Date registered' : 'Itariki cyiyandikishirije',
    agencyStatus: isEN ? 'Status' : 'Imiterere',
    action: isEN ? 'Action' : 'Igikorwa',

    view: isEN ? 'View details' : 'Reba amakuru',
    loading: isEN ? 'Loading agencies...' : 'Turimo gushaka ibigo...',
    error: isEN ? 'Unable to load agencies.' : 'Ntibyashobotse kubona ibigo.',
    retry: isEN ? 'Try again' : 'Ongera ugerageze',
    empty: isEN ? 'No agencies found.' : 'Nta bigo bibonetse.',
    refresh: isEN ? 'Refresh' : 'Ongera uvugurure',
    previous: isEN ? 'Previous' : 'Ibanjirije',
    next: isEN ? 'Next' : 'Ikurikira',
    showing: isEN ? 'Showing' : 'Hagaragajwe',
    of: isEN ? 'of' : 'muri',

    approveSuccess: isEN ? 'Agency approved successfully.' : 'Agency yemejwe neza.',
    rejectSuccess: isEN ? 'Agency rejected successfully.' : 'Agency yangiwe neza.',
    suspendSuccess: isEN ? 'Agency suspended successfully.' : 'Agency yahagaritswe neza.',
    reactivateSuccess: isEN ? 'Agency reactivated successfully.' : 'Agency yongeye kwemererwa.',
    actionError: isEN ? 'The operation could not be completed.' : 'Igikorwa nticyashobotse.',

    confirmApprove: isEN
      ? 'Are you sure you want to approve this agency?'
      : 'Uremeza ko ushaka kwemeza iki kigo?',
    confirmSuspend: isEN
      ? 'Are you sure you want to suspend this agency?'
      : 'Uremeza ko ushaka guhagarika iki kigo?',
    confirmReactivate: isEN
      ? 'Are you sure you want to reactivate this agency?'
      : 'Uremeza ko ushaka kongera kwemerera iki kigo?',
  }

  // =====================================
  // LOAD AGENCIES
  // =====================================

  const {
    data: response,
    isPending,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: [
      'admin-agencies',
      search,
      status,
      page,
    ],

    queryFn: async () => {
      const result = await api.get('/admin/agencies', {
        params: {
          page,
          limit,
          status,
          search,
        },
      })

      return result.data
    },

    placeholderData: (previousData) => previousData,
    staleTime: 15000,
  })

  // =====================================
  // AGENCY ACTION MUTATION
  // =====================================

  const actionMutation = useMutation({
    mutationFn: async ({
      action,
      agencyId,
      reason,
    }) => {
      const endpoints = {
        approve: `/admin/agencies/${agencyId}/approve`,
        reject: `/admin/agencies/${agencyId}/reject`,
        suspend: `/admin/agencies/${agencyId}/suspend`,
        reactivate: `/admin/agencies/${agencyId}/reactivate`,
      }

      const body = action === 'reject'
        ? { rejection_reason: reason }
        : {}

      const result = await api.patch(
        endpoints[action],
        body
      )

      return {
        ...result.data,
        action,
      }
    },

    onSuccess: (result, variables) => {
      const messages = {
        approve: text.approveSuccess,
        reject: text.rejectSuccess,
        suspend: text.suspendSuccess,
        reactivate: text.reactivateSuccess,
      }

      toast.success(messages[result.action] || result.message)

      queryClient.invalidateQueries({
        queryKey: ['admin-agencies'],
      })

      queryClient.invalidateQueries({
        queryKey: ['admin-agency-details', variables.agencyId],
      })

      queryClient.invalidateQueries({
        queryKey: ['admin-dashboard'],
      })

    },

    onError: (error) => {
      toast.error(
        error.response?.data?.message ||
        text.actionError
      )
    },
  })

  // =====================================
  // ACTION HANDLER
  // =====================================

  function runAction(action, agencyId, reason = '') {
    const confirmations = {
      approve: text.confirmApprove,
      suspend: text.confirmSuspend,
      reactivate: text.confirmReactivate,
    }

    if (
      confirmations[action] &&
      !window.confirm(confirmations[action])
    ) {
      return
    }

    actionMutation.mutate({
      action,
      agencyId,
      reason,
    })
  }

  const agencies = response?.data || []
  const pagination = response?.pagination || {}

  // =====================================
  // PAGE UI
  // =====================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-6">

      {/* HEADER */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">

        <div>
          <div className="mb-2 flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
            <Building2 size={17} />
            {isEN ? 'Management' : 'Imicungire'}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {text.title}
          </h1>

          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {text.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => refetch()}
          disabled={isFetching}
          className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-[#0D1626] dark:hover:bg-slate-800"
        >
          <RefreshCw
            size={17}
            className={isFetching ? 'animate-spin' : ''}
          />
          {text.refresh}
        </button>

      </div>

      {/* SUMMARY */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">

        {[
          {
            label: text.all,
            value: response?.pagination?.total,
            color: 'blue',
          },
          {
            label: text.pending,
            value: status === 'pending' ? pagination.total : undefined,
            color: 'amber',
          },
          {
            label: text.approved,
            value: status === 'approved' ? pagination.total : undefined,
            color: 'emerald',
          },
          {
            label: text.suspended,
            value: status === 'suspended' ? pagination.total : undefined,
            color: 'slate',
          },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1626]"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {item.label}
            </p>

            <p className="mt-2 text-2xl font-extrabold">
              {item.value === undefined
                ? '--'
                : formatCount(item.value)}
            </p>
          </div>
        ))}

      </div>

      {/* FILTERS */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0D1626]">

        <div className="grid gap-4 lg:grid-cols-[1fr_230px]">

          <div className="relative">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
            />

            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(1)
              }}
              placeholder={text.search}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-4 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-[#101E32]"
            />

          </div>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value)
              setPage(1)
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-[#101E32]"
          >
            <option value="all">{text.all}</option>
            <option value="pending">{text.pending}</option>
            <option value="approved">{text.approved}</option>
            <option value="rejected">{text.rejected}</option>
            <option value="suspended">{text.suspended}</option>
          </select>

        </div>

      </div>

      {/* LOADING */}
      {isPending && (
        <div className="flex items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-20 text-sm text-slate-500 dark:border-slate-800 dark:bg-[#0D1626]">
          <LoaderCircle className="animate-spin" size={22} />
          {text.loading}
        </div>
      )}

      {/* ERROR */}
      {isError && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-500/20 dark:bg-red-500/5">

          <AlertCircle
            size={30}
            className="mx-auto text-red-500"
          />

          <p className="mt-3 font-bold text-red-700 dark:text-red-400">
            {text.error}
          </p>

          <p className="mt-2 text-sm text-red-600 dark:text-red-300">
            {error?.response?.data?.message || ''}
          </p>

          <button
            type="button"
            onClick={() => refetch()}
            className="mt-5 rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white"
          >
            {text.retry}
          </button>

        </div>
      )}

      {/* TABLE */}
      {!isPending && !isError && (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0D1626]">

          <div className="overflow-x-auto">

            <table className="w-full min-w-[850px] text-left">

              <thead className="bg-slate-50 text-xs uppercase tracking-wider text-slate-400 dark:bg-slate-900/50">

                <tr>
                  <th className="px-5 py-4 font-semibold">
                    {text.agency}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.registration}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.phone}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.date}
                  </th>

                  <th className="px-5 py-4 font-semibold">
                    {text.agencyStatus}
                  </th>

                  <th className="px-5 py-4 text-right font-semibold">
                    {text.action}
                  </th>
                </tr>

              </thead>

              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">

                {agencies.length > 0 ? (
                  agencies.map((agency) => (
                    <tr
                      key={agency.id}
                      className="transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >

                      <td className="px-5 py-4">

                        <div className="flex items-center gap-3">

                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
                            <Building2 size={19} />
                          </div>

                          <div>
                            <p className="text-sm font-bold">
                              {agency.name}
                            </p>

                            <p className="mt-1 text-xs text-slate-400">
                              {agency.created_by_name || '--'}
                            </p>
                          </div>

                        </div>

                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                        {agency.registration_number || '--'}
                      </td>

                      <td className="px-5 py-4 text-sm text-slate-500 dark:text-slate-400">
                        {agency.phone}
                      </td>

                      <td className="px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
                        {formatDate(agency.created_at)}
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge
                          status={agency.status}
                          isEN={isEN}
                        />
                      </td>

                      <td className="px-5 py-4 text-right">

                        <button
                          type="button"
                          onClick={() => setSelectedAgencyId(agency.id)}
                          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold transition hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700 dark:border-slate-700 dark:hover:bg-blue-500/10 dark:hover:text-blue-400"
                        >
                          <Eye size={15} />
                          {text.view}
                        </button>

                      </td>

                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-5 py-16 text-center"
                    >
                      <Building2
                        size={32}
                        className="mx-auto text-slate-300 dark:text-slate-600"
                      />

                      <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">
                        {text.empty}
                      </p>
                    </td>
                  </tr>
                )}

              </tbody>

            </table>

          </div>

          {/* PAGINATION */}
          <div className="flex flex-col justify-between gap-4 border-t border-slate-200 p-4 sm:flex-row sm:items-center dark:border-slate-800">

            <p className="text-xs text-slate-500 dark:text-slate-400">
              {text.showing} {agencies.length} {text.of} {pagination.total || 0}
            </p>

            <div className="flex items-center justify-end gap-2">

              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((value) => value - 1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
              >
                {text.previous}
              </button>

              <span className="px-2 text-xs text-slate-500">
                {pagination.page || 1} / {pagination.totalPages || 1}
              </span>

              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-700"
              >
                {text.next}
              </button>

            </div>

          </div>

        </div>
      )}

      {/* DETAILS MODAL */}
      {selectedAgencyId && (
        <AgencyDetails
          agencyId={selectedAgencyId}
          onClose={() => setSelectedAgencyId(null)}
          onAction={runAction}
          actionPending={actionMutation.isPending}
          actionName={actionMutation.variables?.action}
          isEN={isEN}
        />
      )}

    </div>
  )
}

// ==========================================
// FORMAT COUNT
// ==========================================

function formatCount(value) {
  return new Intl.NumberFormat().format(Number(value || 0))
}

export default AgenciesManagementPage