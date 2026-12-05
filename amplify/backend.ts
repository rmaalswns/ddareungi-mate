import { defineBackend } from '@aws-amplify/backend'
import { data } from './data/resource'

// DDareungi Mate 백엔드 (기획서 9·13·19번)
// - data: DynamoDB(신고·즐겨찾기) + AppSync GraphQL (공개 API 키)
//
// 서울 따릉이 실시간 프록시 함수(seoul-bike)는 서울 API 키(Secret)가 준비된 뒤
// 다시 추가한다. 지금은 저장 기능(완료 기준 ②)만 먼저 배포한다.
defineBackend({
  data,
})
