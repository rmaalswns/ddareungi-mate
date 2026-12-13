import { useState } from 'react'
import { X } from 'lucide-react'
import {
  signInEmail,
  signUpEmail,
  confirmSignUpCode,
  resendCode,
} from '@/lib/auth'
import { syncRides } from '@/lib/rides'
import { syncFavorites } from '@/lib/favorites'

type Mode = 'signin' | 'signup' | 'confirm'

// Cognito 영어 오류 메시지를 사용자 친화적인 한글로 변환
function friendlyError(raw: string): string {
  const m = raw || ''
  if (/lowercase/i.test(m)) return '비밀번호에 영어 소문자를 포함해 주세요.'
  if (/uppercase/i.test(m)) return '비밀번호에 영어 대문자를 포함해 주세요.'
  if (/numeric|number/i.test(m)) return '비밀번호에 숫자를 포함해 주세요.'
  if (/symbol|special/i.test(m)) return '비밀번호에 특수문자(!@#$ 등)를 포함해 주세요.'
  if (/not long enough|at least 8|minimum length/i.test(m)) return '비밀번호는 8자 이상이어야 합니다.'
  if (/conform with policy/i.test(m)) return '비밀번호는 8자 이상이며 영어 대문자·소문자·숫자를 포함해야 합니다.'
  if (/UsernameExistsException|already exists|account with the given email/i.test(m)) return '이미 가입된 이메일입니다. 로그인해 주세요.'
  if (/Incorrect username or password|NotAuthorized/i.test(m)) return '이메일 또는 비밀번호가 올바르지 않습니다.'
  if (/User does not exist|UserNotFound/i.test(m)) return '가입되지 않은 이메일입니다. 먼저 회원가입해 주세요.'
  if (/CodeMismatch|Invalid verification code/i.test(m)) return '인증코드가 올바르지 않습니다. 다시 확인해 주세요.'
  if (/ExpiredCode|expired/i.test(m)) return '인증코드가 만료되었어요. 코드를 다시 받아 주세요.'
  if (/Invalid email|valid email/i.test(m)) return '올바른 이메일 형식을 입력해 주세요.'
  if (/LimitExceeded|limit exceeded|Attempt limit/i.test(m)) return '시도가 많아 잠시 후 다시 시도해 주세요.'
  return m || '처리 중 오류가 발생했습니다.'
}

// 로그인/가입 모달 (선택형 로그인)
// 가입 → 이메일 인증코드 확인 → 로그인. 로그인 성공 시 데이터를 계정 기준으로 다시 동기화.
export function AuthModal({ onClose, onLoggedIn }: { onClose: () => void; onLoggedIn: () => void }) {
  const [mode, setMode] = useState<Mode>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  function reset(next: Mode) {
    setMode(next)
    setErr('')
    setMsg('')
  }

  async function afterLogin() {
    // 로그인되면 계정(owner) 기준으로 데이터 다시 동기화
    await Promise.allSettled([syncRides(), syncFavorites()])
    onLoggedIn()
    onClose()
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErr(''); setMsg('')
    try {
      await signInEmail(email.trim(), password)
      await afterLogin()
    } catch (e2) {
      const m = e2 instanceof Error ? e2.message : '로그인에 실패했습니다.'
      // 미확인 계정이면 코드 확인 단계로 유도
      if (/confirm|not confirmed|UserNotConfirmed/i.test(m)) {
        setMsg('이메일 인증이 필요합니다. 받은 코드를 입력해 주세요.')
        reset('confirm')
      } else {
        setErr(friendlyError(m))
      }
    } finally {
      setBusy(false)
    }
  }

  async function handleSignUp(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErr(''); setMsg('')
    try {
      await signUpEmail(email.trim(), password)
      setMsg('가입 확인 코드를 이메일로 보냈어요. 코드를 입력해 주세요.')
      reset('confirm')
    } catch (e2) {
      setErr(friendlyError(e2 instanceof Error ? e2.message : '가입에 실패했습니다.'))
    } finally {
      setBusy(false)
    }
  }

  async function handleConfirm(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true); setErr(''); setMsg('')
    try {
      await confirmSignUpCode(email.trim(), code.trim())
      // 확인 후 자동 로그인 시도(비번이 남아 있으면)
      if (password) {
        await signInEmail(email.trim(), password)
        await afterLogin()
      } else {
        setMsg('인증 완료! 이제 로그인해 주세요.')
        reset('signin')
      }
    } catch (e2) {
      setErr(friendlyError(e2 instanceof Error ? e2.message : '코드 확인에 실패했습니다.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-0 sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="w-full max-w-app rounded-t-card bg-white p-5 sm:rounded-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold text-ink">
            {mode === 'signin' ? '로그인' : mode === 'signup' ? '회원가입' : '이메일 인증'}
          </h2>
          <button type="button" onClick={onClose} aria-label="닫기" className="text-sub">
            <X size={20} />
          </button>
        </div>

        {mode === 'signin' && (
          <form className="flex flex-col gap-3" onSubmit={handleSignIn}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" className="input" autoComplete="email" required />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호" className="input" autoComplete="current-password" required />
            <button type="submit" disabled={busy} className="rounded-pill bg-primary py-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? '로그인 중…' : '로그인'}
            </button>
            <button type="button" onClick={() => reset('signup')} className="text-xs text-sub">
              계정이 없으신가요? <span className="font-semibold text-primary">회원가입</span>
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <form className="flex flex-col gap-3" onSubmit={handleSignUp}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="이메일" className="input" autoComplete="email" required />
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="비밀번호" className="input" autoComplete="new-password" required minLength={8} />
            <p className="-mt-1 text-[11px] text-sub">
              비밀번호는 <b>8자 이상</b>, <b>영어 대문자·소문자·숫자·특수문자</b>를 모두 포함해야 해요. (예: Test1234!)
            </p>
            <button type="submit" disabled={busy} className="rounded-pill bg-primary py-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? '처리 중…' : '가입하고 인증코드 받기'}
            </button>
            <button type="button" onClick={() => reset('signin')} className="text-xs text-sub">
              이미 계정이 있으신가요? <span className="font-semibold text-primary">로그인</span>
            </button>
          </form>
        )}

        {mode === 'confirm' && (
          <form className="flex flex-col gap-3" onSubmit={handleConfirm}>
            <p className="text-xs text-sub">{email}로 보낸 인증코드를 입력해 주세요.</p>
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder="인증코드 6자리" className="input" inputMode="numeric" required />
            <button type="submit" disabled={busy} className="rounded-pill bg-primary py-3 text-sm font-semibold text-white disabled:opacity-60">
              {busy ? '확인 중…' : '인증 완료'}
            </button>
            <button type="button" onClick={() => { void resendCode(email.trim()); setMsg('코드를 다시 보냈어요.') }} className="text-xs font-semibold text-primary">
              코드 다시 받기
            </button>
          </form>
        )}

        {msg && <p className="mt-3 text-xs text-primary-dark">{msg}</p>}
        {err && <p className="mt-3 text-xs text-danger">{err}</p>}

        <p className="mt-4 text-[11px] text-sub">
          로그인은 선택입니다. 로그인하지 않아도 앱을 쓸 수 있고, 로그인하면 라이딩 기록·즐겨찾기가
          계정에 저장되어 다른 기기에서도 이어집니다.
        </p>
      </div>
    </div>
  )
}
