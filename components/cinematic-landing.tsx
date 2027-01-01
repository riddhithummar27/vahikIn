'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { MapPanel } from './fleet-app';
import { trucks, type Truck } from '../lib/demo';
import { attachSmoothWheelScroll } from '../lib/smooth-scroll';
import { createScrollVideoRenderer, type ScrollVideoRenderer } from '../lib/mp4-frames';

const chapters = [
  { eyebrow: 'vahikIn · FLEET INTELLIGENCE', title: <>vahikIn</>, body: 'The road becomes the interface. Intelligence in Motion.', kind: 'opening' },
  { eyebrow: '01 / CONNECTED JOURNEYS', title: <>Every journey,<br/><em>connected.</em></>, body: 'Know where your fleet is, when it last reported and which vehicles need attention.', kind: 'journey' },
  { eyebrow: '02 / OPERATIONAL CONTEXT', title: <>More than a<br/><em>location.</em></>, body: 'Live vehicle visibility. Trip and stop intelligence. Device health in one clear view.', kind: 'intelligence' },
  { eyebrow: '03 / INCIDENT COMMAND', title: <>See what needs<br/><em>your attention.</em></>, body: 'Observe → Understand → Acknowledge → Resolve. Clear evidence for the next action.', kind: 'attention' },
  { eyebrow: '04 / ONE WORKSPACE', title: <>Your fleet.<br/><em>One intelligent<br/>workspace.</em></>, body: 'Move from the open road to a live operational map, with the context to act.', kind: 'workspace' },
];

function chapterAt(progress: number) {
  if (progress < .2) return 0;
  if (progress < .4) return 1;
  if (progress < .6) return 2;
  if (progress < .8) return 3;
  return 4;
}

export default function CinematicLanding() {
  const track = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeChapter, setActiveChapter] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [canvasReady, setCanvasReady] = useState(false);
  const [mountMap, setMountMap] = useState(false);
  const [selectedTruck, setSelectedTruck] = useState<Truck | null>(trucks[0] ?? null);

  useEffect(() => {
    const root = track.current;
    if (!root) return;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const abortController = new AbortController();

    let trackTop = 0;
    let scrollable = Math.max(root.offsetHeight - window.innerHeight, 1);
    let targetProgress = 0;
    let easedProgress = 0;
    let progressVelocity = 0;
    let motionActivity = 0;
    let directionHint = 1;
    let lastSeekTime = 0;
    let pendingVideoTime: number | null = null;
    let renderer: ScrollVideoRenderer | null = null;
    let mapMounted = false;
    let disposed = false;

    const measure = () => {
      const rect = root.getBoundingClientRect();
      trackTop = rect.top + window.scrollY;
      scrollable = Math.max(root.offsetHeight - window.innerHeight, 1);
      targetProgress = Math.max(0, Math.min(1, (window.scrollY - trackTop) / scrollable));
    };

    const syncVideo = (progress = easedProgress, force = false) => {
      if (renderer || !video || video.readyState < 1 || !Number.isFinite(video.duration)) return;
      const scrubDuration = video.duration;
      const time = Math.min(Math.max(scrubDuration - 0.001, 0), progress * scrubDuration);
      if (video.seeking) {
        pendingVideoTime = time;
        return;
      }
      const now = performance.now();
      if (force || (now - lastSeekTime >= 1000 / 48 && Math.abs(video.currentTime - time) >= 1 / 60)) {
        lastSeekTime = now;
        pendingVideoTime = null;
        video.currentTime = time;
      }
    };

    const onLoadedMetadata = () => syncVideo(easedProgress, true);
    const onSeeked = () => {
      if (pendingVideoTime !== null && !renderer && video && !video.seeking) {
        const nextTime = pendingVideoTime;
        pendingVideoTime = null;
        lastSeekTime = performance.now();
        video.currentTime = nextTime;
      } else {
        syncVideo(easedProgress);
      }
    };

    const smoothScroll = attachSmoothWheelScroll({
      damping: 8.2,
      wheelMultiplier: 0.95,
      ignoreSelector: '.cinematic-map-preview, .maplibregl-map',
      disabled: () => media.matches,
      onFrame: (scrollY, dt, scrollSettled) => {
        targetProgress = Math.max(0, Math.min(1, (scrollY - trackTop) / scrollable));
        const deltaToTarget = targetProgress - easedProgress;
        if (Math.abs(deltaToTarget) > 0.0001) {
          directionHint = deltaToTarget > 0 ? 1 : -1;
        }

        // Critically-damped spring smooths discrete jumps while remaining immediately responsive
        const smoothTime = 0.16;
        const omega = 2 / smoothTime;
        const x = omega * dt;
        const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
        const change = easedProgress - targetProgress;
        const temp = (progressVelocity + omega * change) * dt;
        progressVelocity = (progressVelocity - omega * temp) * decay;
        let nextProgress = targetProgress + (change + temp) * decay;
        if ((targetProgress - easedProgress > 0) === (nextProgress > targetProgress)) {
          nextProgress = targetProgress;
          progressVelocity = 0;
        }
        easedProgress = nextProgress;

        const springSettled =
          Math.abs(targetProgress - easedProgress) < 0.0002 &&
          Math.abs(progressVelocity) < 0.0008;
        if (springSettled) {
          easedProgress = targetProgress;
          progressVelocity = 0;
        }

        const isMoving = !springSettled || !scrollSettled;
        const targetActivity = isMoving ? 1 : 0;
        const activityRate = isMoving ? 18 : 9;
        motionActivity += (targetActivity - motionActivity) * (1 - Math.exp(-activityRate * dt));
        if (Math.abs(targetActivity - motionActivity) < 0.01) {
          motionActivity = targetActivity;
        }

        root.style.setProperty('--journey-progress', easedProgress.toFixed(5));
        const nextChapter = chapterAt(easedProgress);
        setActiveChapter(current => (current === nextChapter ? current : nextChapter));
        if (nextChapter >= 2 && !mapMounted) {
          mapMounted = true;
          setMountMap(true);
        }

        if (renderer && canvas) {
          renderer.render(canvas, easedProgress, motionActivity, directionHint);
        } else {
          syncVideo(easedProgress, !isMoving);
        }

        return isMoving || motionActivity > 0;
      },
    });

    const loadWebCodecsRenderer = () => {
      if (media.matches || !canvas) return;
      createScrollVideoRenderer(
        '/videos/truck-video.mp4',
        () => {
          if (!disposed) smoothScroll.poke();
        },
        abortController.signal
      ).then(instance => {
        if (!instance || disposed || abortController.signal.aborted || !canvas) {
          instance?.destroy();
          return;
        }
        renderer = instance;
        instance.render(canvas, easedProgress, 0, 1);
        video?.pause();
        setCanvasReady(true);
        if (!mapMounted) {
          mapMounted = true;
          setMountMap(true);
        }
        smoothScroll.poke();
      });
    };

    const onResize = () => {
      measure();
      smoothScroll.sync();
    };

    const onMotion = () => {
      setReducedMotion(media.matches);
      if (!media.matches) {
        video?.load();
        if (!renderer) loadWebCodecsRenderer();
      }
      smoothScroll.sync();
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(onResize) : null;
    resizeObserver?.observe(root);

    video?.addEventListener('loadedmetadata', onLoadedMetadata);
    video?.addEventListener('seeked', onSeeked);
    window.addEventListener('resize', onResize, { passive: true });
    media.addEventListener('change', onMotion);

    setReducedMotion(media.matches);
    measure();
    easedProgress = targetProgress;
    root.style.setProperty('--journey-progress', easedProgress.toFixed(5));
    const initialChapter = chapterAt(easedProgress);
    setActiveChapter(initialChapter);
    if (initialChapter >= 2) {
      mapMounted = true;
      setMountMap(true);
    }

    if (!media.matches) {
      video?.load();
      loadWebCodecsRenderer();
    }
    smoothScroll.poke();

    return () => {
      disposed = true;
      abortController.abort();
      renderer?.destroy();
      renderer = null;
      smoothScroll.destroy();
      resizeObserver?.disconnect();
      window.removeEventListener('resize', onResize);
      media.removeEventListener('change', onMotion);
      video?.removeEventListener('loadedmetadata', onLoadedMetadata);
      video?.removeEventListener('seeked', onSeeked);
    };
  }, []);

  return <main className={`cinematic-landing${reducedMotion ? ' is-reduced-motion' : ''}`}>
    <div className="cinematic-track" ref={track}>
      <div className="cinematic-stage">
        <div className="cinematic-photo" role="img" aria-label="A white commercial truck with a deep green trailer driving beside a peaceful green valley and lake" />
        <video ref={videoRef} className={`cinematic-video${canvasReady ? ' is-hidden' : ''}`} src="/videos/truck-video.mp4" poster="/images/green-highway-photo.png" preload={reducedMotion ? 'none' : 'auto'} muted playsInline tabIndex={-1} aria-hidden="true" />
        <canvas ref={canvasRef} className={`cinematic-canvas${canvasReady ? ' is-ready' : ''}`} aria-hidden="true" />
        <div className="cinematic-shade" aria-hidden="true" />
        <header className="cinematic-header"><Link href="/" className="cinematic-wordmark" aria-label="vahikIn home">vahik<span>In</span></Link><span className="cinematic-header-note">FLEET INTELLIGENCE / INDIA</span><Link className="cinematic-open" href="/login">Open <span aria-hidden="true">↗</span></Link></header>
        <div className="cinematic-chapter-list" aria-live="polite">
          {chapters.map((chapter, index) => <section className={`cinematic-chapter chapter-${chapter.kind}${index === activeChapter ? ' is-active' : ''}`} aria-hidden={index !== activeChapter} key={chapter.kind}>
            <span className="cinematic-eyebrow">{chapter.eyebrow}</span>
            <h1>{chapter.title}</h1>
            <p>{chapter.body}</p>
            {index === 1 && <div className="cinematic-coordinate"><i/> LIVE POSITION · FRESHNESS FIRST</div>}
            {index === 2 && <div className="cinematic-signals"><span>01 <b>LIVE VISIBILITY</b></span><span>02 <b>TRIP INTELLIGENCE</b></span><span>03 <b>DEVICE HEALTH</b></span></div>}
            {index === 3 && <div className="cinematic-evidence"><span>ILLUSTRATIVE EVENT · SYNTHETIC DATA</span><strong>Extended road stop</strong><small>Observed 25 min · review context before action</small></div>}
            {index === 4 && <Link href="/app/fleet?direction=road" className="cinematic-primary">Open Dashboard <span aria-hidden="true">↗</span></Link>}
            {index === 4 && (mountMap || activeChapter === 4) && <div className={`cinematic-map-preview${activeChapter === 4 ? '' : ' is-prewarming'}`}><MapPanel selected={selectedTruck} onSelect={setSelectedTruck} filter="All"/></div>}
          </section>)}
        </div>
        <div className="cinematic-footer"><span>SCROLL TO EXPLORE</span><span className="cinematic-progress"><i/></span><span>0{activeChapter + 1} / 05</span></div>
      </div>
    </div>
    <div className="cinematic-static-story">
      {chapters.map((chapter, index) => <section key={chapter.kind}><span className="cinematic-eyebrow">{chapter.eyebrow}</span><h2>{chapter.title}</h2><p>{chapter.body}</p>{(index === 0 || index === 4) && <Link href={index === 0 ? '/login' : '/app/fleet?direction=road'}>{index === 0 ? 'Open vahikIn' : 'Open Dashboard'} ↗</Link>}</section>)}
    </div>
  </main>;
}
