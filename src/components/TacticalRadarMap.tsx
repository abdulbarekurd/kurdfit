import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Compass,
  Crosshair,
  Download,
  Droplets,
  EyeOff,
  FileText,
  Flame,
  Footprints,
  Loader2,
  MapPin,
  Navigation,
  Pause,
  Play,
  RefreshCw,
  Route,
  Share2,
  ShieldAlert,
  Sparkles,
  Square,
  WifiOff,
  Wind,
} from 'lucide-react';
import {
  RouteWeatherSnapshot,
  TacticalActivityMode,
  TacticalMapOverlayMode,
  TacticalRoutePoint,
  TacticalRunLocation,
  TacticalRunSession,
  TacticalStoreState,
} from '../types/tactical';
import {
  computeElevationLossM,
  computePacingConsistency,
  downloadTextFile,
  estimateSweatAndSodium,
  evaluateGpsSample,
  exportFitSummaryBlob,
  exportWarriorShareCardCanvas,
  formatDurationKu,
  generateGpxXml,
  haversineDistanceMeters,
  playTacticalCue,
} from '../utils/tacticalTelemetry';
import { downloadRunPdfReport } from '../utils/tacticalPdfReport';
import { KurdFitLogoBadge } from './KurdFitLogoBadge';

const GOOGLE_MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER = { lat: 36.1911, lng: 44.0091 }; // Erbil Citadel

interface TacticalRadarMapProps {
  warriorName: string;
  state: TacticalStoreState;
  onPatchState: (updater: (prev: TacticalStoreState) => TacticalStoreState) => void;
  onSaveRunToProfile: (session: TacticalRunSession) => Promise<void>;
}

const PRESET_RUN_LOCATIONS: TacticalRunLocation[] = [
  { id: 'citadel', nameKu: 'قەڵای هەولێر', lat: 36.1911, lng: 44.0091, isPreset: true },
  { id: 'sami_park', nameKu: 'پارکی سامی عەبدولڕەحمان', lat: 36.1856, lng: 43.9922, isPreset: true },
  { id: 'shanadar_park', nameKu: 'پارکی شانەدەر', lat: 36.1892, lng: 44.0038, isPreset: true },
  { id: 'ankawa', nameKu: 'عەنکاوە', lat: 36.2248, lng: 43.9972, isPreset: true },
  { id: 'street_100m', nameKu: 'شەقامی ١٠٠ مەتری', lat: 36.1785, lng: 44.0285, isPreset: true },
  { id: 'safin', nameKu: 'چیای سەفین', lat: 36.2455, lng: 44.1422, isPreset: true },
];

const CITY_SECTORS = [
  { id: 'قەڵای هەولێر', lat: 36.1911, lng: 44.0091 },
  { id: 'پارکی سامی عەبدولڕەحمان', lat: 36.1856, lng: 43.9922 },
  { id: 'پارکی شانەدەر', lat: 36.1892, lng: 44.0038 },
  { id: 'عەنکاوە', lat: 36.2248, lng: 43.9972 },
  { id: 'شەقامی ١٠٠ مەتری', lat: 36.1785, lng: 44.0285 },
  { id: 'چیای سەفین', lat: 36.2455, lng: 44.1422 },
];

const ACTIVITY_OPTIONS: Array<{ id: TacticalActivityMode; labelKu: string }> = [
  { id: 'run', labelKu: 'ڕاکردن (GPS)' },
  { id: 'ruck', labelKu: 'کۆڵەپشت (Ruck)' },
  { id: 'cycle', labelKu: 'پایسکیل (#٩٠)' },
  { id: 'treadmill', labelKu: 'ترادمیل (#٨٨)' },
  { id: 'swim', labelKu: 'مەلەوانی (#٨٩)' },
  { id: 'monotony_400m', labelKu: 'خولگەی ٤٠٠م (#١٠٠)' },
];

type GpsMovementPhase =
  | 'idle'
  | 'prompting'
  | 'denied'
  | 'unavailable'
  | 'weak_signal'
  | 'stationary'
  | 'moving';

function createEmptyGpsSession(params: {
  activityMode: TacticalActivityMode;
  vestWeightKg: number;
  weatherCond: RouteWeatherSnapshot['conditionKu'];
  titleKu?: string;
  locationNameKu?: string;
  selectedLocation?: TacticalRunLocation | null;
}): TacticalRunSession {
  const now = Date.now();
  const modeLabels: Record<TacticalActivityMode, string> = {
    run: 'ڕاکردنی ڕاستەقینەی GPS',
    ruck: 'مەشقی کۆڵەپشتی قورس (GPS)',
    cycle: 'پایسکلسواریی GPS',
    swim: 'مەلەوانی و خۆڕاگری',
    treadmill: 'ترادمیل و لێژی',
    monotony_400m: 'خولگەی ٤٠٠ مەتری (#١٠٠)',
  };
  const tempC =
    params.weatherCond === 'گەرمای توند (+٤٥°)'
      ? 46
      : params.weatherCond === 'سەرمای ژێر سفر'
      ? -2
      : params.weatherCond === 'باران'
      ? 12
      : 22;

  return {
    id: `gps_${now}`,
    titleKu: params.titleKu || modeLabels[params.activityMode],
    activityMode: params.activityMode,
    distanceKm: 0,
    durationSec: 0,
    avgPaceMinKm: 0,
    avgHr: 0,
    maxHr: 0,
    totalAscentM: 0,
    elevationLossM: 0,
    vamMetersPerHour: 0,
    pacingConsistencyScore: 0,
    sweatLossMl: 0,
    sodiumLossMg: 0,
    breakingPointsCount: 0,
    dontStopCount: 0,
    vestWeightKg: params.vestWeightKg,
    weather: {
      tempC,
      humidityPct: 45,
      windKmh: 14,
      windRelationKu: 'ڕووبەڕووی با (Headwind)',
      conditionKu: params.weatherCond,
      isBadWeatherMultiplier: params.weatherCond !== 'ئاسایی',
    },
    points: [],
    startedAtMs: now,
    completedAtMs: now,
    isMidnightRun: new Date().getHours() < 4,
    is4AmClub: new Date().getHours() === 4,
    isGpsLive: true,
    locationNameKu: params.locationNameKu || params.selectedLocation?.nameKu,
    selectedLocation: params.selectedLocation ?? null,
  };
}

function getSegmentColor(pt: TacticalRoutePoint, mode: TacticalMapOverlayMode): string {
  if (mode === 'heatmap') {
    if (pt.heartRate >= 170) return '#EF4444';
    if (pt.heartRate >= 152) return '#F59E0B';
    return '#38BDF8';
  }
  if (pt.gradientPct >= 2.2) return '#EF4444';
  if (pt.gradientPct <= -1.8) return '#38BDF8';
  return '#A3E635';
}

type GooglePolylineLike = { setMap: (map: unknown) => void };

const TacticalGpsPolylineLayer: React.FC<{
  points: TacticalRoutePoint[];
  overlayMode: TacticalMapOverlayMode;
  pointsKey: string;
}> = ({ points, overlayMode, pointsKey }) => {
  const map = useMap();
  const mapsLib = useMapsLibrary('maps');
  const polylinesRef = useRef<GooglePolylineLike[]>([]);

  useEffect(() => {
    // Cleanup previous imperative polyline overlays
    polylinesRef.current.forEach((pl) => pl.setMap(null));
    polylinesRef.current = [];

    if (!map || !mapsLib || overlayMode === 'blind' || points.length < 2) {
      return;
    }

    const PolylineCtor = (
      mapsLib as unknown as {
        Polyline: new (opts: Record<string, unknown>) => GooglePolylineLike;
      }
    ).Polyline;
    const created: GooglePolylineLike[] = [];
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1];
      const b = points[i];
      const line = new PolylineCtor({
        path: [
          { lat: a.lat, lng: a.lon },
          { lat: b.lat, lng: b.lon },
        ],
        strokeColor: getSegmentColor(b, overlayMode),
        strokeOpacity: 0.92,
        strokeWeight: 5,
        geodesic: true,
        map,
      });
      created.push(line);
    }

    polylinesRef.current = created;

    return () => {
      created.forEach((pl) => pl.setMap(null));
      polylinesRef.current = [];
    };
  }, [map, mapsLib, overlayMode, pointsKey, points]);

  return null;
};

const MapCameraFollower: React.FC<{
  centerLat: number | null;
  centerLng: number | null;
  followGps: boolean;
  recenterSignal: number;
}> = ({ centerLat, centerLng, followGps, recenterSignal }) => {
  const map = useMap();
  const lastPanKeyRef = useRef<string>('');

  useEffect(() => {
    if (!map || centerLat === null || centerLng === null) return;
    const key = `${centerLat.toFixed(5)}_${centerLng.toFixed(5)}_${recenterSignal}`;
    if (!followGps && recenterSignal === 0) return;
    if (lastPanKeyRef.current === key) return;
    lastPanKeyRef.current = key;
    map.panTo({ lat: centerLat, lng: centerLng });
  }, [map, centerLat, centerLng, followGps, recenterSignal]);

  return null;
};

const MapsStatusWatcher: React.FC<{
  onFailedChange: (failed: boolean) => void;
}> = ({ onFailedChange }) => {
  const status = useApiLoadingStatus();

  useEffect(() => {
    const failed =
      status === APILoadingStatus.FAILED || status === APILoadingStatus.AUTH_FAILURE;
    onFailedChange(failed);
  }, [status, onFailedChange]);

  return null;
};

export const TacticalRadarMap: React.FC<TacticalRadarMapProps> = ({
  warriorName,
  state,
  onPatchState,
  onSaveRunToProfile,
}) => {
  const [overlayMode, setOverlayMode] = useState<TacticalMapOverlayMode>(
    state.blindMapMode ? 'blind' : 'elevation'
  );
  const [showHazards, setShowHazards] = useState(true);
  const [followGps, setFollowGps] = useState(true);
  const [recenterSignal, setRecenterSignal] = useState(0);
  const [routeBuilderOpen, setRouteBuilderOpen] = useState(false);

  // Activity & Weather Setup (#82) — NO simulated distance!
  const [customMode, setCustomMode] = useState<TacticalActivityMode>('run');
  const [targetGoalKm, setTargetGoalKm] = useState<number>(5);
  const [customVestKg, setCustomVestKg] = useState<number>(state.weightedVestKg || 0);
  const [customTitleKu, setCustomTitleKu] = useState<string>('');
  const [weatherCond, setWeatherCond] = useState<RouteWeatherSnapshot['conditionKu']>('ئاسایی');

  // User-Selectable Running Location (must be selectable before starting)
  const [selectedLocation, setSelectedLocation] = useState<TacticalRunLocation | null>(
    state.selectedRunLocation || state.activeRoute?.selectedLocation || null
  );
  const [customLocNameKu, setCustomLocNameKu] = useState<string>(
    state.selectedRunLocation?.nameKu || ''
  );
  const [customLocLat, setCustomLocLat] = useState<string>(
    state.selectedRunLocation ? String(state.selectedRunLocation.lat) : ''
  );
  const [customLocLng, setCustomLocLng] = useState<string>(
    state.selectedRunLocation ? String(state.selectedRunLocation.lng) : ''
  );
  const [pickOnMapMode, setPickOnMapMode] = useState<boolean>(false);

  // Real GPS Runner State
  const [isRunning, setIsRunning] = useState(false);
  const [isPausedPenalty, setIsPausedPenalty] = useState(false);
  const [pauseElapsedSec, setPauseElapsedSec] = useState(0);
  const [gpsPhase, setGpsPhase] = useState<GpsMovementPhase>('idle');
  const [gpsAccuracyM, setGpsAccuracyM] = useState<number | null>(null);
  const [currentSpeedMps, setCurrentSpeedMps] = useState<number>(0);
  const [livePosition, setLivePosition] = useState<{ lat: number; lng: number } | null>(null);
  const [selectedMarker, setSelectedMarker] = useState<{
    lat: number;
    lng: number;
    titleKu: string;
    detailKu: string;
  } | null>(null);
  const [mapsApiFailed, setMapsApiFailed] = useState(false);
  const [hoveredPt, setHoveredPt] = useState<TacticalRoutePoint | null>(null);
  const [statusNoticeKu, setStatusNoticeKu] = useState<string>('');
  const [savingRun, setSavingRun] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const watchIdRef = useRef<number | null>(null);
  const lastAcceptedSampleRef = useRef<{
    lat: number;
    lon: number;
    timestampMs: number;
    elevationM: number | null;
  } | null>(null);
  const sessionRef = useRef<TacticalRunSession | null>(state.activeRoute);
  const isPausedRef = useRef<boolean>(false);

  useEffect(() => {
    isPausedRef.current = isPausedPenalty;
  }, [isPausedPenalty]);

  const applyRunLocation = useCallback(
    (loc: TacticalRunLocation | null, noticeText?: string) => {
      setSelectedLocation(loc);
      setCustomLocNameKu(loc?.nameKu || '');
      setCustomLocLat(loc ? loc.lat.toFixed(5) : '');
      setCustomLocLng(loc ? loc.lng.toFixed(5) : '');
      setPickOnMapMode(false);
      onPatchState((prev) => ({
        ...prev,
        selectedRunLocation: loc,
        activeRoute:
          prev.activeRoute && prev.activeRoute.points.length === 0
            ? {
                ...prev.activeRoute,
                locationNameKu: loc?.nameKu,
                selectedLocation: loc,
              }
            : prev.activeRoute,
      }));
      if (loc) {
        setRecenterSignal((n) => n + 1);
      }
      if (noticeText) {
        setStatusNoticeKu(noticeText);
      }
    },
    [onPatchState]
  );

  const handleSaveCustomLocation = () => {
    const cleanName = customLocNameKu.trim();
    if (!cleanName) {
      setStatusNoticeKu('تکایە ناوی شوێنی ڕاکردن بنووسە یان یەکێک لە شوێنە ئامادەکان هەڵبژێرە.');
      return;
    }
    const parsedLat = Number(customLocLat);
    const parsedLng = Number(customLocLng);
    const hasValidCoords =
      customLocLat.trim() !== '' &&
      customLocLng.trim() !== '' &&
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180;

    const lat = hasValidCoords
      ? parsedLat
      : selectedLocation?.lat ?? livePosition?.lat ?? DEFAULT_CENTER.lat;
    const lng = hasValidCoords
      ? parsedLng
      : selectedLocation?.lng ?? livePosition?.lng ?? DEFAULT_CENTER.lng;

    applyRunLocation(
      {
        id: `custom_${Date.now()}`,
        nameKu: cleanName,
        lat: Number(lat.toFixed(6)),
        lng: Number(lng.toFixed(6)),
        isPreset: false,
      },
      `شوێنی ڕاکردن دیاری کرا: ${cleanName}`
    );
  };

  const session = useMemo<TacticalRunSession>(() => {
    if (state.activeRoute) {
      return state.activeRoute.locationNameKu || !selectedLocation
        ? state.activeRoute
        : {
            ...state.activeRoute,
            locationNameKu: selectedLocation.nameKu,
            selectedLocation,
          };
    }
    return createEmptyGpsSession({
      activityMode: customMode,
      vestWeightKg: customVestKg,
      weatherCond,
      titleKu: customTitleKu || undefined,
      locationNameKu: selectedLocation?.nameKu,
      selectedLocation,
    });
  }, [state.activeRoute, customMode, customVestKg, weatherCond, customTitleKu, selectedLocation]);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  useEffect(() => {
    if (state.blindMapMode && overlayMode !== 'blind') {
      setOverlayMode('blind');
    }
  }, [state.blindMapMode, overlayMode]);

  const clearGpsWatcher = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearGpsWatcher();
    };
  }, [clearGpsWatcher]);

  // Active Elapsed Duration Clock (updates time ONLY — NEVER fakes distance!)
  useEffect(() => {
    if (!isRunning || isPausedPenalty) return;
    const id = window.setInterval(() => {
      onPatchState((prev) => {
        const curr = prev.activeRoute;
        if (!curr) return prev;
        const nextDur = curr.durationSec + 1;
        const { sweatLossMl, sodiumLossMg } = estimateSweatAndSodium({
          durationSec: nextDur,
          tempC: curr.weather.tempC,
          humidityPct: curr.weather.humidityPct,
          vestWeightKg: curr.vestWeightKg,
        });
        const nextAvgPace =
          curr.distanceKm >= 0.03
            ? Number((nextDur / 60 / curr.distanceKm).toFixed(2))
            : 0;
        const nextVam =
          nextDur > 0 && curr.totalAscentM > 0
            ? Math.round((curr.totalAscentM / nextDur) * 3600)
            : curr.vamMetersPerHour;
        return {
          ...prev,
          activeRoute: {
            ...curr,
            durationSec: nextDur,
            avgPaceMinKm: nextAvgPace,
            vamMetersPerHour: nextVam,
            sweatLossMl,
            sodiumLossMg,
            completedAtMs: Date.now(),
          },
        };
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunning, isPausedPenalty, onPatchState]);

  // Stop-Penalty Timer (#12): adds +2 km target penalty every 12s paused mid-run
  useEffect(() => {
    if (!isPausedPenalty || !isRunning) return;
    const id = window.setInterval(() => {
      setPauseElapsedSec((prev) => {
        const next = prev + 1;
        if (next > 0 && next % 12 === 0) {
          playTacticalCue('shallow_squat');
          onPatchState((s) => ({
            ...s,
            stopPenaltyAddedKm: Number((s.stopPenaltyAddedKm + 2).toFixed(1)),
          }));
          setStatusNoticeKu('سزای وەستان (+٢ کم) زیاد کرا بۆ سەر ئامانجی ئەمڕۆ!');
        }
        return next;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPausedPenalty, isRunning, onPatchState]);

  const handleGpsPositionFix = useCallback(
    (pos: GeolocationPosition) => {
      const lat = pos.coords.latitude;
      const lon = pos.coords.longitude;
      const accuracyM = Number.isFinite(pos.coords.accuracy) ? Math.round(pos.coords.accuracy) : 999;
      const altitudeM =
        typeof pos.coords.altitude === 'number' && Number.isFinite(pos.coords.altitude)
          ? Math.round(pos.coords.altitude)
          : null;
      const timestampMs = pos.timestamp || Date.now();

      setGpsAccuracyM(accuracyM);

      // Update visible live position dot if accuracy is reasonable (< 60m)
      if (accuracyM <= 60) {
        setLivePosition({ lat, lng: lon });
      }

      if (isPausedRef.current) {
        setGpsPhase('stationary');
        setCurrentSpeedMps(0);
        return;
      }

      const prevSample = lastAcceptedSampleRef.current;
      const currentMode = sessionRef.current?.activityMode || customMode;

      const verdict = evaluateGpsSample({
        lat,
        lon,
        accuracyM,
        reportedSpeedMps: pos.coords.speed,
        timestampMs,
        prevLat: prevSample ? prevSample.lat : null,
        prevLon: prevSample ? prevSample.lon : null,
        prevTimestampMs: prevSample ? prevSample.timestampMs : null,
        activityMode: currentMode,
      });

      if (!verdict.accepted) {
        if (verdict.reason === 'weak_signal') {
          setGpsPhase('weak_signal');
          setCurrentSpeedMps(0);
        } else {
          setGpsPhase('stationary');
          setCurrentSpeedMps(0);
        }
        return;
      }

      // Valid GPS lock or genuine physical movement!
      const elevM =
        altitudeM !== null
          ? altitudeM
          : prevSample?.elevationM !== null && prevSample?.elevationM !== undefined
          ? prevSample.elevationM
          : 0;

      const deltaElev =
        prevSample && prevSample.elevationM !== null && altitudeM !== null
          ? elevM - prevSample.elevationM
          : 0;

      lastAcceptedSampleRef.current = {
        lat,
        lon,
        timestampMs,
        elevationM: altitudeM !== null ? elevM : prevSample?.elevationM ?? null,
      };

      if (verdict.reason === 'initial_lock') {
        setGpsPhase('stationary');
        setCurrentSpeedMps(0);
      } else {
        setGpsPhase('moving');
        setCurrentSpeedMps(verdict.speedMps);
      }

      onPatchState((prev) => {
        const chosenLoc = selectedLocation ?? prev.selectedRunLocation ?? null;
        const baseSession =
          prev.activeRoute ||
          createEmptyGpsSession({
            activityMode: customMode,
            vestWeightKg: customVestKg,
            weatherCond,
            titleKu: customTitleKu || undefined,
            locationNameKu: chosenLoc?.nameKu,
            selectedLocation: chosenLoc,
          });

        const addedKm = verdict.reason === 'moving' ? verdict.deltaMeters / 1000 : 0;
        const nextDistKm = Number((baseSession.distanceKm + addedKm).toFixed(3));
        const gradPct =
          verdict.deltaMeters > 3 && deltaElev !== 0
            ? Number(((deltaElev / verdict.deltaMeters) * 100).toFixed(1))
            : 0;
        const paceMinKm =
          verdict.speedMps >= 0.45
            ? Number(Math.min(25, Math.max(1.5, 1000 / (verdict.speedMps * 60))).toFixed(2))
            : 0;

        // Zero synthesized heart rate / cadence / biomechanics without external sensors
        const nextIdx = baseSession.points.length;
        const newPoint: TacticalRoutePoint = {
          idx: nextIdx,
          xPct: 50,
          yPct: 50,
          lat: Number(lat.toFixed(6)),
          lon: Number(lon.toFixed(6)),
          elevationM: elevM,
          gradientPct: gradPct,
          heartRate: 0,
          paceMinKm,
          cadenceSpm: 0,
          strideCm: 0,
          groundContactMs: 0,
          lrBalancePct: 0,
          timestampSec: baseSession.durationSec,
          accuracyM,
        };

        const nextPoints = [...baseSession.points, newPoint];
        const nextAscent = baseSession.totalAscentM + (deltaElev > 0 ? deltaElev : 0);
        const nextDescent = computeElevationLossM(nextPoints);
        const movingPts = nextPoints.filter((p) => p.paceMinKm > 0);
        const hrPts = nextPoints.filter((p) => p.heartRate > 0);
        const avgHr =
          hrPts.length > 0
            ? Math.round(hrPts.reduce((s, p) => s + p.heartRate, 0) / hrPts.length)
            : 0;
        const maxHr = hrPts.length > 0 ? Math.max(...hrPts.map((p) => p.heartRate)) : 0;
        const avgPaceMinKm =
          nextDistKm >= 0.03 && baseSession.durationSec > 0
            ? Number((baseSession.durationSec / 60 / nextDistKm).toFixed(2))
            : movingPts.length > 0
            ? Number(
                (
                  movingPts.reduce((s, p) => s + p.paceMinKm, 0) / movingPts.length
                ).toFixed(2)
              )
            : 0;

        // Real proximity check against city sectors (<= 450 meters)
        const newlyConquered = CITY_SECTORS.filter(
          (sec) =>
            !prev.conqueredZones.includes(sec.id) &&
            haversineDistanceMeters(lat, lon, sec.lat, sec.lng) <= 450
        ).map((s) => s.id);

        return {
          ...prev,
          conqueredZones:
            newlyConquered.length > 0
              ? [...prev.conqueredZones, ...newlyConquered]
              : prev.conqueredZones,
          activeRoute: {
            ...baseSession,
            locationNameKu: baseSession.locationNameKu || chosenLoc?.nameKu,
            selectedLocation: baseSession.selectedLocation || chosenLoc,
            distanceKm: nextDistKm,
            totalAscentM: Math.round(nextAscent),
            elevationLossM: nextDescent,
            avgHr,
            maxHr,
            avgPaceMinKm,
            pacingConsistencyScore: computePacingConsistency(
              movingPts.length >= 2 ? movingPts : nextPoints
            ),
            points: nextPoints,
            completedAtMs: Date.now(),
            isGpsLive: true,
          },
        };
      });
    },
    [customMode, customTitleKu, customVestKg, onPatchState, selectedLocation, weatherCond]
  );

  const startLiveGpsTracking = useCallback(
    (resetSession: boolean) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsPhase('unavailable');
        setIsRunning(false);
        setStatusNoticeKu('ئەم ئامێرە یان وێبگەڕە پشتگیریی وەرگرتنی GPS ناکات.');
        return;
      }

      clearGpsWatcher();
      setPickOnMapMode(false);

      if (resetSession) {
        lastAcceptedSampleRef.current = null;
        const fresh = createEmptyGpsSession({
          activityMode: customMode,
          vestWeightKg: customVestKg,
          weatherCond,
          titleKu: customTitleKu || undefined,
          locationNameKu: selectedLocation?.nameKu,
          selectedLocation,
        });
        onPatchState((prev) => ({
          ...prev,
          activeRoute: fresh,
        }));
      }

      setGpsPhase('prompting');
      setIsPausedPenalty(false);
      setPauseElapsedSec(0);
      setStatusNoticeKu('');

      const id = navigator.geolocation.watchPosition(
        (pos) => {
          setIsRunning(true);
          handleGpsPositionFix(pos);
        },
        (err) => {
          clearGpsWatcher();
          setIsRunning(false);
          if (err.code === err.PERMISSION_DENIED) {
            setGpsPhase('denied');
          } else if (err.code === err.TIMEOUT) {
            setGpsPhase('weak_signal');
          } else {
            setGpsPhase('unavailable');
          }
        },
        {
          enableHighAccuracy: true,
          maximumAge: 0,
          timeout: 15000,
        }
      );

      watchIdRef.current = id;
    },
    [
      clearGpsWatcher,
      customMode,
      customTitleKu,
      customVestKg,
      handleGpsPositionFix,
      onPatchState,
      selectedLocation,
      weatherCond,
    ]
  );

  const handleStopTracking = () => {
    clearGpsWatcher();
    setIsRunning(false);
    setIsPausedPenalty(false);
    setCurrentSpeedMps(0);
    setGpsPhase('idle');
    setStatusNoticeKu('چاودێریی GPS وەستێنرا — دەتوانیت ڕاکردنەکە تۆمار بکەیت یان وەک PDF دایبگریت.');
  };

  const handleDontStopPress = () => {
    playTacticalCue('dont_stop');
    const targetIdx = session.points.length - 1;
    if (targetIdx >= 0) {
      const updatedPoints = session.points.map((pt, i) =>
        i === targetIdx ? { ...pt, isDontStopMarker: true } : pt
      );
      const updatedSession: TacticalRunSession = {
        ...session,
        points: updatedPoints,
        dontStopCount: updatedPoints.filter((p) => p.isDontStopMarker).length,
      };
      onPatchState((prev) => ({
        ...prev,
        activeRoute: updatedSession,
        willpowerScore: Math.min(100, prev.willpowerScore + 2),
      }));
    } else {
      onPatchState((prev) => ({
        ...prev,
        activeRoute: { ...session, dontStopCount: session.dontStopCount + 1 },
        willpowerScore: Math.min(100, prev.willpowerScore + 2),
      }));
    }
    setStatusNoticeKu('نیشانەی سووری «ناوەستم!» لەسەر شوێنی GPS تۆمار کرا (+٢ خاڵی ئیرادە).');
  };

  const handleMarkBreakingPoint = () => {
    const targetIdx = session.points.length - 1;
    if (targetIdx >= 0) {
      const updatedPoints = session.points.map((pt, i) =>
        i === targetIdx ? { ...pt, isBreakingPoint: true } : pt
      );
      const updatedSession: TacticalRunSession = {
        ...session,
        points: updatedPoints,
        breakingPointsCount: updatedPoints.filter((p) => p.isBreakingPoint).length,
      };
      onPatchState((prev) => ({ ...prev, activeRoute: updatedSession }));
    } else {
      onPatchState((prev) => ({
        ...prev,
        activeRoute: {
          ...session,
          breakingPointsCount: session.breakingPointsCount + 1,
        },
      }));
    }
    setStatusNoticeKu('خاڵی بردنەوەی دەروونی لەسەر نەخشە دیاری کرا.');
  };

  const handleApplyActivityConfig = () => {
    lastAcceptedSampleRef.current = null;
    clearGpsWatcher();
    setIsRunning(false);
    setGpsPhase('idle');
    const configured = createEmptyGpsSession({
      activityMode: customMode,
      vestWeightKg: customVestKg,
      weatherCond,
      titleKu: customTitleKu || undefined,
      locationNameKu: selectedLocation?.nameKu,
      selectedLocation,
    });
    onPatchState((prev) => ({
      ...prev,
      weightedVestKg: customVestKg,
      activeRoute: configured,
    }));
    setRouteBuilderOpen(false);
    setStatusNoticeKu(
      `ئامادەکاری نوێ دانرا (${targetGoalKm} کم ئامانج). دووریی تۆمارکراو لە ٠.٠٠ کم دەست پێ دەکات تا GPS جوڵە تۆمار بکات.`
    );
  };

  const handleFinishAndSaveRun = async () => {
    clearGpsWatcher();
    setIsRunning(false);
    setIsPausedPenalty(false);
    setGpsPhase('idle');

    if (session.distanceKm < 0.02 && session.points.length < 2) {
      setStatusNoticeKu(
        'ناتوانرێت ڕاکردنی بەتاڵ تۆمار بکرێت — پێویستە جوڵەی ڕاستەقینەی GPS تۆمار کرابێت.'
      );
      return;
    }

    setSavingRun(true);
    try {
      const completedSession: TacticalRunSession = {
        ...session,
        completedAtMs: Date.now(),
      };
      onPatchState((prev) => ({
        ...prev,
        activeRoute: completedSession,
        runArchive: [completedSession, ...prev.runArchive].slice(0, 30),
        willpowerScore: Math.min(
          100,
          prev.willpowerScore + (completedSession.weather.isBadWeatherMultiplier ? 5 : 3)
        ),
      }));
      await onSaveRunToProfile(completedSession);
      setStatusNoticeKu('ڕاکردنە ڕاستەقینەکەی GPS و تەواوی تەلیمێترییەکە بە سەرکەوتوویی تۆمار کرا.');
    } finally {
      setSavingRun(false);
    }
  };

  const hasRecordedActivity =
    session.points.length > 0 || session.durationSec > 0 || session.distanceKm > 0;

  const handleDirectPdfDownload = async () => {
    if (!hasRecordedActivity) {
      setStatusNoticeKu(
        'هیچ جوڵەیەکی ڕاستەقینەی GPS تۆمار نەکراوە — سەرەتا ڕاکردن دەست پێ بکە پاشان PDF دابگرە.'
      );
      return;
    }
    setDownloadingPdf(true);
    setStatusNoticeKu('');
    try {
      const filename = await downloadRunPdfReport(session, warriorName);
      setStatusNoticeKu(`ڕاپۆڕتی PDF بە سەرکەوتوویی داگیرا (${filename})`);
    } catch {
      setStatusNoticeKu('کێشە لە دروستکردنی فایلی PDF ڕوویدا — تکایە دووبارە هەوڵ بدە.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  // Elevation SVG Polyline Calculation (#1)
  const elevSvg = useMemo(() => {
    const pts = session.points;
    if (pts.length < 2) return null;
    const minE = Math.min(...pts.map((p) => p.elevationM));
    const maxE = Math.max(...pts.map((p) => p.elevationM));
    const span = Math.max(10, maxE - minE);
    const coords = pts.map((p, i) => ({
      x: 16 + (i / (pts.length - 1)) * 568,
      y: 92 - ((p.elevationM - minE) / span) * 72,
      pt: p,
    }));
    return { coords, minE, maxE };
  }, [session.points]);

  const activePoint = hoveredPt || session.points[session.points.length - 1] || null;
  const pointsKey = `${session.id}_${session.points.length}_${overlayMode}`;
  const currentLat =
    livePosition?.lat ?? activePoint?.lat ?? selectedLocation?.lat ?? DEFAULT_CENTER.lat;
  const currentLng =
    livePosition?.lng ?? activePoint?.lon ?? selectedLocation?.lng ?? DEFAULT_CENTER.lng;
  const speedKmh = (currentSpeedMps * 3.6).toFixed(1);

  const movementBadge = useMemo(() => {
    if (gpsPhase === 'moving') {
      return {
        labelKu: 'لە جوڵەدایە — GPS چالاکە',
        cls: 'bg-lime-400/15 border-lime-400/50 text-lime-300',
        dotCls: 'bg-lime-400 animate-ping',
      };
    }
    if (gpsPhase === 'weak_signal') {
      return {
        labelKu: `سیگناڵی GPS لاوازە (±${gpsAccuracyM ?? '--'}م)`,
        cls: 'bg-amber-500/15 border-amber-400/50 text-amber-300',
        dotCls: 'bg-amber-400',
      };
    }
    if (gpsPhase === 'denied' || gpsPhase === 'unavailable') {
      return {
        labelKu: 'GPS ناچالاکە — مۆڵەت پێویستە',
        cls: 'bg-red-500/15 border-red-400/50 text-red-300',
        dotCls: 'bg-red-400',
      };
    }
    if (gpsPhase === 'prompting') {
      return {
        labelKu: 'چاوەڕێی مۆڵەتی GPS...',
        cls: 'bg-cyan-500/15 border-cyan-400/50 text-cyan-300',
        dotCls: 'bg-cyan-400 animate-pulse',
      };
    }
    return {
      labelKu: 'وەستاوە — چاوەڕێی جوڵەی ڕاستەقینەی GPS دەکات',
      cls: 'bg-slate-900 border-white/15 text-slate-300',
      dotCls: 'bg-slate-400',
    };
  }, [gpsPhase, gpsAccuracyM]);

  return (
    <div className="space-y-4">
      {/* Top Control Strip */}
      <div className="tactical-panel rounded-2xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="text-xs font-bold text-red-400 flex items-center gap-2">
              <KurdFitLogoBadge size="xs" />
              <Navigation className="w-3.5 h-3.5" />
              <span>نەخشەی گۆگڵ ماپس و ڕاکردنی ڕاستەقینەی GPS</span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">{session.titleKu}</h2>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span
                className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${movementBadge.cls}`}
              >
                <span className={`w-2 h-2 rounded-full ${movementBadge.dotCls}`} />
                {movementBadge.labelKu}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-[11px] font-bold text-cyan-200 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-cyan-400" />
                شوێن: {selectedLocation?.nameKu || session.locationNameKu || 'دیارینەکراو'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] font-mono-num text-slate-300">
                وردیی GPS: {gpsAccuracyM !== null ? `±${gpsAccuracyM} م` : 'چاوەڕوانی'}
              </span>
              <span className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] font-mono-num text-cyan-300">
                خێرایی: {speedKmh} کم/ک
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Map Mode Switch */}
            <div className="flex flex-wrap p-1 rounded-xl bg-black/50 border border-white/10 gap-1">
              {(
                [
                  { id: 'elevation', labelKu: 'هەوراز و لێژی' },
                  { id: 'heatmap', labelKu: 'گەرمی هەوڵ' },
                  { id: 'blind', labelKu: 'نەخشەی کوێر' },
                  { id: 'conquest', labelKu: 'داگیرکردنی شار' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    setOverlayMode(m.id);
                    onPatchState((prev) => ({ ...prev, blindMapMode: m.id === 'blind' }));
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors ${
                    overlayMode === m.id
                      ? m.id === 'blind'
                        ? 'bg-red-500 text-white'
                        : 'bg-lime-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.labelKu}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setRouteBuilderOpen((v) => !v)}
              className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 text-xs font-bold text-cyan-300 flex items-center gap-1.5"
            >
              <Route className="w-3.5 h-3.5" /> ڕێکخستنی چالاکی (#٨٢)
            </button>

            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDirectPdfDownload}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 hover:brightness-105 disabled:opacity-60"
            >
              {downloadingPdf ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileText className="w-3.5 h-3.5" />
              )}
              داونڵۆدکردنی ڕاپۆرت (PDF)
            </button>
          </div>
        </div>

        {/* User-Selectable Running Location Selector (Before Starting) */}
        {!isRunning && (
          <div className="pt-3 border-t border-white/10 space-y-2.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-extrabold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-cyan-400" />
                <span>هەڵبژاردنی شوێنی ڕاکردن پێش دەستپێکردن</span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPickOnMapMode((v) => !v)}
                  className={`px-3 py-1.5 rounded-xl border font-bold flex items-center gap-1.5 transition-colors ${
                    pickOnMapMode
                      ? 'bg-cyan-400 text-slate-950 border-cyan-300'
                      : 'bg-slate-900 border-white/15 text-cyan-300 hover:border-cyan-400/50'
                  }`}
                >
                  <Crosshair className="w-3.5 h-3.5" />
                  {pickOnMapMode ? 'کلیک لەسەر نەخشە بکە...' : 'دیاریکردن لەسەر نەخشە'}
                </button>
                {selectedLocation && (
                  <button
                    type="button"
                    onClick={() => applyRunLocation(null, 'شوێنی ڕاکردن سڕدرایەوە.')}
                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-slate-400 hover:text-white"
                  >
                    لابردنی شوێن
                  </button>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {PRESET_RUN_LOCATIONS.map((loc) => {
                const active = selectedLocation?.id === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() =>
                      applyRunLocation(loc, `شوێنی ڕاکردن هەڵبژێردرا: ${loc.nameKu}`)
                    }
                    className={`px-3 py-1.5 rounded-xl border font-bold transition-colors ${
                      active
                        ? 'bg-lime-400 text-slate-950 border-lime-300'
                        : 'bg-black/45 border-white/10 text-slate-200 hover:border-lime-400/40'
                    }`}
                  >
                    {loc.nameKu}
                  </button>
                );
              })}
            </div>

            <div className="grid sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={customLocNameKu}
                onChange={(e) => setCustomLocNameKu(e.target.value)}
                placeholder="ناوی شوێنی تایبەت (بۆ نموونە: شەقامی ٦٠ مەتری)..."
                className="sm:col-span-5 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
              <input
                type="text"
                inputMode="decimal"
                value={customLocLat}
                onChange={(e) => setCustomLocLat(e.target.value)}
                placeholder="Lat (ئارەزوومەندانە: 36.1911)"
                className="sm:col-span-2 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
              />
              <input
                type="text"
                inputMode="decimal"
                value={customLocLng}
                onChange={(e) => setCustomLocLng(e.target.value)}
                placeholder="Lng (ئارەزوومەندانە: 44.0091)"
                className="sm:col-span-2 rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
              />
              <button
                type="button"
                onClick={handleSaveCustomLocation}
                className="sm:col-span-3 rounded-xl bg-cyan-400 text-slate-950 font-extrabold px-3 py-2 hover:brightness-105"
              >
                دانانی شوێنی تایبەت
              </button>
            </div>

            {pickOnMapMode && (
              <div className="rounded-xl bg-cyan-500/15 border border-cyan-400/45 px-3 py-2 text-cyan-200 font-bold">
                دۆخی هەڵبژاردن چالاکە: لەسەر نەخشەی گۆگڵ ماپس کلیک لەو شوێنە بکە کە دەتەوێت تێیدا ڕابکەیت.
              </div>
            )}
          </div>
        )}
      </div>

      {/* Explicit Kurdish GPS Permission / Weak Signal / Denied Prompts */}
      {gpsPhase === 'prompting' && (
        <div className="rounded-2xl bg-cyan-500/10 border border-cyan-400/40 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <Loader2 className="w-5 h-5 text-cyan-400 animate-spin shrink-0" />
            <div>
              <div className="font-extrabold text-white">داوای مۆڵەتی GPS دەکرێت</div>
              <p className="text-slate-300 mt-0.5">
                تکایە لە پەنجەرەکەدا «Allow / ڕێپێدان» هەڵبژێرە. دووریی ڕاکردن تەنها لە ڕێگەی جوڵەی ڕاستەقینەی GPSەوە تۆمار دەکرێت.
              </p>
            </div>
          </div>
        </div>
      )}

      {(gpsPhase === 'denied' || gpsPhase === 'unavailable') && (
        <div className="rounded-2xl bg-red-500/10 border border-red-400/45 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="font-extrabold text-red-200">
                {gpsPhase === 'denied'
                  ? 'مۆڵەتی شوێن (GPS) ڕەتکرایەوە یان بلۆک کراوە'
                  : 'ئامێرەکە پشتگیریی GPS ناکات یان شوێن (Location) کوژاوەتەوە'}
              </div>
              <p className="text-slate-300">
                کوردفیت هیچ جوڵەیەکی ساختە تۆمار ناکات. تکایە لە ڕێکخستنەکانی مۆبایل یان وێبگەڕەکەت مۆڵەتی Location/GPS چالاک بکە، پاشان دووبارە بپشکنە.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => startLiveGpsTracking(false)}
            className="px-3.5 py-2 rounded-xl bg-red-500 text-white font-extrabold text-xs flex items-center gap-1.5 hover:bg-red-400 shrink-0"
          >
            <RefreshCw className="w-3.5 h-3.5" /> دووبارە پشکنینی GPS
          </button>
        </div>
      )}

      {gpsPhase === 'weak_signal' && (
        <div className="rounded-2xl bg-amber-500/10 border border-amber-400/40 px-4 py-3 flex items-center justify-between gap-3 text-xs text-amber-200">
          <span>
            سیگناڵی GPS لاوازە ({gpsAccuracyM !== null ? `وردی ±${gpsAccuracyM} مەتر` : 'کات تێپەڕی'}) — بۆ ڕێگریکردن لە هەڵەی دووری، جوڵە تۆمار ناکرێت تا سیگناڵ لەژێر ٣٥ مەتر ورد بێتەوە.
          </span>
        </div>
      )}

      {/* Activity & Environment Setup Drawer (#82) */}
      {routeBuilderOpen && (
        <div className="tactical-surface rounded-2xl p-4 space-y-4 border border-cyan-400/30">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-cyan-400" /> ڕێکخستنی ئامانج و کەشوهەوای ڕاکردن (#٨٢)
            </h3>
            <button
              type="button"
              onClick={() => setRouteBuilderOpen(false)}
              className="text-xs text-slate-400 hover:text-white"
            >
              داخستن
            </button>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
            <label className="space-y-1">
              <span className="text-slate-400 block">جۆری چالاکی</span>
              <select
                value={customMode}
                onChange={(e) => setCustomMode(e.target.value as TacticalActivityMode)}
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              >
                {ACTIVITY_OPTIONS.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.labelKu}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">ئامانجی دووری (کم)</span>
              <input
                type="number"
                min={1}
                max={100}
                step={0.5}
                value={targetGoalKm}
                onChange={(e) => setTargetGoalKm(Number(e.target.value) || 5)}
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">کێشی کۆڵەپشت (کگم)</span>
              <input
                type="number"
                min={0}
                max={40}
                value={customVestKg}
                onChange={(e) => setCustomVestKg(Number(e.target.value) || 0)}
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono-num"
              />
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">کەشوهەوا (٢x پاداشت #١٤)</span>
              <select
                value={weatherCond}
                onChange={(e) =>
                  setWeatherCond(e.target.value as RouteWeatherSnapshot['conditionKu'])
                }
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              >
                <option value="ئاسایی">ئاسایی</option>
                <option value="باران">باران (٢x)</option>
                <option value="بەفر">بەفر (٢x)</option>
                <option value="گەرمای توند (+٤٥°)">گەرمای توند +٤٥° (٢x)</option>
                <option value="سەرمای ژێر سفر">سەرمای ژێر سفر (٢x)</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-slate-400 block">ناونیشانی مەشق</span>
              <input
                type="text"
                value={customTitleKu}
                onChange={(e) => setCustomTitleKu(e.target.value)}
                placeholder="بۆ نموونە: ڕاکردنی بەرەبەیانی هەولێر"
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
              />
            </label>
          </div>
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleApplyActivityConfig}
              className="px-4 py-2 rounded-xl bg-cyan-400 text-slate-950 font-extrabold text-xs hover:brightness-105"
            >
              ئامادەکردنی مەشقی نوێ (٠.٠٠ کم)
            </button>
          </div>
        </div>
      )}

      {/* Main Google Maps Radar + Live Telemetry Sidebar */}
      <div className="grid lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-8 tactical-panel rounded-2xl p-3 space-y-3">
          {/* Explicitly sized container (CF2) */}
          <div className="relative w-full h-[340px] sm:h-[380px] rounded-xl overflow-hidden border border-white/10 bg-[#05070B]">
            {GOOGLE_MAPS_API_KEY && !mapsApiFailed ? (
              <APIProvider
                apiKey={GOOGLE_MAPS_API_KEY}
                libraries={['marker', 'maps']}
                language="ckb"
                region="IQ"
              >
                <MapsStatusWatcher onFailedChange={setMapsApiFailed} />
                <GoogleMap
                  mapId="DEMO_MAP_ID"
                  colorScheme="DARK"
                  defaultCenter={
                    selectedLocation
                      ? { lat: selectedLocation.lat, lng: selectedLocation.lng }
                      : DEFAULT_CENTER
                  }
                  defaultZoom={15}
                  gestureHandling="greedy"
                  streetViewControl={false}
                  mapTypeControl={false}
                  fullscreenControl={false}
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  onClick={(ev) => {
                    if (!pickOnMapMode || isRunning) return;
                    const ll = ev.detail?.latLng;
                    if (!ll) return;
                    const chosenName =
                      customLocNameKu.trim() ||
                      `شوێنی دیاریکراو (${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)})`;
                    applyRunLocation(
                      {
                        id: `map_pick_${Date.now()}`,
                        nameKu: chosenName,
                        lat: Number(ll.lat.toFixed(6)),
                        lng: Number(ll.lng.toFixed(6)),
                        isPreset: false,
                      },
                      `شوێن لەسەر نەخشە دیاری کرا: ${chosenName}`
                    );
                  }}
                  className="w-full h-full"
                >
                  <MapCameraFollower
                    centerLat={
                      livePosition?.lat ?? activePoint?.lat ?? selectedLocation?.lat ?? null
                    }
                    centerLng={
                      livePosition?.lng ?? activePoint?.lon ?? selectedLocation?.lng ?? null
                    }
                    followGps={followGps}
                    recenterSignal={recenterSignal}
                  />

                  <TacticalGpsPolylineLayer
                    points={session.points}
                    overlayMode={overlayMode}
                    pointsKey={pointsKey}
                  />

                  {/* User-Selected Running Location Pin */}
                  {overlayMode !== 'blind' && selectedLocation && (
                    <AdvancedMarker
                      position={{ lat: selectedLocation.lat, lng: selectedLocation.lng }}
                      title={`شوێنی هەڵبژێردراو: ${selectedLocation.nameKu}`}
                      onClick={() =>
                        setSelectedMarker({
                          lat: selectedLocation.lat,
                          lng: selectedLocation.lng,
                          titleKu: `شوێنی ڕاکردن: ${selectedLocation.nameKu}`,
                          detailKu: `${selectedLocation.lat.toFixed(5)}, ${selectedLocation.lng.toFixed(5)}`,
                        })
                      }
                    >
                      <Pin background="#38bdf8" borderColor="#0284c7" glyphColor="#05070b" />
                    </AdvancedMarker>
                  )}

                  {/* Start Pin */}
                  {overlayMode !== 'blind' && session.points.length > 0 && (
                    <AdvancedMarker
                      position={{ lat: session.points[0].lat, lng: session.points[0].lon }}
                      title="خاڵی دەستپێک"
                      onClick={() =>
                        setSelectedMarker({
                          lat: session.points[0].lat,
                          lng: session.points[0].lon,
                          titleKu: 'خاڵی دەستپێکی GPS',
                          detailKu: `بەرزی: ${session.points[0].elevationM} م`,
                        })
                      }
                    >
                      <Pin background="#a3e635" borderColor="#365314" glyphColor="#05070b" />
                    </AdvancedMarker>
                  )}

                  {/* Breaking Points & "I Don't Stop" Markers */}
                  {overlayMode !== 'blind' &&
                    session.points.map((pt) => {
                      if (!pt.isBreakingPoint && !pt.isDontStopMarker) return null;
                      return (
                        <AdvancedMarker
                          key={`evt_${pt.idx}`}
                          position={{ lat: pt.lat, lng: pt.lon }}
                          onClick={() =>
                            setSelectedMarker({
                              lat: pt.lat,
                              lng: pt.lon,
                              titleKu: pt.isDontStopMarker
                                ? 'ناوەستم! (#١٠٧)'
                                : 'خاڵی بردنەوەی دەروونی (#٣)',
                              detailKu:
                                pt.heartRate > 0
                                  ? `بەرزی ${pt.elevationM}م · دڵ ${pt.heartRate} BPM`
                                  : `بەرزی ${pt.elevationM}م · خاڵی #${pt.idx + 1}`,
                            })
                          }
                        >
                          <div
                            className={`w-4 h-4 rounded-full border-2 border-white shadow-lg ${
                              pt.isDontStopMarker ? 'bg-red-500' : 'bg-amber-400 rotate-45 rounded-sm'
                            }`}
                          />
                        </AdvancedMarker>
                      );
                    })}

                  {/* City Conquest Sector Pins */}
                  {overlayMode === 'conquest' &&
                    CITY_SECTORS.map((sec) => {
                      const conquered = state.conqueredZones.includes(sec.id);
                      return (
                        <AdvancedMarker
                          key={sec.id}
                          position={{ lat: sec.lat, lng: sec.lng }}
                          onClick={() =>
                            setSelectedMarker({
                              lat: sec.lat,
                              lng: sec.lng,
                              titleKu: sec.id,
                              detailKu: conquered
                                ? 'ئەم کەرتە بە GPS داگیر کراوە ✓'
                                : 'بۆ داگیرکردن، پێویستە بە ڕاستی نزیکی بیتەوە (< ٤٥٠ م)',
                            })
                          }
                        >
                          <Pin
                            background={conquered ? '#a3e635' : '#1e293b'}
                            borderColor={conquered ? '#bef264' : '#64748b'}
                            glyphColor={conquered ? '#05070b' : '#cbd5e1'}
                          />
                        </AdvancedMarker>
                      );
                    })}

                  {/* Live User GPS Marker */}
                  {livePosition && (
                    <AdvancedMarker
                      position={livePosition}
                      title="شوێنی ئێستات (GPS)"
                    >
                      <div className="relative flex items-center justify-center">
                        {gpsPhase === 'moving' && (
                          <span className="absolute w-8 h-8 rounded-full bg-red-500/35 animate-ping" />
                        )}
                        <span className="relative w-4 h-4 rounded-full bg-red-500 border-2 border-white shadow-[0_0_12px_rgba(239,68,68,0.9)]" />
                      </div>
                    </AdvancedMarker>
                  )}

                  {selectedMarker && (
                    <InfoWindow
                      position={{ lat: selectedMarker.lat, lng: selectedMarker.lng }}
                      onCloseClick={() => setSelectedMarker(null)}
                    >
                      <div dir="rtl" className="text-slate-900 p-1 text-xs space-y-0.5 max-w-[200px]">
                        <div className="font-extrabold">{selectedMarker.titleKu}</div>
                        <div className="text-[11px] text-slate-600">{selectedMarker.detailKu}</div>
                      </div>
                    </InfoWindow>
                  )}
                </GoogleMap>

                {/* Blind Map Overlay Veil (#5) */}
                {overlayMode === 'blind' && (
                  <div className="absolute inset-0 bg-[#05070B]/92 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center z-10 pointer-events-none">
                    <Compass className="w-12 h-12 text-red-500 mb-3 animate-pulse" />
                    <div className="text-sm font-extrabold text-white">
                      دۆخی نەخشەی کوێر چالاکە (#٥)
                    </div>
                    <p className="text-xs text-slate-400 mt-1 max-w-sm">
                      نەخشە و دووری شاراونەتەوە بۆ ئەوەی مێشکت تەنها لەسەر هەنگاو و ئاراستە سەرنج بدات؛ تۆماری GPS لە پشتەوە بەردەوامە.
                    </p>
                  </div>
                )}
              </APIProvider>
            ) : (
              /* Clean Kurdish Offline / Missing Maps Key Fallback */
              <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center space-y-3 bg-[radial-gradient(circle_at_center,rgba(56,189,248,0.1),transparent_70%)]">
                <WifiOff className="w-9 h-9 text-amber-400" />
                <div className="text-sm font-extrabold text-white">
                  {mapsApiFailed
                    ? 'گۆگڵ ماپس ئێستا بەردەست نییە یان ئامێرەکە ئۆفڵاینە'
                    : 'نەخشەی گۆگڵ ماپس چالاک نەکراوە (VITE_GOOGLE_MAPS_API_KEY)'}
                </div>
                <p className="text-xs text-slate-400 max-w-md">
                  تۆمارکردنی ڕاستەقینەی GPS (دووری، کات، خێرایی و داونڵۆدکردنی PDF) هێشتا بە تەواوی کار دەکات.
                </p>
                {livePosition && (
                  <div className="px-3 py-1.5 rounded-xl bg-black/60 border border-lime-400/40 font-mono-num text-xs text-lime-300">
                    GPS: {livePosition.lat.toFixed(5)}, {livePosition.lng.toFixed(5)} (±{gpsAccuracyM ?? '--'}م)
                  </div>
                )}
              </div>
            )}

            {/* Map Legend & Live Coordinates Overlay */}
            <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 text-[11px] bg-black/80 backdrop-blur-md border border-white/10 rounded-lg px-2.5 py-1.5 pointer-events-none">
              <span className="text-lime-400 font-bold">● ئاسایی</span>
              <span className="text-red-400 font-bold">● هەوراز / ناوەستم</span>
              <span className="text-sky-400 font-bold">● لێژی</span>
              <span className="text-amber-400 font-bold">◆ خاڵی شکاندن</span>
            </div>

            {livePosition && (
              <div className="absolute bottom-3 left-3 z-20 bg-black/80 backdrop-blur-md border border-lime-400/40 rounded-lg px-2.5 py-1 text-[10px] font-mono-num text-lime-300">
                {currentLat.toFixed(5)}, {currentLng.toFixed(5)}
              </div>
            )}
          </div>

          {/* Layer & Real GPS Transport Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => {
                  setFollowGps(true);
                  setRecenterSignal((n) => n + 1);
                }}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center gap-1 ${
                  followGps
                    ? 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                    : 'bg-slate-900 border-white/10 text-slate-300'
                }`}
              >
                <Crosshair className="w-3.5 h-3.5" /> شوێنکەوتنی GPS
              </button>
              <button
                type="button"
                onClick={() => setShowHazards((v) => !v)}
                className={`px-2.5 py-1.5 rounded-lg border text-xs font-bold ${
                  showHazards
                    ? 'bg-amber-500/15 border-amber-400/40 text-amber-300'
                    : 'bg-slate-900 border-white/10 text-slate-400'
                }`}
              >
                مەترسییەکان (#٨)
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isRunning ? (
                <button
                  type="button"
                  onClick={() => startLiveGpsTracking(session.points.length === 0)}
                  className="px-4 py-2 rounded-xl bg-lime-400 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 hover:brightness-105"
                >
                  <Play className="w-3.5 h-3.5" /> دەستپێکردنی ڕاکردن (GPS)
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setIsPausedPenalty((p) => !p);
                      setPauseElapsedSec(0);
                    }}
                    className={`px-3 py-2 rounded-xl font-bold text-xs flex items-center gap-1.5 ${
                      isPausedPenalty
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-900 border border-white/15 text-amber-300'
                    }`}
                  >
                    <Pause className="w-3.5 h-3.5" />
                    {isPausedPenalty ? `بەردەوامبە (${pauseElapsedSec}چ)` : 'وەستانی کاتی (#١٢)'}
                  </button>
                  <button
                    type="button"
                    onClick={handleStopTracking}
                    className="px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-xs font-bold text-slate-200 flex items-center gap-1"
                  >
                    <Square className="w-3.5 h-3.5" /> وەستاندن
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={savingRun}
                onClick={handleFinishAndSaveRun}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 font-bold text-xs hover:bg-emerald-500/30 disabled:opacity-50"
              >
                {savingRun ? 'تۆمارکردن...' : 'کۆتایی و تۆمارکردن'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Telemetry, "I Don't Stop!" Red Button & Exports */}
        <div className="lg:col-span-4 flex flex-col gap-3">
          {/* Prominent Red "I Don't Stop" Button (#107) */}
          <div className="tactical-panel rounded-2xl p-4 space-y-3 border border-red-500/30">
            <button
              type="button"
              onClick={handleDontStopPress}
              className="w-full py-3.5 px-4 rounded-xl tactical-btn-danger font-extrabold text-base flex items-center justify-center gap-2"
            >
              <Flame className="w-5 h-5" /> ناوەستم! (#١٠٧)
            </button>
            <div className="flex items-center justify-between gap-2 text-xs">
              <button
                type="button"
                onClick={handleMarkBreakingPoint}
                className="flex-1 py-2 px-3 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 font-bold hover:bg-amber-500/25"
              >
                نیشانەکردنی خاڵی شکاندن (#٣)
              </button>
              <div className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 font-mono-num text-red-300 font-bold">
                {session.dontStopCount} ناوەستم
              </div>
            </div>
          </div>

          {/* Core Metrics Grid (Respects Blind Mode #5) */}
          <div className="tactical-surface rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 font-bold">پێوەری ڕاستەقینەی GPS</span>
              {overlayMode === 'blind' && (
                <span className="text-red-400 font-bold flex items-center gap-1">
                  <EyeOff className="w-3.5 h-3.5" /> شاراوە
                </span>
              )}
            </div>
            {overlayMode === 'blind' ? (
              <div className="p-4 rounded-xl bg-black/60 border border-red-500/25 text-center space-y-1.5">
                <Compass className="w-7 h-7 text-red-400 mx-auto" />
                <div className="text-sm font-bold text-white">تەنها ئاراستەکەت بپارێزە</div>
                <p className="text-xs text-slate-400">
                  دووری و خێرایی شاراونەتەوە بۆ ئەوەی مێشکت ژمارە نەژمێرێت.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
                  <div className="text-slate-400">دووریی GPS + سزا</div>
                  <div className="text-base font-extrabold text-lime-400 font-mono-num mt-0.5">
                    {session.distanceKm.toFixed(2)} کم
                    {state.stopPenaltyAddedKm > 0 && (
                      <span className="text-[11px] text-red-400"> (+{state.stopPenaltyAddedKm})</span>
                    )}
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
                  <div className="text-slate-400">کات و خێرایی</div>
                  <div className="text-base font-extrabold text-white font-mono-num mt-0.5">
                    {formatDurationKu(session.durationSec)} ·{' '}
                    {session.avgPaceMinKm > 0 ? session.avgPaceMinKm.toFixed(1) : '—'}
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
                  <div className="text-slate-400">خاڵە تۆمارکراوەکان</div>
                  <div className="text-base font-extrabold text-cyan-300 font-mono-num mt-0.5">
                    {session.points.length} خاڵ
                  </div>
                </div>
                <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
                  <div className="text-slate-400">بەرزی (+ / -) (#١)</div>
                  <div className="text-base font-extrabold text-amber-300 font-mono-num mt-0.5">
                    +{session.totalAscentM}م / -{session.elevationLossM || 0}م
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Route Weather & Sweat/Sodium (#7) */}
          <div className="tactical-surface rounded-2xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-300 flex items-center gap-1.5">
                <Wind className="w-4 h-4" /> کەشوهەوا و لەدەستدانی خوێ (#٧)
              </span>
              <span className="font-mono-num text-slate-300">
                {session.weather.conditionKu} · {session.weather.tempC}°C
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div className="rounded-lg bg-black/40 px-2.5 py-2 text-slate-300">
                با: {session.weather.windKmh} کم/ک · {session.weather.windRelationKu}
              </div>
              <div className="rounded-lg bg-black/40 px-2.5 py-2 text-sky-300 flex items-center gap-1 font-mono-num">
                <Droplets className="w-3.5 h-3.5" /> {session.sweatLossMl} مل · {session.sodiumLossMg} ملگم Na
              </div>
            </div>
          </div>

          {/* Direct PDF, GPX, FIT & Warrior Share Card Exports (#78, #106) */}
          <div className="tactical-surface rounded-2xl p-3 flex flex-wrap gap-2 text-xs">
            <button
              type="button"
              disabled={downloadingPdf}
              onClick={handleDirectPdfDownload}
              className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-lime-400 to-emerald-400 text-slate-950 font-extrabold flex items-center justify-center gap-1.5 hover:brightness-105 disabled:opacity-60"
            >
              {downloadingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileText className="w-4 h-4" />
              )}
              {downloadingPdf ? 'ئامادەکردنی PDF...' : 'داونڵۆدکردنی ڕاپۆرت (PDF)'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (session.points.length === 0) {
                  setStatusNoticeKu('هیچ خاڵێکی GPS تۆمار نەکراوە بۆ دروستکردنی فایلی GPX.');
                  return;
                }
                downloadTextFile(
                  `kurdfit-${session.id}.gpx`,
                  generateGpxXml(session),
                  'application/gpx+xml'
                );
              }}
              className="flex-1 py-2 px-2.5 rounded-xl bg-slate-900 border border-white/10 hover:border-lime-400/50 text-slate-200 font-bold flex items-center justify-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-lime-400" /> GPX
            </button>
            <button
              type="button"
              onClick={() => {
                if (!hasRecordedActivity) {
                  setStatusNoticeKu('هیچ چالاکییەکی تۆمارکراو نییە بۆ داگرتنی فایلی FIT.');
                  return;
                }
                downloadTextFile(`kurdfit-${session.id}.fit`, exportFitSummaryBlob(session));
              }}
              className="flex-1 py-2 px-2.5 rounded-xl bg-slate-900 border border-white/10 hover:border-cyan-400/50 text-slate-200 font-bold flex items-center justify-center gap-1"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" /> FIT
            </button>
            <button
              type="button"
              onClick={async () => {
                if (!hasRecordedActivity) {
                  setStatusNoticeKu('سەرەتا ڕاکردن تۆمار بکە پاشان کارتی جەنگاوەر دابگرە.');
                  return;
                }
                await exportWarriorShareCardCanvas(session, warriorName);
                setStatusNoticeKu('کارتی جەنگاوەر (PNG) داگیرا!');
              }}
              className="w-full py-2 px-3 rounded-xl bg-slate-900 border border-amber-400/35 hover:bg-amber-500/15 text-amber-300 font-bold flex items-center justify-center gap-1.5"
            >
              <Share2 className="w-3.5 h-3.5" /> داگرتنی کارتی جەنگاوەر (#٧٨)
            </button>
          </div>
        </div>
      </div>

      {statusNoticeKu && (
        <div className="rounded-xl bg-lime-400/10 border border-lime-400/35 px-4 py-2.5 text-xs font-bold text-lime-300 flex items-center justify-between gap-2">
          <span>{statusNoticeKu}</span>
          <button
            type="button"
            onClick={() => setStatusNoticeKu('')}
            className="text-slate-400 hover:text-white shrink-0"
          >
            داخستن
          </button>
        </div>
      )}

      {/* City Sectors Panel when Conquest Mode Active (#97) */}
      {overlayMode === 'conquest' && (
        <div className="tactical-surface rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <MapPin className="w-4 h-4 text-lime-400" /> کەرتە داگیرکراوەکان بە جوڵەی GPS (#٩٧)
            </h3>
            <span className="text-xs font-mono-num text-lime-400">
              {state.conqueredZones.length} / {CITY_SECTORS.length} کەرت
            </span>
          </div>
          <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {CITY_SECTORS.map((sec) => {
              const conquered = state.conqueredZones.includes(sec.id);
              return (
                <div
                  key={sec.id}
                  className={`p-2.5 rounded-xl border text-xs font-bold text-right ${
                    conquered
                      ? 'bg-lime-400/15 border-lime-400/50 text-lime-300'
                      : 'bg-black/40 border-white/10 text-slate-400'
                  }`}
                >
                  <div>{sec.id}</div>
                  <div className="text-[10px] mt-1 font-normal">
                    {conquered ? 'داگیرکراو بە GPS ✓' : 'داگیرنەکراو'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Elevation Profile Chart + Footstep Biomechanics (#1 & #4) */}
      <div className="grid lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 tactical-surface rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white">پرۆفایلی بەرزی و لێژی (%) (#١)</span>
            <span className="font-mono-num text-slate-400">
              جێگیریی ڕیتم: {session.pacingConsistencyScore}/١٠٠ (#٨٦)
            </span>
          </div>
          {elevSvg ? (
            <svg viewBox="0 0 600 110" className="w-full h-28 overflow-visible">
              {elevSvg.coords.map((c, idx) => {
                if (idx === 0) return null;
                const prev = elevSvg.coords[idx - 1];
                const color =
                  c.pt.gradientPct >= 2.2
                    ? '#EF4444'
                    : c.pt.gradientPct <= -1.8
                    ? '#38BDF8'
                    : '#A3E635';
                return (
                  <line
                    key={idx}
                    x1={prev.x}
                    y1={prev.y}
                    x2={c.x}
                    y2={c.y}
                    stroke={color}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                );
              })}
              {elevSvg.coords.map((c, idx) => (
                <circle
                  key={idx}
                  cx={c.x}
                  cy={c.y}
                  r={hoveredPt?.idx === c.pt.idx ? 5 : 2.5}
                  fill={c.pt.isBreakingPoint ? '#F59E0B' : c.pt.isDontStopMarker ? '#EF4444' : '#E2E8F0'}
                  onMouseEnter={() => setHoveredPt(c.pt)}
                  className="cursor-pointer"
                />
              ))}
            </svg>
          ) : (
            <div className="h-28 rounded-xl bg-black/40 border border-dashed border-white/10 flex items-center justify-center text-xs text-slate-400">
              گرافیکی بەرزی دوای تۆمارکردنی لانیکەم ٢ خاڵی GPS دەردەکەوێت.
            </div>
          )}
        </div>

        <div className="lg:col-span-5 tactical-surface rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-white flex items-center gap-1.5">
              <Footprints className="w-4 h-4 text-cyan-400" /> بایۆمیکانیکی هەنگاو (#٤)
            </span>
            <span className="text-[11px] text-slate-400">
              {activePoint ? `خاڵی #${activePoint.idx + 1}` : 'چاوەڕوانی خاڵ'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
              <div className="text-slate-400">درێژیی هەنگاو</div>
              <div className="text-sm font-extrabold text-white font-mono-num mt-0.5">
                {activePoint && activePoint.strideCm > 0 ? `${activePoint.strideCm} سم` : 'نەپێوراوە'}
              </div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
              <div className="text-slate-400">هەنگاو لە خولەکدا</div>
              <div className="text-sm font-extrabold text-cyan-300 font-mono-num mt-0.5">
                {activePoint && activePoint.cadenceSpm > 0 ? `${activePoint.cadenceSpm} SPM` : 'نەپێوراوە'}
              </div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
              <div className="text-slate-400">بەرکەوتنی زەوی</div>
              <div className="text-sm font-extrabold text-amber-300 font-mono-num mt-0.5">
                {activePoint && activePoint.groundContactMs > 0
                  ? `${activePoint.groundContactMs} ms`
                  : 'نەپێوراوە'}
              </div>
            </div>
            <div className="rounded-xl bg-black/40 border border-white/5 p-2.5">
              <div className="text-slate-400">هاوسەنگی چەپ / ڕاست</div>
              <div className="text-sm font-extrabold text-lime-300 font-mono-num mt-0.5">
                {activePoint && activePoint.lrBalancePct > 0
                  ? `${activePoint.lrBalancePct}% / ${(100 - activePoint.lrBalancePct).toFixed(1)}%`
                  : '—'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-slate-400">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>خێرایی، دووری و کەرتە داگیرکراوەکان تەنها بە جوڵەی ڕاستەقینەی GPS تۆمار دەکرێن.</span>
          </div>
        </div>
      </div>
    </div>
  );
};
