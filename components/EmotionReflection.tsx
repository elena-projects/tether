import React from 'react';
import { ArrowLeft, ArrowRight, Brain, Heart, Lightbulb } from 'lucide-react';
import { Language, TetherState } from '../types';

interface Props {
  language: Language;
  state: TetherState;
  onBack: () => void;
  onContinue: () => void;
}

type Reflection = {
  name: { zh: string; en: string };
  meaning: { zh: string; en: string };
  effect: { zh: string; en: string };
  next: { zh: string; en: string };
};

function reflectionFor({ valence, arousal }: TetherState): Reflection {
  if (valence < 40 && arousal > 55) return {
    name: { zh: '可能更接近紧张或焦虑', en: 'This may be closer to tension or anxiety' },
    meaning: { zh: '当大脑感觉事情还没有确定，它会提前寻找风险。心里停不下来，不代表你做得不够好；可能只是警报系统开得有点大。', en: 'When something feels uncertain, the mind starts scanning ahead for risk. A busy mind does not mean you are failing; your alarm system may simply be turned up.' },
    effect: { zh: '它可能让呼吸变浅、注意力变窄，也让还没发生的事显得更迫近。', en: 'It can make breathing shallower, narrow attention, and make future possibilities feel more immediate.' },
    next: { zh: '现在不必解决所有问题。先让身体收到一个“这一刻是安全的”信号，会比继续想更有帮助。', en: 'You do not need to solve everything now. Giving your body one signal that this moment is safe may help more than thinking harder.' },
  };
  if (valence < 40 && arousal < 45) return {
    name: { zh: '可能更接近低落或疲惫', en: 'This may be closer to feeling low or depleted' },
    meaning: { zh: '能量变低有时是在提醒你：已经承受、适应或消耗了一段时间。它不一定需要一个“足够严重”的理由。', en: 'Low energy can be a sign that you have been carrying, adapting, or spending yourself for a while. It does not need a dramatic reason to be real.' },
    effect: { zh: '它可能让行动变慢、兴趣减少，也更容易把普通困难理解成“我做不到”。', en: 'It can slow action, reduce interest, and make ordinary difficulty sound like “I cannot do this.”' },
    next: { zh: '先把今天缩小一点：休息、喝水，或只完成一个很小的动作。情绪不是对你能力的判决。', en: 'Make today a little smaller: rest, drink water, or do one tiny action. This feeling is not a verdict on your ability.' },
  };
  if (valence < 40) return {
    name: { zh: '可能是一种难过或受伤', en: 'This may be sadness or hurt' },
    meaning: { zh: '难过常常出现在某件重要的事没有如愿、关系没有被接住，或你需要的东西暂时缺席时。说不清原因，也不代表它是假的。', en: 'Sadness often appears when something important did not work out, a relationship did not hold us, or something we need is absent. Not knowing why does not make it less real.' },
    effect: { zh: '它会把注意力拉向失去和不足，也可能让你更想退开、安静下来。', en: 'It draws attention toward loss and absence, and may make you want to withdraw or become quiet.' },
    next: { zh: '可以先允许它存在，再决定要不要表达、被陪伴，或只是休息。你不需要立刻把自己修好。', en: 'You can let it exist before deciding whether to express it, seek company, or simply rest. You do not have to fix yourself immediately.' },
  };
  if (valence > 60 && arousal > 58) return {
    name: { zh: '可能更接近轻快或兴奋', en: 'This may be closer to joy or excitement' },
    meaning: { zh: '你的身心可能正在回应一件让你期待、满足或重新有力量的事。积极情绪也值得被认真看见，而不只是匆匆略过。', en: 'Your mind and body may be responding to anticipation, satisfaction, or renewed energy. Positive feelings deserve to be noticed rather than hurried past.' },
    effect: { zh: '它可能让思路更开放、更愿意连接，也更想开始行动。', en: 'It can broaden attention, make connection easier, and create an urge to act.' },
    next: { zh: '先留意是什么带来了这点光；如果仍有余力，也可以把一点温柔留给别人。', en: 'Notice what brought this light. If you still have capacity, you might pass a little warmth to someone else.' },
  };
  if (valence > 60) return {
    name: { zh: '可能更接近平静或满足', en: 'This may be closer to calm or contentment' },
    meaning: { zh: '此刻没有很强的警报，也不需要追赶什么。平静不是“没有情绪”，而是身心暂时有了可以停靠的空间。', en: 'There may be no strong alarm and nothing to chase right now. Calm is not an absence of feeling; it is room for the mind and body to settle.' },
    effect: { zh: '它通常让注意力更宽，也更容易看见自己和别人真正需要什么。', en: 'It often widens attention and makes it easier to notice what you and others actually need.' },
    next: { zh: '可以记住这一刻从哪里来，也可以在不勉强自己的前提下，把温柔传下去。', en: 'You can remember where this moment came from, or pass some warmth forward without pressuring yourself.' },
  };
  return {
    name: { zh: '可能是一种平平的、还说不清的状态', en: 'This may be an ordinary or hard-to-name state' },
    meaning: { zh: '并不是每一刻都需要有明确名称。有时几种感受同时出现，有时身心只是在过渡。', en: 'Not every moment needs a precise label. Several feelings may coexist, or your system may simply be in transition.' },
    effect: { zh: '这种模糊可能让人不知道该做什么，但它本身不说明你出了问题。', en: 'Uncertainty can make the next step unclear, but it does not mean something is wrong with you.' },
    next: { zh: '先注意身体最明显的一个感觉，或选择现在最容易做的一件小事，就够了。', en: 'Notice the clearest sensation in your body, or choose the easiest small next step. That is enough.' },
  };
}

export default function EmotionReflection({ language, state, onBack, onContinue }: Props) {
  const zh = language === 'zh';
  const copy = reflectionFor(state);
  return <section className="emotion-reflection" aria-labelledby="emotion-reflection-title">
    <button type="button" className="space-back" onClick={onBack}><ArrowLeft size={16} />{zh ? '返回选择' : 'Back to choices'}</button>
    <header>
      <span><Brain size={24} /></span>
      <p>{zh ? '一封关于此刻的短信' : 'A short note about this moment'}</p>
      <h2 id="emotion-reflection-title">{copy.name[language]}</h2>
    </header>
    <div className="emotion-reflection-body">
      <p>{copy.meaning[language]}</p>
      <section><Heart size={18} /><div><h3>{zh ? '它可能怎样影响你' : 'How it may affect you'}</h3><p>{copy.effect[language]}</p></div></section>
      <section><Lightbulb size={18} /><div><h3>{zh ? '现在可以怎么照顾自己' : 'What may help now'}</h3><p>{copy.next[language]}</p></div></section>
    </div>
    <p className="emotion-reflection-note">{zh ? '这不是诊断，也不是在替你下结论；只是根据你刚才选择的感受与能量，提供一个可能的理解。' : 'This is not a diagnosis or a conclusion about you—only one possible reading of the feeling and energy you selected.'}</p>
    <button type="button" className="space-primary" onClick={onContinue}>{zh ? '看看接下来需要什么' : 'Choose what comes next'}<ArrowRight size={16} /></button>
  </section>;
}
