import React, { useEffect, useState } from 'react';
import { Download, Share, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

type Props = { zh: boolean; canShow: boolean };

const VISIT_KEY = 'tether.pwa.visits';
const SESSION_KEY = 'tether.pwa.session';
const DISMISSED_KEY = 'tether.pwa.dismissedAt';
const DISMISS_COOLDOWN = 14 * 24 * 60 * 60 * 1000;

const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches
  || Boolean((navigator as Navigator & { standalone?: boolean }).standalone);

const isIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
  || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

const track = (event: string) => { try { (window as any).gtag?.('event', event); } catch { /* Analytics stays optional. */ } };

const InstallPrompt: React.FC<Props> = ({ zh, canShow }) => {
  const [eligible, setEligible] = useState(false);
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [manualHelp, setManualHelp] = useState(false);
  const [hidden, setHidden] = useState(false);
  const ios = typeof navigator !== 'undefined' && isIos();

  useEffect(() => {
    if (isStandalone()) return;
    try {
      if (!sessionStorage.getItem(SESSION_KEY)) {
        sessionStorage.setItem(SESSION_KEY, '1');
        const visits = Math.min(99, Number(localStorage.getItem(VISIT_KEY) || '0') + 1);
        localStorage.setItem(VISIT_KEY, String(visits));
      }
      const visits = Number(localStorage.getItem(VISIT_KEY) || '0');
      const dismissedAt = Number(localStorage.getItem(DISMISSED_KEY) || '0');
      setEligible(visits >= 2 && Date.now() - dismissedAt >= DISMISS_COOLDOWN);
    } catch {
      return;
    }

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => { setHidden(true); track('tether_pwa_installed'); };
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const dismiss = () => {
    try { localStorage.setItem(DISMISSED_KEY, String(Date.now())); } catch {}
    setHidden(true);
    track('tether_pwa_prompt_dismissed');
  };

  const install = async () => {
    if (!installEvent) {
      setManualHelp(true);
      track('tether_pwa_instructions_opened');
      return;
    }
    await installEvent.prompt();
    const choice = await installEvent.userChoice;
    track(choice.outcome === 'accepted' ? 'tether_pwa_install_accepted' : 'tether_pwa_install_dismissed');
    if (choice.outcome === 'accepted') setHidden(true);
    setInstallEvent(null);
  };

  const show = canShow && eligible && !hidden && (Boolean(installEvent) || ios);
  useEffect(() => { if (show) track('tether_pwa_prompt_shown'); }, [show]);
  if (!show) return null;

  return (
    <aside className="install-prompt" role="status" aria-label={zh ? '将 Tether 添加到主屏幕' : 'Add Tether to your home screen'}>
      <button className="install-prompt-close" onClick={dismiss} aria-label={zh ? '以后再说' : 'Maybe later'}><X size={17} /></button>
      <span className="install-prompt-icon"><Download size={20} /></span>
      <div className="install-prompt-copy">
        <strong>{zh ? '需要时，更快回到这里' : 'Come back faster when you need it'}</strong>
        <p>{zh ? '把 Tether 放到手机桌面。不会开启通知，也不需要注册。' : 'Add Tether to your home screen. No notifications or account required.'}</p>
        {manualHelp && <p className="install-prompt-help"><Share size={14} />{zh ? '在浏览器菜单中点“分享”，再选择“添加到主屏幕”。' : 'Tap Share in your browser, then choose “Add to Home Screen.”'}</p>}
        <div><button className="install-prompt-primary" onClick={manualHelp ? dismiss : install}>{manualHelp ? (zh ? '知道了' : 'Got it') : (zh ? '添加到主屏幕' : 'Add to Home Screen')}</button><button onClick={dismiss}>{zh ? '以后再说' : 'Maybe later'}</button></div>
      </div>
    </aside>
  );
};

export default InstallPrompt;
