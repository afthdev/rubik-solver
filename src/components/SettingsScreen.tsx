import React from 'react';
import { ArrowLeft, Check, Globe, Moon, Sun } from 'lucide-react';
import { SUPPORTED_LANGUAGES, useI18n } from '../i18n/translations';

export type ThemeMode = 'light' | 'dark';

interface SettingsScreenProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBack: () => void;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  theme,
  onToggleTheme,
  onBack
}) => {
  const { lang, setLang, t } = useI18n();
  const isDark = theme === 'dark';

  return (
    <main className="screen-body screen-enter">
      <div className="subscreen-top-row">
        <button type="button" className="icon-pill-btn" onClick={onBack}>
          <ArrowLeft size={15} />
          <span>{t.backBtn}</span>
        </button>
        <span className="section-label" style={{ margin: 0 }}>
          {t.settingsTitle}
        </span>
      </div>

      {/* Appearance / Dark Mode */}
      <section className="card card-stagger-1">
        <p className="section-label">{t.appearanceSection}</p>
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          className="setting-toggle-row"
          onClick={onToggleTheme}
        >
          <div className="setting-toggle-info">
            <span className="setting-icon-badge">
              {isDark ? <Moon size={17} /> : <Sun size={17} />}
            </span>
            <div>
              <div className="setting-row-title">{t.darkModeLabel}</div>
              <div className="setting-row-desc">{t.darkModeDesc}</div>
            </div>
          </div>
          <span className={`toggle-switch ${isDark ? 'on' : ''}`} aria-hidden="true">
            <span className="toggle-thumb" />
          </span>
        </button>
      </section>

      {/* Language Selection (Strictly 5 Languages) */}
      <section className="card card-stagger-2">
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
          <Globe size={15} />
          <p className="section-label" style={{ margin: 0 }}>
            {t.languageSection}
          </p>
        </div>

        <div className="settings-lang-list" role="radiogroup" aria-label={t.languageSection}>
          {SUPPORTED_LANGUAGES.map((opt) => {
            const selected = opt.code === lang;
            return (
              <button
                key={opt.code}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`settings-lang-item ${selected ? 'selected' : ''}`}
                onClick={() => setLang(opt.code)}
              >
                <span className="lang-option-code">{opt.short}</span>
                <span className="lang-option-name">{opt.label}</span>
                {selected && <Check size={15} strokeWidth={2.8} />}
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
};
