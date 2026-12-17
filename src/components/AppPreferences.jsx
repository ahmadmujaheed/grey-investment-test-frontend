import { useEffect, useState } from "react";
import { Download, Moon, Sun } from "lucide-react";
import { useTheme } from "../context/ThemeContext";

export default function AppPreferences() {
  const { theme, toggleTheme } = useTheme();
  const [installPrompt, setInstallPrompt] = useState(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const onInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    const onInstalled = () => {
      setInstalled(true);
      setInstallPrompt(null);
    };
    window.addEventListener("beforeinstallprompt", onInstallPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onInstallPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  return (
    <div className="app-preferences">
      {installPrompt && !installed && (
        <button type="button" className="app-icon-button app-install-button" onClick={install} aria-label="Install Grey Investment" title="Install app">
          <Download size={18} />
          <span className="app-install-label">Install app</span>
        </button>
      )}
      <button
        type="button"
        className="app-icon-button"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
      >
        {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
      </button>
    </div>
  );
}
