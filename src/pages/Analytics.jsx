import { useState, useRef, useCallback } from 'react'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis } from 'recharts'

const DEMO = [
  { date: '2026-02-03', day: 2, hour: 12, type: '料理', topic: 'チキンタコス', likes: 184, comments: 23, saves: 41, reach: 1240, followers: 1820 },
  { date: '2026-02-06', day: 5, hour: 19, type: '裏側', topic: '仕込み風景', likes: 210, comments: 31, saves: 67, reach: 1580, followers: 1847 },
  { date: '2026-02-10', day: 2, hour: 11, type: '料理', topic: 'サルサ特集', likes: 156, comments: 14, saves: 28, reach: 980, followers: 1853 },
  { date: '2026-02-13', day: 5, hour: 18, type: 'お知らせ', topic: '週末限定', likes: 98, comments: 19, saves: 12, reach: 870, followers: 1860 },
  { date: '2026-02-17', day: 2, hour: 12, type: '料理', topic: '肉系タコス', likes: 267, comments: 44, saves: 89, reach: 2100, followers: 1901 },
  { date: '2026-02-20', day: 5, hour: 20, type: '裏側', topic: 'スタッフ紹介', likes: 198, comments: 52, saves: 74, reach: 1730, followers: 1934 },
  { date: '2026-02-24', day: 2, hour: 12, type: '料理', topic: '海老タコス', likes: 312, comments: 38, saves: 102, reach: 2450, followers: 1978 },
  { date: '2026-02-27', day: 5, hour: 19, type: 'お知らせ', topic: '新メニュー告知', likes: 143, comments: 27, saves: 31, reach: 1100, followers: 1989 },
  { date: '2026-03-03', day: 2, hour: 11, type: '料理', topic: '朝タコス', likes: 221, comments: 29, saves: 58, reach: 1680, followers: 2015 },
  { date: '2026-03-06', day: 5, hour: 18, type: '裏側', topic: '食材こだわり', likes: 245, comments: 61, saves: 93, reach: 1920, followers: 2048 },
]

const DAYS = ['日','月','火','水','木','金','土']
const TC = { 料理:'#f97316', 裏側:'#818cf8', お知らせ:'#10b981' }
const eg = p => +(((p.likes+p.comments+p.saves)/p.reach)*100).toFixed(2)

function parseCSV(text) {
  const lines = text.trim().split('\n')
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g,''))
  return lines.slice(1).map(line => {
    const vals = line.split(',').map(v => v.trim().replace(/"/g,''))
    const o = {}; headers.forEach((h,i) => o[h] = vals[i]||'')
    const d = new Date(o.date||o['投稿日']||o.Date||'')
    return {
      date: o.date||o['投稿日']||o.Date||'',
      day: isNaN(d)?0:d.getDay(),
      hour: parseInt(o.hour||o['時間']||o.Hour||'12'),
      type: o.type||o['投稿タイプ']||o.Type||'料理',
      topic: o.topic||o['テーマ']||o.Topic||'',
      likes: parseInt(o.likes||o['いいね']||o.Likes||0),
      comments: parseInt(o.comments||o['コメント']||o.Comments||0),
      saves: parseInt(o.saves||o['保存']||o.Saves||0),
      reach: parseInt(o.reach||o['リーチ']||o.Reach||1),
      followers: parseInt(o.followers||o['フォロワー']||o.Followers||0),
    }
  }).filter(p => p.reach > 0)
}

const DT = ({ active, payload, label }) => {
  if (!active||!payload?.length) return null
  return (
    <div style={{ background:'#111', border:'1px solid #2a2a2a', borderRadius:8, padding:'10px 14px' }}>
      <div style={{ color:'#888', fontSize:11, marginBottom:4 }}>{label}</div>
      {payload.map((p,i) => <div key={i} style={{ color:p.color||'#f97316', fontSize:13, fontWeight:600 }}>{p.name}: {typeof p.value==='number'?p.value.toFixed(2):p.value}</div>)}
    </div>
  )
}

export default function Analytics() {
  const [posts, setPosts] = useState(DEMO)
  const [isDemo, setIsDemo] = useState(true)
  const [tab, setTab] = useState('overview')
  const [advice, setAdvice] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const fileRef = useRef()

  const handleFile = useCallback(e => {
    const file = e.target.files[0]; if(!file) return
    const r = new FileReader()
    r.onload = ev => { const p = parseCSV(ev.target.result); if(p.length){setPosts(p);setIsDemo(false)}else alert('CSVの形式を確認してください') }
    r.readAsText(file,'utf-8')
  },[])

  const withEG = posts.map(p => ({...p, eg:eg(p)}))
  const sorted = [...withEG].sort((a,b)=>b.eg-a.eg)
  const top5 = sorted.slice(0,5)

  const hourMap = {}; withEG.forEach(p => { if(!hourMap[p.hour]) hourMap[p.hour]=[]; hourMap[p.hour].push(p.eg) })
  const hourData = Object.entries(hourMap).map(([h,e])=>({hour:`${h}時`,avg:+(e.reduce((a,b)=>a+b,0)/e.length).toFixed(2)})).sort((a,b)=>parseInt(a.hour)-parseInt(b.hour))

  const dayMap = {}; withEG.forEach(p=>{const d=DAYS[p.day];if(!dayMap[d])dayMap[d]=[];dayMap[d].push(p.eg)})
  const dayData = DAYS.map(d=>({day:d,avg:dayMap[d]?+(dayMap[d].reduce((a,b)=>a+b,0)/dayMap[d].length).toFixed(2):0}))

  const typeMap = {}; withEG.forEach(p=>{if(!typeMap[p.type])typeMap[p.type]=[];typeMap[p.type].push(p.eg)})
  const typeData = Object.entries(typeMap).map(([type,e])=>({type,avg:+(e.reduce((a,b)=>a+b,0)/e.length).toFixed(2),count:e.length}))

  const followerData = [...posts].filter(p=>p.followers>0).sort((a,b)=>new Date(a.date)-new Date(b.date)).map(p=>({date:p.date.slice(5),followers:p.followers}))
  const avgEG = (withEG.reduce((a,b)=>a+b.eg,0)/withEG.length).toFixed(2)
  const bestHour = [...hourData].sort((a,b)=>b.avg-a.avg)[0]?.hour||'-'
  const bestType = [...typeData].sort((a,b)=>b.avg-a.avg)[0]?.type||'-'
  const growth = followerData.length>=2?followerData[followerData.length-1].followers-followerData[0].followers:0
  const maxH = Math.max(...hourData.map(h=>h.avg))

  const generateAdvice = async () => {
    setLoading(true); setErr(''); setAdvice('')
    const summary = `熊木タコス店Instagram：総投稿${posts.length}件、平均EG${avgEG}%、最高「${top5[0]?.topic}」(${top5[0]?.eg}%)、最低「${sorted[sorted.length-1]?.topic}」(${sorted[sorted.length-1]?.eg}%)、ベスト時間${bestHour}、ベストタイプ${bestType}、タイプ別:${typeData.map(t=>`${t.type}:${t.avg}%`).join('、')}、フォロワー増+${growth}人`
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({
          model:'claude-sonnet-4-20250514', max_tokens:1000,
          system:`飲食店SNSマーケティング専門家として分析し実践的な改善提案を日本語で。
形式：【現状の強み】2〜3点\n【改善すべき点】2〜3点\n【来週からすぐできるアクション】3つ\n【1ヶ月後の目標数値】具体的に`,
          messages:[{role:'user',content:summary}],
        }),
      })
      const data = await res.json()
      setAdvice(data.content?.[0]?.text||'')
    } catch { setErr('生成に失敗しました。再度お試しください。') }
    setLoading(false)
  }

  const TABS = [['overview','📈 概要'],['ranking','🏆 ランキング'],['timing','⏰ 時間帯'],['type','🌮 タイプ比較'],['followers','👥 フォロワー'],['ai','✨ AI提案']]

  return (
    <div style={{ minHeight:'100vh', background:'#080808', color:'#e5e5e5', fontFamily:"'Noto Sans JP',sans-serif" }}>
      {/* KPI */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:1, background:'#111', borderBottom:'1px solid #1a1a1a' }}>
        {[['平均EG率',`${avgEG}%`,'#f97316',`${posts.length}投稿`],['ベスト時間',bestHour,'#818cf8','最高EG帯'],['強いタイプ',bestType,'#10b981','EG率トップ'],['フォロワー増',`+${growth}`,'#f59e0b','期間純増']].map(([label,val,color,sub])=>(
          <div key={label} style={{ padding:'16px 24px', borderLeft:`2px solid ${color}33`, background:'#0a0a0a' }}>
            <div style={{ color, fontSize:22, fontWeight:800 }}>{val}</div>
            <div style={{ fontSize:10, color:'#666', letterSpacing:'0.1em', textTransform:'uppercase', marginTop:2 }}>{label}</div>
            <div style={{ fontSize:10, color:'#444', marginTop:2 }}>{sub}</div>
          </div>
        ))}
      </div>

      {/* CSV upload & tabs */}
      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', padding:'0 20px', background:'#0a0a0a', borderBottom:'1px solid #151515' }}>
        <div style={{ display:'flex' }}>
          {TABS.map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{ padding:'11px 16px', background:'transparent', border:'none', color:tab===id?'#f97316':'#444', cursor:'pointer', fontSize:12, borderBottom:tab===id?'2px solid #f97316':'2px solid transparent', whiteSpace:'nowrap' }}>{label}</button>
          ))}
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          {isDemo && <span style={{ fontSize:9, padding:'2px 8px', borderRadius:20, background:'#2d1a00', color:'#f59e0b', border:'1px solid #f59e0b44', fontWeight:700 }}>DEMO</span>}
          <input ref={fileRef} type="file" accept=".csv" onChange={handleFile} style={{display:'none'}}/>
          <button onClick={()=>fileRef.current.click()} style={{ background:'transparent', border:'1px solid #333', borderRadius:8, color:'#aaa', padding:'6px 14px', cursor:'pointer', fontSize:12 }}>📂 CSVアップロード</button>
        </div>
      </div>

      <div style={{ padding:'28px', maxWidth:1000, margin:'0 auto' }}>

        {tab==='overview' && (
          <>
            <div style={secTitle}>全投稿 エンゲージメント率</div>
            <div style={chart}>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={withEG.map((p,i)=>({name:p.topic||`#${i+1}`,eg:p.eg,type:p.type}))}>
                  <XAxis dataKey="name" tick={{fill:'#555',fontSize:10}}/><YAxis tick={{fill:'#555',fontSize:10}} unit="%"/>
                  <Tooltip content={<DT/>}/>
                  <Bar dataKey="eg" name="EG率" radius={[4,4,0,0]}>{withEG.map((p,i)=><Cell key={i} fill={TC[p.type]||'#f97316'}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{display:'flex',gap:20}}>{Object.entries(TC).map(([t,c])=><span key={t} style={{display:'flex',alignItems:'center',gap:6,fontSize:12,color:c}}><span style={{width:8,height:8,borderRadius:'50%',background:c}}/>{t}</span>)}</div>
          </>
        )}

        {tab==='ranking' && (
          <>
            <div style={secTitle}>EG率 TOP5</div>
            {top5.map((p,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:16,background:'#0d0d0d',border:'1px solid #1a1a1a',borderRadius:10,padding:'14px 18px',marginBottom:8}}>
                <div style={{fontSize:22,width:32,textAlign:'center',color:i===0?'#f97316':i===1?'#818cf8':'#555'}}>{['🥇','🥈','🥉','4','5'][i]}</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>{p.topic||p.date}</div>
                  <div style={{display:'flex',gap:12,fontSize:11}}>
                    <span style={{color:TC[p.type]}}>#{p.type}</span>
                    <span style={{color:'#555'}}>❤️{p.likes}</span><span style={{color:'#555'}}>💬{p.comments}</span><span style={{color:'#555'}}>🔖{p.saves}</span><span style={{color:'#555'}}>👁{p.reach}</span>
                  </div>
                </div>
                <div style={{fontSize:22,fontWeight:800,color:i===0?'#f97316':'#e5e5e5'}}>{p.eg}%</div>
              </div>
            ))}
            <div style={{...secTitle,marginTop:28}}>ワースト3（改善候補）</div>
            {sorted.slice(-3).reverse().map((p,i)=>(
              <div key={i} style={{display:'flex',alignItems:'center',gap:16,background:'#0d0d0d',border:'1px solid #ef444433',borderRadius:10,padding:'14px 18px',marginBottom:8}}>
                <div style={{fontSize:22,width:32,textAlign:'center',color:'#ef4444'}}>↓</div>
                <div style={{flex:1}}>
                  <div style={{fontSize:14,fontWeight:600,marginBottom:4}}>{p.topic||p.date}</div>
                  <div style={{display:'flex',gap:12,fontSize:11}}><span style={{color:TC[p.type]}}>#{p.type}</span><span style={{color:'#555'}}>❤️{p.likes}</span><span style={{color:'#555'}}>👁{p.reach}</span></div>
                </div>
                <div style={{fontSize:22,fontWeight:800,color:'#ef4444'}}>{p.eg}%</div>
              </div>
            ))}
          </>
        )}

        {tab==='timing' && (
          <>
            <div style={secTitle}>時間帯別 平均EG率</div>
            <div style={chart}>
              <ResponsiveContainer width="100%" height={240}>
                <BarChart data={hourData}>
                  <XAxis dataKey="hour" tick={{fill:'#555',fontSize:10}}/><YAxis tick={{fill:'#555',fontSize:10}} unit="%"/>
                  <Tooltip content={<DT/>}/>
                  <Bar dataKey="avg" name="平均EG率" radius={[4,4,0,0]}>{hourData.map((d,i)=><Cell key={i} fill={d.avg===maxH?'#f97316':'#2a2a2a'}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={secTitle}>曜日別 平均EG率</div>
            <div style={chart}>
              <ResponsiveContainer width="100%" height={240}>
                <RadarChart data={dayData}>
                  <PolarGrid stroke="#2a2a2a"/><PolarAngleAxis dataKey="day" tick={{fill:'#888',fontSize:12}}/>
                  <Radar name="EG率" dataKey="avg" stroke="#f97316" fill="#f97316" fillOpacity={0.2}/><Tooltip content={<DT/>}/>
                </RadarChart>
              </ResponsiveContainer>
            </div>
            <div style={insight}>💡 <strong style={{color:'#f97316'}}>ベスト：</strong>{bestHour}投稿が最高EG率。次の投稿はこの時間を狙いましょう。</div>
          </>
        )}

        {tab==='type' && (
          <>
            <div style={secTitle}>投稿タイプ別 平均EG率</div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(3,1fr)',gap:12,marginBottom:24}}>
              {typeData.map(t=>(
                <div key={t.type} style={{background:'#0d0d0d',border:`1px solid ${TC[t.type]}66`,borderRadius:12,padding:20,textAlign:'center'}}>
                  <div style={{fontSize:32}}>{{料理:'🌮',裏側:'👨‍🍳',お知らせ:'📣'}[t.type]}</div>
                  <div style={{fontSize:13,fontWeight:700,color:TC[t.type],marginTop:8}}>{t.type}</div>
                  <div style={{fontSize:28,fontWeight:800,color:'#fff',margin:'8px 0 4px'}}>{t.avg}%</div>
                  <div style={{fontSize:11,color:'#555'}}>{t.count}投稿</div>
                </div>
              ))}
            </div>
            <div style={chart}>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={typeData} layout="vertical">
                  <XAxis type="number" tick={{fill:'#555',fontSize:10}} unit="%"/><YAxis type="category" dataKey="type" tick={{fill:'#aaa',fontSize:12}} width={60}/>
                  <Tooltip content={<DT/>}/>
                  <Bar dataKey="avg" name="平均EG率" radius={[0,4,4,0]}>{typeData.map((t,i)=><Cell key={i} fill={TC[t.type]}/>)}</Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </>
        )}

        {tab==='followers' && (
          <>
            <div style={secTitle}>フォロワー数推移</div>
            {followerData.length<2
              ? <div style={{color:'#444',textAlign:'center',padding:'40px 0'}}>CSVに「followers」列を追加してください</div>
              : <>
                <div style={chart}>
                  <ResponsiveContainer width="100%" height={270}>
                    <LineChart data={followerData}>
                      <XAxis dataKey="date" tick={{fill:'#555',fontSize:10}}/><YAxis tick={{fill:'#555',fontSize:10}}/>
                      <Tooltip content={<DT/>}/>
                      <Line type="monotone" dataKey="followers" name="フォロワー数" stroke="#f97316" strokeWidth={2.5} dot={{fill:'#f97316',r:4}}/>
                    </LineChart>
                  </ResponsiveContainer>
                </div>
                <div style={insight}>💡 期間中 <strong style={{color:'#f97316'}}>+{growth}人</strong> 増加。週平均 {Math.round(growth/Math.max(followerData.length,1)*7)} 人/週のペース。</div>
              </>
            }
          </>
        )}

        {tab==='ai' && (
          <>
            <div style={secTitle}>✨ Claude AI 改善提案</div>
            <div style={{background:'#111',border:'1px solid #1a1a1a',borderRadius:10,padding:'14px 18px',fontSize:13,color:'#888',lineHeight:1.7,marginBottom:20}}>
              現在のデータ（{posts.length}投稿・平均EG {avgEG}%）をClaudeが分析して具体的な改善アクションを提案します。
            </div>
            <button onClick={generateAdvice} disabled={loading} style={{width:'100%',background:'linear-gradient(135deg,#f97316,#ef4444)',color:'#fff',border:'none',borderRadius:10,padding:16,fontSize:15,fontWeight:700,cursor:'pointer',opacity:loading?0.6:1,marginBottom:16}}>
              {loading?'✦ 分析中...':'🔍 Claudeに改善提案を依頼する'}
            </button>
            {err && <div style={{color:'#ef4444',fontSize:12,textAlign:'center',marginBottom:12}}>{err}</div>}
            {advice && (
              <div style={{background:'#0a150a',border:'1px solid #10b98144',borderRadius:12,padding:'20px 24px'}}>
                <div style={{fontSize:11,color:'#10b981',letterSpacing:'0.12em',textTransform:'uppercase',marginBottom:14}}>📋 改善提案レポート</div>
                <div style={{fontSize:13,color:'#ccc',lineHeight:2,whiteSpace:'pre-wrap'}}>{advice}</div>
              </div>
            )}
          </>
        )}
      </div>

      <div style={{margin:'0 28px 28px',background:'#0d0d0d',border:'1px solid #1a1a1a',borderRadius:10,padding:'14px 18px'}}>
        <div style={{fontSize:11,color:'#555',marginBottom:8}}>📄 CSVフォーマット</div>
        <code style={{fontSize:11,color:'#666',fontFamily:'monospace',lineHeight:1.8,display:'block'}}>
          date, hour, type, topic, likes, comments, saves, reach, followers{'\n'}
          2026-03-10, 12, 料理, チキンタコス, 184, 23, 41, 1240, 1820
        </code>
      </div>
    </div>
  )
}

const secTitle = { fontSize:12, color:'#f97316', letterSpacing:'0.12em', textTransform:'uppercase', marginBottom:16, fontWeight:700 }
const chart = { background:'#0d0d0d', border:'1px solid #1a1a1a', borderRadius:12, padding:'20px 16px 10px', marginBottom:20 }
const insight = { background:'#0f1a0f', border:'1px solid #10b98133', borderRadius:10, padding:'14px 18px', fontSize:13, color:'#aaa', lineHeight:1.7 }
