import React from 'react';
import { ArrowLeft, CircleHelp, HandHeart, HeartHandshake, MessageCircleHeart, Palette, Sparkles, Wind } from 'lucide-react';
import { Language, TetherState } from '../types';

export type NeedChoice = 'calm' | 'express' | 'understood' | 'reflect' | 'kindness' | 'unsure';

type Props = {
  language: Language;
  state: TetherState;
  onChoose: (choice: NeedChoice) => void;
  onAdjust: () => void;
  onOpenSpaces: () => void;
};

const recommendedNeed = (state: TetherState): NeedChoice => {
  if (state.valence < 40 && state.arousal > 55) return 'calm';
  if (state.valence < 40) return 'understood';
  if (state.valence > 60) return 'kindness';
  return 'express';
};

const NeedChooser: React.FC<Props> = ({ language, state, onChoose, onAdjust, onOpenSpaces }) => {
  const zh = language === 'zh';
  const recommended = recommendedNeed(state);
  const choices: Array<{
    id: Exclude<NeedChoice, 'unsure'>;
    icon: React.ReactNode;
    title: string;
    description: string;
  }> = [
    {
      id: 'calm',
      icon: <Wind size={21} />,
      title: zh ? '先让我平静下来' : 'Help me settle first',
      description: zh ? '呼吸、落地，陪身体慢一点' : 'Breathe, ground, and let the body slow down',
    },
    {
      id: 'express',
      icon: <Palette size={21} />,
      title: zh ? '把这种感觉表达出来' : 'Let me express this feeling',
      description: zh ? '用颜色、形状和文字把它放下来' : 'Put it down in colour, shape, or words',
    },
    {
      id: 'understood',
      icon: <MessageCircleHeart size={21} />,
      title: zh ? '收到一点理解' : 'Receive some understanding',
      description: zh ? '收一封信，或看看有相似感受的人' : 'Receive a letter or read words from similar feelings',
    },
    {
      id: 'reflect',
      icon: <Sparkles size={21} />,
      title: zh ? '了解这种情绪' : 'Understand this feeling',
      description: zh ? '辨认它、理解它可能怎样影响你' : 'Name it and understand how it may affect you',
    },
    {
      id: 'kindness',
      icon: <HandHeart size={21} />,
      title: zh ? '把一点温柔留给别人' : 'Leave some warmth for someone',
      description: zh ? '写给陌生人，或找到合适的公益行动' : 'Write to a stranger or find a suitable way to help',
    },
  ];

  return (
    <section className="need-chooser" aria-labelledby="need-chooser-title">
      <header>
        <span className="need-chooser-mark" aria-hidden="true"><HeartHandshake size={24} /></span>
        <h2 id="need-chooser-title">{zh ? '此刻，你更需要什么？' : 'What would help most right now?'}</h2>
        <p>{zh ? '没有正确答案，只选现在最靠近你的一个。' : 'There is no right answer. Choose what feels closest.'}</p>
      </header>

      <div className="need-choice-grid">
        {choices.map(choice => (
          <button key={choice.id} type="button" onClick={() => onChoose(choice.id)} className={recommended === choice.id ? 'is-recommended' : ''}>
            <span className="need-choice-icon" aria-hidden="true">{choice.icon}</span>
            <span className="need-choice-copy">
              <strong>{choice.title}</strong>
              <small>{choice.description}</small>
            </span>
            {recommended === choice.id && <span className="need-choice-badge">{zh ? '可能适合此刻' : 'May fit this moment'}</span>}
          </button>
        ))}
      </div>

      <button type="button" className="need-unsure" onClick={() => onChoose('unsure')}>
        <CircleHelp size={18} />
        <span><strong>{zh ? '我也不知道' : "I'm not sure"}</strong><small>{zh ? '先从一个最轻的回应开始' : 'Start with the gentlest next step'}</small></span>
      </button>

      <footer>
        <button type="button" onClick={onAdjust}><ArrowLeft size={15} />{zh ? '调整刚才的情绪' : 'Adjust my mood'}</button>
        <button type="button" onClick={onOpenSpaces}>{zh ? '直接进入情绪空间' : 'Go straight to emotion spaces'}</button>
      </footer>
    </section>
  );
};

export default NeedChooser;
