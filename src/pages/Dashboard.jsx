import { useState } from 'react'

const BRAND_TONE = {
  name: '熊木タコス店',
  tagline: '本格タコス、夜の街に火を灯す',
  targets: ['夜の飲み会・グループ客', 'テイクアウト派・一人客', 'インスタ映え狙いの若者'],
  tone: '情熱的・食欲をそそる・少しワイルド・仲間と楽しむ感じ',
  forbidden: ['激安', '爆盛り', 'お得', '格安', '安い'],
  postRatio: { food: 60, behind: 25, news: 15 },
  hashtagBase: ['#熊木タコス', '#タコス', '#メキシカン', '#夜ごはん', '#飲み会メシ', '#テイクアウト', '#インスタ映え', '#タコス好きと繋がりたい', '#グルメ', '#ディナー'],
  cta: ['📍ストーリーズで場所チェック', '🌮プロフのリンクから予約', '📸タグ付けして投稿してね'],
}

const SYSTEM_PROMPT = `あなたは「熊木タコス店」のSNS担当です。
ターゲット：夜の飲み会グループ、テイクアウト一人客、インスタ映え狙いの若者
トーン：情熱的・食欲をそそる・少しワイルド
禁止ワード：激安・爆盛り・お得・格安・安い
ハッシュタグ候補（5〜7個選ぶ）：#熊木タコス #タコス #メキシカン #夜ごはん #飲み会メシ #テイクアウト #インスタ映え #タコス好きと繋がりたい #グルメ #ディナー

Instagram投稿キャプションを生成。
1行目：絵文字つきキャッチコピー
2〜4行目：食欲をそそる本文
空行・CTA・空行・ハッシュタグ10個

JSONのみ返答：{"caption":"全文","hashtags":["タグ1",...],"tip":"投稿のコツ一言"}`

const INITIAL_POSTS = [
  { id: 1, week: '3/10', day: '月', type: '料理', topic: 'チキンタコスアップ', status: '済', caption: '', engagement: 4.2 },
  { id: 2, week: '3/10', day: '木', type: '裏側', topic: '仕込み風景', status: '済', caption: '', engagement: 3.8 },
  { id: 3, week: '3/17', day: '火', type: '料理', topic: '週替わりサルサ', status: '承認済', caption: '', engagement: null },
  { id: 4, week: '3/17', day: '金', type: 'お知らせ', topic: '週末限定メニュー告知', status: '文案待ち', caption: '', engagement: null },
  { id: 5, week: '3/24', day: '水', type: '料理', topic: '肉系タコス特集', status: '未着手', caption: '', engagement: null },
  { id: 6, week: '3/24', day: '土', type: '裏側', topic: 'スタッフ紹介', status: '未着手', caption: '', engagement: null },
]

const STATUS = {
  '未着手':   { color: '#444', bg: '#1a1a1a', icon: '○' },
  '文案待ち': { color: '#f59e0b', bg: '#2d2000', icon: '✦' },
  '承認済':   { color: '#3b82f6', bg: '#0d1f3c', icon: '◈' },
  '済':       { color: '#10b981', bg: '#022c22', icon: '✓' },
}
const TYPE_ICON = { 料理: '🌮', 裏側: '👨‍🍳', お知らせ: '📣' }
const TYPE_COLORS = { 料理: '#f97316', 裏側: '#818cf8', お知らせ: '#10b981' }

export default function Dashboard() {
  const [posts, setPosts] = useState(INITIAL_POSTS)
  const [tab, setTab] = useState('calendar')
  const [selected, setSelected] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [generated, setGenerated] = useState(null)
  const [newTopic, setNewTopic] = useState('')
  const [newType, setNewType] = useState('料理')
  const [newWeek, setNewWeek] = useState('3/31')
  const [newDay, setNewDay] = useState('月')
  const [apiError, setApiError] = useState('')

  const weeks = [...new Set(posts.map(p => p.week))]
  const done = posts.filter(p => p.status === '済').length
  const pending = posts.filter(p => p.status === '文案待ち' || p.status === '未着手').length
  const avgEng = posts.filter(p => p.engagement).length
    ? (posts.filter(p => p.engagement).reduce((a, b) => a + b.engagement, 0) / posts.filter(p => p.engagement).length).toFixed(1) : '-'

  const generate = async (post) => {
    setGenerating(true); setApiError(''); setGenerated(null)
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'claude-sonnet-4-20250514', max_tokens: 1000,
          system: SYSTEM_PROMPT,
          messages: [{ role: 'user', content: `投稿テーマ：「${post.topic}」\n投稿タイプ：${post.type}\n曜日：${post.day}曜日` }],
        }),
      })
      const data = await res.json()
      const parsed = JSON.parse((data.content?.[0]?.text || '').replace(/```json|```/g, '').trim())
      setGenerated(parsed)
    } catch { setApiError('生成に失敗しました。もう一度お試しください。') }
    setGenerating(false)
  }

  const apply = (post) => {
    if (!generated) return
    const updated = { ...post, caption: generated.caption, status: '承認済' }
    setPosts(posts.map(p => p.id === post.id ? updated : p))
    setSelected(updated); setGenerated(null)
  }

  const addPost = () => {
    if (!newTopic.trim()) return
    setPosts([...posts, { id: Date.now(), week: newWeek, day: newDay, type: newType, topic: newTopic, status: '未着手', caption: '', engagement: null }])
    setNewTopic('')
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', color: '#e5e5e5', fontFamily: "'Noto Sans JP',sans-serif" }}>
      {/* STATS */}
      <div style={{ background: '#0d0d0d', borderBottom: '1px solid #1a1a1a', padding: '12px 28px', display: 'flex', gap: 12, alignItems: 'center' }}>
        {[['総投稿', posts.length, '#f97316'], ['完了', done, '#10b981'], ['未対応', pending, '#f59e0b'], ['平均EG%', avgEng, '#818cf8']].map(([label, val, color]) => (
          <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 14px', border: `1px solid ${color}33`, borderRadius: 8, background: '#111' }}>
            <span style={{ color, fontSize: 18, fontWeight: 700 }}>{val}</span>
            <span style={{ fontSize: 10, color: '#555' }}>{label}</span>
          </div>
        ))}
      </div>

      {/* TABS */}
      <div style={{ display: 'flex', padding: '0 28px', background: '#0d0d0d', borderBottom: '1px solid #1a1a1a' }}>
        {[['calendar', '📅 投稿カレンダー'], ['generate', '✨ 文案生成'], ['brand', '🎨 ブランドトーン']].map(([id, label]) => (
          <button key={id} onClick={() => setTab(id)} style={{ padding: '12px 20px', background: 'transparent', border: 'none', color: tab === id ? '#f97316' : '#555', cursor: 'pointer', fontSize: 13, borderBottom: tab === id ? '2px solid #f97316' : '2px solid transparent' }}>{label}</button>
        ))}
      </div>

      <div style={{ padding: '24px 28px', maxWidth: 1200, margin: '0 auto' }}>

        {/* CALENDAR */}
        {tab === 'calendar' && (
          <div>
            {weeks.map(week => (
              <div key={week} style={{ marginBottom: 28 }}>
                <div style={{ fontSize: 11, color: '#f97316', letterSpacing: '0.15em', textTransform: 'uppercase', marginBottom: 12, fontWeight: 600 }}>Week of {week}</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 12 }}>
                  {posts.filter(p => p.week === week).map(post => (
                    <div key={post.id} onClick={() => { setSelected(post); setTab('generate'); setGenerated(null) }}
                      style={{ background: '#111', border: `1px solid ${STATUS[post.status].color}88`, borderRadius: 12, padding: '14px 16px', cursor: 'pointer' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ fontSize: 11, color: '#888', background: '#1a1a1a', padding: '2px 8px', borderRadius: 6 }}>{post.day}</span>
                        <span style={{ fontSize: 10, padding: '2px 8px', borderRadius: 6, fontWeight: 600, color: STATUS[post.status].color, background: STATUS[post.status].bg }}>{STATUS[post.status].icon} {post.status}</span>
                      </div>
                      <div style={{ fontSize: 12, color: '#aaa', marginBottom: 4 }}>{TYPE_ICON[post.type]} {post.type}</div>
                      <div style={{ fontSize: 14, fontWeight: 600 }}>{post.topic}</div>
                      {post.engagement && <div style={{ fontSize: 10, color: '#818cf8', marginTop: 8 }}>EG {post.engagement}%</div>}
                      {post.caption && <div style={{ fontSize: 10, color: '#555', marginTop: 6 }}>{post.caption.substring(0, 40)}...</div>}
                    </div>
                  ))}
                </div>
              </div>
            ))}
            <div style={{ background: '#0f0f0f', border: '1px dashed #222', borderRadius: 12, padding: '16px 20px' }}>
              <div style={{ fontSize: 11, color: '#f97316', letterSpacing: '0.15em', marginBottom: 12 }}>＋ 新しい投稿を追加</div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {[['select', newWeek, setNewWeek, ['3/17','3/24','3/31','4/7']], ['select', newDay, setNewDay, ['月','火','水','木','金','土','日']], ['select', newType, setNewType, ['料理','裏側','お知らせ']]].map(([, val, setter, opts], i) => (
                  <select key={i} value={val} onChange={e => setter(e.target.value)} style={{ background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 8, color: '#e5e5e5', padding: '8px 12px', fontSize: 13 }}>
                    {opts.map(o => <option key={o}>{o}</option>)}
                  </select>
                ))}
                <input value={newTopic} onChange={e => setNewTopic(e.target.value)} onKeyDown={e => e.key === 'Enter' && addPost()} placeholder="投稿テーマ" style={{ flex: 2, background: '#1a1a1a', border: '1px solid #2a2a2a', borderRadius: 8, color: '#e5e5e5', padding: '8px 12px', fontSize: 13, outline: 'none' }} />
                <button onClick={addPost} style={{ background: '#f97316', color: '#000', border: 'none', borderRadius: 8, padding: '8px 20px', fontWeight: 700, cursor: 'pointer' }}>追加</button>
              </div>
            </div>
          </div>
        )}

        {/* GENERATE */}
        {tab === 'generate' && (
          <div style={{ display: 'grid', gridTemplateColumns: '260px 1fr', gap: 20 }}>
            <div style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: 12, overflow: 'hidden' }}>
              <div style={{ padding: '12px 16px', fontSize: 11, color: '#f97316', letterSpacing: '0.1em', borderBottom: '1px solid #1a1a1a' }}>投稿を選択</div>
              {posts.map(post => (
                <div key={post.id} onClick={() => { setSelected(post); setGenerated(null); setApiError('') }}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', cursor: 'pointer', borderBottom: '1px solid #141414', fontSize: 12, background: selected?.id === post.id ? '#1a1000' : 'transparent', borderLeft: selected?.id === post.id ? '2px solid #f97316' : '2px solid transparent' }}>
                  <span style={{ color: '#555', fontSize: 10, minWidth: 44 }}>{post.week} {post.day}</span>
                  <span>{TYPE_ICON[post.type]}</span>
                  <span style={{ flex: 1, color: '#ccc' }}>{post.topic}</span>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: STATUS[post.status].color }} />
                </div>
              ))}
            </div>
            <div style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: 12, padding: 24 }}>
              {!selected
                ? <div style={{ color: '#444', textAlign: 'center', padding: '60px 0' }}>← 投稿を選んでください</div>
                : <>
                  <div style={{ marginBottom: 20 }}>
                    <div style={{ fontSize: 20, fontWeight: 700 }}>{TYPE_ICON[selected.type]} {selected.topic}</div>
                    <div style={{ fontSize: 12, color: '#666', marginTop: 4 }}>{selected.week} {selected.day}曜日 ／ {selected.type}</div>
                  </div>
                  {selected.caption && (
                    <div style={{ background: '#141414', borderRadius: 10, padding: 16, marginBottom: 16 }}>
                      <div style={{ fontSize: 10, color: '#555', marginBottom: 8 }}>現在のキャプション</div>
                      <div style={{ fontSize: 13, color: '#ccc', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{selected.caption}</div>
                    </div>
                  )}
                  <button onClick={() => generate(selected)} disabled={generating}
                    style={{ width: '100%', background: 'linear-gradient(135deg,#f97316,#ef4444)', color: '#fff', border: 'none', borderRadius: 10, padding: 14, fontSize: 15, fontWeight: 700, cursor: 'pointer', opacity: generating ? 0.6 : 1 }}>
                    {generating ? '✦ 生成中...' : '✨ Claudeでキャプション生成'}
                  </button>
                  {apiError && <div style={{ color: '#ef4444', fontSize: 12, marginTop: 10, textAlign: 'center' }}>{apiError}</div>}
                  {generated && (
                    <div style={{ marginTop: 20, background: '#0a1a0a', border: '1px solid #10b98133', borderRadius: 10, padding: 16 }}>
                      <div style={{ fontSize: 10, color: '#10b981', marginBottom: 10 }}>生成されたキャプション</div>
                      <div style={{ fontSize: 13, color: '#ccc', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{generated.caption}</div>
                      {generated.tip && <div style={{ marginTop: 12, padding: '8px 12px', background: '#1a2000', borderRadius: 8, fontSize: 12, color: '#a3e635' }}>💡 {generated.tip}</div>}
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
                        {generated.hashtags?.map(h => <span key={h} style={{ fontSize: 11, color: '#60a5fa', background: '#0d1f3c', padding: '3px 8px', borderRadius: 20 }}>{h}</span>)}
                      </div>
                      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
                        <button onClick={() => apply(selected)} style={{ flex: 1, background: '#10b981', color: '#000', border: 'none', borderRadius: 8, padding: 10, fontWeight: 700, cursor: 'pointer' }}>✓ 採用</button>
                        <button onClick={() => generate(selected)} style={{ flex: 1, background: '#1a1a1a', color: '#ccc', border: '1px solid #333', borderRadius: 8, padding: 10, cursor: 'pointer' }}>↺ 再生成</button>
                      </div>
                    </div>
                  )}
                </>
              }
            </div>
          </div>
        )}

        {/* BRAND */}
        {tab === 'brand' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 16 }}>
            {[
              ['🎯 ターゲット', BRAND_TONE.targets.map(t => <Tag key={t} text={t} color="#f97316" />)],
              ['🗣 トーン＆ボイス', <div style={{ fontSize: 13, color: '#ccc', lineHeight: 1.7 }}>{BRAND_TONE.tone}</div>],
              ['🚫 禁止ワード', BRAND_TONE.forbidden.map(t => <Tag key={t} text={t} color="#ef4444" />)],
              ['📢 CTA例', BRAND_TONE.cta.map(c => <div key={c} style={{ fontSize: 13, color: '#ccc', padding: '6px 0', borderBottom: '1px solid #1a1a1a' }}>{c}</div>)],
              ['#️⃣ 定番ハッシュタグ', <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{BRAND_TONE.hashtagBase.map(h => <Tag key={h} text={h} color="#60a5fa" />)}</div>],
              ['📊 投稿タイプ比率', [['料理', 60, '#f97316'], ['裏側', 25, '#818cf8'], ['お知らせ', 15, '#10b981']].map(([label, val, color]) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
                  <span style={{ fontSize: 12, color: '#888', width: 48 }}>{label}</span>
                  <div style={{ flex: 1, height: 6, background: '#1a1a1a', borderRadius: 3 }}><div style={{ height: '100%', width: `${val}%`, background: color, borderRadius: 3 }} /></div>
                  <span style={{ fontSize: 12, fontWeight: 700, color, width: 36, textAlign: 'right' }}>{val}%</span>
                </div>
              ))],
            ].map(([title, body]) => (
              <div key={title} style={{ background: '#0f0f0f', border: '1px solid #1a1a1a', borderRadius: 12, padding: 20 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: '#f97316', marginBottom: 14 }}>{title}</div>
                {body}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function Tag({ text, color }) {
  return <span style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, border: `1px solid ${color}55`, color, background: color + '11', display: 'inline-block', margin: '3px 3px 3px 0' }}>{text}</span>
}
