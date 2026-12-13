import { defineAuth } from '@aws-amplify/backend'

// DDareungi Mate 인증 (선택형 로그인)
// 이메일 + 비밀번호 가입/로그인, 이메일 인증코드 확인.
// 로그인하지 않아도 앱은 그대로 쓸 수 있고(기기 기반 공개 저장), 로그인하면
// 데이터가 계정(owner)에 연결돼 다른 기기에서도 같은 계정으로 공유된다.
export const auth = defineAuth({
  loginWith: {
    email: true,
  },
})
