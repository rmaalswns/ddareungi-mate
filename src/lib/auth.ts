// 인증 (Cognito, 선택형 로그인) 래퍼
// aws-amplify/auth를 얇게 감싸 로그인 상태·이메일을 앱에서 쉽게 쓰게 한다.
// Amplify 미설정(미배포) 환경에서도 깨지지 않도록 모든 호출을 try/catch로 보호한다.

import { ensureAmplify } from './amplifyClient'

export interface AuthUser {
  email: string
}

export const AUTH_EVENT = 'auth-changed'

function notifyAuthChanged() {
  window.dispatchEvent(new CustomEvent(AUTH_EVENT))
}

// 현재 로그인 사용자(없으면 null)
export async function getCurrentUser(): Promise<AuthUser | null> {
  try {
    await ensureAmplify()
    const { getCurrentUser, fetchUserAttributes } = await import('aws-amplify/auth')
    await getCurrentUser() // 로그인 안 돼 있으면 throw
    const attrs = await fetchUserAttributes()
    return { email: attrs.email ?? '' }
  } catch {
    return null
  }
}

// 회원가입 → 이메일로 인증코드 발송
export async function signUpEmail(email: string, password: string): Promise<void> {
  await ensureAmplify()
  const { signUp } = await import('aws-amplify/auth')
  await signUp({
    username: email,
    password,
    options: { userAttributes: { email } },
  })
}

// 가입 확인 (이메일로 받은 코드 입력)
export async function confirmSignUpCode(email: string, code: string): Promise<void> {
  await ensureAmplify()
  const { confirmSignUp } = await import('aws-amplify/auth')
  await confirmSignUp({ username: email, confirmationCode: code })
}

// 인증코드 재전송
export async function resendCode(email: string): Promise<void> {
  await ensureAmplify()
  const { resendSignUpCode } = await import('aws-amplify/auth')
  await resendSignUpCode({ username: email })
}

// 로그인
export async function signInEmail(email: string, password: string): Promise<void> {
  await ensureAmplify()
  const { signIn } = await import('aws-amplify/auth')
  await signIn({ username: email, password })
  notifyAuthChanged()
}

// 로그아웃
export async function signOutUser(): Promise<void> {
  await ensureAmplify()
  const { signOut } = await import('aws-amplify/auth')
  await signOut()
  notifyAuthChanged()
}
