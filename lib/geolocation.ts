export type AccuratePosition = {
  latitude: number;
  longitude: number;
  accuracyMeters: number;
  altitudeMeters: number | null;
  headingDeg: number | null;
  speedMps: number | null;
};

const HIGH_ACCURACY_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 30000
};

const PROMPT_OPTIONS: PositionOptions = {
  enableHighAccuracy: true,
  maximumAge: 0,
  timeout: 15000
};

function toAccuratePosition(position: GeolocationPosition): AccuratePosition {
  const { coords } = position;
  return {
    latitude: coords.latitude,
    longitude: coords.longitude,
    accuracyMeters: coords.accuracy,
    altitudeMeters: Number.isFinite(coords.altitude) ? coords.altitude : null,
    headingDeg: Number.isFinite(coords.heading) ? coords.heading : null,
    speedMps: Number.isFinite(coords.speed) ? coords.speed : null
  };
}

function isBetterReading(next: GeolocationPosition, current: GeolocationPosition | null) {
  if (!current) return true;
  return next.coords.accuracy < current.coords.accuracy;
}

function getCurrentPositionPromise(options: PositionOptions) {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    navigator.geolocation.getCurrentPosition(resolve, reject, options);
  });
}

/** Runs on every punch click so the browser can show the location prompt again. */
async function requestLocationAccess() {
  if (!navigator.geolocation) {
    throw new Error("This browser does not support geolocation.");
  }

  if (navigator.permissions?.query) {
    try {
      const status = await navigator.permissions.query({ name: "geolocation" });
      if (status.state === "denied") {
        throw Object.assign(new Error("Location is blocked for this site."), { code: 1 });
      }
    } catch {
      // Permissions API unavailable or blocked — fall through to getCurrentPosition.
    }
  }

  await getCurrentPositionPromise(PROMPT_OPTIONS);
}

function sampleAccuratePosition() {
  return new Promise<AccuratePosition>((resolve, reject) => {
    let best: GeolocationPosition | null = null;
    let sampleCount = 0;
    let settled = false;
    let watchId = 0;

    const targetAccuracyMeters = 12;
    const maxSamples = 8;
    const maxWaitMs = 28000;

    const cleanup = () => {
      clearTimeout(timerId);
      if (watchId) navigator.geolocation.clearWatch(watchId);
    };

    const finish = () => {
      if (settled) return;
      settled = true;
      cleanup();

      if (!best) {
        reject(new Error("Could not get a GPS fix. Press the punch button again to retry location."));
        return;
      }

      resolve(toAccuratePosition(best));
    };

    const timerId = setTimeout(finish, maxWaitMs);

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        sampleCount += 1;

        if (isBetterReading(position, best)) {
          best = position;
        }

        if (position.coords.accuracy <= targetAccuracyMeters || sampleCount >= maxSamples) {
          finish();
        }
      },
      (error) => {
        if (settled) return;
        settled = true;
        cleanup();

        if (best) {
          resolve(toAccuratePosition(best));
          return;
        }

        reject(error);
      },
      HIGH_ACCURACY_OPTIONS
    );
  });
}

/** Ask for location on each punch, then collect the best GPS fix. */
export async function getAccurateBrowserPosition(): Promise<AccuratePosition> {
  await requestLocationAccess();
  return sampleAccuratePosition();
}

export function formatAccuracyMeters(accuracyMeters: number) {
  return `±${Math.max(1, Math.round(accuracyMeters))} m`;
}

export function geolocationErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as GeolocationPositionError).code;
    if (code === 1) {
      return "Location was blocked. Allow location for this site in your browser settings, then press Punch again.";
    }
    if (code === 2) {
      return "GPS signal unavailable. Press Punch again and allow location when asked.";
    }
    if (code === 3) {
      return "GPS timed out. Stay still and press Punch again to retry location.";
    }
    return "Could not get location. Press Punch again to retry.";
  }
  if (error instanceof Error) {
    if (error.message.includes("blocked")) {
      return `${error.message} Then press Punch again.`;
    }
    if (error.message.includes("Press the punch button again")) {
      return error.message;
    }
    return `${error.message} Press Punch again to retry location.`;
  }
  return "Could not get location. Press Punch again to retry.";
}

/** @deprecated Use getAccurateBrowserPosition */
export function getBrowserPosition(): Promise<GeolocationPosition> {
  return getAccurateBrowserPosition().then((position) => ({
    coords: {
      latitude: position.latitude,
      longitude: position.longitude,
      accuracy: position.accuracyMeters,
      altitude: position.altitudeMeters,
      altitudeAccuracy: null,
      heading: position.headingDeg,
      speed: position.speedMps
    },
    timestamp: Date.now()
  } as GeolocationPosition));
}
