import React, { useEffect, useState } from 'react';
import { TRANSLATIONS } from '../game/i18n';
import type {
  BotDifficulty,
  ControlMode,
  LanLobbyState,
  LanNetworkInfo,
  LanRoomSummary,
  Language,
  Team,
} from '../game/types';

interface TitleScreenProps {
  language: Language;
  onChangeLanguage: (lang: Language) => void;
  selectedTeam: Team;
  onSelectTeam: (team: Team) => void;
  botDifficulty: BotDifficulty;
  onChangeBotDifficulty: (diff: BotDifficulty) => void;
  credits: number;
  onOpenCases: () => void;
  casesOpen?: boolean;
  controlMode: ControlMode;
  onSelectControlMode: (mode: ControlMode) => void;
  onStart: () => void;
  isTouchDevice: boolean;
  stageHeight: number;
  // LAN props
  playMode: 'solo' | 'lan';
  onChangePlayMode: (mode: 'solo' | 'lan') => void;
  callsign: string;
  onChangeCallsign: (name: string) => void;
  lanConnected: boolean;
  lanError: string | null;
  lanLobby: LanLobbyState | null;
  lanRooms: LanRoomSummary[];
  lanInfo: LanNetworkInfo | null;
  localClientId: string;
  initialJoinCode?: string;
  onCreateLanRoom: () => void;
  onJoinLanRoom: (code: string) => void;
  onLeaveLanRoom: () => void;
  onSwitchLanTeam: (team?: Team) => void;
  onToggleFillBots: (fill: boolean) => void;
  onChangeLanBotDifficulty: (diff: BotDifficulty) => void;
  onStartLanMatch: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  language,
  onChangeLanguage,
  selectedTeam,
  onSelectTeam,
  botDifficulty,
  onChangeBotDifficulty,
  credits,
  onOpenCases,
  casesOpen = false,
  controlMode,
  onSelectControlMode,
  onStart,
  isTouchDevice,
  stageHeight,
  playMode,
  onChangePlayMode,
  callsign,
  onChangeCallsign,
  lanConnected,
  lanError,
  lanLobby,
  lanRooms,
  lanInfo,
  localClientId,
  initialJoinCode = '',
  onCreateLanRoom,
  onJoinLanRoom,
  onLeaveLanRoom,
  onSwitchLanTeam,
  onToggleFillBots,
  onChangeLanBotDifficulty,
  onStartLanMatch,
}) => {
  const t = TRANSLATIONS[language];
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (initialJoinCode) setJoinCode(initialJoinCode);
  }, [initialJoinCode]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (playMode !== 'solo' || casesOpen) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        onStart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onStart, playMode, casesOpen]);

  const showTouchHint = controlMode === 'touch' || (controlMode === 'auto' && isTouchDevice);
  const compact = stageHeight < 540;

  const isHost = lanLobby ? lanLobby.hostId === localClientId : false;
  const inviteBase =
    lanInfo && lanInfo.lanUrls.length > 0
      ? lanInfo.lanUrls[0]
      : typeof window !== 'undefined'
      ? window.location.origin
      : 'http://localhost:3000';
  const inviteUrl = lanLobby ? `${inviteBase}/?room=${lanLobby.code}` : '';

  const handleCopyInvite = () => {
    if (!inviteUrl) return;
    navigator.clipboard?.writeText(inviteUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between pointer-events-none ${
        compact ? 'p-2' : 'p-6 sm:p-10'
      }`}
    >
      {/* Top-right compact Cases & Skins + language switcher */}
      <div className="flex justify-end items-center gap-2 pointer-events-auto">
        <button
          type="button"
          data-testid="open-cases-btn"
          onClick={onOpenCases}
          className="flex items-center gap-2 px-3 py-1 rounded bg-[#0f131a]/90 hover:bg-[#1a2230] border border-amber-400/50 text-xs font-bold text-white cursor-pointer whitespace-nowrap shadow-lg"
        >
          <span className="text-amber-300">{t.casesBtn}</span>
          <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[11px]">
            {credits} Cr
          </span>
        </button>

        <div className="flex items-center gap-1 p-1 rounded bg-[#0f131a]/88 border border-white/15">
          <button
            type="button"
            onClick={() => onChangeLanguage('ru')}
            className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              language === 'ru' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-white'
            }`}
          >
            RU
          </button>
          <button
            type="button"
            onClick={() => onChangeLanguage('en')}
            className={`px-3 py-1 text-xs font-semibold rounded transition-colors cursor-pointer whitespace-nowrap ${
              language === 'en' ? 'bg-amber-500 text-stone-950' : 'text-stone-300 hover:text-white'
            }`}
          >
            EN
          </button>
        </div>
      </div>

      {/* Left-third tactical launch panel leaving center & right 3D world tour clear */}
      <div
        style={{ maxHeight: Math.max(250, stageHeight - 54) }}
        className={`w-full bg-[#0d1117]/90 border border-white/12 rounded-lg shadow-2xl pointer-events-auto overflow-y-auto ${
          compact ? 'max-w-lg p-2.5' : 'max-w-md p-5 sm:p-7'
        }`}
      >
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 44 44"
            className={compact ? 'w-7 h-7 shrink-0' : 'w-11 h-11 shrink-0'}
            aria-hidden="true"
          >
            <polygon
              points="22,2 40,12 40,32 22,42 4,32 4,12"
              fill="#171d26"
              stroke="#f59e0b"
              strokeWidth="2.2"
            />
            <circle cx="22" cy="22" r="9" fill="none" stroke="#f59e0b" strokeWidth="2" />
            <line x1="22" y1="7" x2="22" y2="15" stroke="#f8fafc" strokeWidth="2.2" />
            <line x1="22" y1="29" x2="22" y2="37" stroke="#f8fafc" strokeWidth="2.2" />
            <line x1="7" y1="22" x2="15" y2="22" stroke="#f8fafc" strokeWidth="2.2" />
            <line x1="29" y1="22" x2="37" y2="22" stroke="#f8fafc" strokeWidth="2.2" />
            <circle cx="22" cy="22" r="2.2" fill="#f59e0b" />
          </svg>
          <div>
            <h1
              className={`font-display font-extrabold tracking-tight text-white leading-none ${
                compact ? 'text-xl' : 'text-4xl sm:text-5xl'
              }`}
            >
              {t.title}
            </h1>
            {!compact && (
              <p className="text-stone-400 mt-0.5 text-xs sm:text-sm">
                {t.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Solo vs LAN Mode Switcher */}
        <div className={`grid grid-cols-2 gap-1 p-1 bg-[#151b24] rounded border border-white/10 ${compact ? 'mt-2' : 'mt-4'}`}>
          <button
            type="button"
            data-testid="mode-solo-btn"
            onClick={() => onChangePlayMode('solo')}
            className={`py-1 text-xs font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
              playMode === 'solo'
                ? 'bg-amber-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {t.modeSolo}
          </button>
          <button
            type="button"
            data-testid="mode-lan-btn"
            onClick={() => onChangePlayMode('lan')}
            className={`py-1 text-xs font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
              playMode === 'lan'
                ? 'bg-sky-500 text-stone-950'
                : 'text-stone-300 hover:text-white'
            }`}
          >
            {t.modeLan}
          </button>
        </div>

        {playMode === 'solo' ? (
          <>
            {/* Side selection */}
            <div className={compact ? 'mt-2' : 'mt-5'}>
              {!compact && <div className="text-[11px] font-semibold text-stone-400 mb-1.5">{t.chooseSide}</div>}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onSelectTeam('CT')}
                  className={`rounded border text-left transition-colors cursor-pointer ${
                    compact ? 'px-2.5 py-1 flex items-baseline justify-between gap-1' : 'px-4 py-3'
                  } ${
                    selectedTeam === 'CT'
                      ? 'bg-sky-950/90 border-sky-400 text-white'
                      : 'bg-[#151b24] border-white/10 text-stone-300 hover:border-white/25'
                  }`}
                >
                  <div className={`font-display font-bold leading-tight ${compact ? 'text-sm' : 'text-xl'}`}>
                    {t.ctShort}
                  </div>
                  <div className="text-[11px] text-stone-300 truncate">{t.ctName}</div>
                </button>
                <button
                  type="button"
                  onClick={() => onSelectTeam('T')}
                  className={`rounded border text-left transition-colors cursor-pointer ${
                    compact ? 'px-2.5 py-1 flex items-baseline justify-between gap-1' : 'px-4 py-3'
                  } ${
                    selectedTeam === 'T'
                      ? 'bg-amber-950/85 border-amber-400 text-white'
                      : 'bg-[#151b24] border-white/10 text-stone-300 hover:border-white/25'
                  }`}
                >
                  <div className={`font-display font-bold leading-tight ${compact ? 'text-sm' : 'text-xl'}`}>
                    {t.tShort}
                  </div>
                  <div className="text-[11px] text-stone-300 truncate">{t.tName}</div>
                </button>
              </div>
            </div>

            {/* Bot Difficulty + Control scheme */}
            <div className={compact ? 'mt-2 grid grid-cols-2 gap-2' : 'mt-3.5 space-y-3.5'}>
              <div>
                <div className="text-[10px] font-semibold text-stone-400 mb-0.5">{t.botDifficultyLabel}</div>
                <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#151b24] rounded border border-white/10">
                  {(['easy', 'normal', 'hard'] as const).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      data-testid={`bot-diff-${diff}`}
                      onClick={() => onChangeBotDifficulty(diff)}
                      className={`px-1.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                        botDifficulty === diff
                          ? 'bg-emerald-400 text-stone-950'
                          : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {diff === 'easy' ? t.diffEasy : diff === 'normal' ? t.diffNormal : t.diffHard}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-[10px] font-semibold text-stone-400 mb-0.5">{t.controlScheme}</div>
                <div className="grid grid-cols-3 gap-0.5 p-0.5 bg-[#151b24] rounded border border-white/10">
                  {(['auto', 'touch', 'desktop'] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onSelectControlMode(mode)}
                      className={`px-1.5 py-1 text-[11px] font-semibold rounded transition-colors cursor-pointer whitespace-nowrap truncate ${
                        controlMode === mode
                          ? 'bg-stone-200 text-stone-950'
                          : 'text-stone-300 hover:text-white'
                      }`}
                    >
                      {mode === 'auto' ? t.modeAuto : mode === 'touch' ? t.modeTouch : t.modeDesktop}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Primary CTA */}
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className={`w-full px-6 rounded bg-amber-500 hover:bg-amber-400 active:bg-amber-600 text-stone-950 font-display font-extrabold tracking-wide transition-colors cursor-pointer shadow-lg ${
                compact ? 'mt-2 py-1.5 text-lg' : 'mt-5 py-3.5 text-2xl'
              }`}
            >
              {t.startMatch}
            </button>
          </>
        ) : !lanLobby ? (
          <div className={compact ? 'mt-2 space-y-2' : 'mt-3 space-y-3'}>
            {/* Callsign + Host row */}
            <div className={compact ? 'grid grid-cols-2 gap-2 items-end' : 'space-y-3'}>
              <div>
                <label className="block text-[10px] font-semibold text-stone-400 mb-0.5">
                  {t.callsignLabel}
                </label>
                <input
                  type="text"
                  maxLength={18}
                  value={callsign}
                  onChange={(e) => onChangeCallsign(e.target.value)}
                  className={`w-full px-3 rounded bg-[#151b24] border border-white/15 text-sm text-white focus:outline-none focus:border-sky-400 ${
                    compact ? 'py-1.5' : 'py-2'
                  }`}
                />
              </div>
              <button
                type="button"
                data-testid="lan-create-btn"
                disabled={!lanConnected}
                onClick={onCreateLanRoom}
                className={`w-full px-4 rounded bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-stone-950 font-display font-extrabold cursor-pointer whitespace-nowrap ${
                  compact ? 'py-1.5 text-base' : 'py-2.5 text-lg'
                }`}
              >
                {t.createRoom}
              </button>
            </div>

            {!lanConnected && (
              <div className="text-xs text-amber-300">{t.connectingLan}</div>
            )}
            {lanError && (
              <div className="text-xs text-red-400 bg-red-950/60 border border-red-500/40 rounded px-2.5 py-1.5">
                {lanError}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                placeholder={t.roomCodePlaceholder}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                data-testid="lan-code-input"
                className={`flex-1 min-w-0 px-3 rounded bg-[#151b24] border border-white/15 text-sm font-mono-tabular uppercase tracking-widest text-white focus:outline-none focus:border-sky-400 ${
                  compact ? 'py-1.5' : 'py-2'
                }`}
              />
              <button
                type="button"
                data-testid="lan-join-btn"
                disabled={!lanConnected || joinCode.trim().length < 2}
                onClick={() => onJoinLanRoom(joinCode)}
                className={`px-4 rounded bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 text-stone-950 text-xs font-extrabold cursor-pointer whitespace-nowrap ${
                  compact ? 'py-1.5' : 'py-2'
                }`}
              >
                {t.joinBtn}
              </button>
            </div>

            {/* Active rooms on LAN */}
            <div>
              <div className="text-[10px] font-semibold text-stone-400 mb-1">
                {t.activeLanRooms}
              </div>
              {lanRooms.length === 0 ? (
                <div className="text-xs text-stone-500 py-1.5 px-2.5 rounded bg-[#121720] border border-white/8">
                  {t.noRoomsFound}
                </div>
              ) : (
                <div className={`space-y-1 overflow-y-auto ${compact ? 'max-h-20' : 'max-h-28'}`}>
                  {lanRooms.map((r) => (
                    <button
                      key={r.code}
                      type="button"
                      onClick={() => onJoinLanRoom(r.code)}
                      className="w-full flex items-center justify-between px-3 py-1.5 rounded bg-[#151b24] hover:bg-[#1d2532] border border-white/12 text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <span className="font-mono-tabular font-bold text-sky-400 text-xs mr-2">
                          {r.code}
                        </span>
                        <span className="text-xs text-white font-medium truncate">
                          {r.hostName}
                        </span>
                      </div>
                      <span className="text-[11px] font-mono-tabular text-stone-300 shrink-0">
                        {r.humanCount}/{r.maxHumans} {t.playersOnline}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className={compact ? 'mt-2 space-y-2' : 'mt-3 space-y-3'} data-testid="lan-lobby-panel">
            {/* Room Code & LAN Share Link */}
            <div className={`flex items-center justify-between gap-2 bg-[#151b24] border border-sky-400/35 rounded ${compact ? 'px-2.5 py-1.5' : 'p-2.5'}`}>
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="text-[10px] font-semibold text-stone-400 shrink-0">{t.roomCodeLabel}:</span>
                <span
                  data-testid="lan-room-code"
                  className={`font-mono-tabular font-extrabold text-sky-400 tracking-widest leading-none ${
                    compact ? 'text-base' : 'text-xl'
                  }`}
                >
                  {lanLobby.code}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="px-2.5 py-1 rounded bg-sky-950/90 hover:bg-sky-900 border border-sky-400/40 text-sky-200 text-[11px] font-semibold cursor-pointer whitespace-nowrap"
              >
                {copied ? t.copiedLabel : t.copyInviteLink}
              </button>
            </div>
            {!compact && (
              <div className="text-[10px] font-mono-tabular text-stone-400 truncate px-1">
                {inviteUrl}
              </div>
            )}

            {lanError && (
              <div className="text-xs text-red-400 bg-red-950/60 border border-red-500/40 rounded px-2.5 py-1">
                {lanError}
              </div>
            )}

            {/* CT vs T Teams */}
            <div className="grid grid-cols-2 gap-2">
              {(['CT', 'T'] as const).map((tm) => {
                const members = lanLobby.players.filter((p) => p.team === tm);
                return (
                  <div
                    key={tm}
                    className={`rounded border ${compact ? 'p-1.5' : 'p-2'} ${
                      tm === 'CT'
                        ? 'bg-sky-950/35 border-sky-400/30'
                        : 'bg-amber-950/35 border-amber-400/30'
                    }`}
                  >
                    <div
                      className={`text-[11px] font-extrabold mb-0.5 ${
                        tm === 'CT' ? 'text-sky-300' : 'text-amber-300'
                      }`}
                    >
                      {tm} ({members.length}/5)
                    </div>
                    <div className="space-y-0.5">
                      {members.map((m) => (
                        <div key={m.id} className="text-xs text-stone-200 truncate">
                          {m.name} {m.isHost ? '★' : ''}
                        </div>
                      ))}
                      {members.length === 0 && (
                        <div className="text-[11px] text-stone-500">—</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => onSwitchLanTeam()}
                className="px-2.5 py-1 rounded bg-[#18202c] hover:bg-[#222c3c] border border-white/15 text-xs font-semibold text-stone-200 cursor-pointer"
              >
                {t.switchTeam}
              </button>
              {isHost && (
                <label className="flex items-center gap-1.5 text-xs text-stone-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={lanLobby.fillBots}
                    onChange={(e) => onToggleFillBots(e.target.checked)}
                    className="accent-sky-400"
                  />
                  <span>{t.fillWithBots}</span>
                </label>
              )}
            </div>

            {isHost && lanLobby.fillBots && (
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#151b24] rounded border border-white/10">
                {(['easy', 'normal', 'hard'] as const).map((diff) => (
                  <button
                    key={diff}
                    type="button"
                    onClick={() => onChangeLanBotDifficulty(diff)}
                    className={`px-2 py-1 text-[11px] font-semibold rounded cursor-pointer whitespace-nowrap ${
                      (lanLobby.botDifficulty || 'normal') === diff
                        ? 'bg-emerald-400 text-stone-950'
                        : 'text-stone-300 hover:text-white'
                    }`}
                  >
                    {diff === 'easy' ? t.diffEasy : diff === 'normal' ? t.diffNormal : t.diffHard}
                  </button>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              {isHost ? (
                <button
                  type="button"
                  data-testid="lan-start-btn"
                  onClick={onStartLanMatch}
                  className={`flex-1 px-4 rounded bg-amber-500 hover:bg-amber-400 text-stone-950 font-display font-extrabold cursor-pointer ${
                    compact ? 'py-1.5 text-base' : 'py-2.5 text-lg'
                  }`}
                >
                  {t.startLanMatch}
                </button>
              ) : (
                <div className="flex-1 py-2 px-3 rounded bg-[#151b24] border border-white/10 text-center text-xs text-stone-300">
                  {t.waitingHost}
                </div>
              )}
              <button
                type="button"
                onClick={onLeaveLanRoom}
                className={`px-3.5 rounded bg-transparent hover:bg-white/5 border border-white/15 text-xs font-semibold text-stone-300 cursor-pointer ${
                  compact ? 'py-1.5' : 'py-2.5'
                }`}
              >
                {t.leaveRoom}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom flat inline control hint */}
      <div className="text-center text-[11px] font-medium text-white hud-text-shadow">
        {showTouchHint ? t.controlsHintTouch : t.controlsHintDesktop}
      </div>
    </div>
  );
};
