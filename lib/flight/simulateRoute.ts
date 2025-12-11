export type GeoCoord = { lon: number; lat: number };

export type FlightSimOptions = {
  altitudeMeters?: number; // altitude au-dessus du terrain (mètres)
  speedMetersPerSecond?: number; // vitesse sol moyenne
  segments?: number; // nombre d'échantillons
  terrainProvider?: any; // Cesium.TerrainProvider pour sampleTerrainMostDetailed
};

export type FlightSimResult = {
  Cesium: any;
  position: any; // Cesium.SampledPositionProperty
  startTime: any; // Cesium.JulianDate
  stopTime: any; // Cesium.JulianDate
  durationSeconds: number;
};

export type Waypoint = {
  time: string; // ISO 8601 string
  lon: number;
  lat: number;
  alt: number; // altitude en mètres
};

/**
 * Crée une trajectoire great-circle entre deux points.
 * Utilise sampleTerrainMostDetailed pour obtenir les altitudes terrain réelles,
 * puis ajoute l'altitude de vol au-dessus du terrain.
 * Retourne une SampledPositionProperty animable par l'horloge Cesium.
 */
export async function createGreatCircleFlight(
  start: GeoCoord,
  end: GeoCoord,
  opts: FlightSimOptions = {}
): Promise<FlightSimResult> {
  const Cesium = await import('cesium');

  const altitudeAboveTerrain = opts.altitudeMeters ?? 10000; // 10 km au-dessus du terrain par défaut
  const speed = opts.speedMetersPerSecond ?? 250; // ~900 km/h
  const segments = Math.max(2, Math.floor(opts.segments ?? 256));
  const terrainProvider = opts.terrainProvider;

  // Calcul great-circle sur la surface ellipsoïdale (hauteur = 0)
  const startCarto = Cesium.Cartographic.fromDegrees(start.lon, start.lat, 0);
  const endCarto = Cesium.Cartographic.fromDegrees(end.lon, end.lat, 0);
  const geodesic = new Cesium.EllipsoidGeodesic(startCarto, endCarto);
  const distance = geodesic.surfaceDistance; // mètres
  const durationSeconds = distance / speed;

  const startTime = Cesium.JulianDate.now();
  const stopTime = Cesium.JulianDate.addSeconds(
    startTime,
    durationSeconds,
    new Cesium.JulianDate()
  );

  // Générer tous les points de la trajectoire sur la surface
  const surfacePositions: any[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const carto = geodesic.interpolateUsingFraction(t);
    carto.height = 0; // Surface ellipsoïdale
    surfacePositions.push(carto);
  }

  // Échantillonner les altitudes terrain si terrainProvider fourni
  let terrainHeights: number[] = [];
  if (terrainProvider) {
    try {
      const updatedPositions = await Cesium.sampleTerrainMostDetailed(
        terrainProvider,
        surfacePositions
      );
      terrainHeights = updatedPositions.map((pos) => pos.height || 0);
    } catch (error) {
      console.warn('Erreur lors du sampling terrain, utilisation de hauteur 0:', error);
      terrainHeights = new Array(surfacePositions.length).fill(0);
    }
  } else {
    terrainHeights = new Array(surfacePositions.length).fill(0);
  }

  // Créer la SampledPositionProperty avec altitudes finales
  const position = new Cesium.SampledPositionProperty();
  position.setInterpolationOptions({
    interpolationAlgorithm: Cesium.HermitePolynomialApproximation,
    interpolationDegree: 2,
  });

  for (let i = 0; i <= segments; i++) {
    const carto = surfacePositions[i];
    const terrainHeight = terrainHeights[i];
    // Altitude finale = altitude du terrain + altitude de vol au-dessus
    carto.height = terrainHeight + altitudeAboveTerrain;

    const when = Cesium.JulianDate.addSeconds(
      startTime,
      (i / segments) * durationSeconds,
      new Cesium.JulianDate()
    );
    const pos = Cesium.Cartesian3.fromRadians(carto.longitude, carto.latitude, carto.height);
    position.addSample(when, pos);
  }

  return { Cesium, position, startTime, stopTime, durationSeconds };
}

/**
 * Génère les waypoints d'une trajectoire great-circle avec sampling terrain.
 * Version simplifiée pour l'API qui retourne directement les waypoints.
 */
export async function generateFlightWaypoints(
  start: GeoCoord,
  end: GeoCoord,
  opts: FlightSimOptions = {}
): Promise<Waypoint[]> {
  const Cesium = await import('cesium');

  const altitudeAboveTerrain = opts.altitudeMeters ?? 10000;
  const speed = opts.speedMetersPerSecond ?? 250;
  const segments = Math.max(2, Math.floor(opts.segments ?? 256));
  const terrainProvider = opts.terrainProvider;

  // Calcul great-circle sur la surface ellipsoïdale
  const startCarto = Cesium.Cartographic.fromDegrees(start.lon, start.lat, 0);
  const endCarto = Cesium.Cartographic.fromDegrees(end.lon, end.lat, 0);
  const geodesic = new Cesium.EllipsoidGeodesic(startCarto, endCarto);
  const distance = geodesic.surfaceDistance;
  const durationSeconds = distance / speed;

  const startTime = Cesium.JulianDate.now();

  // Générer tous les points de la trajectoire sur la surface
  const surfacePositions: any[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const carto = geodesic.interpolateUsingFraction(t);
    carto.height = 0;
    surfacePositions.push(carto);
  }

  // Échantillonner les altitudes terrain si terrainProvider fourni
  let terrainHeights: number[] = [];
  if (terrainProvider) {
    try {
      const updatedPositions = await Cesium.sampleTerrainMostDetailed(
        terrainProvider,
        surfacePositions
      );
      terrainHeights = updatedPositions.map((pos) => pos.height || 0);
    } catch (error) {
      console.warn('Erreur lors du sampling terrain, utilisation de hauteur 0:', error);
      terrainHeights = new Array(surfacePositions.length).fill(0);
    }
  } else {
    terrainHeights = new Array(surfacePositions.length).fill(0);
  }

  // Construire les waypoints
  const waypoints: Waypoint[] = [];
  for (let i = 0; i <= segments; i++) {
    const carto = surfacePositions[i];
    const terrainHeight = terrainHeights[i];
    const finalAltitude = terrainHeight + altitudeAboveTerrain;

    const when = Cesium.JulianDate.addSeconds(
      startTime,
      (i / segments) * durationSeconds,
      new Cesium.JulianDate()
    );

    waypoints.push({
      time: Cesium.JulianDate.toIso8601(when),
      lon: Cesium.Math.toDegrees(carto.longitude),
      lat: Cesium.Math.toDegrees(carto.latitude),
      alt: finalAltitude,
    });
  }

  return waypoints;
}


