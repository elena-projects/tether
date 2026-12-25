import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Brain, Check, Download, Heart, Lightbulb, RotateCcw, Save, Scale } from 'lucide-react';
import { Language, TetherState } from '../types';
import { appendReflectionNote } from '../services/reflectionNotes';
import { downloadReflectionCard } from '../services/reflectionCard';

interface Props {
  language: Language;
  state: TetherState;
  onBack: () => void;
  onContinue: () => void;
  onChooseSupport: (choice: 'calm' | 'express' | 'understood') => void;
  reflectionUid?: string;
  onSaved?: () => void;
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

const positiveSourceOptions: Array<Option<SourceId>> = [
  { id: 'relationship', label: { zh: '和某个人的连接', en: 'Connection with someone' } },
  { id: 'study', label: { zh: '一件做成的事', en: 'Something I accomplished' } },
  { id: 'body', label: { zh: '身体得到休息', en: 'My body got some rest' } },
  { id: 'uncertainty', label: { zh: '一件值得期待的事', en: 'Something to look forward to' } },
  { id: 'self', label: { zh: '和自己好好相处', en: 'Feeling at ease with myself' } },
  { id: 'unclear', label: { zh: '没有特别的原因', en: 'No particular reason' } },
];

const positiveNeedOptions: Array<Option<NeedId>> = [
  { id: 'understood', label: { zh: '记住它从哪里来', en: 'Remember where it came from' } },
  { id: 'settle', label: { zh: '慢慢感受一会儿', en: 'Savour it for a moment' } },
  { id: 'rest', label: { zh: '让它自然停留', en: 'Let it stay naturally' } },
  { id: 'clarity', label: { zh: '看见自己做对了什么', en: 'Notice what I did well' } },
  { id: 'express', label: { zh: '把这份心情留下来', en: 'Capture this feeling' } },
  { id: 'boundary', label: { zh: '把一点温柔传出去', en: 'Pass some warmth on' } },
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
  relationship: { zh: '它也许在保护你对连接、尊重或被认真对待的需要。越在乎一段关系，期待落空时越容易同时感到受伤和不舍。', en: 'It may be protecting your need for connection, respect, or being taken seriously. The more a relationship matters, the more hurt and attachment can coexist.' },
  study: { zh: '它也许在保护你对能力感和安全感的需要。持续被要求和评价时，大脑很容易把“我累了”误听成“我不够好”。', en: 'It may be protecting your need for competence and security. Under constant demands and evaluation, the mind can mistake “I am tired” for “I am not good enough.”' },
  body: { zh: '它也许是身体在提醒你已经接近负荷。睡眠不足、疼痛、饥饿或长期紧绷会放大情绪，但这不代表感受是假的。', en: 'It may be your body signalling that it is near its limit. Poor sleep, pain, hunger, or prolonged tension can amplify emotion without making it unreal.' },
  uncertainty: { zh: '它也许在保护你对确定和控制的需要。大脑反复预演风险，不一定是因为答案还不够多，而是想提前消除所有意外。', en: 'It may be protecting your need for certainty and control. Rehearsing risks is not always a lack of answers; the mind may be trying to remove every surprise in advance.' },
  self: { zh: '它也许在保护你不失败、不让人失望的愿望。只是当标准一直升高，“我正在努力”就容易被听成“我还不够好”。', en: 'It may be protecting your wish not to fail or disappoint anyone. When the standard keeps rising, “I am trying” can start to sound like “I am still not enough.”' },
  unclear: { zh: '情绪有时先于解释出现。你不必立刻找出一个完整原因；先承认它在这里，本身就是在听身体发出的信号。', en: 'Feelings can arrive before explanations. You do not need a complete reason immediately; acknowledging that it is here is already a way of listening.' },
};

const positiveSourceReading: Record<SourceId, Localized> = {
  relationship: { zh: '这份状态可能与被回应、被陪伴，或和某个人真实地连接有关。它提醒你：怎样的关系会让你更像自己。', en: 'This may have grown from feeling met, accompanied, or genuinely connected. It offers a clue about which relationships help you feel like yourself.' },
  study: { zh: '它可能来自一次完成、进步，或终于看见自己的努力。值得记住的不只是结果，还有你是怎样走到这里的。', en: 'It may come from finishing, progressing, or finally seeing your own effort. The useful clue is not only the outcome, but how you reached it.' },
  body: { zh: '身体得到一点休息后，注意力和情绪都有了更多空间。这提醒你：恢复并不是浪费时间。', en: 'With a little rest, your body made room for attention and feeling. This is a reminder that recovery is not wasted time.' },
  uncertainty: { zh: '期待会让人暂时看见未来的可能。你不需要保证它一定发生，也可以允许自己享受这一点光。', en: 'Anticipation can make future possibilities visible. You do not need to guarantee the outcome to enjoy this small light.' },
  self: { zh: '这可能来自一刻不需要证明、不需要追赶的自在。留意当时你允许了自己什么。', en: 'This may come from a moment without proving or chasing. Notice what you allowed yourself in that moment.' },
  unclear: { zh: '好的感受也不一定需要解释。知道自己曾经有过这一刻，就已经是一条可以回来的线索。', en: 'A good feeling does not always need an explanation. Knowing that this moment existed is already a clue you can return to.' },
};

const positiveNeedReading: Record<NeedId, Localized> = {
  understood: { zh: '记下一件带来这份状态的人、事或环境，下次你会更容易认出什么在支持自己。', en: 'Name one person, event, or condition that supported this state so it is easier to recognise next time.' },
  settle: { zh: '先不急着做下一件事。留意呼吸、肩膀和身体的轻松，让这一刻多停十秒。', en: 'Do not rush to the next thing. Notice your breath, shoulders, and ease in the body for ten more seconds.' },
  rest: { zh: '不需要抓住或复制快乐。允许它自然停留，也允许它自然离开。', en: 'You do not need to hold or recreate the feeling. Let it stay naturally and leave naturally.' },
  clarity: { zh: '回想一个自己做对的小选择。不是证明你很完美，而是看见哪些做法真正适合你。', en: 'Recall one choice you made well—not to prove perfection, but to notice what genuinely works for you.' },
  express: { zh: '用一句话、一个颜色或一张小画留住它。记录不是为了打卡，而是给未来的自己一条线索。', en: 'Capture it in one sentence, colour, or small drawing—not as a streak, but as a clue for your future self.' },
  boundary: { zh: '如果还有余力，可以把一点温柔传出去；如果没有，安静享受这一刻也完全足够。', en: 'If you have capacity, pass a little warmth on. If not, quietly enjoying this moment is entirely enough.' },
};

type Exercise = { title: Localized; prompt: Localized; placeholder?: Localized };

const exerciseFor = (need: NeedId | null, positive: boolean): Exercise => {
  if (positive) return {
    title: { zh: '给这一刻留一条线索', en: 'Leave one clue from this moment' },
    prompt: { zh: '写下是什么让这一刻有一点不同，未来的你也许会需要它。', en: 'Write what made this moment a little different. Your future self may need the clue.' },
    placeholder: { zh: '这一刻值得记住的是……', en: 'What is worth remembering is…' },
  };
  if (need === 'clarity') return {
    title: { zh: '把三件事分开', en: 'Separate three things' },
    prompt: { zh: '分别写下已经发生的事实、脑中担心的解释，以及你真实的感受。', en: 'Write what happened, what your mind fears it means, and what you actually feel.' },
    placeholder: { zh: '事实：\n我的猜测：\n我的感受：', en: 'What happened:\nMy interpretation:\nWhat I feel:' },
  };
  if (need === 'boundary') return {
    title: { zh: '试着写出一条边界', en: 'Try one boundary sentence' },
    prompt: { zh: '边界不是惩罚别人，而是说清楚自己愿意和不愿意的部分。', en: 'A boundary is not a punishment; it clarifies what you are and are not willing to do.' },
    placeholder: { zh: '我现在不愿意……；我愿意……', en: 'I am not willing to…; I am willing to…' },
  };
  if (need === 'rest') return {
    title: { zh: '把今天缩小一点', en: 'Make today a little smaller' },
    prompt: { zh: '写下一件今天可以少做、晚做，或请别人帮忙的事。', en: 'Name one thing you can do less of, do later, or ask for help with today.' },
    placeholder: { zh: '今天我可以允许自己少做……', en: 'Today I can allow myself to do less of…' },
  };
  return {
    title: { zh: '只选眼前的一小步', en: 'Choose only the next small step' },
    prompt: { zh: '不解决全部问题。写下一件由你决定、而且对自己温和的小事。', en: 'Do not solve everything. Name one gentle action that is yours to choose.' },
    placeholder: { zh: '接下来，我可以先……', en: 'Next, I can…' },
  };
};

type Responsibility = { mine: Localized; notMine: Localized; closing: Localized };

const responsibilityReading: Record<SourceId, Responsibility> = {
  relationship: {
    mine: { zh: '我的感受、表达方式、选择和边界。', en: 'My feelings, how I communicate, my choices, and my boundaries.' },
    notMine: { zh: '对方是否理解、怎样回应，以及对方最后的决定。', en: 'Whether the other person understands, how they respond, and what they ultimately decide.' },
    closing: { zh: '我可以承认自己很在乎，也只为自己的选择和边界负责。', en: 'I can admit that I care while taking responsibility only for my choices and boundaries.' },
  },
  study: {
    mine: { zh: '今天投入多少、怎样求助、什么时候休息，以及下一小步。', en: 'What I put in today, how I ask for help, when I rest, and my next small step.' },
    notMine: { zh: '一次结果、别人的评价、所有竞争，以及未来每一种变化。', en: 'A single outcome, other people’s judgments, every competition, or every future change.' },
    closing: { zh: '我可以认真努力，但不需要用一次结果证明自己的价值。', en: 'I can work sincerely without using one outcome to prove my worth.' },
  },
  body: {
    mine: { zh: '停下来照顾身体、降低一点负荷，并在需要时寻求帮助。', en: 'Pausing to care for my body, reducing the load, and seeking help when needed.' },
    notMine: { zh: '要求身体立刻恢复，或因为疲惫而责怪自己。', en: 'Making my body recover immediately or blaming myself for being tired.' },
    closing: { zh: '我可以承认自己撑得有些久了，休息不是失败。', en: 'I can admit that I have been carrying this for a while. Rest is not failure.' },
  },
  uncertainty: {
    mine: { zh: '确认眼前的事实，完成今天能够决定的一小步。', en: 'Checking the facts in front of me and taking one step I can choose today.' },
    notMine: { zh: '提前控制未来、猜中所有结果，或保证事情一定顺利。', en: 'Controlling the future, predicting every outcome, or guaranteeing that everything goes well.' },
    closing: { zh: '我可以承认自己害怕未知，也只处理今天能处理的部分。', en: 'I can admit that uncertainty scares me and handle only the part available today.' },
  },
  self: {
    mine: { zh: '重新看待标准、允许求助，并决定什么程度已经足够。', en: 'Reconsidering the standard, allowing help, and deciding what is enough.' },
    notMine: { zh: '永远不犯错、让所有人满意，或随时保持最好状态。', en: 'Never making mistakes, pleasing everyone, or always performing at my best.' },
    closing: { zh: '我可以继续成长，但不需要先变得完美才值得被善待。', en: 'I can keep growing without becoming perfect before I deserve kindness.' },
  },
  unclear: {
    mine: { zh: '留意感受、照顾当下，并给答案一点出现的时间。', en: 'Noticing the feeling, caring for this moment, and giving the answer time to appear.' },
    notMine: { zh: '现在就解释清楚一切，或因为没有原因而否定感受。', en: 'Explaining everything right now or dismissing the feeling because there is no clear reason.' },
    closing: { zh: '即使还不知道原因，我也可以先承认这份感受是真的。', en: 'Even without knowing why, I can acknowledge that this feeling is real.' },
  },
};

const fallbackResponsibility: Responsibility = {
  mine: { zh: '承认此刻的感受，并选择一个愿意为自己做的小动作。', en: 'Acknowledging what I feel and choosing one small action for myself.' },
  notMine: { zh: '立刻弄懂所有原因、控制全部结果，或强迫自己马上好起来。', en: 'Understanding every cause, controlling every outcome, or forcing myself to feel better immediately.' },
  closing: { zh: '我可以承认此刻并不好受，也只需要照顾眼前这一小步。', en: 'I can admit that this is hard and care only for the next small step.' },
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

export default function EmotionReflection({ language, state, onBack, onContinue, onChooseSupport, reflectionUid, onSaved }: Props) {
  const canSaveToDevice = Boolean(reflectionUid);
  const zh = language === 'zh';
  const [stage, setStage] = useState<Stage>('emotion');
  const [emotions, setEmotions] = useState<string[]>([]);
  const [source, setSource] = useState<SourceId | null>(null);
  const [need, setNeed] = useState<NeedId | null>(null);
  const [exerciseText, setExerciseText] = useState('');
  const [exerciseDone, setExerciseDone] = useState(false);
  const [savedToDevice, setSavedToDevice] = useState(false);
  const [downloadState, setDownloadState] = useState<'idle' | 'working' | 'done' | 'error'>('idle');
  const [saveError, setSaveError] = useState('');
  const positive = state.valence > 60;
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
  const restart = () => { setEmotions([]); setSource(null); setNeed(null); setExerciseText(''); setExerciseDone(false); setSavedToDevice(false); setDownloadState('idle'); setSaveError(''); setStage('emotion'); };
  const skip = () => {
    if (stage === 'emotion') setEmotions([]);
    if (stage === 'source') setSource(null);
    if (stage === 'need') setNeed(null);
    next();
  };

  const quickSupport = !positive && need === 'understood'
    ? { id: 'understood' as const, label: zh ? '收下一点理解' : 'Receive some understanding' }
    : !positive && (need === 'settle' || need === 'rest')
      ? { id: 'calm' as const, label: zh ? '陪身体慢下来' : 'Help my body settle' }
      : !positive && need === 'express'
        ? { id: 'express' as const, label: zh ? '把它表达出来' : 'Express what I feel' }
        : null;

  if (stage === 'result') {
    const responsibility = source ? responsibilityReading[source] : fallbackResponsibility;
    const exercise = exerciseFor(need, positive);
    const hardToName = selectedEmotionLabels.some(label => label === '说不清' || label === 'Hard to name');
    const feelingStatement = selectedEmotionLabels.length && !hardToName
      ? (zh ? `我现在感到${selectedEmotionLabels.join('、')}。` : `Right now I feel ${selectedEmotionLabels.join(' and ').toLowerCase()}.`)
      : (zh ? '我现在有一种还说不清的感受。' : 'Right now I have a feeling I cannot quite name.');
    const takeaway = positive
      ? (zh ? '我不需要抓住快乐，只需要记住什么在支持我。' : 'I do not need to hold onto happiness; I only need to remember what supports me.')
      : responsibility.closing[language];
    const saveToDevice = () => {
      setSaveError('');
      const saved = appendReflectionNote(reflectionUid, {
        id: Date.now(), timestamp: Date.now(), feeling: feelingStatement,
        exerciseTitle: exercise.title[language], text: exerciseText.trim(), takeaway,
        valence: state.valence, arousal: state.arousal,
      });
      if (!saved) return setSaveError(zh ? '没有保存成功。可以先下载为图片。' : 'Could not save it. You can download the image instead.');
      setSavedToDevice(true);
      onSaved?.();
    };
    const downloadCard = async () => {
      setDownloadState('working');
      try {
        await downloadReflectionCard({ language, feeling: feelingStatement, exerciseTitle: exercise.title[language], text: exerciseText.trim(), takeaway });
        setDownloadState('done');
      } catch {
        setDownloadState('error');
      }
    };
    return <section className="emotion-reflection emotion-reflection-result" aria-labelledby="emotion-reflection-title">
      <button type="button" className="space-back" onClick={goBack}><ArrowLeft size={16} />{zh ? '修改刚才的选择' : 'Change my answers'}</button>
      <header>
        <span aria-hidden="true"><Brain size={24} /></span>
        <p>{positive ? (zh ? '记住此刻的自己' : 'Remember this moment') : (zh ? '听懂此刻的自己' : 'Listen to this moment')}</p>
        <h2 id="emotion-reflection-title">{positive ? (zh ? '让这份好感受留下一点线索' : 'Let this good feeling leave a clue') : (zh ? '先不绕开这份感受' : 'Start by not turning away')}</h2>
      </header>
      <div className="emotion-reflection-body">
        <blockquote className="emotion-facing-statement">“{feelingStatement}”</blockquote>
        {positive ? <>
          <p>{zh ? '不急着越过它，也不需要把快乐变成任务。只是看见：这一刻曾经真实地出现过。' : 'Do not rush past it or turn happiness into a task. Simply notice that this moment was real.'}</p>
          <details className="emotion-insight"><summary>{zh ? '看看是什么在支持这份状态' : 'See what may be supporting this state'}</summary><p>{source ? positiveSourceReading[source][language] : broadReading(state)[language]}</p></details>
          <section><Lightbulb size={18} /><div><h3>{zh ? '让它留下一条可以回来的线索' : 'Leave a clue you can return to'}</h3><p>{need ? positiveNeedReading[need][language] : (zh ? '留意这份状态出现时，你在哪里、和谁在一起，以及刚刚做了什么。' : 'Notice where you were, who you were with, and what you had just done when this feeling appeared.')}</p></div></section>
        </> : <>
          <p>{zh ? '直面情绪不是让它变大，也不是认定自己就是这样；只是停止和已经存在的感受争辩。' : 'Facing an emotion does not make it bigger or define who you are. It simply means no longer arguing with what is already here.'}</p>
          <section className="emotion-responsibility"><Scale size={18} /><div><h3>{zh ? '把由我决定的，和不由我一个人决定的分开' : 'Separate what I can choose from what I cannot decide alone'}</h3><div className="emotion-responsibility-grid"><p><strong>{zh ? '由我决定的部分' : 'What I can choose'}</strong>{responsibility.mine[language]}</p><p><strong>{zh ? '不由我一个人决定' : 'What I cannot decide alone'}</strong>{responsibility.notMine[language]}</p></div></div></section>
          <details className="emotion-insight"><summary>{zh ? '想知道这份情绪可能在保护什么？' : 'What might this feeling be protecting?'}</summary><p>{source ? sourceReading[source][language] : broadReading(state)[language]}</p></details>
          <div className="emotion-takeaway"><small>{zh ? '此刻可以带走的一句话' : 'One sentence to take with you'}</small><p>“{takeaway}”</p></div>
        </>}
        <section className="emotion-exercise"><Lightbulb size={18} /><div><h3>{exercise.title[language]}</h3><p>{exercise.prompt[language]}</p><textarea value={exerciseText} onChange={event => { setExerciseText(event.target.value); setExerciseDone(false); setSavedToDevice(false); setDownloadState('idle'); setSaveError(''); }} placeholder={exercise.placeholder?.[language]} rows={positive || need === 'clarity' ? 3 : 2} maxLength={360} aria-label={exercise.title[language]} /><button type="button" onClick={() => setExerciseDone(true)} disabled={!exerciseText.trim()} className={exerciseDone ? 'is-done' : ''}>{exerciseDone ? <><Check size={15} />{zh ? '这一小步已经完成' : 'This small step is done'}</> : (zh ? '完成这一小步' : 'Complete this small step')}</button><small>{exerciseDone ? (zh ? '现在可以选择保存在本机，或下载为图片。' : 'You can now save it on this device or download it as an image.') : (zh ? '完成后再决定要不要留下；不会自动保存。' : 'Finish first, then decide whether to keep it. Nothing is saved automatically.')}</small></div></section>
        {exerciseDone && <div className="emotion-save-panel" aria-live="polite">
          <div>
            {canSaveToDevice && <button type="button" onClick={saveToDevice} disabled={savedToDevice}><Save size={16} />{savedToDevice ? (zh ? '已保存到这台设备' : 'Saved on this device') : (zh ? '保存到这台设备' : 'Save on this device')}</button>}
            <button type="button" onClick={downloadCard} disabled={downloadState === 'working'}><Download size={16} />{downloadState === 'working' ? (zh ? '正在生成图片…' : 'Creating image…') : downloadState === 'done' ? (zh ? '再次下载图片' : 'Download image again') : (zh ? '下载为图片' : 'Download as image')}</button>
            {savedToDevice && <button type="button" onClick={() => onChooseSupport('calm')}>{zh ? '查看本机记录' : 'View saved reflections'}<ArrowRight size={15} /></button>}
          </div>
          {!canSaveToDevice && <p>{zh ? '匿名进入时不会在浏览器里留下记录，但仍可以下载图片。' : 'Anonymous visits do not leave a browser record, but you can still download the image.'}</p>}
          {canSaveToDevice && <p>{savedToDevice ? (zh ? '可在当前身份的「先稳一稳 → 我留下的理解」查看或删除。' : 'View or delete it under “Reflections I kept” in your current session.') : (zh ? '记录只存在这台设备。重新输入昵称会开启新身份；想长期留存，可以下载图片。共享设备上建议不要保留敏感内容。' : 'Records stay on this device. Entering a nickname again starts a new identity. Download an image if you want to keep a copy. Avoid keeping sensitive notes on shared devices.')}</p>}
          {saveError && <p className="is-error">{saveError}</p>}
          {downloadState === 'error' && <p className="is-error">{zh ? '图片生成失败，请再试一次。' : 'The image could not be created. Please try again.'}</p>}
        </div>}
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
      ? { eyebrow: zh ? '第 2 步 · 看见来源' : 'Step 2 · Notice the source', title: positive ? (zh ? '这份状态可能从哪里来？' : 'What may have supported this feeling?') : (zh ? '它可能从哪里来？' : 'What might be feeding it?'), hint: zh ? '选最靠近的一项就好，不需要完全确定。' : 'Choose the closest option. You do not need to be certain.' }
      : { eyebrow: zh ? '第 3 步 · 看见需要' : 'Step 3 · Notice the need', title: positive ? (zh ? '你想怎样留住这条线索？' : 'How would you like to keep this clue?') : (zh ? '此刻，你更需要什么？' : 'What do you need most right now?'), hint: positive ? (zh ? '不需要抓住快乐，只是记住什么在支持你。' : 'You do not need to hold onto happiness—only notice what supports you.') : (zh ? '不是“应该做什么”，而是现在什么会让你轻一点。' : 'Not what you should do—what might make this moment a little lighter.') };
  const options = stage === 'emotion' ? emotionOptions : stage === 'source' ? (positive ? positiveSourceOptions : sourceOptions) : (positive ? positiveNeedOptions : needOptions);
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
        return <button key={option.id} type="button" className={selected ? 'is-selected' : ''} role={stage === 'emotion' ? undefined : 'radio'} aria-checked={stage === 'emotion' ? undefined : selected} aria-pressed={stage === 'emotion' ? selected : undefined} onClick={() => {
          if (stage === 'emotion') return toggleEmotion(option.id);
          if (stage === 'source') setSource(option.id as SourceId);
          else setNeed(option.id as NeedId);
          setExerciseText('');
          setExerciseDone(false);
          setSavedToDevice(false);
          setDownloadState('idle');
          setSaveError('');
        }}>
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
