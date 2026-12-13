import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Route as RouteIcon, AlertTriangle, History, Plus, Trash2, Camera, Play, Square, Pause, LocateFixed, Search, X, Check } from 'lucide-react'
import { Segmented } from '@/components/Segmented'
import { BarChart } from '@/components/BarChart'
import { WeatherCard } from '@/components/WeatherCard'
import { SectionHeader } from '@/components/SectionHeader'
import { useStations } from '@/hooks/useStations'
import { useLocalData } from '@/hooks/useLocalData'
import { useRideTracker } from '@/hooks/useRideTracker'
import { searchStations } from '@/lib/search'
import { recommendRoutes } from '@/lib/routes'
import { getRides, getRideStats, addRide, deleteRide, syncRides, RIDES_EVENT } from '@/lib/rides'
import { getReports, addReport, deleteReport, syncReports, REPORTS_EVENT, ISSUE_LABELS } from '@/lib/reports'
import type { BikeIssue, Station } from '@/types'

type Tab = 'route' | 'weather' | 'report' | 'record'

const TABS: { value: Tab; label: string }[] = [
  { value: 'route', label: '경로' },
  { value: 'weather', label: '날씨' },
  { value: 'report', label: '신고' },
  { value: 'record', label: '기록' },
]

export default function RidingPage() {
  const [params, setParams] = useSearchParams()
  const tabParam = params.get('tab')
  const tab: Tab = (['route', 'weather', 'report', 'record'] as Tab[]).includes(tabParam as Tab)
    ? (tabParam as Tab)
    : 'route'

  function setTab(t: Tab) {
    const p = new URLSearchParams(params)
    p.set('tab', t)
    setParams(p, { replace: true })
  }

  return (
    <div className="flex flex-1 flex-col p-4">
      <h1 className="mb-3 text-xl font-bold text-ink">라이딩</h1>
      <Segmented value={tab} options={TABS} onChange={setTab} />
      <div className="mt-4">
        {tab === 'route' && <RouteTab />}
        {tab === 'weather' && <WeatherTab />}
        {tab === 'report' && <ReportTab />}
        {tab === 'record' && <RecordTab />}
      </div>
    </div>
  )
}

/* ───────── 경로 (기획서 7번) ───────── */
function RouteTab() {
  const { stations } = useStations()
  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')

  const from = stations.find((s) => s.stationId === fromId)
  const to = stations.find((s) => s.stationId === toId)
  const routes = useMemo(
    () => (from && to ? recommendRoutes(from, to) : []),
    [from, to],
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="card flex flex-col gap-3">
        <StationSelect label="출발 대여소" stations={stations} value={fromId} onChange={setFromId} placeholder="출발지를 고르세요" />
        <StationSelect label="도착 대여소" stations={stations} value={toId} onChange={setToId} placeholder="목적지를 고르세요" />
      </div>

      {!from || !to ? (
        <p className="card text-sm text-sub">출발·도착 대여소를 고르면 3가지 경로를 추천해요.</p>
      ) : (
        <>
          <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
            경로·시간·거리는 직선거리 기반 <b>추정값</b>이에요. 실제 도로·안전 정보가 확인된 값이 아닙니다.
          </p>
          <div className="flex flex-col gap-2">
            {routes.map((r) => (
              <div key={r.kind} className="card">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-ink">{r.label}</h3>
                  <span className="text-sm text-sub">
                    {r.distanceKm}km · 약 {r.durationMin}분
                  </span>
                </div>
                <ul className="mt-2 space-y-1">
                  {r.features.map((f, i) => (
                    <li key={i} className="flex items-start gap-1.5 text-xs text-sub">
                      <RouteIcon size={12} className="mt-0.5 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

/* ───────── 날씨 (기획서 8번) ───────── */
function WeatherTab() {
  return (
    <div className="flex flex-col gap-3">
      <WeatherCard />
      <p className="card text-xs text-sub">
        날씨 데이터로 라이딩 적합도를 평가합니다. 실제 날씨 API 키가 연결되지 않으면 데모 날씨로
        표시되며, 카드의 배지로 데모 여부를 확인할 수 있어요.
      </p>
    </div>
  )
}

/* ───────── 자전거 상태 신고 (기획서 9번) ───────── */
function ReportTab() {
  const { stations } = useStations()
  const [reports] = useLocalData(getReports, REPORTS_EVENT)

  // 진입 시 백엔드(DynamoDB)에서 다른 기기의 신고까지 동기화
  useEffect(() => {
    void syncReports()
  }, [])
  const [stationId, setStationId] = useState('')
  const [bikeNo, setBikeNo] = useState('')
  const [issue, setIssue] = useState<BikeIssue>('brake')
  const [detail, setDetail] = useState('')
  const [photo, setPhoto] = useState<string | undefined>()
  const [msg, setMsg] = useState('')

  function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setPhoto(typeof reader.result === 'string' ? reader.result : undefined)
    reader.readAsDataURL(file)
  }

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!stationId || !bikeNo.trim()) {
      setMsg('대여소와 자전거 번호를 입력해 주세요.')
      return
    }
    void addReport({ stationId, bikeNo: bikeNo.trim(), issue, detail: detail.trim(), photoDataUrl: photo })
    setBikeNo('')
    setDetail('')
    setPhoto(undefined)
    setMsg('신고가 등록되었어요. 감사합니다!')
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="rounded-xl bg-warning/10 px-3 py-2 text-xs text-warning">
        서울시 공식 고장 신고 시스템과는 별개인 <b>앱 자체 신고 데이터</b>예요. 다른 이용자와 공유됩니다.
      </p>

      <form className="card flex flex-col gap-3" onSubmit={submit}>
        <StationSelect label="대여소" stations={stations} value={stationId} onChange={setStationId} placeholder="대여소를 고르세요" />
        <Field label="자전거 번호">
          <input value={bikeNo} onChange={(e) => setBikeNo(e.target.value)} placeholder="예: SPB-12345" className="input" />
        </Field>
        <Field label="문제 유형">
          <select value={issue} onChange={(e) => setIssue(e.target.value as BikeIssue)} className="input">
            {Object.entries(ISSUE_LABELS).map(([k, v]) => (
              <option key={k} value={k}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="상세 설명 (선택)">
          <textarea value={detail} onChange={(e) => setDetail(e.target.value)} rows={2} className="input" placeholder="어떤 상태인지 적어 주세요" />
        </Field>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-primary">
          <Camera size={16} /> 사진 첨부 (선택)
          <input type="file" accept="image/*" onChange={onPhoto} className="hidden" />
        </label>
        {photo && <img src={photo} alt="첨부 미리보기" className="max-h-40 rounded-xl object-cover" />}
        <button type="submit" className="rounded-pill bg-primary py-3 text-sm font-semibold text-white">신고 등록</button>
        {msg && <p className="text-xs text-primary-dark">{msg}</p>}
      </form>

      <div>
        <SectionHeader title={`신고 내역 (${reports.length})`} />
        {reports.length === 0 ? (
          <p className="card text-sm text-sub">아직 등록된 신고가 없어요.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {reports.map((r) => {
              const st = stations.find((s) => s.stationId === r.stationId)
              return (
                <div key={r.id} className="card">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">
                        <AlertTriangle size={14} className="mr-1 inline text-warning" />
                        {ISSUE_LABELS[r.issue]}
                      </p>
                      <p className="mt-0.5 text-xs text-sub">
                        {st?.name ?? r.stationId} · 자전거 {r.bikeNo}
                      </p>
                    </div>
                    <button type="button" onClick={() => void deleteReport(r.id)} aria-label="신고 삭제" className="text-sub">
                      <Trash2 size={15} />
                    </button>
                  </div>
                  {r.detail && <p className="mt-2 text-sm text-ink">{r.detail}</p>}
                  {r.photoDataUrl && <img src={r.photoDataUrl} alt="신고 사진" className="mt-2 max-h-40 rounded-xl object-cover" />}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

/* ───────── 라이딩 기록 (기획서 10번) ───────── */
function RecordTab() {
  const { stations } = useStations()
  const [rides] = useLocalData(getRides, RIDES_EVENT)
  const stats = useMemo(() => getRideStats(rides), [rides])
  const [open, setOpen] = useState(false)

  // 진입 시 백엔드(DynamoDB)에서 이 기기의 라이딩 기록을 동기화
  useEffect(() => {
    void syncRides()
  }, [])

  const weekly = useMemo(() => buildWeekly(rides), [rides])

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat label="누적 거리" value={`${stats.totalKm}`} unit="km" />
        <Stat label="누적 횟수" value={`${stats.count}`} unit="회" />
        <Stat label="평균 거리" value={`${stats.avgKm}`} unit="km" />
      </div>

      <div className="card">
        <SectionHeader title="주간 라이딩 거리 (km)" />
        <BarChart data={weekly} unit="" />
      </div>

      {/* GPS 실시간 라이딩 트래킹 */}
      <RideTracker />

      <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center justify-center gap-1.5 rounded-pill bg-primary py-3 text-sm font-semibold text-white">
        <Plus size={16} /> 직접 기록 추가
      </button>

      {open && <RideForm stations={stations} onDone={() => setOpen(false)} />}

      <div>
        <SectionHeader title={`최근 기록 (${rides.length})`} />
        {rides.length === 0 ? (
          <p className="card text-sm text-sub">아직 기록이 없어요. 실제 대여 기록 API가 없으면 직접 추가할 수 있어요.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {rides.map((r) => (
              <div key={r.id} className="card flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {r.fromStation || '출발'} → {r.toStation || '도착'}
                  </p>
                  <p className="mt-0.5 text-xs text-sub">
                    {new Date(r.date).toLocaleDateString('ko-KR')} · {r.distanceKm}km · {r.durationMin}분 · 약 {r.calories}kcal
                  </p>
                </div>
                <button type="button" onClick={() => void deleteRide(r.id)} aria-label="기록 삭제" className="text-sub">
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
        <p className="mt-2 text-[11px] text-sub">칼로리는 거리 기반 추정값입니다.</p>
      </div>

      <div className="flex items-center gap-1 text-xs text-sub">
        <History size={12} /> 기록은 이 기기에 저장됩니다(localStorage).
      </div>
    </div>
  )
}

/* ───────── GPS 실시간 라이딩 트래킹 ───────── */
function RideTracker() {
  const t = useRideTracker()
  const [savedMsg, setSavedMsg] = useState('')

  function fmtTime(sec: number) {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }

  function handleStop() {
    const result = t.stop()
    if (result) {
      void addRide({
        date: new Date().toISOString(),
        fromStation: '',
        toStation: '',
        distanceKm: result.distanceKm,
        durationMin: result.durationMin,
      })
      setSavedMsg(`라이딩 기록 저장: ${result.distanceKm}km · ${result.durationMin}분`)
    } else {
      setSavedMsg('이동 거리가 거의 없어 저장하지 않았어요.')
    }
    t.reset()
  }

  const active = t.state === 'tracking' || t.state === 'paused'

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-1.5 font-semibold text-ink">
          <LocateFixed size={16} className="text-primary" /> GPS 라이딩 측정
        </h3>
        {active && (
          <span className={`pill ${t.wakeLockActive ? 'bg-primary-light text-primary' : 'bg-black/5 text-sub'}`}>
            {t.wakeLockActive ? '화면 꺼짐 방지 켜짐' : '측정 중'}
          </span>
        )}
      </div>

      {active ? (
        <>
          <div className="grid grid-cols-2 gap-2 text-center">
            <div className="rounded-xl bg-bg px-2 py-3">
              <p className="text-2xl font-bold leading-none text-ink">{t.distanceKm}<span className="text-xs font-medium text-sub"> km</span></p>
              <p className="mt-1 text-[11px] text-sub">이동 거리</p>
            </div>
            <div className="rounded-xl bg-bg px-2 py-3">
              <p className="text-2xl font-bold leading-none text-ink">{fmtTime(t.durationSec)}</p>
              <p className="mt-1 text-[11px] text-sub">경과 시간</p>
            </div>
          </div>

          <div className="flex gap-2">
            {t.state === 'tracking' ? (
              <button type="button" onClick={t.pause} className="flex flex-1 items-center justify-center gap-1.5 rounded-pill bg-black/5 py-3 text-sm font-semibold text-ink">
                <Pause size={16} /> 일시정지
              </button>
            ) : (
              <button type="button" onClick={t.resume} className="flex flex-1 items-center justify-center gap-1.5 rounded-pill bg-primary-light py-3 text-sm font-semibold text-primary">
                <Play size={16} /> 다시 시작
              </button>
            )}
            <button type="button" onClick={handleStop} className="flex flex-1 items-center justify-center gap-1.5 rounded-pill bg-danger py-3 text-sm font-semibold text-white">
              <Square size={16} /> 종료·저장
            </button>
          </div>

          <p className="text-[11px] text-sub">
            {t.accuracyMeters != null ? `GPS 정확도 약 ${Math.round(t.accuracyMeters)}m · ` : ''}
            화면이 꺼지거나 다른 앱으로 전환하면 측정이 멈춥니다(웹 제약). 측정 중에는 화면을 켜 두세요.
          </p>
        </>
      ) : (
        <>
          <button type="button" onClick={t.start} className="flex items-center justify-center gap-1.5 rounded-pill bg-primary py-3 text-sm font-semibold text-white">
            <Play size={16} /> 라이딩 시작 (GPS 측정)
          </button>
          <p className="text-[11px] text-sub">
            시작하면 실제 이동 거리와 시간을 GPS로 자동 측정해 종료 시 기록으로 저장합니다. 실외에서 위치를 켜고 사용하세요.
          </p>
        </>
      )}

      {t.error && <p className="text-xs text-danger">{t.error}</p>}
      {savedMsg && <p className="text-xs text-primary-dark">{savedMsg}</p>}
    </div>
  )
}

function RideForm({ stations, onDone }: { stations: Station[]; onDone: () => void }) {
  const today = new Date().toISOString().slice(0, 10)
  const [date, setDate] = useState(today)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [km, setKm] = useState('')
  const [min, setMin] = useState('')
  const [err, setErr] = useState('')

  function submit(e: React.FormEvent) {
    e.preventDefault()
    const dist = parseFloat(km)
    const dur = parseInt(min, 10)
    if (!(dist > 0) || !(dur > 0)) {
      setErr('거리와 시간을 0보다 큰 숫자로 입력해 주세요.')
      return
    }
    void addRide({ date: new Date(date).toISOString(), fromStation: from, toStation: to, distanceKm: dist, durationMin: dur })
    onDone()
  }

  const names = stations.map((s) => s.name)

  return (
    <form className="card flex flex-col gap-3" onSubmit={submit}>
      <Field label="날짜">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" />
      </Field>
      <Field label="출발 (선택)">
        <input list="st-names" value={from} onChange={(e) => setFrom(e.target.value)} className="input" placeholder="대여소 이름" />
      </Field>
      <Field label="도착 (선택)">
        <input list="st-names" value={to} onChange={(e) => setTo(e.target.value)} className="input" placeholder="대여소 이름" />
      </Field>
      <datalist id="st-names">
        {names.map((n) => <option key={n} value={n} />)}
      </datalist>
      <div className="flex gap-2">
        <Field label="거리(km)"><input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} className="input" placeholder="3.2" /></Field>
        <Field label="시간(분)"><input inputMode="numeric" value={min} onChange={(e) => setMin(e.target.value)} className="input" placeholder="18" /></Field>
      </div>
      <button type="submit" className="rounded-pill bg-primary py-3 text-sm font-semibold text-white">저장</button>
      {err && <p className="text-xs text-danger">{err}</p>}
    </form>
  )
}

/* ───────── 공용 소품 ───────── */
// 대여소가 많아(수천 개) 드롭다운으로는 고르기 어렵다.
// 이름·번호로 검색해 좁혀서 고르는 방식으로 제공한다.
function StationSelect({ label, stations, value, onChange, placeholder }: { label: string; stations: Station[]; value: string; onChange: (v: string) => void; placeholder?: string }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)

  const selected = stations.find((s) => s.stationId === value)

  const matches = useMemo(() => {
    if (!query.trim()) return stations.slice(0, 20)
    return searchStations(stations, query).slice(0, 20)
  }, [stations, query])

  // 이미 선택된 상태: 선택 결과 + "변경" 버튼
  if (selected && !open) {
    return (
      <Field label={label}>
        <div className="flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2">
          <Check size={15} className="shrink-0 text-primary" />
          <span className="min-w-0 flex-1 truncate text-sm text-ink">{selected.name}</span>
          <button
            type="button"
            onClick={() => { setQuery(''); setOpen(true) }}
            className="shrink-0 text-xs font-medium text-primary"
          >
            변경
          </button>
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="선택 해제"
            className="shrink-0 text-sub"
          >
            <X size={15} />
          </button>
        </div>
      </Field>
    )
  }

  return (
    <Field label={label}>
      <div className="relative">
        <div className="flex items-center gap-2 rounded-xl border border-black/10 bg-white px-3 py-2">
          <Search size={15} className="shrink-0 text-sub" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setOpen(true) }}
            onFocus={() => setOpen(true)}
            placeholder={placeholder || '대여소 이름 또는 번호 검색'}
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-sub"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="검색어 지우기" className="shrink-0 text-sub">
              <X size={15} />
            </button>
          )}
        </div>

        {open && (
          <div className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-xl border border-black/10 bg-white shadow-card">
            {matches.length === 0 ? (
              <p className="px-3 py-3 text-xs text-sub">
                ‘{query}’에 해당하는 대여소가 없어요.
              </p>
            ) : (
              <>
                {matches.map((s) => (
                  <button
                    key={s.stationId}
                    type="button"
                    onClick={() => { onChange(s.stationId); setOpen(false); setQuery('') }}
                    className="flex w-full flex-col items-start gap-0.5 border-b border-black/5 px-3 py-2 text-left last:border-b-0 hover:bg-primary-light/40"
                  >
                    <span className="text-sm text-ink">{s.name}</span>
                    <span className="text-[11px] text-sub">
                      {s.stationId} · 자전거 {s.bikesAvailable}대
                    </span>
                  </button>
                ))}
                {!query.trim() && stations.length > matches.length && (
                  <p className="px-3 py-2 text-[11px] text-sub">
                    검색어를 입력하면 더 정확히 찾을 수 있어요.
                  </p>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </Field>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-1 flex-col gap-1 text-sm">
      <span className="font-medium text-ink">{label}</span>
      {children}
    </label>
  )
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  return (
    <div className="card px-2 py-3">
      <p className="text-lg font-bold leading-none text-ink">{value}<span className="text-xs font-medium text-sub"> {unit}</span></p>
      <p className="mt-1 text-[11px] text-sub">{label}</p>
    </div>
  )
}

function buildWeekly(rides: { date: string; distanceKm: number }[]): { label: string; value: number }[] {
  const now = new Date()
  const days: { label: string; value: number }[] = []
  const names = ['일', '월', '화', '수', '목', '금', '토']
  for (let i = 6; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(now.getDate() - i)
    d.setHours(0, 0, 0, 0)
    const next = new Date(d)
    next.setDate(d.getDate() + 1)
    const km = rides
      .filter((r) => {
        const rd = new Date(r.date)
        return rd >= d && rd < next
      })
      .reduce((s, r) => s + r.distanceKm, 0)
    days.push({ label: names[d.getDay()], value: Math.round(km * 10) / 10 })
  }
  return days
}
