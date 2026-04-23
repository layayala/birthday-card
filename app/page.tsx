'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Camera, Gift, Mic, Music4, Sparkles } from 'lucide-react';

export default function BirthdayCardPage() {
  const CONFIG = {
    recipientName: 'Nana',
    senderName: 'Laya, Kaavya',
    headline: 'Happy Birthday 💖',
    subheadline: 'A little celebration made with love, just for you.',
    letter: `Happy Birthday, Nana! Age is just a number, you still look 20. Hope you have the most lovely day, and thankyou very much for everything that you do for us.`,
    footerNote: 'Made with love.',
    birthdaySongUrl: '/audio/happy-birthday.mp3',
    cardImageUrl: '/images/card.png',
    cakeImageUrl: '/images/choco-bday-cake.png',
    voiceNotes: [
      { label: 'Voice note 1', url: '/audio/voice-note-1.mp3' },
      { label: 'Voice note 2', url: '/audio/voice-note-2.mp3' },
      { label: 'Voice note 3', url: '/audio/voice-note-3.mp3' },
    ],
  };

  const [candlesLit, setCandlesLit] = useState(true);
  const [showLetter, setShowLetter] = useState(false);
  const [songPlaying, setSongPlaying] = useState(false);
  const [cameraEnabled, setCameraEnabled] = useState(false);
  const [micEnabled, setMicEnabled] = useState(false);
  const [permissionError, setPermissionError] = useState('');
  const [audioLevel, setAudioLevel] = useState(0);
  const [selectedVoice, setSelectedVoice] = useState<string | null>(null);
  const [blowDetected, setBlowDetected] = useState(false);
  const [confettiActive, setConfettiActive] = useState(false);
  const [showStartPopup, setShowStartPopup] = useState(true);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const birthdaySongRef = useRef<HTMLAudioElement | null>(null);

  const floatingHearts = useMemo(() => Array.from({ length: 12 }, (_, i) => i), []);
  const confettiPieces = useMemo(() => Array.from({ length: 90 }, (_, i) => i), []);

  useEffect(() => {
    return () => {
      stopCamera();
      stopMic();
      if (birthdaySongRef.current) {
        birthdaySongRef.current.pause();
      }
    };
  }, []);

  useEffect(() => {
    if (!blowDetected) return;
    setConfettiActive(true);
    const timer = setTimeout(() => setConfettiActive(false), 2800);
    return () => clearTimeout(timer);
  }, [blowDetected]);

  const stopCamera = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((track) => track.stop());
      cameraStreamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraEnabled(false);
  };

  const stopMic = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }

    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((track) => track.stop());
      micStreamRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    analyserRef.current = null;
    setMicEnabled(false);
    setAudioLevel(0);
  };

  const startSurprise = async () => {
    setShowStartPopup(false);

    if (!birthdaySongRef.current) return;

    try {
      await birthdaySongRef.current.play();
      setSongPlaying(true);
    } catch (err) {
      console.error(err);
    }
  };

  const toggleSong = async () => {
    if (!birthdaySongRef.current) return;

    if (songPlaying) {
      birthdaySongRef.current.pause();
      setSongPlaying(false);
    } else {
      try {
        await birthdaySongRef.current.play();
        setSongPlaying(true);
      } catch (err) {
        console.error(err);
      }
    }
  };

  const extinguishCandles = () => {
    if (!candlesLit) return;

    setCandlesLit(false);
    setBlowDetected(true);

    if (birthdaySongRef.current) {
      birthdaySongRef.current.pause();
      setSongPlaying(false);
    }
  };

  const relightCandles = () => {
    setCandlesLit(true);
    setBlowDetected(false);
    setConfettiActive(false);
  };

  const toggleCamera = async () => {
    setPermissionError('');

    if (cameraEnabled) {
      stopCamera();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      });

      cameraStreamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }

      setCameraEnabled(true);
    } catch (err) {
      console.error(err);
      setPermissionError('Camera access was blocked. You can still use the music, card, and blow detection.');
    }
  };

  const toggleMicBlowDetection = async () => {
    setPermissionError('');

    if (micEnabled) {
      stopMic();
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      micStreamRef.current = stream;
      setMicEnabled(true);
      setupBlowDetection(stream);
    } catch (err) {
      console.error(err);
      setPermissionError('Microphone access was blocked. You can still use the manual blow out button.');
    }
  };

  const setupBlowDetection = (stream: MediaStream) => {
    const AudioContextClass =
      window.AudioContext ||
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const analyser = audioContext.createAnalyser();
    analyser.fftSize = 2048;

    const source = audioContext.createMediaStreamSource(stream);
    source.connect(analyser);

    audioContextRef.current = audioContext;
    analyserRef.current = analyser;

    const dataArray = new Uint8Array(analyser.fftSize);
    let aboveThresholdCount = 0;

    const detect = () => {
      if (!analyserRef.current) return;

      analyserRef.current.getByteTimeDomainData(dataArray);

      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const normalized = (dataArray[i] - 128) / 128;
        sum += normalized * normalized;
      }

      const rms = Math.sqrt(sum / dataArray.length);
      setAudioLevel(rms);

      if (rms > 0.12) {
        aboveThresholdCount += 1;
      } else {
        aboveThresholdCount = Math.max(0, aboveThresholdCount - 1);
      }

      if (aboveThresholdCount >= 3 && candlesLit) {
        extinguishCandles();
      }

      animationFrameRef.current = requestAnimationFrame(detect);
    };

    detect();
  };

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-gradient-to-br from-pink-50 via-rose-50 to-orange-50 text-slate-800">
      <audio
        ref={birthdaySongRef}
        src={CONFIG.birthdaySongUrl}
        onEnded={() => setSongPlaying(false)}
        preload="auto"
      />

      <AnimatePresence>
        {showStartPopup && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 20, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 12, scale: 0.98, opacity: 0 }}
              className="w-full max-w-xl rounded-[2rem] bg-white p-8 text-center shadow-2xl"
            >
              <div className="mb-4 flex justify-center text-rose-500">
                <Sparkles className="h-8 w-8" />
              </div>
              <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">
                A little birthday surprise is waiting
              </h2>
              <p className="mt-3 text-base leading-7 text-slate-600">
                Press below to begin the music and open the celebration.
              </p>

              <button
                onClick={startSurprise}
                className="mt-6 rounded-2xl bg-slate-900 px-6 py-3 text-base font-semibold text-white transition hover:opacity-90"
              >
                Start the birthday surprise
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {confettiActive && (
          <div className="pointer-events-none fixed inset-0 z-40 overflow-hidden">
            {confettiPieces.map((piece) => (
              <motion.div
                key={piece}
                initial={{
                  x: `${Math.random() * 100}vw`,
                  y: -40,
                  rotate: Math.random() * 360,
                  opacity: 1,
                }}
                animate={{
                  y: '110vh',
                  rotate: Math.random() * 720,
                  opacity: [1, 1, 0.8, 0],
                }}
                transition={{
                  duration: 2.2 + Math.random() * 1.4,
                  ease: 'easeOut',
                }}
                className="absolute h-3 w-2 rounded-sm"
                style={{
                  backgroundColor: ['#fb7185', '#f59e0b', '#60a5fa', '#34d399', '#a78bfa'][piece % 5],
                }}
              />
            ))}
          </div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {blowDetected &&
          floatingHearts.map((heart) => (
            <motion.div
              key={heart}
              initial={{ opacity: 0, y: 30, x: `${18 + heart * 6}%`, scale: 0.6 }}
              animate={{ opacity: [0, 1, 1, 0], y: -220, scale: [0.6, 1, 1.1, 0.8] }}
              transition={{ duration: 2.8, delay: heart * 0.08, ease: 'easeOut' }}
              className="absolute bottom-20 text-3xl"
            >
              💖
            </motion.div>
          ))}
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 md:py-10">
        <div className="grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="rounded-3xl bg-white/80 shadow-xl backdrop-blur"
          >
            <div className="p-8 md:p-10">
              <div className="mb-6 flex items-center gap-2 text-rose-500">
                <Sparkles className="h-5 w-5" />
                <span className="text-sm font-medium uppercase tracking-[0.2em]">Birthday Surprise</span>
              </div>

              <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">{CONFIG.headline}</h1>

              <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600 md:text-lg">
                For <span className="font-semibold text-slate-800">{CONFIG.recipientName}</span> —{' '}
                {CONFIG.subheadline}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  onClick={toggleSong}
                  className="rounded-2xl bg-slate-900 px-6 py-4 text-lg font-semibold text-white shadow-lg transition hover:scale-[1.02] hover:opacity-95"
                >
                  <Music4 className="mr-2 inline h-5 w-5" />
                  {songPlaying ? 'Pause the song' : 'Play the song'}
                </button>

                <button
                  onClick={toggleMicBlowDetection}
                  className={`rounded-2xl px-6 py-4 text-lg font-semibold shadow-sm transition hover:scale-[1.02] ${
                    micEnabled
                      ? 'bg-rose-500 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Mic className="mr-2 inline h-5 w-5" />
                  {micEnabled ? 'Mic is listening' : 'Turn on mic and blow out the candles'}
                </button>

                <button
                  onClick={toggleCamera}
                  className={`rounded-2xl px-6 py-4 text-lg font-semibold shadow-sm transition hover:scale-[1.02] ${
                    cameraEnabled
                      ? 'bg-fuchsia-500 text-white'
                      : 'border border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <Camera className="mr-2 inline h-5 w-5" />
                  {cameraEnabled ? 'Camera is on' : 'Turn on the camera'}
                </button>

                <div
                  onClick={() => setShowLetter(true)}
                  className="cursor-pointer transition hover:scale-[1.03]"
                  title="Open birthday card"
                >
                  <img
                    src={CONFIG.cardImageUrl}
                    alt="Open birthday card"
                    className="w-40 rounded-2xl shadow-md"
                  />
                </div>
              </div>

              <div className="mt-5 rounded-2xl bg-rose-50 p-4 text-sm text-slate-700">
                <p className="font-medium">A few little instructions</p>
                <p className="mt-1 leading-6">
                  Play the song whenever you want. If you want to blow out the candles for real, turn on the mic
                  and blow toward your device. If you want the extra birthday effect, turn on the camera too.
                </p>
                {blowDetected && (
                  <p className="mt-2 font-medium text-rose-600">
                    Candles out — music paused, confetti launched ✨
                  </p>
                )}
              </div>

              <div className="mt-10 flex justify-center">
                <CakeWithCandles
                  candlesLit={candlesLit}
                  blowDetected={blowDetected}
                  cakeImageUrl={CONFIG.cakeImageUrl}
                />
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
                <button
                  onClick={relightCandles}
                  className="rounded-2xl bg-rose-500 px-6 py-4 text-lg font-semibold text-white shadow-lg transition hover:scale-[1.02] hover:opacity-95"
                >
                  Relight the candles
                </button>

                <button
                  onClick={extinguishCandles}
                  className="rounded-2xl border border-slate-300 bg-white px-6 py-4 text-lg font-semibold text-slate-800 shadow-sm transition hover:scale-[1.02] hover:bg-slate-50"
                >
                  Blow them out now
                </button>
              </div>
            </div>
          </motion.section>

          <motion.aside
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.05 }}
            className="rounded-3xl bg-white/80 shadow-xl backdrop-blur"
          >
            <div className="p-6 md:p-7">
              <div className="mb-4 flex items-center gap-2 text-slate-700">
                <Camera className="h-4 w-4" />
                <h2 className="text-lg font-semibold">Birthday camera and voice notes</h2>
              </div>

              <div className="relative overflow-hidden rounded-3xl bg-slate-950 aspect-[4/4.8]">
                {cameraEnabled ? (
                  <>
                    <video ref={videoRef} className="h-full w-full object-cover" playsInline muted />

                    <div className="pointer-events-none absolute inset-0">
                      <div className="absolute left-1/2 top-[10%] -translate-x-1/2">
                        <div className="relative h-0 w-0 border-l-[46px] border-r-[46px] border-b-[86px] border-l-transparent border-r-transparent border-b-fuchsia-500 drop-shadow-lg">
                          <div className="absolute left-[-8px] top-[8px] h-3 w-3 rounded-full bg-yellow-300" />
                          <div className="absolute left-[8px] top-[20px] h-3 w-3 rounded-full bg-sky-300" />
                          <div className="absolute left-[-18px] top-[34px] h-3 w-3 rounded-full bg-pink-300" />
                          <div className="absolute left-[16px] top-[46px] h-3 w-3 rounded-full bg-emerald-300" />
                        </div>
                        <div className="absolute left-1/2 top-[-12px] h-6 w-6 -translate-x-1/2 rounded-full bg-yellow-300 shadow-md" />
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center px-6 text-center text-sm text-slate-300">
                    Turn on the camera if you want a live birthday moment with a party hat.
                  </div>
                )}

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 text-white">
                  <div className="flex items-center gap-2 text-sm">
                    <Mic className="h-4 w-4" />
                    <span>Blow detection level</span>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
                    <motion.div
                      className="h-full rounded-full bg-white"
                      animate={{ width: `${Math.min(audioLevel * 500, 100)}%` }}
                    />
                  </div>
                </div>
              </div>

              {permissionError && (
                <p className="mt-3 text-sm leading-6 text-amber-700">{permissionError}</p>
              )}

              <div className="mt-6">
                <div className="mb-4 flex items-center gap-2 text-slate-700">
                  <Gift className="h-4 w-4" />
                  <h2 className="text-lg font-semibold">Voice notes</h2>
                </div>

                <div className="grid gap-3">
                  {CONFIG.voiceNotes.map((note) => (
                    <div
                      key={note.url}
                      className="rounded-2xl border border-rose-100 bg-rose-50/60 p-3"
                    >
                      <div className="mb-2 text-sm font-medium text-slate-700">{note.label}</div>
                      <audio
                        controls
                        src={note.url}
                        onPlay={() => setSelectedVoice(note.label)}
                        className="w-full"
                      />
                    </div>
                  ))}
                </div>

                {selectedVoice && (
                  <p className="mt-3 text-sm text-slate-500">Now playing: {selectedVoice}</p>
                )}
              </div>
            </div>
          </motion.aside>
        </div>

        <footer className="pb-4 pt-8 text-center text-sm text-slate-500">{CONFIG.footerNote}</footer>
      </div>

      <AnimatePresence>
        {showLetter && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={() => setShowLetter(false)}
          >
            <motion.div
              initial={{ y: 30, scale: 0.96, opacity: 0 }}
              animate={{ y: 0, scale: 1, opacity: 1 }}
              exit={{ y: 20, scale: 0.98, opacity: 0 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl"
            >
              <div className="rounded-[2rem] bg-white shadow-2xl">
                <div className="p-8 md:p-10">
                  <div className="mb-4 text-sm uppercase tracking-[0.25em] text-rose-400">
                    To {CONFIG.recipientName}
                  </div>
                  <h3 className="text-3xl font-semibold tracking-tight md:text-4xl">{CONFIG.headline}</h3>
                  <p className="mt-5 whitespace-pre-wrap text-base leading-8 text-slate-700">
                    {CONFIG.letter}
                  </p>
                  <p className="mt-6 text-sm text-slate-500">— {CONFIG.senderName}</p>
                  <div className="mt-8 flex justify-end">
                    <button
                      onClick={() => setShowLetter(false)}
                      className="rounded-2xl bg-slate-900 px-4 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                    >
                      Close card
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function CakeWithCandles({
  candlesLit,
  blowDetected,
  cakeImageUrl,
}: {
  candlesLit: boolean;
  blowDetected: boolean;
  cakeImageUrl: string;
}) {
  const candles = [
    { left: '24%', top: '18%' },
    { left: '37%', top: '12%' },
    { left: '50%', top: '10%' },
    { left: '63%', top: '12%' },
    { left: '76%', top: '18%' },
  ];

  return (
    <div className="relative w-full max-w-[560px]">
      <motion.div
        animate={{
          boxShadow: candlesLit
            ? [
                '0 0 34px rgba(251,113,133,0.18)',
                '0 0 60px rgba(251,113,133,0.30)',
                '0 0 40px rgba(251,113,133,0.22)',
              ]
            : '0 0 18px rgba(251,113,133,0.10)',
        }}
        transition={{ repeat: Infinity, duration: 2.6 }}
        className="rounded-full"
      >
        <img
          src={cakeImageUrl}
          className="w-full object-contain drop-shadow-2xl"
          alt="Birthday cake"
        />
      </motion.div>

      {candles.map((candle, index) => (
        <div
          key={index}
          className="absolute"
          style={{
            left: candle.left,
            top: candle.top,
            transform: 'translateX(-50%)',
          }}
        >
          <div className="relative flex flex-col items-center">
            <div className="h-16 w-[10px] rounded-full bg-gradient-to-b from-sky-200 via-sky-300 to-sky-500 shadow-md" />

            {candlesLit ? (
              <motion.div
                animate={{
                  scale: [1, 1.12, 0.95, 1.08, 1],
                  y: [0, -1, 1, -2, 0],
                  opacity: [0.95, 1, 0.88, 1, 0.96],
                }}
                transition={{ repeat: Infinity, duration: 0.7, delay: index * 0.08 }}
                className="absolute -top-5 h-6 w-4 rounded-full bg-gradient-to-b from-yellow-200 via-orange-300 to-orange-500 shadow-[0_0_18px_rgba(255,140,0,0.8)]"
                style={{ clipPath: 'ellipse(45% 50% at 50% 50%)' }}
              />
            ) : (
              <motion.div
                initial={{ opacity: 0.7, y: 0 }}
                animate={{ opacity: [0.7, 0.35, 0], y: [0, -15, -34], x: [0, 2, -2] }}
                transition={{ duration: 1.2, delay: index * 0.06 }}
                className="absolute -top-3 h-6 w-5 rounded-full bg-slate-400/40 blur-md"
              />
            )}
          </div>
        </div>
      ))}

      {blowDetected && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0] }}
          transition={{ duration: 1.6 }}
          className="pointer-events-none absolute inset-0 rounded-full bg-white/10 blur-2xl"
        />
      )}
    </div>
  );
}