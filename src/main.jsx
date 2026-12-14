import React, { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const FRAME_COUNT = 300;

function frameSource(index) {
  return `/ezgif-frame-${String(index + 1).padStart(3, '0')}.jpg`;
}

function App() {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d', { alpha: false });
    const frames = new Array(FRAME_COUNT).fill(null);
    const loaded = new Uint8Array(FRAME_COUNT);
    const started = new Uint8Array(FRAME_COUNT);

    let width = 0;
    let height = 0;
    let targetFrame = 0;
    let currentFrame = 0;
    let lastDrawnIndex = -1;
    let lastTime = performance.now();
    let frameRequest = 0;

    const progress = () =>
      Math.min(
        1,
        Math.max(0, window.scrollY / (document.documentElement.scrollHeight - window.innerHeight))
      );

    const findNearestLoaded = (index) => {
      if (loaded[index]) return index;
      for (let distance = 1; distance < FRAME_COUNT; distance += 1) {
        const previous = index - distance;
        if (previous >= 0 && loaded[previous]) return previous;
        const next = index + distance;
        if (next < FRAME_COUNT && loaded[next]) return next;
      }
      return -1;
    };

    const drawFrame = (index) => {
      const resolvedIndex = findNearestLoaded(index);
      if (resolvedIndex === -1 || resolvedIndex === lastDrawnIndex) return;

      const image = frames[resolvedIndex];
      const imageWidth = image.naturalWidth || image.width;
      const imageHeight = image.naturalHeight || image.height;
      if (!imageWidth || !imageHeight) return;

      const scale = Math.max(width / imageWidth, height / imageHeight);
      const drawWidth = imageWidth * scale;
      const drawHeight = imageHeight * scale;
      context.drawImage(
        image,
        (width - drawWidth) * 0.5,
        (height - drawHeight) * 0.5,
        drawWidth,
        drawHeight
      );
      lastDrawnIndex = resolvedIndex;
    };

    const loadFrame = (index) => {
      if (index < 0 || index >= FRAME_COUNT || started[index]) return Promise.resolve();
      started[index] = 1;

      return new Promise((resolve) => {
        const image = new Image();
        image.decoding = 'async';
        image.src = frameSource(index);

        const finish = () => {
          frames[index] = image;
          loaded[index] = 1;
          if (index === Math.round(currentFrame) || lastDrawnIndex === -1) {
            drawFrame(Math.round(currentFrame));
          }
          resolve();
        };

        image.onload = () =>
          typeof image.decode === 'function'
            ? image.decode().then(finish, finish)
            : finish();
        image.onerror = resolve;
      });
    };

    const resize = () => {
      const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.round(window.innerWidth * pixelRatio));
      height = Math.max(1, Math.round(window.innerHeight * pixelRatio));
      canvas.width = width;
      canvas.height = height;
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'high';
      lastDrawnIndex = -1;
      drawFrame(Math.round(currentFrame));
    };

    const onScroll = () => {
      targetFrame = progress() * (FRAME_COUNT - 1);
      const index = Math.round(targetFrame);
      if (!started[index]) loadFrame(index);
      for (let offset = 1; offset <= 8; offset += 1) {
        loadFrame(index - offset);
        loadFrame(index + offset);
      }
    };

    const animate = (now) => {
      const delta = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const difference = targetFrame - currentFrame;

      if (Math.abs(difference) > 0.001) {
        currentFrame += difference * (1 - Math.exp(-10 * delta));
      } else {
        currentFrame = targetFrame;
      }

      drawFrame(Math.round(currentFrame));
      frameRequest = requestAnimationFrame(animate);
    };

    const preload = () => {
      const queue = [];
      const seen = new Uint8Array(FRAME_COUNT);
      const add = (index) => {
        if (index >= 0 && index < FRAME_COUNT && !seen[index]) {
          seen[index] = 1;
          queue.push(index);
        }
      };

      for (let index = 0; index < Math.min(30, FRAME_COUNT); index += 1) add(index);
      for (let index = 0; index < FRAME_COUNT; index += 4) add(index);
      for (let index = 0; index < FRAME_COUNT; index += 1) add(index);

      let cursor = 0;
      const worker = async () => {
        while (cursor < queue.length) {
          await loadFrame(queue[cursor++]);
        }
      };

      loadFrame(0).then(() => {
        for (let workerIndex = 0; workerIndex < 10; workerIndex += 1) worker();
      });
    };

    targetFrame = progress() * (FRAME_COUNT - 1);
    currentFrame = targetFrame;
    resize();
    preload();
    window.addEventListener('resize', resize, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    frameRequest = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(frameRequest);
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  return <canvas ref={canvasRef} className="sequence" aria-hidden="true" />;
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
