import { Download, X } from "lucide-react";
import { useEffect, useState } from "react";

const isStandalone = () =>
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true;

export default function InstallPrompt() {
  const [installEvent, setInstallEvent] = useState(null);
  const [iosInstall, setIosInstall] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isStandalone()) return undefined;

    const onBeforeInstall = (event) => {
      event.preventDefault();
      setInstallEvent(event);
    };
    const onInstalled = () => {
      setInstallEvent(null);
      setIosInstall(false);
      setDismissed(true);
    };
    const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
    setIosInstall(isIos);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const installApp = async () => {
    if (!installEvent) return;
    await installEvent.prompt();
    await installEvent.userChoice;
    setInstallEvent(null);
  };

  if (dismissed || (!installEvent && !iosInstall) || isStandalone()) return null;

  return (
    <aside className="pwa-install-prompt" aria-live="polite">
      <div className="pwa-install-icon"><Download size={19} /></div>
      <div className="pwa-install-copy">
        <strong>Install Grey Investment</strong>
        <span>{iosInstall ? "Tap Share, then Add to Home Screen." : "Add the app to your home screen for quick access."}</span>
      </div>
      {installEvent && <button type="button" className="pwa-install-action" onClick={installApp}>Install</button>}
      <button type="button" className="pwa-install-dismiss" aria-label="Dismiss install message" onClick={() => setDismissed(true)}><X size={18} /></button>
    </aside>
  );
}
