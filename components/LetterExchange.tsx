import React, { useEffect, useState } from 'react';
import { ArrowLeft, BookHeart, Check, Flag, HandHeart, Heart, Loader2, Send, X } from 'lucide-react';
import { Language, TetherState } from '../types';
import { countLetterCharacters, MIN_LETTER_CHARACTERS } from '../integrations/shared/letter-length.js';
import { DEFAULT_LETTER_PAPER, isLetterPaper, LETTER_PAPERS } from '../integrations/shared/letter-paper.js';
import { EMOTION_SPACES, EmotionId } from '../services/emotionSpaces';
import { KindLetter, LetterError, LetterReportReason, receiveLetter, reportLetter, thankForLetter, writeLetter } from '../services/letters';

type Mode = 'home' | 'receive' | 'write';
function PaperPicker({ language, value, onChange, disabled }: { language: Language; value: string; onChange: (paper: string) => void; disabled?: boolean }) {
  return <div className="letter-paper-options" role="group" aria-label={language === 'zh' ? '信纸样式' : 'Stationery styles'}>
    {LETTER_PAPERS.map(option => <button key={option.id} type="button" aria-pressed={value === option.id} disabled={disabled} onClick={() => onChange(option.id)}>
      <span className="letter-paper-swatch" data-letter-paper={option.id} aria-hidden="true" />
      {option[language]}{value === option.id && <Check size={14} aria-hidden="true" />}
    </button>)}
  </div>;
}
interface Props { language: Language; state: TetherState; initialMode?: Mode; onClose: () => void; onOpenKindness: () => void; onNeedHelp: () => void; }

const REPORT_REASONS: Array<{ id: LetterReportReason; zh: string; en: string }> = [
  { id: 'abuse', zh: '辱骂、攻击或仇恨', en: 'Abuse, bullying, or hate' },
  { id: 'defamation', zh: '造谣或针对他人的不实指控', en: 'Rumors or false allegations' },
  { id: 'privacy', zh: '个人信息或联系方式', en: 'Personal or contact information' },
  { id: 'sexual', zh: '色情或令人不适的内容', en: 'Sexual or inappropriate content' },
  { id: 'dangerous', zh: '危险行为或自伤鼓励', en: 'Dangerous or self-harm encouragement' },
  { id: 'spam', zh: '广告、引流或垃圾信息', en: 'Advertising or spam' },
  { id: 'other', zh: '其他明确的安全问题', en: 'Another clear safety issue' },
];

function suggestedEmotion(state: TetherState): EmotionId {
  if (state.valence < 40) return state.arousal > 60 ? 'anxious' : state.arousal < 40 ? 'tired' : 'sad';
  if (state.valence > 65) return 'calm';
  return 'numb';
}

function errorCopy(error: unknown, zh: boolean) {
  if (error instanceof LetterError) {
    if (error.urgent) return zh ? '这段话没有公开。如果你现在有危险，请马上联系能到你身边的人或当地紧急服务。' : 'This was kept private. If you are in immediate danger, contact someone who can reach you or local emergency services now.';
    if (error.needsSupport) return zh ? '这段话没有公开。听起来你正在经历一些难受的事，想找人聊聊的话，可以看看支持资源。' : 'This was kept private. It sounds like things are hard right now. Support is available if you would like to talk to someone.';
    if (error.code === 'too_short') return zh ? '再写两三句吧，试着给收信人留下一点具体的安慰。' : 'Try writing two or three sentences with something specific and kind for the reader.';
    if (error.code === 'blocked') return zh ? '这段文字没有公开。写信时，可以把重点放在给对方的理解或鼓励，并避开攻击、个人信息和危险建议。' : 'This was not published. Focus on offering the reader understanding or encouragement, and leave out attacks, personal information, and dangerous advice.';
    if (error.code === 'unverifiable') return zh ? '审核暂时不可用，内容没有发布，也仍保留在输入框中。' : 'Review is unavailable. Nothing was published and your draft is still here.';
    if (error.code === 'rate_limit') return zh ? '稍微等一会儿，再试一次。' : 'Please wait a moment and try again.';
  }
  return zh ? '暂时连接不上，稍后可以再试。' : 'We could not connect. Please try again later.';
}

export default function LetterExchange({ language, state, initialMode = 'home', onClose, onOpenKindness, onNeedHelp }: Props) {
  const zh = language === 'zh';
  const [mode, setMode] = useState<Mode>(initialMode);
  const [emotion, setEmotion] = useState<EmotionId>(suggestedEmotion(state));
  const [letter, setLetter] = useState<KindLetter | null>(null);
  const [draftPaper, setDraftPaper] = useState(DEFAULT_LETTER_PAPER);
  const [readPaper, setReadPaper] = useState(DEFAULT_LETTER_PAPER);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [draft, setDraft] = useState('');
  const letterLength = countLetterCharacters(draft);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');
  const [support, setSupport] = useState(false);
  const [thanks, setThanks] = useState('');
  const [thanked, setThanked] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reportReason, setReportReason] = useState<LetterReportReason | ''>('');
  const [reported, setReported] = useState(false);

  useEffect(() => {
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [onClose]);

  const getLetter = async () => {
    setLoading(true); setSearched(false); setError(''); setLetter(null); setThanked(false); setThanks(''); setReported(false); setReportReason('');
    try {
      const { letter: received } = await receiveLetter(emotion);
      setReadPaper(received?.paper && isLetterPaper(received.paper) ? received.paper : DEFAULT_LETTER_PAPER);
      setLetter(received);
    }
    catch (err) { setError(errorCopy(err, zh)); }
    finally { setLoading(false); setSearched(true); }
  };
  const submitLetter = async (event: React.FormEvent) => {
    event.preventDefault();
    if (letterLength < MIN_LETTER_CHARACTERS || sending) return;
    setSending(true); setError(''); setSupport(false);
    try { await writeLetter(emotion, draft.trim(), language, draftPaper); setDraft(''); setSent(true); }
    catch (err) { setError(errorCopy(err, zh)); setSupport(err instanceof LetterError && err.needsSupport); }
    finally { setSending(false); }
  };
  const sendThanks = async (text: string) => {
    if (!letter || sending || thanked) return;
    setSending(true); setError('');
    try { await thankForLetter(letter.id, letter.emotion, text, language); setThanked(true); setThanks(''); }
    catch (err) { setError(errorCopy(err, zh)); setSupport(err instanceof LetterError && err.needsSupport); }
    finally { setSending(false); }
  };
  const sendReport = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!letter || !reportReason || reporting) return;
    setReporting(true); setError('');
    try { await reportLetter(letter.id, letter.emotion, reportReason); setReported(true); }
    catch (err) { setError(errorCopy(err, zh)); }
    finally { setReporting(false); }
  };

  return <div className="modal-overlay viewport-overlay fixed inset-0 z-[68] bg-black/45 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="letter-title" className="letter-page modal-panel" style={{ background: 'var(--bg-base)' }} onClick={event => event.stopPropagation()}>
      <header><div><span><BookHeart size={22} /></span><div><p>TETHER</p><h2 id="letter-title">{zh ? '陌生人的信' : 'Letters between strangers'}</h2></div></div><button type="button" onClick={onClose} aria-label={zh ? '关闭' : 'Close'}><X size={19} /></button></header>
      <div className="letter-scroll">
        {mode !== 'home' && <button type="button" className="space-back" onClick={() => { setMode('home'); setError(''); setSent(false); }}><ArrowLeft size={16} />{zh ? '返回' : 'Back'}</button>}
        {mode === 'home' && <>
          <div className="letter-intro"><span><Heart size={26} /></span><h3>{zh ? '在需要时收到理解，也在有余力时留下温柔。' : 'Receive understanding when you need it; leave warmth when you have some to spare.'}</h3><p>{zh ? '信件属于一种情绪，不属于长期身份。没有私聊，也不要求任何人回应。' : 'Letters belong to a feeling, not a lasting identity. There are no private chats and no expectation of a reply.'}</p></div>
          <div className="letter-paths">
            <button type="button" onClick={() => { setMode('receive'); void getLetter(); }}><span><BookHeart size={22} /></span><strong>{zh ? '收一封信' : 'Receive a letter'}</strong><small>{zh ? '读一封写给此刻这种感受的信' : 'Read a letter written for this kind of moment'}</small></button>
            <button type="button" onClick={() => setMode('write')}><span><HandHeart size={22} /></span><strong>{zh ? '写给一个陌生人' : 'Write to a stranger'}</strong><small>{zh ? '把温柔留给某种情绪中的人' : 'Leave warmth for someone in a particular feeling'}</small></button>
          </div>
          <button type="button" className="letter-kindness-link" onClick={onOpenKindness}>{zh ? '想用其他方式传递善意？先做一个简短问卷' : 'Prefer another way to help? Take the short questionnaire'}</button>
        </>}

        {(mode === 'receive' || mode === 'write') && <label className="letter-emotion"><span>{mode === 'receive' ? (zh ? '此刻更接近' : 'Closest right now') : (zh ? '这封信想写给' : 'Write this letter for')}</span><select value={emotion} onChange={event => { setEmotion(event.target.value as EmotionId); setLetter(null); setSearched(false); setError(''); setSent(false); }}>{(Object.keys(EMOTION_SPACES) as EmotionId[]).map(id => <option value={id} key={id}>{EMOTION_SPACES[id].label[language]}</option>)}</select></label>}

        {mode === 'receive' && <div className="letter-receive">
          {!letter && !loading && !error && !searched && <button type="button" className="space-primary" onClick={() => void getLetter()}>{zh ? '为此刻取一封信' : 'Find a letter for this moment'}</button>}
          {loading && <p role="status" className="space-quiet"><Loader2 size={18} className="animate-spin" />{zh ? '正在轻轻打开一封信…' : 'Opening a letter…'}</p>}
          {!letter && !loading && !error && searched && <div className="letter-empty"><BookHeart size={22} /><h3>{zh ? '这里暂时没有可以读的信。' : 'There are no letters to read here right now.'}</h3><p>{zh ? '可以在上面换一个情绪空间，也可以回去选一种适合此刻的方式。' : 'Try another emotion above, or go back to choose another kind of support.'}</p><button type="button" onClick={onClose}>{zh ? '返回 Tether' : 'Back to Tether'}</button></div>}
          {letter && <>
            <article className="letter-paper" data-letter-paper={readPaper}><p>{letter.text}</p><footer>{zh ? '写给正在经历「' + EMOTION_SPACES[letter.emotion].label.zh + '」的你' : 'For someone feeling ' + EMOTION_SPACES[letter.emotion].label.en.toLowerCase()}</footer></article>
            <details className="letter-paper-picker">
              <summary>{zh ? '挑一张信纸' : 'Choose stationery'}</summary>
              <PaperPicker language={language} value={readPaper} onChange={setReadPaper} />
            </details>
          </>}
          {letter && !thanked && <div className="letter-thanks"><button type="button" onClick={() => void sendThanks(zh ? '谢谢你写下这些。' : 'Thank you for writing this.')} disabled={sending}><Heart size={15} />{zh ? '谢谢你写下这些' : 'Thank you for writing this'}</button><label><span>{zh ? '也可以多说一句感谢' : 'Or add your own thanks'}</span><textarea rows={2} maxLength={120} value={thanks} onChange={event => setThanks(event.target.value)} placeholder={zh ? '例如：这封信让我觉得没有那么孤单。' : 'For example: This made me feel less alone.'} /><button type="button" onClick={() => void sendThanks(thanks.trim())} disabled={!thanks.trim() || sending}><Send size={14} />{zh ? '匿名送出' : 'Send anonymously'}</button></label></div>}
          {thanked && <p role="status" className="letter-success"><Check size={17} />{zh ? '你的感谢已经送到了。' : 'Your thanks was sent.'}</p>}
          {letter && !reported && <details className="letter-report"><summary><Flag size={13} />{zh ? '举报这封信' : 'Report this letter'}</summary><form onSubmit={sendReport}><label>{zh ? '为什么举报？' : 'Why are you reporting this?'}<select value={reportReason} onChange={event => setReportReason(event.target.value as LetterReportReason | '')} required><option value="">{zh ? '选择一个原因' : 'Choose a reason'}</option>{REPORT_REASONS.map(reason => <option key={reason.id} value={reason.id}>{zh ? reason.zh : reason.en}</option>)}</select></label><p>{zh ? '不喜欢或不同意不属于举报理由；系统会先复核内容。' : 'Disliking or disagreeing is not a report reason. The content is reviewed first.'}</p><button type="submit" disabled={!reportReason || reporting}>{reporting ? (zh ? '正在复核' : 'Reviewing') : (zh ? '提交举报' : 'Submit report')}</button></form></details>}
          {reported && <p role="status" className="space-quiet">{zh ? '举报已提交复核。' : 'The report was submitted for review.'}</p>}
          {letter && <button type="button" className="space-back" onClick={() => void getLetter()}>{zh ? '换一封' : 'Another letter'}</button>}
        </div>}

        {mode === 'write' && (sent ? <div className="letter-sent"><Check size={28} /><h3>{zh ? '这封信已经留给后来的人。' : 'Your letter is here for someone who comes later.'}</h3><p>{zh ? '它不会显示你的名字，也不会开启私聊。' : 'It carries no name and cannot start a private chat.'}</p><button type="button" className="space-primary" onClick={() => { setSent(false); setMode('home'); }}>{zh ? '完成' : 'Done'}</button></div> : <form className="letter-compose" onSubmit={submitLetter}>
          <label htmlFor="kind-letter">{zh ? '写给正在经历「' + EMOTION_SPACES[emotion].label.zh + '」的陌生人' : 'Write to someone feeling ' + EMOTION_SPACES[emotion].label.en.toLowerCase()}</label>
          <p id="kind-letter-hint">{zh ? `写给收信人两三句具体的关心。可以说「我也有过这样的感受」，再留一句你当时想听到的话。至少写 ${MIN_LETTER_CHARACTERS} 个字、字母或数字，空格和标点不计。` : `Write two or three caring sentences for the reader. You can briefly say you have felt this way too, then offer a line you would have wanted to hear. Use at least ${MIN_LETTER_CHARACTERS} letters or numbers, excluding spaces and punctuation.`}</p>
          <section className="letter-paper-picker" aria-label={zh ? '为这封信挑一张信纸' : 'Choose stationery for this letter'}>
            <p>{zh ? '挑一张信纸 · 收信人打开时会看到它' : 'Choose the stationery your reader will see'}</p>
            <PaperPicker language={language} value={draftPaper} onChange={setDraftPaper} disabled={sending} />
          </section>
          <textarea id="kind-letter" className="letter-paper-input" data-letter-paper={draftPaper} rows={9} maxLength={480} value={draft} onChange={event => { setDraft(event.target.value); setError(''); setSupport(false); }} placeholder={zh ? '给此刻的你：\n\n你不必马上变好……' : 'To you in this moment:\n\nYou do not have to feel better right away…'} disabled={sending} />
          <div><span>{draft.length}/480</span><small>{zh ? '公开匿名 · 发送前会审核。请勿填写身份、联系方式、攻击、造谣或危险建议。触发安全检查的内容可能由管理员复核。' : 'Public and anonymous; reviewed before posting. No identity, contact details, attacks, allegations, or dangerous advice. Safety-flagged content may be reviewed by an administrator.'}</small></div>
          <button type="submit" className="space-primary" aria-describedby="kind-letter-hint" disabled={letterLength < MIN_LETTER_CHARACTERS || sending}>{sending ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}{sending ? (zh ? '正在审核…' : 'Reviewing…') : (zh ? '匿名留下这封信' : 'Leave this letter anonymously')}</button>
        </form>)}
        {error && <p role="alert" className="space-error">{error}</p>}
        {(support || mode === 'write') && <button type="button" className="space-back" onClick={onNeedHelp}><Heart size={16} />{zh ? '如果是你想找人聊聊，看看支持资源' : 'If you need someone to talk to, find support'}</button>}
      </div>
    </section>
  </div>;
}
