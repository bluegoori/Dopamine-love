import { useEffect, useMemo, useRef, useState } from 'react';
import { BarChart3, CalendarDays, Download, Home, Music2, Plus, Ticket, Upload, X, Trash2, Pencil } from 'lucide-react';

type Category = 'concert' | 'baseball';
type ConcertType = '콘서트' | '팬미팅' | '뮤지컬/연극' | '페스티벌' | '기타';
type Entry = {
  id: string; category: Category; date: string; year: number; month: number;
  venue: string; region: string; seatInfo: string; ticketPrice: number; companions: string; memo: string;
  title?: string; artist?: string; concertType?: ConcertType;
  team?: string; opponent?: string; homeAway?: '홈'|'원정'; result?: '승'|'패'|'무'; myScore?: number; opponentScore?: number;
};
type Tab = 'home'|'concerts'|'baseball'|'calendar'|'stats';
const STORAGE_KEY = 'dopamine_love_entries_v1';
const CONCERT_TYPES: ConcertType[] = ['콘서트','팬미팅','뮤지컬/연극','페스티벌','기타'];
const fmt = (n:number) => new Intl.NumberFormat('ko-KR').format(n) + '원';
const dateLabel = (s:string) => { const [y,m,d]=s.split('-'); return `${y}.${m}.${d}`; };
const today = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };

// Migrate older records that were saved before the concert type was written to storage.
const normalizeEntry = (raw: any): Entry => {
  const date = typeof raw?.date === 'string' ? raw.date : today();
  const category: Category = raw?.category === 'baseball' ? 'baseball' : 'concert';
  const validTypes = CONCERT_TYPES as string[];
  const concertType: ConcertType = validTypes.includes(raw?.concertType) ? raw.concertType : '콘서트';
  return {
    ...raw,
    id: String(raw?.id ?? `entry-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
    category, date,
    year: Number(raw?.year) || Number(date.slice(0, 4)) || new Date().getFullYear(),
    month: Number(raw?.month) || Number(date.slice(5, 7)) || new Date().getMonth() + 1,
    venue: String(raw?.venue ?? ''), region: String(raw?.region ?? '서울'),
    seatInfo: String(raw?.seatInfo ?? ''), ticketPrice: Math.max(0, Number(raw?.ticketPrice) || 0),
    companions: String(raw?.companions ?? '혼자'), memo: String(raw?.memo ?? ''),
    ...(category === 'concert' ? { concertType } : {}),
  } as Entry;
};

export default function App() {
  const [entries,setEntries] = useState<Entry[]>(()=>{ try { const v=localStorage.getItem(STORAGE_KEY); const parsed=v?JSON.parse(v):[]; return Array.isArray(parsed)?parsed.map(normalizeEntry):[]; } catch { return []; } });
  const [tab,setTab] = useState<Tab>('home');
  const [year,setYear] = useState(new Date().getFullYear());
  const [modal,setModal] = useState(false);
  const [editing,setEditing] = useState<Entry|null>(null);
  const [detail,setDetail] = useState<Entry|null>(null);
  const [filter,setFilter] = useState<'전체'|ConcertType>('전체');
  const [query,setQuery] = useState('');
  const [calendarMonth,setCalendarMonth] = useState(new Date().getMonth()+1);
  const [calendarFilter,setCalendarFilter] = useState<'전체'|'공연'|'야구'>('전체');
  const [selectedDate,setSelectedDate] = useState(today());
  const [statsMonth,setStatsMonth] = useState(new Date().getMonth()+1);
  const [statsCategory,setStatsCategory] = useState<Category>('concert');
  const importRef = useRef<HTMLInputElement>(null);
  useEffect(()=>{ localStorage.setItem(STORAGE_KEY,JSON.stringify(entries)); },[entries]);
  const years = useMemo(()=>Array.from(new Set([new Date().getFullYear(),...entries.map(e=>e.year)])).sort((a,b)=>b-a),[entries]);
  const yearEntries = entries.filter(e=>e.year===year).sort((a,b)=>b.date.localeCompare(a.date));
  const concerts = yearEntries.filter(e=>e.category==='concert');
  const games = yearEntries.filter(e=>e.category==='baseball');
  const spend = yearEntries.reduce((s,e)=>s+e.ticketPrice,0);
  const concertSpend = concerts.reduce((s,e)=>s+e.ticketPrice,0);
  const baseballSpend = games.reduce((s,e)=>s+e.ticketPrice,0);
  const venueCount = new Set(yearEntries.map(e=>e.venue.trim()).filter(Boolean)).size;
  const monthEntries = yearEntries.filter(e=>Number(e.date.slice(5,7))===calendarMonth && (calendarFilter==='전체'||(calendarFilter==='공연'?e.category==='concert':e.category==='baseball')));
  const selectedEntries = yearEntries.filter(e=>e.date===selectedDate && (calendarFilter==='전체'||(calendarFilter==='공연'?e.category==='concert':e.category==='baseball')));
  const firstWeekday = new Date(year,calendarMonth-1,1).getDay();
  const daysInMonth = new Date(year,calendarMonth,0).getDate();
  const calendarCells = [...Array(firstWeekday).fill(0),...Array.from({length:daysInMonth},(_,i)=>i+1)];
  const monthlyStats = Array.from({length:12},(_,i)=>{
    const items=yearEntries.filter(e=>Number(e.date.slice(5,7))===i+1);
    return {month:i+1,concerts:items.filter(e=>e.category==='concert').length,games:items.filter(e=>e.category==='baseball').length,spend:items.reduce((sum,e)=>sum+e.ticketPrice,0)};
  });
  const selectedStatsEntries=yearEntries.filter(e=>Number(e.date.slice(5,7))===statsMonth&&e.category===statsCategory);
  const maxMonthlyCount=Math.max(1,...monthlyStats.map(m=>m.concerts+m.games));
  const openForm = (category:Category='concert', entry:Entry|null=null)=>{setEditing(entry ? normalizeEntry(entry) : ({id:'',category,date:today(),year,month:new Date().getMonth()+1,venue:'',region:'서울',seatInfo:'',ticketPrice:0,companions:'혼자',memo:'',...(category==='concert'?{concertType:'콘서트' as ConcertType}:{})} as Entry));setModal(true);};
  const save = (e:Entry)=>{ setEntries(prev=>editing?.id?prev.map(x=>x.id===editing.id?e:x):[{...e,id:`${e.category[0]}-${Date.now()}`},...prev]); setModal(false);setEditing(null); };
  const remove = (id:string)=>{if(confirm('이 기록을 삭제할까요?')){setEntries(p=>p.filter(e=>e.id!==id));setDetail(null);}};
  const exportData=()=>{const blob=new Blob([JSON.stringify({app:'Dopamine-love',version:1,exportedAt:new Date().toISOString(),entries},null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`dopamine-love-backup-${today()}.json`;a.click();URL.revokeObjectURL(a.href);};
  const importData=(file?:File)=>{if(!file)return;const r=new FileReader();r.onload=()=>{try{const data=JSON.parse(String(r.result));const list=Array.isArray(data)?data:data.entries;if(!Array.isArray(list))throw new Error();if(confirm(`백업 기록 ${list.length}개를 가져올까요? 기존 기록에 추가됩니다.`)){setEntries(prev=>[...list.filter((x:Entry)=>x&&x.id&&!prev.some(p=>p.id===x.id)).map(normalizeEntry),...prev]);alert('백업을 가져왔어요.');}}catch{alert('올바른 Dopamine-love 백업 파일이 아닙니다.');}};r.readAsText(file);};
  const nav:[Tab,string,any][]=[['home','홈',Home],['concerts','공연',Music2],['baseball','야구',Ticket],['calendar','캘린더',CalendarDays],['stats','통계',BarChart3]];
  const cards=(items:Entry[])=>items.length?<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map(e=><button key={e.id} onClick={()=>setDetail(e)} className="rounded-2xl border border-white/10 bg-[#17171c] p-4 text-left transition hover:border-[#D8B884]/50"><div className="mb-2 flex items-center justify-between text-xs text-[#b8a98f]"><span>{e.category==='concert'?(e.concertType??'콘서트'):'야구 직관'}</span><span>{dateLabel(e.date)}</span></div><h3 className="text-base font-semibold text-[#f5f1e9]">{e.category==='concert'?e.title:`${e.team} vs ${e.opponent}`}</h3><p className="mt-1 text-sm text-[#c7c2b8]">{e.category==='concert'?e.artist:`${e.result} · ${e.myScore}:${e.opponentScore}`}</p><p className="mt-3 text-xs text-[#99948b]">{e.venue} · {e.region}</p><div className="mt-3 border-t border-white/10 pt-2 text-right text-xs text-[#d8b884]">{fmt(e.ticketPrice)}</div></button>)}</div>:<div className="rounded-2xl border border-dashed border-white/15 px-5 py-12 text-center text-sm text-[#9c988f]">아직 기록이 없어요. 첫 번째 추억을 남겨볼까요?</div>;
  return <div className="min-h-screen bg-[#0c0c0e] pb-24 text-[#f3f1ec] md:pb-8"><aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-white/10 bg-[#111114] p-5 md:flex"><button onClick={()=>setTab('home')} className="text-left"><div className="font-serif text-2xl tracking-wide">Dopamine-love</div><div className="mt-1 text-[10px] tracking-[.22em] text-[#b8a98f]">MY MOMENTS ARCHIVE</div></button><div className="mt-8 text-xs text-[#99948b]">기록 연도</div><div className="mt-2 flex flex-wrap gap-1">{years.map(y=><button key={y} onClick={()=>setYear(y)} className={`rounded-lg px-3 py-2 text-xs ${year===y?'bg-[#d8b884] text-black':'bg-white/5 text-[#aaa]'}`}>{y}</button>)}</div><nav className="mt-8 space-y-1">{nav.map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-sm ${tab===id?'bg-white/10 text-[#d8b884]':'text-[#aaa] hover:bg-white/5'}`}><Icon size={17}/>{label}</button>)}</nav><div className="mt-auto space-y-2"><button onClick={()=>openForm(tab==='baseball'?'baseball':'concert')} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#d8b884] py-3 text-sm font-semibold text-[#17130d]"><Plus size={17}/> 새 기록 추가</button><button onClick={exportData} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-xs text-[#bbb]"><Download size={14}/> 백업 내보내기</button><button onClick={()=>importRef.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-2.5 text-xs text-[#bbb]"><Upload size={14}/> 백업 가져오기</button></div></aside>
  <main className="mx-auto max-w-6xl px-4 pt-5 md:ml-60 md:px-8 md:pt-9"><header className="mb-7 flex items-center justify-between"><div><div className="font-serif text-2xl tracking-wide md:hidden">Dopamine-love</div><h1 className="mt-1 text-xl font-semibold md:text-2xl">{({home:'나의 아카이브',concerts:'공연 기록',baseball:'야구 직관',calendar:'관람 캘린더',stats:'기록 통계'} as Record<Tab,string>)[tab]}</h1><p className="mt-1 text-xs text-[#99948b]">{year}년, 좋아하는 순간들을 모아요.</p></div><div className="flex items-center gap-2"><select value={year} onChange={e=>setYear(Number(e.target.value))} className="rounded-lg border border-white/10 bg-[#17171c] px-2 py-2 text-xs md:hidden">{years.map(y=><option key={y}>{y}</option>)}</select><button title="백업 내보내기" aria-label="백업 내보내기" onClick={exportData} className="rounded-xl border border-white/10 bg-[#17171c] p-2.5 text-[#d8b884] md:hidden"><Download size={18}/></button><button title="백업 가져오기" aria-label="백업 가져오기" onClick={()=>importRef.current?.click()} className="rounded-xl border border-white/10 bg-[#17171c] p-2.5 text-[#d8b884] md:hidden"><Upload size={18}/></button><button onClick={()=>openForm(tab==='baseball'?'baseball':'concert')} aria-label="새 기록 추가" className="rounded-xl bg-[#d8b884] p-2.5 text-black md:hidden"><Plus size={19}/></button></div></header>
  {tab==='home'&&<><div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">{[['공연',concerts.length],['야구 직관',games.length],['전체 기록',yearEntries.length],['티켓 지출',fmt(spend)]].map(([k,v])=><div key={String(k)} className="rounded-2xl border border-white/10 bg-[#17171c] p-4"><div className="text-xs text-[#99948b]">{k}</div><div className="mt-2 text-xl font-semibold text-[#e0c18f]">{v}</div></div>)}</div><div className="mb-3 flex items-center justify-between"><h2 className="font-semibold">최근 기록</h2><button onClick={()=>setTab('calendar')} className="text-xs text-[#d8b884]">전체 보기 →</button></div>{cards(yearEntries.slice(0,6))}</>}
  {tab==='concerts'&&<><div className="mb-4 flex flex-wrap gap-2">{(['전체',...CONCERT_TYPES] as const).map(t=><button key={t} onClick={()=>setFilter(t)} className={`rounded-full px-3 py-2 text-xs ${filter===t?'bg-[#d8b884] text-black':'bg-[#19191e] text-[#aaa]'}`}>{t}</button>)}</div><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="공연명, 아티스트, 장소 검색" className="mb-4 w-full rounded-xl border border-white/10 bg-[#17171c] px-4 py-3 text-sm outline-none focus:border-[#d8b884]"/>{cards(concerts.filter(e=>(filter==='전체'||(e.concertType??'콘서트')===filter)&&`${e.title} ${e.artist} ${e.venue}`.toLowerCase().includes(query.toLowerCase())))}</>}
  {tab==='baseball'&&cards(games)}
  {tab==='calendar'&&<section className="grid gap-4 lg:grid-cols-[1.15fr_.85fr]">
    <div className="rounded-2xl border border-white/10 bg-[#17171c] p-3 sm:p-4">
      <div className="mb-4 flex items-center justify-between">
        <button aria-label="이전 달" onClick={()=>{if(calendarMonth===1){setCalendarMonth(12);setYear(y=>y-1);setSelectedDate(`${year-1}-12-01`);}else{setCalendarMonth(m=>m-1);setSelectedDate(`${year}-${String(calendarMonth-1).padStart(2,'0')}-01`);}}} className="rounded-xl border border-white/10 p-2.5 text-[#bbb]">‹</button>
        <div className="text-center"><h2 className="text-lg font-semibold">{year}년 {calendarMonth}월</h2><p className="mt-1 text-[11px] text-[#99948b]">활동 {monthEntries.length}건</p></div>
        <button aria-label="다음 달" onClick={()=>{if(calendarMonth===12){setCalendarMonth(1);setYear(y=>y+1);setSelectedDate(`${year+1}-01-01`);}else{setCalendarMonth(m=>m+1);setSelectedDate(`${year}-${String(calendarMonth+1).padStart(2,'0')}-01`);}}} className="rounded-xl border border-white/10 p-2.5 text-[#bbb]">›</button>
      </div>
      <div className="mb-3 flex justify-end gap-3 text-[10px]"><span className="text-[#d8b884]">● 공연</span><span className="text-[#7fb093]">● 야구 직관</span></div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-[#88847c]">{['일','월','화','수','목','금','토'].map((d,i)=><div key={d} className={`py-2 ${i===0?'text-[#c77b7b]':''}`}>{d}</div>)}
      {calendarCells.map((day,i)=>{if(!day)return <div key={'blank-'+i} className="min-h-12 sm:min-h-16"/>;const ds=`${year}-${String(calendarMonth).padStart(2,'0')}-${String(day).padStart(2,'0')}`;const dayItems=yearEntries.filter(e=>e.date===ds&&(calendarFilter==='전체'||(calendarFilter==='공연'?e.category==='concert':e.category==='baseball')));const active=selectedDate===ds;return <button key={ds} onClick={()=>setSelectedDate(ds)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl border px-1 py-2 text-xs sm:min-h-16 ${active?'border-[#d8b884]/60 bg-white/5':'border-transparent hover:bg-white/5'}`}><span className={active?'font-semibold text-[#d8b884]':'text-[#b8b3aa]'}>{day}</span><span className="flex min-h-1.5 gap-1">{dayItems.some(e=>e.category==='concert')&&<i className="h-1.5 w-1.5 rounded-full bg-[#d8b884]"/>}{dayItems.some(e=>e.category==='baseball')&&<i className="h-1.5 w-1.5 rounded-full bg-[#7fb093]"/>}</span></button>})}</div>
    </div>
    <div className="min-w-0">
      <div className="mb-3 flex justify-end gap-1 rounded-xl bg-[#17171c] p-1">{(['전체','공연','야구'] as const).map(f=><button key={f} onClick={()=>setCalendarFilter(f)} className={`rounded-lg px-3 py-2 text-xs ${calendarFilter===f?'bg-white/10 text-[#d8b884]':'text-[#999]'}`}>{f}</button>)}</div>
      <h2 className="mb-3 text-base font-semibold">{calendarMonth}월 {selectedDate.slice(-2)}일 일정</h2>
      {selectedEntries.length?<div className="space-y-2">{selectedEntries.map(e=><button key={e.id} onClick={()=>setDetail(e)} className="w-full rounded-xl border border-white/10 bg-[#17171c] p-3 text-left"><div className={`text-[11px] ${e.category==='concert'?'text-[#d8b884]':'text-[#7fb093]'}`}>{e.category==='concert'?'공연 · '+(e.concertType??'콘서트'):'야구 직관'}</div><div className="mt-1 text-sm font-semibold">{e.category==='concert'?e.title:`${e.team} vs ${e.opponent}`}</div><div className="mt-1 text-xs text-[#99948b]">{e.category==='concert'?e.artist:`${e.result} · ${e.myScore}:${e.opponentScore}`} · {e.venue}</div><div className="mt-2 text-right text-xs text-[#d8b884]">{fmt(e.ticketPrice)}</div></button>)}</div>:<div className="rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-xs text-[#88847c]">선택한 날짜에 일정이 없습니다.</div>}
    </div>
  </section>}
  {tab==='stats'&&<div className="space-y-4">
    <section className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
      {[{label:'연간 공연',value:concerts.length+'회',sub:fmt(concertSpend),tone:'text-[#d8b884]'},{label:'연간 야구 직관',value:games.length+'회',sub:`승 ${games.filter(e=>e.result==='승').length} · 패 ${games.filter(e=>e.result==='패').length} · 무 ${games.filter(e=>e.result==='무').length}`,tone:'text-[#7fb093]'},{label:'연간 총 지출',value:fmt(spend),sub:'공연 + 야구 티켓',tone:'text-[#f3f1ec]'},{label:'방문 공간',value:venueCount+'곳',sub:'중복 제외 장소 수',tone:'text-[#f3f1ec]'}].map(c=><div key={c.label} className="rounded-xl border border-white/10 bg-[#17171c] p-3"><div className="text-xs text-[#99948b]">{c.label}</div><div className={`mt-2 break-words text-lg font-semibold ${c.tone}`}>{c.value}</div><div className="mt-1 text-[10px] text-[#88847c]">{c.sub}</div></div>)}
    </section>
    <section className="rounded-xl border border-white/10 bg-[#17171c] p-3.5"><div className="flex items-center justify-between text-sm"><h2 className="font-semibold">티켓 지출 비중</h2><span className="text-xs text-[#aaa]">총 {fmt(spend)}</span></div><div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/5"><div className="bg-[#d8b884]" style={{width:`${spend?concertSpend/spend*100:0}%`}}/><div className="bg-[#7fb093]" style={{width:`${spend?baseballSpend/spend*100:0}%`}}/></div><div className="mt-3 grid grid-cols-2 gap-3 text-xs"><div><div className="text-[#d8b884]">공연 · {spend?Math.round(concertSpend/spend*100):0}%</div><div className="mt-1">{fmt(concertSpend)}</div></div><div><div className="text-[#7fb093]">야구 직관 · {spend?Math.round(baseballSpend/spend*100):0}%</div><div className="mt-1">{fmt(baseballSpend)}</div></div></div></section>
    <section className="rounded-xl border border-white/10 bg-[#17171c] p-3.5"><div className="flex items-center justify-between gap-2"><div><h2 className="text-sm font-semibold">{year}년 월별 활동 빈도</h2><p className="mt-1 text-[10px] text-[#99948b]">월을 선택하면 해당 월 지출과 기록을 확인합니다.</p></div><div className="flex gap-2 text-[10px]"><span className="text-[#d8b884]">● 공연</span><span className="text-[#7fb093]">● 야구</span></div></div><div className="mt-3 rounded-lg bg-[#101013] px-3 py-2 text-xs"><b>{statsMonth}월</b> · 총 {monthlyStats[statsMonth-1].concerts+monthlyStats[statsMonth-1].games}회 · 공연 {monthlyStats[statsMonth-1].concerts} · 야구 {monthlyStats[statsMonth-1].games} · {fmt(monthlyStats[statsMonth-1].spend)}</div><div className="mt-3 grid grid-cols-12 items-end gap-1 border-t border-white/5 pt-3">{monthlyStats.map(m=><button key={m.month} onClick={()=>setStatsMonth(m.month)} className="flex min-w-0 flex-col items-center gap-1"><div className={`flex h-20 w-full items-end justify-center gap-0.5 rounded-t ${statsMonth===m.month?'bg-white/5':''}`}><i className="w-1/2 rounded-t bg-[#d8b884]" style={{height:`${m.concerts?Math.max(5,m.concerts/maxMonthlyCount*100):2}%`}}/><i className="w-1/2 rounded-t bg-[#7fb093]" style={{height:`${m.games?Math.max(5,m.games/maxMonthlyCount*100):2}%`}}/></div><span className={`text-[10px] ${statsMonth===m.month?'text-[#d8b884]':'text-[#777]'}`}>{m.month}</span></button>)}</div></section>
    <section>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div><h2 className="text-sm font-semibold">상세 분석</h2><p className="mt-1 text-[10px] text-[#99948b]">{year}년 공연과 야구 직관 기록을 월별로 나누어 살펴봅니다.</p></div>
        <div className="flex rounded-xl border border-white/10 bg-[#17171c] p-1">
          <button onClick={()=>setStatsCategory('concert')} className={`rounded-lg px-3 py-2 text-[10px] ${statsCategory==='concert'?'bg-white/10 text-[#d8b884]':'text-[#999]'}`}>공연 통계 ({concerts.length})</button>
          <button onClick={()=>setStatsCategory('baseball')} className={`rounded-lg px-3 py-2 text-[10px] ${statsCategory==='baseball'?'bg-white/10 text-[#7fb093]':'text-[#999]'}`}>야구 통계 ({games.length})</button>
        </div>
      </div>
      <div className="rounded-xl border border-white/10 bg-[#17171c] p-3.5">
        <div className="mb-3 flex items-center justify-between text-xs"><b>월별 {statsCategory==='concert'?'공연 관람':'야구 직관'} 내역</b><span className="text-[#999]">{yearEntries.filter(e=>e.category===statsCategory).length}회 · {fmt(yearEntries.filter(e=>e.category===statsCategory).reduce((sum,e)=>sum+e.ticketPrice,0))}</span></div>
        {Array.from({length:12},(_,i)=>i+1).map(month=>{
          const items=yearEntries.filter(e=>Number(e.date.slice(5,7))===month&&e.category===statsCategory).sort((a,b)=>a.date.localeCompare(b.date));
          if(!items.length)return null;
          const total=items.reduce((sum,e)=>sum+e.ticketPrice,0);
          return <div key={month} className="border-b border-white/5 py-3 last:border-0">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs"><div><b className={statsCategory==='concert'?'text-[#d8b884]':'text-[#7fb093]'}>{month}월</b><span className="ml-2 text-[#99948b]">{items.length}회</span></div><span className="text-[#c9c2b7]">{fmt(total)}</span></div>
            <div className="space-y-2">{items.map(e=><button key={e.id} onClick={()=>setDetail(e)} className="flex w-full items-center justify-between gap-3 rounded-lg bg-[#101013] p-3 text-left hover:bg-white/5">
              <div className="min-w-0"><div className="truncate text-xs font-medium">{e.category==='concert'?<>{e.title} <span className="ml-1 text-[#aaa49a]">{e.artist}</span></>:<>{e.team} vs {e.opponent}</>}</div><div className="mt-1 truncate text-[10px] text-[#99948b]">{dateLabel(e.date)} · {e.venue}</div></div>
              <span className="shrink-0 text-xs text-[#d8b884]">{fmt(e.ticketPrice)} ›</span>
            </button>)}</div>
          </div>;
        })}
        {!yearEntries.some(e=>e.category===statsCategory)&&<div className="py-8 text-center text-xs text-[#88847c]">해당 연도에 기록이 없습니다.</div>}
      </div>
    </section>
  </div>}
  <footer className="mt-10 border-t border-white/10 px-2 pb-5 pt-5 text-center"><div className="text-[10px] tracking-widest text-[#77736c]">DOPAMINE-LOVE · YOUR MOMENTS, YOUR ARCHIVE</div><div className="mt-2 text-xs text-[#aaa49a]">© 2026 블루곰이. All rights reserved.</div><div className="mt-1 text-[10px] text-[#77736c]">Made with love by 블루곰이</div></footer></main>
  <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-white/10 bg-[#111114]/95 px-2 pb-safe pt-2 backdrop-blur md:hidden">{nav.map(([id,label,Icon])=><button key={id} onClick={()=>setTab(id)} className={`flex flex-col items-center gap-1 py-2 text-[10px] ${tab===id?'text-[#d8b884]':'text-[#888]'}`}><Icon size={18}/>{label}</button>)}</nav>
  <input ref={importRef} type="file" accept="application/json,.json" className="hidden" onChange={e=>{importData(e.target.files?.[0]);e.currentTarget.value='';}}/>
  {modal&&<EntryForm entry={editing} onClose={()=>{setModal(false);setEditing(null);}} onSave={save}/>}
  {detail&&<Detail entry={detail} onClose={()=>setDetail(null)} onEdit={()=>{setDetail(null);openForm(detail.category,detail);}} onDelete={()=>remove(detail.id)}/>}
  </div>;
}

function EntryForm({entry,onClose,onSave}:{entry:Entry|null;onClose:()=>void;onSave:(e:Entry)=>void}){
 const [v,setV]=useState<Entry>(()=>entry?normalizeEntry(entry):({id:'',category:'concert',date:today(),year:new Date().getFullYear(),month:new Date().getMonth()+1,venue:'',region:'서울',seatInfo:'',ticketPrice:0,companions:'혼자',memo:'',concertType:'콘서트'} as Entry));
 const set=(k:keyof Entry,val:any)=>setV(p=>({...p,[k]:val,...(k==='date'?{year:Number(String(val).slice(0,4)),month:Number(String(val).slice(5,7))}:{})}));
 const field=(label:string,key:keyof Entry,placeholder='')=><label className="block"><span className="mb-1.5 block text-xs text-[#aaa]">{label}</span><input value={String(v[key]??'')} onChange={e=>set(key,e.target.value)} placeholder={placeholder} className="w-full rounded-xl border border-white/10 bg-[#101013] px-3 py-3 text-sm outline-none focus:border-[#d8b884]"/></label>;
 return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4"><form onSubmit={e=>{e.preventDefault();if(!v.venue.trim()||(v.category==='concert'&&(!v.title?.trim()||!v.artist?.trim()))||(v.category==='baseball'&&(!v.team?.trim()||!v.opponent?.trim()))){alert('필수 항목을 입력해 주세요.');return;}onSave(normalizeEntry({...v,ticketPrice:Math.max(0,Number(v.ticketPrice)||0)}));}} className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-t-3xl border border-white/10 bg-[#19191e] p-5 sm:rounded-3xl"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">{entry?.id?'기록 수정':'새 기록 추가'}</h2><button type="button" onClick={onClose}><X/></button></div><div className="grid grid-cols-2 gap-2">{(['concert','baseball'] as Category[]).map(c=><button type="button" onClick={()=>set('category',c)} className={`rounded-xl py-3 text-sm ${v.category===c?'bg-[#d8b884] text-black':'bg-[#101013] text-[#aaa]'}`}>{c==='concert'?'공연':'야구 직관'}</button>)}</div>{v.category==='concert'?<><label className="block"><span className="mb-1.5 block text-xs text-[#aaa]">공연 유형</span><select value={v.concertType??'콘서트'} onChange={e=>set('concertType',e.target.value)} className="w-full rounded-xl border border-white/10 bg-[#101013] px-3 py-3 text-sm">{CONCERT_TYPES.map(t=><option key={t}>{t}</option>)}</select></label>{field('공연명 *','title','공연명')}{field('아티스트 *','artist','아티스트 / 출연진')}</>:<>{field('응원 구단 *','team','구단명')}{field('상대 팀 *','opponent','상대 팀')}<div className="grid grid-cols-2 gap-3"><label className="block text-xs text-[#aaa]">홈/원정<select value={v.homeAway??'홈'} onChange={e=>set('homeAway',e.target.value)} className="mt-1.5 w-full rounded-xl bg-[#101013] p-3 text-sm"><option>홈</option><option>원정</option></select></label><label className="block text-xs text-[#aaa]">결과<select value={v.result??'승'} onChange={e=>set('result',e.target.value)} className="mt-1.5 w-full rounded-xl bg-[#101013] p-3 text-sm"><option>승</option><option>패</option><option>무</option></select></label></div><div className="grid grid-cols-2 gap-3">{field('우리 팀 점수','myScore')}{field('상대 팀 점수','opponentScore')}</div></>}<div className="grid grid-cols-2 gap-3"><label className="block"><span className="mb-1.5 block text-xs text-[#aaa]">날짜 *</span><input type="date" value={v.date} onChange={e=>set('date',e.target.value)} className="w-full rounded-xl bg-[#101013] p-3 text-sm"/></label>{field('티켓 가격 (원)','ticketPrice','0')}</div>{field(v.category==='concert'?'공연 장소 *':'경기장 *','venue','장소') }<div className="grid grid-cols-2 gap-3">{field('지역','region','서울')}{field('좌석 정보','seatInfo','예: 1층 A구역')}</div>{field('함께한 사람','companions','혼자 / 동행인') }<label className="block"><span className="mb-1.5 block text-xs text-[#aaa]">메모</span><textarea value={v.memo} onChange={e=>set('memo',e.target.value)} rows={3} className="w-full rounded-xl bg-[#101013] p-3 text-sm outline-none"/></label><button className="w-full rounded-xl bg-[#d8b884] py-3.5 text-sm font-semibold text-black">저장하기</button></form></div>;
}
function Detail({entry:e,onClose,onEdit,onDelete}:{entry:Entry;onClose:()=>void;onEdit:()=>void;onDelete:()=>void}){return <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 sm:items-center sm:p-4"><div className="w-full max-w-lg rounded-t-3xl border border-white/10 bg-[#19191e] p-5 sm:rounded-3xl"><div className="flex justify-end"><button onClick={onClose}><X/></button></div><div className="text-xs text-[#d8b884]">{e.category==='concert'?e.concertType:'야구 직관'} · {dateLabel(e.date)}</div><h2 className="mt-2 text-xl font-semibold">{e.category==='concert'?e.title:`${e.team} vs ${e.opponent}`}</h2><p className="mt-1 text-sm text-[#bbb]">{e.category==='concert'?e.artist:`${e.result} · ${e.myScore}:${e.opponentScore}`}</p><dl className="mt-5 grid grid-cols-2 gap-4 border-y border-white/10 py-4 text-sm">{[['장소',e.venue],['지역',e.region],['좌석',e.seatInfo||'-'],['티켓 가격',fmt(e.ticketPrice)],['함께한 사람',e.companions||'혼자']].map(([k,v])=><div><dt className="text-xs text-[#888]">{k}</dt><dd className="mt-1">{v}</dd></div>)}</dl>{e.memo&&<p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-[#ccc]">{e.memo}</p>}<div className="mt-6 flex gap-2"><button onClick={onEdit} className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#d8b884] py-3 text-sm font-semibold text-black"><Pencil size={15}/> 수정</button><button onClick={onDelete} className="flex items-center justify-center gap-2 rounded-xl border border-red-400/30 px-4 py-3 text-sm text-red-300"><Trash2 size={15}/> 삭제</button></div></div></div>}
