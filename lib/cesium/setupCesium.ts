export async function createViewer(container: HTMLDivElement) {
  if (typeof window === 'undefined') {
    throw new Error('createViewer must be called in the browser');
  }

  // Configure Cesium static assets base URL (served from /public/cesium)
  (window as any).CESIUM_BASE_URL =
    process.env.NEXT_PUBLIC_CESIUM_BASE_URL || '/cesium';

  const Cesium = await import('cesium');
  // Configure Cesium Ion token if provided
  const ionToken = process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN;
  if (ionToken) {
    Cesium.Ion.defaultAccessToken = ionToken;
  }

  const terrainProvider = await Cesium.createWorldTerrainAsync();

  const viewer = new Cesium.Viewer(container, {
    terrainProvider,
    animation: false,
    timeline: true,
    geocoder: true,
    homeButton: true,
    sceneModePicker: true,
    baseLayerPicker: true,
    navigationHelpButton: false,
    infoBox: false,
    selectionIndicator: false,
    scene3DOnly: false,
    requestRenderMode: true,
    msaaSamples: 4,
    shouldAnimate: true,
  });

  // Scene tuning: lighting and antialiasing
  viewer.scene.globe.enableLighting = true;
  const fxaa = (viewer.scene.postProcessStages as any)?.fxaa;
  if (fxaa) {
    fxaa.enabled = true;
  }

  return viewer;
}


