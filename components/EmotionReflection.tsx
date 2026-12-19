import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Brain, Check, Heart, Lightbulb, RotateCcw } from 'lucide-react';
import { Language, TetherState } from '../types';

interface Props {
  language: Language;
  state: TetherState;
  onBack: () => void;
  onContinue: () => void;
  onChooseSupport: (choice: 'calm' | 'express' | 'understood') => void;
}

type Stage = 'emotion' | 'source' | 'need' | 'result';
type SourceId = 'relationship' | 'study' | 'body' | 'uncertainty' | 'self' | 'unclear';
type NeedId = 'understood' | 'settle' | 'rest' | 'clarity' | 'express' | 'boundary';
type Localized = { zh: string; en: string };
type Option<T extends string> = { id: T; label: Localized };

const optionsFrom = (group: string, values: string[]): Array<Option<string>> => values.map((value, index) => {
  const [zh, en] = value.split('|');
  return { id: `${group}-${index}`, label: { zh, en } };
});

const emotionSets = {
  tense: optionsFrom('tense', ['焦虑|Anxious', '害怕|Afraid', '紧张|Tense', '烦躁|Irritated', '有压力|Pressured', '说不清|Hard to name']),
  low: optionsFrom('low', ['难过|Sad', '疲惫|Drained', '失望|Disappointed', '委屈|Hurt', '孤独|Lonely', '说不清|Hard to name']),
  hurt: optionsFrom('hurt', ['难过|Sad', '受伤|Hurt', '委屈|Wronged', '失望|Disappointed', '孤独|Lonely', '说不清|Hard to name']),
  bright: optionsFrom('bright', ['开心|Happy', '兴奋|Excited', '期待|Hopeful', '有力量|Energised', '轻松|Light', '说不清|Hard to name']),
  calm: optionsFrom('calm', ['平静|Calm', '满足|Content', '安心|Reassured', '放松|Relaxed', '有余力|Resourced', '说不清|Hard to name']),
  neutral: optionsFrom('neutral', ['平淡|Neutral', '麻木|Numb', '混乱|Confused', '疲惫|Tired', '还可以|Okay', '说不清|Hard to name']),
};

const sourceOptions: Array<Option<SourceId>> = [
  { id: 'relationship', label: { zh: '一段关系', en: 'A relationship' } },
  { id: 'study', label: { zh: '学习或工作', en: 'Study or work' } },
  { id: 'body', label: { zh: '身体很累', en: 'Physical fatigue' } },
  { id: 'uncertainty', label: { zh: '变化与不确定', en: 'Change or uncertainty' } },
  { id: 'self', label: { zh: '对自己的要求', en: 'Pressure from myself' } },
  { id: 'unclear', label: { zh: '没有明显原因', en: 'No clear reason' } },
];

const needOptions: Array<Option<NeedId>> = [
  { id: 'understood', label: { zh: '被理解、被接住', en: 'To feel understood' } },
  { id: 'settle', label: { zh: '先平静一点', en: 'To settle first' } },
  { id: 'rest', label: { zh: '休息，不再硬撑', en: 'Rest without pushing' } },
  { id: 'clarity', label: { zh: '理清发生了什么', en: 'Make sense of it' } },
  { id: 'express', label: { zh: '把感受表达出来', en: 'Express what I feel' } },
  { id: 'boundary', label: { zh: '一点边界或行动', en: 'A boundary or next step' } },
];

const emotionSetFor = ({ valence, arousal }: TetherState) => {
  if (valence < 40 && arousal > 55) return emotionSets.tense;
  if (valence < 40 && arousal < 45) return emotionSets.low;
  if (valence < 40) return emotionSets.hurt;
  if (valence > 60 && arousal > 58) return emotionSets.bright;
  if (valence > 60) return emotionSets.calm;
  return emotionSets.neutral;
};

const broadReading = ({ valence, arousal }: TetherState): Localized => {
  if (valence < 40 && arousal > 55) return { zh: '你的身心可能正处在警觉里。大脑会提前寻找风险，让还没发生的事显得更靠近。', en: 'Your system may be on alert. The mind can scan ahead for risk and make future possibilities feel closer.' };
  if (valence < 40 && arousal < 45) return { zh: '低能量有时是在提醒你：已经承受、适应或消耗了一段时间。它不需要一个“足够严重”的理由。', en: 'Low energy can mean you have been carrying, adapting, or spending yourself for a while. It does not need a dramatic reason.' };
  if (valence < 40) return { zh: '这份不舒服可能与失去、落空，或某个重要需要没有被接住有关。说不清原因，也不代表它不真实。', en: 'This discomfort may be connected to loss, disappointment, or an important need not being met. Not knowing why does not make it less real.' };
  if (valence > 60 && arousal > 58) return { zh: '你的身心可能正在回应期待、满足或重新出现的力量。积极情绪也值得被认真看见。', en: 'Your system may be responding to anticipation, satisfaction, or renewed energy. Positive feelings also deserve attention.' };
  if (valence > 60) return { zh: '此刻似乎有了一点可以停靠的空间。平静不是“没有情绪”，而是身心暂时不必追赶。', en: 'There seems to be a little room to rest. Calm is not an absence of feeling; it is a moment without needing to chase.' };
  return { zh: '几种感受可能同时存在，身心也可能只是在过渡。暂时没有准确的名字，并不说明你出了问题。', en: 'Several feelings may coexist, or your system may simply be in transition. Not having a precise name does not mean something is wrong.' };
};

const sourceReading: Record<SourceId, Localized> = {
  relationship: { zh: '如果它与一段关系有关，情绪里可能同时有在乎、期待和受伤。', en: 'If this comes from a relationship, care, expectation, and hurt may be present at the same time.' },
  study: { zh: '持续的要求和评价容易让人把疲惫误听成“我不够好”。', en: 'Ongoing demands and evaluation can make tiredness sound like “I am not good enough.”' },
  body: { zh: '睡眠不足、疼痛、饥饿或长期紧绷都会放大情绪；这不代表你的感受是假的。', en: 'Poor sleep, pain, hunger, or prolonged tension can amplify emotion; that does not make the feeling unreal.' },
  uncertainty: { zh: '面对不确定时，大脑常会反复预演风险，试图换来一点控制感。', en: 'When things are uncertain, the mind often rehearses risks in search of a little control.' },
  self: { zh: '很高的自我要求可能把“我正在努力”变成“我还不够好”。', en: 'High self-expectations can turn “I am trying” into “I am still not enough.”' },
  unclear: { zh: '没有明显原因也成立。情绪有时先于解释出现，你不必现在就把它想明白。', en: 'No clear reason is also valid. Feelings can arrive before explanations, and you do not have to solve them now.' },
};

const needReading: Record<NeedId, Localized> = {
  understood: { zh: '你此刻可能不急着解决问题，而更需要有人认真听见，不催你变好。', en: 'You may not need a solution yet; you may need to be heard without being rushed to feel better.' },
  settle: { zh: '先让呼吸和身体慢下来，常常比继续分析更有帮助。等警报小一点，再决定下一步。', en: 'Letting the breath and body slow down may help more than analysing further. Decide what comes next after the alarm softens.' },
  rest: { zh: '可以先把今天缩小一点。休息、喝水，或少完成一件事，都不是放弃。', en: 'You can make today smaller. Resting, drinking water, or doing one less thing is not giving up.' },
  clarity: { zh: '先分开“已经发生的事实”“脑中担心的解释”和“我的感受”，事情可能会清楚一点。', en: 'Separating what happened, what your mind fears it means, and what you feel may bring a little clarity.' },
  express: { zh: '有些感受需要先有一个出口，不必写得完整或漂亮；颜色、形状和一句话都可以。', en: 'Some feelings need an outlet before an answer. It does not have to be polished; colour, shape, or one sentence is enough.' },
  boundary: { zh: '可以先找一个只由你决定的小动作：暂停、说“不”，或晚一点再回应。', en: 'Look for one small action that is yours to choose: pause, say no, or respond later.' },
};

const stageIndex: Record<Stage, number> = { emotion: 0, source: 1, need: 2, result: 3 };

export default function EmotionReflection({ language, state, onBack, onContinue, onChooseSupport }: Props) {
  const zh = language === 'zh';
  const [stage, setStage] = useState<Stage>('emotion');
  const [emotions, setEmotions] = useState<string[]>([]);
  const [source, setSource] = useState<SourceId | null>(null);
  const [need, setNeed] = useState<NeedId | null>(null);
  const emotionOptions = useMemo(() => emotionSetFor(state), [state]);

  const toggleEmotion = (id: string) => setEmotions(current => {
    if (current.includes(id)) return current.filter(item => item !== id);
    const unclearId = emotionOptions.find(option => option.label.zh === '说不清')?.id;
    if (id === unclearId) return [id];
    const named = current.filter(item => item !== unclearId);
    return named.length < 2 ? [...named, id] : [named[1], id];
  });
  const selectedEmotionLabels = emotionOptions.filter(option => emotions.includes(option.id)).map(option => option.label[language]);
  const next = () => setStage(current => current === 'emotion' ? 'source' : current === 'source' ? 'need' : 'result');
  const goBack = () => {
    if (stage === 'emotion') return onBack();
    setStage(current => current === 'result' ? 'need' : current === 'need' ? 'source' : 'emotion');
  };
  const restart = () => { setEmotions([]); setSource(null); setNeed(null); setStage('emotion'); };
  const skip = () => {
    if (stage === 'emotion') setEmotions([]);
    if (stage === 'source') setSource(null);
    if (stage === 'need') setNeed(null);
    next();
  };

  const quickSupport = need === 'understood'
    ? { id: 'understood' as const, label: zh ? '收下一点理解' : 'Receive some understanding' }
    : need === 'settle' || need === 'rest'
      ? { id: 'calm' as const, label: zh ? '陪身体慢下来' : 'Help my body settle' }
      : need === 'express'
        ? { id: 'express' as const, label: zh ? '把它表达出来' : 'Express what I feel' }
        : null;

  if (stage === 'result') {
    const relationshipBoundary = source === 'relationship' && (need === 'boundary' || need === 'clarity');
    return <section className="emotion-reflection emotion-reflection-result" aria-labelledby="emotion-reflection-title">
      <button type="button" className="space-back" onClick={goBack}><ArrowLeft size={16} />{zh ? '修改刚才的选择' : 'Change my answers'}</button>
      <header>
        <span aria-hidden="true"><Brain size={24} /></span>
        <p>{zh ? '一种可能的理解' : 'One possible reading'}</p>
        <h2 id="emotion-reflection-title">{selectedEmotionLabels.length ? (zh ? `你刚才选到了「${selectedEmotionLabels.join('、')}」` : `You chose “${selectedEmotionLabels.join('” and “')}”`) : (zh ? '先陪这份感受待一会儿' : 'Stay with this feeling for a moment')}</h2>
      </header>
      <div className="emotion-reflection-body">
        <p>{broadReading(state)[language]}</p>
        {source && <section><Heart size={18} /><div><h3>{zh ? '它可能从哪里来' : 'What may be feeding it'}</h3><p>{sourceReading[source][language]}</p></div></section>}
        {need && <section><Lightbulb size={18} /><div><h3>{zh ? '它可能在提醒你' : 'What it may be asking for'}</h3><p>{needReading[need][language]}</p></div></section>}
        {relationshipBoundary && <section><Check size={18} /><div><h3>{zh ? '可以试着分清彼此能负责的部分' : 'Try separating what each person can own'}</h3><p>{zh ? '你的感受、选择和边界由你照顾；对方的反应与决定属于对方。这样做不是把关系推开，而是少替彼此承担。' : 'You can care for your feelings, choices, and boundaries; the other person owns their reactions and decisions. This is not pushing the relationship away—it is carrying less for each other.'}</p></div></section>}
      </div>
      <p className="emotion-reflection-note">{zh ? '这不是诊断，也不是对你的定论。它只根据你刚才的选择，提供一种可能的理解；不贴合的部分可以放下。你的选择不会上传或保存。' : 'This is not a diagnosis or a conclusion about you. It is one possible reading based on your choices; leave behind anything that does not fit. Your choices are not uploaded or saved.'}</p>
      <div className="emotion-reflection-actions">
        {quickSupport && <button type="button" className="space-primary" onClick={() => onChooseSupport(quickSupport.id)}>{quickSupport.label}<ArrowRight size={16} /></button>}
        <button type="button" className={quickSupport ? 'emotion-secondary' : 'space-primary'} onClick={onContinue}>{zh ? '看看其他适合此刻的方式' : 'See other ways to feel supported'}<ArrowRight size={16} /></button>
        <button type="button" className="emotion-restart" onClick={restart}><RotateCcw size={14} />{zh ? '重新辨认一次' : 'Start again'}</button>
      </div>
    </section>;
  }

  const config = stage === 'emotion'
    ? { eyebrow: zh ? '第 1 步 · 辨认' : 'Step 1 · Name it', title: zh ? '这种感觉更像什么？' : 'What does this feel most like?', hint: zh ? '最多选两个；没有贴切的词，也可以跳过。' : 'Choose up to two, or skip if no word fits.' }
    : stage === 'source'
      ? { eyebrow: zh ? '第 2 步 · 看见来源' : 'Step 2 · Notice the source', title: zh ? '它可能从哪里来？' : 'What might be feeding it?', hint: zh ? '选最靠近的一项就好，不需要完全确定。' : 'Choose the closest option. You do not need to be certain.' }
      : { eyebrow: zh ? '第 3 步 · 看见需要' : 'Step 3 · Notice the need', title: zh ? '此刻，你更需要什么？' : 'What do you need most right now?', hint: zh ? '不是“应该做什么”，而是现在什么会让你轻一点。' : 'Not what you should do—what might make this moment a little lighter.' };
  const options = stage === 'emotion' ? emotionOptions : stage === 'source' ? sourceOptions : needOptions;
  const hasChoice = stage === 'emotion' ? emotions.length > 0 : stage === 'source' ? Boolean(source) : Boolean(need);

  return <section className="emotion-reflection emotion-reflection-flow" aria-labelledby="emotion-reflection-title">
    <button type="button" className="space-back" onClick={goBack}><ArrowLeft size={16} />{stage === 'emotion' ? (zh ? '返回选择' : 'Back to choices') : (zh ? '上一步' : 'Previous step')}</button>
    <div className="emotion-reflection-progress" aria-label={zh ? `共 3 步，第 ${stageIndex[stage] + 1} 步` : `Step ${stageIndex[stage] + 1} of 3`}>
      {[0, 1, 2].map(index => <span key={index} className={index <= stageIndex[stage] ? 'is-active' : ''} />)}
    </div>
    <header>
      <span aria-hidden="true"><Brain size={24} /></span>
      <p>{config.eyebrow}</p>
      <h2 id="emotion-reflection-title">{config.title}</h2>
      <small>{config.hint}</small>
    </header>
    <div className="emotion-option-grid" role={stage === 'emotion' ? 'group' : 'radiogroup'} aria-label={config.title}>
      {options.map(option => {
        const selected = stage === 'emotion' ? emotions.includes(option.id) : stage === 'source' ? source === option.id : need === option.id;
        return <button key={option.id} type="button" className={selected ? 'is-selected' : ''} role={stage === 'emotion' ? undefined : 'radio'} aria-checked={stage === 'emotion' ? undefined : selected} aria-pressed={stage === 'emotion' ? selected : undefined} onClick={() => stage === 'emotion' ? toggleEmotion(option.id) : stage === 'source' ? setSource(option.id as SourceId) : setNeed(option.id as NeedId)}>
          <span>{option.label[language]}</span>{selected && <Check size={16} aria-hidden="true" />}
        </button>;
      })}
    </div>
    <div className="emotion-flow-actions">
      <button type="button" className="space-primary" onClick={next}>{hasChoice ? (zh ? '继续' : 'Continue') : (zh ? '先跳过' : 'Skip for now')}<ArrowRight size={16} /></button>
      {hasChoice && <button type="button" className="emotion-skip" onClick={skip}>{zh ? '跳过这一题' : 'Skip this question'}</button>}
    </div>
    <p className="emotion-reflection-note">{zh ? '这些选择只用于生成当前页面的回应，不会上传或保存。' : 'These choices only shape this response. They are not uploaded or saved.'}</p>
  </section>;
}
