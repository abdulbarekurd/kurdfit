import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  EyeOff,
  Flame,
  Lock,
  Mic,
  Pause,
  Play,
  ShieldAlert,
  Skull,
  Square,
  Timer,
  Unlock,
  Zap,
} from 'lucide-react';
import { TacticalStoreState } from '../types/tactical';
import { BRUTAL_TRUTHS_KU, HOTEL_WORKOUTS_KU } from '../data/tactical107Features';
import { formatDurationKu, getTodayKey, playTacticalCue } from '../utils/tacticalTelemetry';

interface TacticalMindWarfareProps {
  profileAge: number;
  state: TacticalStoreState;
  onPatchState: (updater: (prev: TacticalStoreState) => TacticalStoreState) => void;
}

type MindSubTab = 'warfare' | 'voice_focus' | 'records_future';

export const TacticalMindWarfare: React.FC<TacticalMindWarfareProps> = ({
  profileAge,
  state,
  onPatchState,
}) => {
  const [subTab, setSubTab] = useState<MindSubTab>('warfare');
  const [noticeKu, setNoticeKu] = useState('');

  // #28-#31 inputs
  const [cookieInput, setCookieInput] = useState('');
  const [mirrorInput, setMirrorInput] = useState('');
  const [soulInput, setSoulInput] = useState('');
  const [brutalIdx, setBrutalIdx] = useState(0);

  // #33 Excuse Eliminator
  const [excuseSelected, setExcuseSelected] = useState('کەشوهەوا ساردە یان بارانە');

  // #34 Self-Talk Voice Note
  const [recording, setRecording] = useState(false);
  const [voiceTitle, setVoiceTitle] = useState('وتەی جەنگاوەر بۆ کاتی بێزاری');
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);

  // #38 & #47 Deep Focus 90-min Timer
  const [focusSecLeft, setFocusSecLeft] = useState(90 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  // #41 Fear Log
  const [fearInput, setFearInput] = useState('');
  const [fearPlan, setFearPlan] = useState('');

  // #44 Emotion Shift
  const [preDread, setPreDread] = useState(8);
  const [postPride, setPostPride] = useState(10);

  // #39 5-Question Nightly Audit
  const [audit, setAudit] = useState({
    fullEffort: false,
    noShortcuts: false,
    noExcuses: false,
    controlledFuel: false,
    hardestTaskDone: false,
    reflectionKu: '',
  });

  // #48 Failure Resume
  const [failureInput, setFailureInput] = useState('');
  const [lessonInput, setLessonInput] = useState('');

  // #51 Future Letter
  const [letterTitle, setLetterTitle] = useState('');
  const [letterBody, setLetterBody] = useState('');
  const [letterMonths, setLetterMonths] = useState<6 | 12>(6);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSecLeft((s) => {
        if (s <= 1) {
          playTacticalCue('countdown_launch');
          setFocusRunning(false);
          onPatchState((prev) => ({
            ...prev,
            monkModeBlocksDone: prev.monkModeBlocksDone + 1,
            willpowerScore: Math.min(100, prev.willpowerScore + 3),
          }));
          setNoticeKu('بلۆکی تەرکیزی قووڵ تەواو بوو (+٣ خاڵی ئیرادە)!');
          return 90 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning, onPatchState]);

  const startVoiceRecording = async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
        setNoticeKu('مایکرۆفۆن لەم وێبگەڕەدا بەردەست نییە — دەتوانیت دەق بنووسیت و پاشەکەوتی بکەیت.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : undefined;
          onPatchState((prev) => ({
            ...prev,
            selfTalkNotes: [
              {
                id: `voice_${Date.now()}`,
                titleKu: voiceTitle || 'تۆماری دەنگی جەنگاوەر',
                transcriptKu: voiceTranscript || 'تۆمارکردنی ڕاستەوخۆ بە مایکرۆفۆن.',
                audioDataUrl: dataUrl,
                durationSec: 15,
                createdAtMs: Date.now(),
              },
              ...prev.selfTalkNotes,
            ].slice(0, 12),
          }));
          setNoticeKu('دەنگی خۆقسەکردن پاشەکەوت کرا!');
        };
        reader.readAsDataURL(blob);
        stream.getTracks().forEach((t) => t.stop());
      };
      mediaRecorderRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      setNoticeKu('مۆڵەتی مایکرۆفۆن نەدرا — تکایە تۆماری نووسراو پاشەکەوت بکە.');
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const saveTextSelfTalk = () => {
    if (!voiceTranscript.trim()) return;
    onPatchState((prev) => ({
      ...prev,
      selfTalkNotes: [
        {
          id: `voice_${Date.now()}`,
          titleKu: voiceTitle || 'یادەوەری هاندەر',
          transcriptKu: voiceTranscript.trim(),
          durationSec: 10,
          createdAtMs: Date.now(),
        },
        ...prev.selfTalkNotes,
      ].slice(0, 12),
    }));
    setVoiceTranscript('');
    setNoticeKu('پەیامی خۆقسەکردن لە گەنجینەکەدا پاشەکەوت کرا!');
  };

  const todayKey = getTodayKey();
  const remainingYears = Math.max(1, state.targetLifeExpectancyAge - profileAge);
  const remainingDays = remainingYears * 365;
  const remainingWeeks = remainingYears * 52;

  return (
    <div className="space-y-5">
      {/* Sub-tabs + Global Stay Hard (#40) & Lone Wolf (#46) Switches */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap p-1 rounded-xl bg-black/50 border border-white/10 gap-1">
          {[
            { id: 'warfare', labelKu: 'شەڕی دەروونی (٢٨–٣٦)' },
            { id: 'voice_focus', labelKu: 'دەنگ، ئازار و تەرکیز (٣٤–٤٧)' },
            { id: 'records_future', labelKu: 'پشکنین و داهاتوو (٣٩–٥٢)' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id as MindSubTab)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-colors ${
                subTab === t.id ? 'bg-lime-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {t.labelKu}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => onPatchState((p) => ({ ...p, stayHardMode: !p.stayHardMode }))}
            className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 ${
              state.stayHardMode
                ? 'bg-red-600 text-white border-red-400'
                : 'bg-slate-900 border-white/10 text-slate-300'
            }`}
          >
            <Flame className="w-3.5 h-3.5" /> دۆخی Stay Hard (#٤٠)
          </button>
          <button
            type="button"
            onClick={() => onPatchState((p) => ({ ...p, loneWolfMode: !p.loneWolfMode }))}
            className={`px-3 py-2 rounded-xl border font-bold flex items-center gap-1.5 ${
              state.loneWolfMode
                ? 'bg-purple-500/20 border-purple-400/50 text-purple-200'
                : 'bg-slate-900 border-white/10 text-slate-300'
            }`}
          >
            <EyeOff className="w-3.5 h-3.5" /> گورگی تەنها (#٤٦)
          </button>
        </div>
      </div>

      {noticeKu && (
        <div className="rounded-xl bg-lime-400/10 border border-lime-400/35 px-4 py-2.5 text-xs font-bold text-lime-300 flex items-center justify-between">
          <span>{noticeKu}</span>
          <button type="button" onClick={() => setNoticeKu('')} className="text-slate-400 hover:text-white">
            داخستن
          </button>
        </div>
      )}

      {subTab === 'warfare' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #30 Brutal Truth + #33 Excuse Eliminator */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3 border border-red-500/25">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-red-400">ڕاستیی تاڵ (#٣٠) و لەناوبەری بیانوو (#٣٣)</h3>
              <button
                type="button"
                onClick={() => setBrutalIdx((i) => (i + 1) % BRUTAL_TRUTHS_KU.length)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-red-500/15 text-red-300 font-bold"
              >
                پەیامی تر
              </button>
            </div>
            <p className="text-sm font-extrabold text-white bg-black/50 border border-white/10 rounded-xl p-3 leading-relaxed">
              «{BRUTAL_TRUTHS_KU[brutalIdx]}»
            </p>
            <div className="space-y-2 pt-1">
              <div className="text-slate-400 font-bold">بیانووی ئێستات چییە؟</div>
              <div className="flex gap-2">
                <select
                  value={excuseSelected}
                  onChange={(e) => setExcuseSelected(e.target.value)}
                  className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
                >
                  <option value="کەشوهەوا ساردە یان بارانە">کەشوهەوا ساردە یان بارانە</option>
                  <option value="ماندووم و خەوم نەبووە">ماندووم و خەوم نەبووە</option>
                  <option value="کاتم نییە ئەمڕۆ">کاتم نییە ئەمڕۆ</option>
                  <option value="سبەی دەست پێدەکەم">سبەی دەست پێدەکەم</option>
                </select>
                <button
                  type="button"
                  onClick={() => {
                    playTacticalCue('dont_stop');
                    onPatchState((prev) => ({
                      ...prev,
                      excuseBlockCount: prev.excuseBlockCount + 1,
                      willpowerScore: Math.min(100, prev.willpowerScore + 2),
                    }));
                    setNoticeKu(`بیانووی «${excuseSelected}» تێکشکێنرا — ئێستا ١٠ خولەک دەست پێبکە!`);
                  }}
                  className="px-4 py-2 rounded-xl tactical-btn-danger font-extrabold whitespace-nowrap"
                >
                  تێکشکاندن ({state.excuseBlockCount})
                </button>
              </div>
            </div>
          </div>

          {/* #35 Unbroken Streak + #45 Zero Complaint + #32 Callous + #36 Hate Task */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl bg-black/50 border border-white/10 p-3">
                <div className="text-slate-400">زنجیرەی نەپچڕاو (#٣٥)</div>
                <div className="text-xl font-extrabold text-lime-400 font-mono-num mt-0.5">
                  {state.unbrokenStreakDays} ڕۆژ
                </div>
                <div className="flex gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() =>
                      onPatchState((p) => ({
                        ...p,
                        unbrokenStreakDays: p.unbrokenStreakDays + 1,
                        lastCoreCompletedDateKey: todayKey,
                      }))
                    }
                    className="flex-1 py-1 rounded-lg bg-lime-400 text-slate-950 font-bold"
                  >
                    +١ ڕۆژ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPatchState((p) => ({ ...p, unbrokenStreakDays: 0 }))
                    }
                    className="px-2 py-1 rounded-lg bg-red-500/15 text-red-300 font-bold"
                  >
                    سفرکردن
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-black/50 border border-white/10 p-3">
                <div className="text-slate-400">بێ گلەیی (#٤٥ — سزای ٥٠ شناو)</div>
                <div className="text-xl font-extrabold text-red-400 font-mono-num mt-0.5">
                  {state.complaintPenaltyPushupsDue} شناوی سزا
                </div>
                <div className="flex gap-1.5 mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      playTacticalCue('shallow_squat');
                      onPatchState((p) => ({
                        ...p,
                        complaintsCount: p.complaintsCount + 1,
                        complaintPenaltyPushupsDue: p.complaintPenaltyPushupsDue + 50,
                      }));
                    }}
                    className="flex-1 py-1 rounded-lg bg-red-500/20 border border-red-400/40 text-red-300 font-bold"
                  >
                    گلەیی (+٥٠)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onPatchState((p) => ({ ...p, complaintPenaltyPushupsDue: 0 }))
                    }
                    className="px-2 py-1 rounded-lg bg-lime-400/15 text-lime-300 font-bold"
                  >
                    جێبەجێکرا
                  </button>
                </div>
              </div>
            </div>

            {/* #32 Callous Your Mind + #36 Hate Task */}
            <div className="rounded-xl bg-black/50 border border-white/10 p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white">کارێکی ناخۆشی ڕۆژانە (#٣٦) & پۆڵایینکردن (#٣٢)</span>
                <button
                  type="button"
                  onClick={() => {
                    onPatchState((p) => ({
                      ...p,
                      hateTaskDoneDateKey: todayKey,
                      dailyHardChoiceDoneDateKey: todayKey,
                      willpowerScore: Math.min(100, p.willpowerScore + 4),
                    }));
                    setNoticeKu('بژاردەی قورس و کارە ناخۆشەکەت تەواو کرد (+٤ ئیرادە)!');
                  }}
                  className={`px-3 py-1 rounded-lg font-extrabold ${
                    state.hateTaskDoneDateKey === todayKey
                      ? 'bg-lime-400/20 text-lime-300 border border-lime-400/40'
                      : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {state.hateTaskDoneDateKey === todayKey ? 'تەواوکرا ✓' : 'تەواوکردن'}
                </button>
              </div>
              <input
                type="text"
                value={state.hateTaskTitleKu}
                onChange={(e) => onPatchState((p) => ({ ...p, hateTaskTitleKu: e.target.value }))}
                className="w-full rounded-lg bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
            </div>
          </div>

          {/* #28 Cookie Jar, #29 Mirror, #31 Taking Souls */}
          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-amber-300">کۆکی جار — سەرکەوتنە سەختەکان (#٢٨)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={cookieInput}
                onChange={(e) => setCookieInput(e.target.value)}
                placeholder="سەرکەوتنێکی سەخت بنووسە..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!cookieInput.trim()) return;
                  onPatchState((p) => ({ ...p, cookieJar: [cookieInput.trim(), ...p.cookieJar] }));
                  setCookieInput('');
                }}
                className="px-3 rounded-xl bg-amber-400 text-slate-950 font-extrabold"
              >
                زیادکردن
              </button>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {state.cookieJar.map((c, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-black/40 border border-white/5 text-slate-200">
                  • {c}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white">ئاوێنەی لێپرسینەوە (#٢٩)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={mirrorInput}
                onChange={(e) => setMirrorInput(e.target.value)}
                placeholder="ڕاستگۆیانە دان بە کەموکوڕیتدا بنێ..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!mirrorInput.trim()) return;
                  onPatchState((p) => ({
                    ...p,
                    accountabilityMirrorLog: [mirrorInput.trim(), ...p.accountabilityMirrorLog],
                  }));
                  setMirrorInput('');
                }}
                className="px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
              >
                تۆمار
              </button>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {state.accountabilityMirrorLog.map((m, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-black/40 border border-white/5 text-slate-200">
                  • {m}
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 tactical-surface rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-red-400">بردنەوەی ڕۆحەکان (Taking Souls #٣١)</h3>
            <div className="flex gap-2">
              <input
                type="text"
                value={soulInput}
                onChange={(e) => setSoulInput(e.target.value)}
                placeholder="ساتێکی شکاندنی گومانەکان..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (!soulInput.trim()) return;
                  onPatchState((p) => ({
                    ...p,
                    takingSoulsLog: [soulInput.trim(), ...p.takingSoulsLog],
                  }));
                  setSoulInput('');
                }}
                className="px-3 rounded-xl bg-red-500 text-white font-extrabold"
              >
                تۆمار
              </button>
            </div>
            <div className="space-y-1.5 max-h-32 overflow-y-auto">
              {state.takingSoulsLog.map((s, idx) => (
                <div key={idx} className="p-2 rounded-lg bg-black/40 border border-white/5 text-slate-200">
                  • {s}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'voice_focus' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #34 Self-Talk Audio Vault */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
              <Mic className="w-4 h-4 text-red-400" /> گەنجینەی دەنگی خۆقسەکردن (#٣٤)
            </h3>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={voiceTitle}
                onChange={(e) => setVoiceTitle(e.target.value)}
                placeholder="ناونیشانی تۆمار"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <div className="flex gap-2">
                {!recording ? (
                  <button
                    type="button"
                    onClick={startVoiceRecording}
                    className="flex-1 rounded-xl bg-red-500 text-white font-extrabold px-3 py-2 flex items-center justify-center gap-1"
                  >
                    <Mic className="w-3.5 h-3.5" /> تۆماری دەنگ
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopVoiceRecording}
                    className="flex-1 rounded-xl bg-amber-400 text-slate-950 font-extrabold px-3 py-2 flex items-center justify-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" /> وەستاندن
                  </button>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={voiceTranscript}
                onChange={(e) => setVoiceTranscript(e.target.value)}
                placeholder="یان وتەی هاندەر بە دەق بنووسە..."
                className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <button
                type="button"
                onClick={saveTextSelfTalk}
                className="px-3.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
              >
                پاشەکەوت
              </button>
            </div>
            <div className="space-y-2 max-h-36 overflow-y-auto">
              {state.selfTalkNotes.map((n) => (
                <div key={n.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1">
                  <div className="font-bold text-amber-300">{n.titleKu}</div>
                  <div className="text-slate-300">{n.transcriptKu}</div>
                  {n.audioDataUrl && <audio controls src={n.audioDataUrl} className="w-full h-7 mt-1" />}
                </div>
              ))}
            </div>
          </div>

          {/* #38 Monk Mode & #47 Deep Focus 90-Min Timer + #42 Fasted */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold text-white">بلۆکی ڕەهبەنی (#٣٨) و تەرکیزی ٩٠ خولەک (#٤٧)</h3>
              <span className="font-mono-num text-lime-400 font-bold">
                {state.monkModeBlocksDone} بلۆک
              </span>
            </div>
            <div className="p-4 rounded-xl bg-black/60 border border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div className="text-3xl font-extrabold font-mono-num text-white">
                {formatDurationKu(focusSecLeft)}
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setFocusRunning((r) => !r)}
                  className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  {focusRunning ? 'وەستان' : 'دەستپێکی ٩٠ خولەک'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFocusRunning(false);
                    setFocusSecLeft(90 * 60);
                  }}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 text-slate-300"
                >
                  ڕێست
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between pt-1">
              <span className="text-slate-300">ڕاهێنان لە کاتی ڕۆژوو / گەدەی بەتاڵ (#٤٢): <strong className="text-amber-300 font-mono-num">{state.fastedSessionsCount} جار</strong></span>
              <button
                type="button"
                onClick={() =>
                  onPatchState((p) => ({
                    ...p,
                    fastedSessionsCount: p.fastedSessionsCount + 1,
                    willpowerScore: Math.min(100, p.willpowerScore + 2),
                  }))
                }
                className="px-3 py-1.5 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold"
              >
                +١ مەشقی بەڕۆژوو
              </button>
            </div>
          </div>

          {/* #37 Pain-to-Growth Graph + #41 Fears + #44 Emotion Shift */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">گرافی ئازار بۆ گەشە (#٣٧)</h3>
              <span className="text-[11px] text-slate-400">سوور: سەختی · سەوز: گەشە</span>
            </div>
            {state.painGrowthSeries.length < 2 ? (
              <div className="h-28 rounded-xl bg-black/40 border border-dashed border-white/10 flex items-center justify-center text-slate-400 text-center px-3">
                هێشتا داتای گرافی ئازار بۆ گەشە تۆمار نەکراوە — دوای تۆمارکردنی مەشق و گۆڕانی هەست دەردەکەوێت.
              </div>
            ) : (
              <svg viewBox="0 0 420 110" className="w-full h-28">
                {(() => {
                  const pts = state.painGrowthSeries;
                  const painPath = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${18 + (i / Math.max(1, pts.length - 1)) * 384} ${95 - p.pain * 0.78}`)
                    .join(' ');
                  const growthPath = pts
                    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${18 + (i / Math.max(1, pts.length - 1)) * 384} ${95 - p.growth * 0.78}`)
                    .join(' ');
                  return (
                    <>
                      <path d={painPath} fill="none" stroke="#EF4444" strokeWidth="2.5" />
                      <path d={growthPath} fill="none" stroke="#A3E635" strokeWidth="2.5" />
                    </>
                  );
                })()}
              </svg>
            )}
          </div>

          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">ڕووبەڕووبوونەوەی ترس (#٤١) و گۆڕانی هەست (#٤٤)</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={fearInput}
                onChange={(e) => setFearInput(e.target.value)}
                placeholder="ترسێک بنووسە..."
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={fearPlan}
                  onChange={(e) => setFearPlan(e.target.value)}
                  placeholder="پلانی شکاندن..."
                  className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!fearInput.trim()) return;
                    onPatchState((p) => ({
                      ...p,
                      fears: [
                        {
                          id: `fear_${Date.now()}`,
                          fearKu: fearInput.trim(),
                          actionPlanKu: fearPlan.trim() || 'دەستپێکردنی هەنگاوی یەکەم ئەمڕۆ.',
                          confronted: false,
                          createdAtMs: Date.now(),
                        },
                        ...p.fears,
                      ],
                    }));
                    setFearInput('');
                    setFearPlan('');
                  }}
                  className="px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  تۆمار
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
              <span>بێزاری پێش مەشق: <strong className="text-red-400 font-mono-num">{preDread}/١٠</strong></span>
              <input type="range" min={1} max={10} value={preDread} onChange={(e) => setPreDread(Number(e.target.value))} className="w-24 accent-red-400" />
              <span>شانازی دوای مەشق: <strong className="text-lime-400 font-mono-num">{postPride}/١٠</strong></span>
              <input type="range" min={1} max={10} value={postPride} onChange={(e) => setPostPride(Number(e.target.value))} className="w-24 accent-lime-400" />
              <button
                type="button"
                onClick={() => {
                  onPatchState((p) => ({
                    ...p,
                    emotionShifts: [
                      { dateKey: todayKey, preDread, postPride, noteKu: 'سەرکەوتن بەسەر هەستی پێشوەختدا' },
                      ...p.emotionShifts,
                    ].slice(0, 12),
                  }));
                  setNoticeKu('گۆڕانی هەست تۆمار کرا!');
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-400 text-slate-950 font-bold"
              >
                پاشەکەوت
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'records_future' && (
        <div className="grid lg:grid-cols-12 gap-4 text-xs">
          {/* #39 5-Question Nightly Audit */}
          <div className="lg:col-span-6 tactical-panel rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-extrabold text-white">پشکنینی ٥ پرسیاری شەوانە (#٣٩)</h3>
            {(
              [
                ['fullEffort', '١. ئایا ئەمڕۆ ١٠٠٪ی هەوڵم دا بێ تەمبەڵی؟'],
                ['noShortcuts', '٢. ئایا هیچ ڕێگایەکی کورت و ئاسانم هەڵنەبژارد؟'],
                ['noExcuses', '٣. ئایا ڕۆژەکە بێ بیانوو تەواو بوو؟'],
                ['controlledFuel', '٤. ئایا کۆنترۆڵی خۆراک و ئاوم کرد وەک سووتەمەنی؟'],
                ['hardestTaskDone', '٥. ئایا سەختترین ئەرکی ئەمڕۆم جێبەجێ کرد؟'],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center justify-between p-2 rounded-xl bg-black/40 border border-white/5 cursor-pointer">
                <span className="text-slate-200">{label}</span>
                <input
                  type="checkbox"
                  checked={audit[key]}
                  onChange={(e) => setAudit((a) => ({ ...a, [key]: e.target.checked }))}
                  className="accent-lime-400 w-4 h-4"
                />
              </label>
            ))}
            <button
              type="button"
              onClick={() => {
                const scoreBoost = [
                  audit.fullEffort,
                  audit.noShortcuts,
                  audit.noExcuses,
                  audit.controlledFuel,
                  audit.hardestTaskDone,
                ].filter(Boolean).length;
                onPatchState((p) => ({
                  ...p,
                  nightlyAudits: [{ dateKey: todayKey, ...audit }, ...p.nightlyAudits].slice(0, 14),
                  willpowerScore: Math.min(100, p.willpowerScore + scoreBoost),
                }));
                setNoticeKu(`پشکنینی شەوانە تۆمار کرا (+${scoreBoost} خاڵی ئیرادە)!`);
              }}
              className="w-full py-2.5 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
            >
              تۆمارکردنی پشکنینی ئەمشەو
            </button>
          </div>

          {/* #43 Memento Mori & #49 Anti-Comfort & #50 Willpower */}
          <div className="lg:col-span-6 space-y-4">
            <div className="tactical-surface rounded-2xl p-4 space-y-2">
              <h3 className="text-sm font-extrabold text-white flex items-center gap-1.5">
                <Skull className="w-4 h-4 text-amber-400" /> بیرخەرەوەی تەمەن (Memento Mori #٤٣)
              </h3>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <div className="text-lg font-extrabold font-mono-num text-amber-300">{remainingYears}</div>
                  <div className="text-[11px] text-slate-400">ساڵی ماوە</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <div className="text-lg font-extrabold font-mono-num text-white">{remainingWeeks.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-400">هەفتەی ماوە</div>
                </div>
                <div className="p-2.5 rounded-xl bg-black/50 border border-white/5">
                  <div className="text-lg font-extrabold font-mono-num text-red-400">{remainingDays.toLocaleString()}</div>
                  <div className="text-[11px] text-slate-400">ڕۆژی ماوە</div>
                </div>
              </div>
            </div>

            <div className="tactical-surface rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">دژی ئاسوودەیی (#٤٩) و نمرەی ئیرادە (#٥٠)</h3>
                <span className="font-mono-num font-extrabold text-lime-400">{state.willpowerScore}/١٠٠</span>
              </div>
              <p className="text-slate-400">
                ژمارەی ڕۆژە لەسەریەکەکانی هەمان ڕۆتینی ئاسوودە: <strong className="text-amber-300 font-mono-num">{state.sameRoutineDaysCount} ڕۆژ</strong>
              </p>
              <button
                type="button"
                onClick={() => {
                  onPatchState((p) => ({
                    ...p,
                    sameRoutineDaysCount: 0,
                    lastRoutineSignature: 'گۆڕینی توند و تاقیکردنەوەی نوێ',
                    willpowerScore: Math.min(100, p.willpowerScore + 3),
                  }));
                  setNoticeKu('بازنەی ئاسوودەییت شکاند!');
                }}
                className="px-3.5 py-2 rounded-xl bg-amber-400/15 border border-amber-400/40 text-amber-300 font-bold"
              >
                شکاندنی ڕۆتینی ئاسوودە (#٤٩)
              </button>
            </div>
          </div>

          {/* #48 Failure Resume & #51 Future Letter & #52 Hotel Workouts */}
          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-white">تۆماری شکست و وانەکان (#٤٨)</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              <input
                type="text"
                value={failureInput}
                onChange={(e) => setFailureInput(e.target.value)}
                placeholder="شکستەکە..."
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
              <div className="flex gap-2">
                <input
                  type="text"
                  value={lessonInput}
                  onChange={(e) => setLessonInput(e.target.value)}
                  placeholder="وانەی کرداری..."
                  className="flex-1 rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!failureInput.trim()) return;
                    onPatchState((p) => ({
                      ...p,
                      failureResume: [
                        {
                          id: `fr_${Date.now()}`,
                          failureKu: failureInput.trim(),
                          lessonKu: lessonInput.trim() || 'دووبارەنەکردنەوەی هەمان هەڵە.',
                          dateKey: todayKey,
                        },
                        ...p.failureResume,
                      ],
                    }));
                    setFailureInput('');
                    setLessonInput('');
                  }}
                  className="px-3 rounded-xl bg-lime-400 text-slate-950 font-extrabold"
                >
                  تۆمار
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-28 overflow-y-auto">
              {state.failureResume.map((fr) => (
                <div key={fr.id} className="p-2 rounded-lg bg-black/40 border border-white/5">
                  <div className="text-red-300 font-bold">{fr.failureKu}</div>
                  <div className="text-lime-300 text-[11px] mt-0.5">وانە: {fr.lessonKu}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 tactical-surface rounded-2xl p-4 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-amber-400" /> نامە بۆ خودی داهاتوو (#٥١) و ڕاهێنانی هۆتێل (#٥٢)
            </h3>
            <div className="grid sm:grid-cols-3 gap-2">
              <input
                type="text"
                value={letterTitle}
                onChange={(e) => setLetterTitle(e.target.value)}
                placeholder="ناونیشانی نامە"
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              />
              <select
                value={letterMonths}
                onChange={(e) => setLetterMonths(Number(e.target.value) as 6 | 12)}
                className="rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
              >
                <option value={6}>قوفڵ بۆ ٦ مانگ</option>
                <option value={12}>قوفڵ بۆ ١ ساڵ</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  if (!letterBody.trim()) return;
                  onPatchState((p) => ({
                    ...p,
                    futureLetters: [
                      {
                        id: `fl_${Date.now()}`,
                        titleKu: letterTitle || 'نامە بۆ خودی داهاتوو',
                        bodyKu: letterBody.trim(),
                        createdAtMs: Date.now(),
                        unlockAtMs: Date.now() + letterMonths * 30 * 86400000,
                      },
                      ...p.futureLetters,
                    ],
                  }));
                  setLetterTitle('');
                  setLetterBody('');
                  setNoticeKu('نامەکە قوفڵ کرا تا کاتی دیاریکراو!');
                }}
                className="rounded-xl bg-amber-400 text-slate-950 font-extrabold"
              >
                قوفڵکردن
              </button>
            </div>
            <textarea
              rows={2}
              value={letterBody}
              onChange={(e) => setLetterBody(e.target.value)}
              placeholder="پەیامێکی ڕاستگۆ بۆ خۆت لە داهاتوودا بنووسە..."
              className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-1.5 text-white"
            />
            <div className="grid sm:grid-cols-2 gap-2 pt-1">
              {HOTEL_WORKOUTS_KU.map((hw) => (
                <div key={hw.titleKu} className="p-2.5 rounded-xl bg-black/40 border border-white/5">
                  <div className="font-bold text-cyan-300">{hw.titleKu}</div>
                  <div className="text-[11px] text-slate-300 mt-1">{hw.stepsKu.join(' · ')}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
