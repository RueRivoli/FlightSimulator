'use client';

import { useEffect, useRef } from 'react';
import 'cesium/Build/Cesium/Widgets/widgets.css';

declare global {
  interface Window {
    CESIUM_BASE_URL?: string;
  }
}

export default function CesiumGlobe() {
  const el = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let destroyed = false;
    let viewer: any;
    (async () => {
      const { createViewer } = await import('../../lib/cesium/setupCesium');
      const { createGreatCircleFlight } = await import('../../lib/flight/simulateRoute');
      const Cesium = await import('cesium');
      if (!el.current) return;
      viewer = await createViewer(el.current);

      const onResize = () => {
        if (!viewer || destroyed) return;
        if (typeof viewer.resize === 'function') viewer.resize();
        viewer.scene?.requestRender?.();
      };
      window.addEventListener('resize', onResize);
      onResize();

      // Simulateur de vol: CDG -> JFK
      const start = { lon: 2.55, lat: 49.0097 }; // Paris CDG
      const end = { lon: -73.7781, lat: 40.6413 }; // New York JFK
      const { position, startTime, stopTime } = await createGreatCircleFlight(start, end, {
        altitudeMeters: 10000,
        speedMetersPerSecond: 250,
        segments: 256,
        terrainProvider: viewer.terrainProvider,
      });

      viewer.clock.startTime = startTime.clone();
      viewer.clock.stopTime = stopTime.clone();
      viewer.clock.currentTime = startTime.clone();
      viewer.clock.clockRange = Cesium.ClockRange.CLAMPED;
      viewer.clock.multiplier = 60; // 60x
      viewer.clock.shouldAnimate = true;

      const availability = new Cesium.TimeIntervalCollection([
        new Cesium.TimeInterval({ start: startTime, stop: stopTime }),
      ]);

      const entity = viewer.entities.add({
        availability,
        position,
        orientation: new Cesium.VelocityOrientationProperty(position),
        point: {
          pixelSize: 10,
          color: Cesium.Color.fromCssColorString('#ff7a00'),
          outlineColor: Cesium.Color.WHITE,
          outlineWidth: 2,
        },
        path: {
          width: 2,
          material: Cesium.Color.fromCssColorString('#ff7a00').withAlpha(0.8),
          leadTime: 0,
          trailTime: 60 * 10,
          resolution: 1,
        },
      });

      viewer.trackedEntity = entity;
      viewer.scene.requestRender();

      return () => {
        window.removeEventListener('resize', onResize);
      };
    })();

    return () => {
      destroyed = true;
      try {
        viewer?.destroy?.();
      } catch {
        // noop
      }
    };
  }, []);

  return <div ref={el} className="h-[800px] w-full" />;
}