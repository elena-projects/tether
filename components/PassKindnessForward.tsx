import React, { useEffect, useState } from 'react';
import { Brain, ExternalLink, FlaskConical, Globe2, GraduationCap, HandHeart, Info, MapPin, ShieldCheck, X } from 'lucide-react';

type Region = 'all' | 'china' | 'international';
type Focus = 'all' | 'mental' | 'youth' | 'research' | 'education';
type Props = { language: 'zh' | 'en' | string; onClose: () => void };

interface Organization {
  id: string;
  name: { zh: string; en: string };
  location: { zh: string; en: string };
  tag: { zh: string; en: string };
  description: { zh: string; en: string };
  payment: { zh: string; en: string };
  region: Exclude<Region, 'all'>;
  focuses: Exclude<Focus, 'all'>[];
  officialUrl: string;
  donationUrl?: string;
  status?: 'paused' | 'unverified';
}

const ORGANIZATIONS: Organization[] = [
  {
    id: 'shangshan', name: { zh: '北京尚善公益基金会', en: 'Beijing Shangshan Public Welfare Foundation' },
    location: { zh: '中国大陆 · 北京', en: 'Beijing, Mainland China' }, tag: { zh: '公益服务与科普', en: 'Public Service & Education' },
    description: { zh: '关注精神健康、抑郁症防治与公众科普，开展社会支持、公益服务及相关项目。', en: 'Supports mental health and depression prevention through public education, community support, and related programs.' },
    payment: { zh: '未核实到稳定的官方在线捐赠直达页', en: 'No stable official online donation page verified' },
    region: 'china', focuses: ['mental', 'education'], officialUrl: 'https://www.shangshan.org.cn/', status: 'unverified',
  },
  {
    id: 'happiness', name: { zh: '北京幸福公益基金会', en: 'Beijing Happiness Foundation' },
    location: { zh: '中国大陆 · 北京', en: 'Beijing, Mainland China' }, tag: { zh: '循证教育与服务', en: 'Evidence-Based Education & Service' },
    description: { zh: '开展公益心理服务热线、积极心理教育与社会心理服务项目，覆盖教师、学生和公众。', en: 'Runs a public mental health hotline, positive psychology education, and community mental health programs.' },
    payment: { zh: '未核实到稳定的官方在线捐赠直达页', en: 'No stable official online donation page verified' },
    region: 'china', focuses: ['youth', 'education'], officialUrl: 'https://www.wellbeingfoundation.org.cn/', status: 'unverified',
  },
  {
    id: 'robin', name: { zh: '深圳市恒晖公益基金会 · 知更鸟项目', en: 'Shenzhen Henghui Foundation · Robin Project' },
    location: { zh: '中国大陆 · 深圳', en: 'Shenzhen, Mainland China' }, tag: { zh: '青少年关怀与危机预防', en: 'Youth Intervention & Support' },
    description: { zh: '通过教师培训、校园心理服务设施和心理教育，帮助学校更早识别并回应儿童青少年的心理困扰。', en: 'Trains teachers and strengthens school support systems to identify and respond to youth mental health needs earlier.' },
    payment: { zh: '官方网页显示筹款暂停', en: 'Official website currently shows fundraising paused' },
    region: 'china', focuses: ['youth'], officialUrl: 'https://www.ihenghui.cn/category/37', status: 'paused',
  },
  {
    id: 'mq', name: { zh: 'MQ 心理健康研究', en: 'MQ Mental Health Research' },
    location: { zh: '英国', en: 'United Kingdom' }, tag: { zh: '跨学科心理健康研究', en: 'Interdisciplinary Mental Health Research' },
    description: { zh: '资助心理学、神经科学、数据科学与精神医学研究，关注抑郁、焦虑、PTSD 和青少年心理健康。', en: 'Funds research across psychology, neuroscience, data science, and psychiatry, including depression, anxiety, PTSD, and youth mental health.' },
    payment: { zh: '信用卡 / 借记卡 · 单次或月捐（GBP）', en: 'Credit/debit card · one-time or monthly (GBP)' },
    region: 'international', focuses: ['mental', 'youth', 'research'], officialUrl: 'https://www.mqmentalhealth.org/', donationUrl: 'https://www.mqmentalhealth.org/donate/',
  },
  {
    id: 'bbrf', name: { zh: '脑与行为研究基金会', en: 'Brain & Behavior Research Foundation' },
    location: { zh: '美国', en: 'United States' }, tag: { zh: '脑科学与精神健康研究', en: 'Brain & Mental Health Research' },
    description: { zh: '资助全球脑科学、行为与精神健康研究。机构说明，面向科研的捐款全部投入研究资助，运营成本由其他基金支持。', en: 'Funds brain, behavior, and mental health research worldwide. The foundation states that research donations go directly to research grants.' },
    payment: { zh: '信用卡 / PayPal · 单次或定期捐赠（USD）', en: 'Credit card / PayPal · one-time or recurring (USD)' },
    region: 'international', focuses: ['mental', 'research'], officialUrl: 'https://bbrfoundation.org/', donationUrl: 'https://donate.bbrfoundation.org/civicrm/contribute/transact?id=1&reset=1',
  },
  {
    id: 'prt', name: { zh: '精神医学研究信托基金', en: 'Psychiatry Research Trust' },
    location: { zh: '英国', en: 'United Kingdom' }, tag: { zh: '临床与基础研究', en: 'Clinical & Foundational Research' },
    description: { zh: '支持精神医学与神经科学研究，涵盖抑郁、焦虑、双相障碍、精神病性障碍及青少年心理健康。', en: 'Supports psychiatry and neuroscience research across depression, anxiety, bipolar disorder, psychosis, and youth mental health.' },
    payment: { zh: '在线支付 · 单次或月捐（GBP）', en: 'Online payment · one-time or monthly (GBP)' },
    region: 'international', focuses: ['mental', 'youth', 'research'], officialUrl: 'https://www.psychiatryresearchtrust.org/', donationUrl: 'https://www.psychiatryresearchtrust.org/donate',
  },
];

const focusIcon = (focuses: Organization['focuses']) => focuses.includes('research') ? <FlaskConical size={19} /> : focuses.includes('youth') ? <GraduationCap size={19} /> : focuses.includes('mental') ? <Brain size={19} /> : <HandHeart size={19} />;

const PassKindnessForward: React.FC<Props> = ({ language, onClose }) => {
  const zh = language === 'zh';
  const [region, setRegion] = useState<Region>('all');
  const [focus, setFocus] = useState<Focus>('all');
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const visible = ORGANIZATIONS.filter(item => (region === 'all' || item.region === region) && (focus === 'all' || item.focuses.includes(focus)));
  const regions: Array<{ id: Region; zh: string; en: string }> = [{ id: 'all', zh: '全部地区', en: 'All regions' }, { id: 'china', zh: '中国大陆', en: 'Mainland China' }, { id: 'international', zh: '国际', en: 'International' }];
  const focuses: Array<{ id: Focus; zh: string; en: string }> = [{ id: 'all', zh: '全部方向', en: 'All focuses' }, { id: 'mental', zh: '心理健康', en: 'Mental health' }, { id: 'youth', zh: '青少年', en: 'Youth' }, { id: 'research', zh: '脑科学与研究', en: 'Brain & research' }, { id: 'education', zh: '科普与支持', en: 'Education & support' }];

  return (
    <div className="modal-overlay viewport-overlay fixed inset-0 z-[72] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <section role="dialog" aria-modal="true" aria-labelledby="kindness-title" onClick={event => event.stopPropagation()} className="kindness-page modal-panel" style={{ background: 'var(--bg-base)' }}>
        <header>
          <div className="kindness-brand"><span><HandHeart size={22} /></span><div><p>TETHER</p><h2 id="kindness-title">{zh ? '传递善意' : 'Pass Kindness Forward'}</h2></div></div>
          <button onClick={onClose} aria-label={zh ? '关闭传递善意页面' : 'Close Pass Kindness Forward'}><X size={20} /></button>
        </header>
        <div className="kindness-scroll">
          <div className="kindness-intro">
            <p>{zh ? '支持心理健康研究与公益实践，让善意流向更广阔的心灵支持领域。' : 'Support mental health research and evidence-based initiatives that help us better understand and care for the human mind.'}</p>
            <div><ShieldCheck size={20} /><span>{zh ? 'Tether 完全免费，也不经手任何捐款。所有按钮都直接前往机构官网，是否参与完全由你决定。' : 'Tether is free and never handles donations. Every button goes directly to an organization’s official site, and contributing is completely optional.'}</span></div>
          </div>

          <div className="kindness-filters">
            <fieldset><legend>{zh ? '地区' : 'Region'}</legend><div>{regions.map(option => <button key={option.id} aria-pressed={region === option.id} onClick={() => setRegion(option.id)}>{zh ? option.zh : option.en}</button>)}</div></fieldset>
            <fieldset><legend>{zh ? '方向' : 'Focus'}</legend><div>{focuses.map(option => <button key={option.id} aria-pressed={focus === option.id} onClick={() => setFocus(option.id)}>{zh ? option.zh : option.en}</button>)}</div></fieldset>
          </div>

          <div className="kindness-grid">
            {visible.map(item => <article key={item.id} className="kindness-card">
              <div className="kindness-card-top"><span>{focusIcon(item.focuses)}</span><div><p><MapPin size={13} />{zh ? item.location.zh : item.location.en}</p><h3>{zh ? item.name.zh : item.name.en}</h3></div></div>
              <span className="kindness-tag">{zh ? item.tag.zh : item.tag.en}</span>
              <p className="kindness-description">{zh ? item.description.zh : item.description.en}</p>
              <p className={`kindness-payment ${item.status ? 'is-caution' : ''}`}><Info size={14} />{zh ? item.payment.zh : item.payment.en}</p>
              <div className="kindness-card-actions">
                {item.donationUrl ? <a href={item.donationUrl} target="_blank" rel="noopener noreferrer">{zh ? '前往官方捐赠页面' : 'Donate via official page'}<ExternalLink size={14} /></a>
                  : <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="is-secondary">{item.status === 'paused' ? (zh ? '筹款暂停 · 查看项目' : 'Fundraising paused · View project') : (zh ? '查看官网并核实入口' : 'View official site and verify')}<ExternalLink size={14} /></a>}
                {item.donationUrl && <a href={item.officialUrl} target="_blank" rel="noopener noreferrer" className="kindness-official">{zh ? '机构官网' : 'Official site'}</a>}
              </div>
            </article>)}
          </div>

          <footer className="kindness-disclaimer">
            <Globe2 size={20} />
            <div><strong>{zh ? '透明说明' : 'Transparency note'}</strong><p>{zh ? 'Tether 仅根据公开信息整理官方入口，不参与募捐、不收取费用，也与所列机构没有商业合作或联合募捐关系。捐赠将在第三方平台独立完成；请在参与前再次核实项目状态、费用、退款与资金用途。信息最后核对：2026 年 12 月 5 日。' : 'Tether curates official links from public information. It does not collect funds, charge fees, or have commercial or joint-fundraising relationships with these organizations. Donations are completed independently on third-party sites. Please verify current project status, fees, refunds, and fund use before contributing. Information last checked: December 5, 2026.'}</p></div>
          </footer>
        </div>
      </section>
    </div>
  );
};

export default PassKindnessForward;

